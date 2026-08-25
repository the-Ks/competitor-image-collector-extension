from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import sqlite3
from tempfile import TemporaryDirectory
import time
from typing import Any
import uuid
import zipfile

from app.core.release_version import DEFAULT_APP_VERSION, current_app_version

from app.core.data_layout import DataLayout


BACKUP_SCHEMA = "shanghaiguanlan-local-backup.v1"
BACKUP_FORMAT_VERSION = 1
BACKUP_APP_VERSION = DEFAULT_APP_VERSION
BACKUP_ARCHIVE_SUFFIX = ".guanlan-backup"
BACKUP_KINDS = frozenset({"manual", "automatic", "pre_restore"})
MANIFEST_ARCHIVE_PATH = "manifest.json"
DATABASE_ARCHIVE_PATH = "data/database.sqlite3"
IMAGE_ARCHIVE_ROOT = "data/product-images"
RESTORE_JOURNAL_NAME = "restore-journal.json"
RESTORE_JOURNAL_SCHEMA = "shanghaiguanlan-restore-journal.v1"
MAX_MANIFEST_BYTES = 4 * 1024 * 1024

BUSINESS_COUNT_TABLES = {
    "products": "products",
    "history": "product_snapshots",
    "images": "product_images",
    "monitoring_targets": "product_monitoring_targets",
    "tasks": "collection_tasks",
    "changes": "product_change_events",
}


class BackupError(RuntimeError):
    pass


@dataclass(frozen=True)
class BackupRecord:
    backup_id: str
    archive_path: Path
    archive_name: str
    archive_size: int
    archive_sha256: str
    created_at: str
    kind: str
    source_mode: str
    layout_version: str
    app_version: str
    format_version: int
    business_counts: dict[str, int]
    image_file_count: int
    image_total_size: int
    database_sha256: str
    alembic_revision: str | None
    integrity_status: str
    error: str | None = None

    def as_dict(self) -> dict[str, object]:
        return {
            "backup_id": self.backup_id,
            "archive_name": self.archive_name,
            "archive_size": self.archive_size,
            "created_at": self.created_at,
            "kind": self.kind,
            "business_counts": self.business_counts,
            "image_file_count": self.image_file_count,
            "image_total_size": self.image_total_size,
            "integrity_status": self.integrity_status,
            "technical_details": {
                "archive_path": str(self.archive_path),
                "archive_sha256": self.archive_sha256,
                "database_sha256": self.database_sha256,
                "source_mode": self.source_mode,
                "layout_version": self.layout_version,
                "app_version": self.app_version,
                "format_version": self.format_version,
                "alembic_revision": self.alembic_revision,
                "error": self.error,
            },
        }


@dataclass(frozen=True)
class ExportResult:
    backup_id: str
    destination: Path
    size: int
    sha256: str

    def as_dict(self) -> dict[str, object]:
        return {
            "backup_id": self.backup_id,
            "file_name": self.destination.name,
            "size": self.size,
            "technical_details": {
                "destination": str(self.destination),
                "sha256": self.sha256,
            },
        }


@dataclass(frozen=True)
class RestoreResult:
    restored_backup_id: str
    safety_backup: BackupRecord
    business_counts: dict[str, int]

    def as_dict(self) -> dict[str, object]:
        return {
            "restored_backup_id": self.restored_backup_id,
            "safety_backup": self.safety_backup.as_dict(),
            "business_counts": self.business_counts,
        }


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def _sha256_stream(handle: Any) -> tuple[str, int]:
    digest = hashlib.sha256()
    size = 0
    for chunk in iter(lambda: handle.read(1024 * 1024), b""):
        size += len(chunk)
        digest.update(chunk)
    return digest.hexdigest().upper(), size


def _connect_read_only(path: Path) -> sqlite3.Connection:
    if not path.is_file():
        raise BackupError("当前业务数据库不存在，无法创建或恢复备份。")
    try:
        return sqlite3.connect(f"file:{path.resolve().as_posix()}?mode=ro", uri=True)
    except sqlite3.DatabaseError as error:
        raise BackupError("无法读取当前业务数据库。") from error


def _quote_identifier(name: str) -> str:
    return f'"{name.replace(chr(34), chr(34) * 2)}"'


def _table_counts(path: Path) -> dict[str, int]:
    connection = _connect_read_only(path)
    try:
        integrity = connection.execute("PRAGMA integrity_check").fetchone()
        if integrity != ("ok",):
            raise BackupError("SQLite 完整性校验未通过。")
        tables = connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        ).fetchall()
        return {
            name: int(connection.execute(f"SELECT COUNT(*) FROM {_quote_identifier(name)}").fetchone()[0])
            for (name,) in tables
        }
    except sqlite3.DatabaseError as error:
        raise BackupError("SQLite 完整性校验未通过。") from error
    finally:
        connection.close()


def _alembic_revision(path: Path) -> str | None:
    connection = _connect_read_only(path)
    try:
        exists = connection.execute(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'alembic_version'"
        ).fetchone()
        if not exists:
            return None
        row = connection.execute("SELECT version_num FROM alembic_version LIMIT 1").fetchone()
        return str(row[0]) if row else None
    except sqlite3.DatabaseError as error:
        raise BackupError("无法读取数据库版本。") from error
    finally:
        connection.close()


def _copy_sqlite(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    source_connection = _connect_read_only(source)
    destination_connection = sqlite3.connect(destination)
    try:
        source_connection.backup(destination_connection)
        destination_connection.commit()
    except sqlite3.DatabaseError as error:
        raise BackupError("创建 SQLite 一致性副本失败。") from error
    finally:
        source_connection.close()
        destination_connection.close()


def _business_counts(table_counts: dict[str, int]) -> dict[str, int]:
    return {
        label: int(table_counts.get(table_name, 0))
        for label, table_name in BUSINESS_COUNT_TABLES.items()
    }


def _utc_timestamp(value: datetime | None = None) -> tuple[datetime, str]:
    current = value or datetime.now(timezone.utc)
    if current.tzinfo is None:
        raise BackupError("备份时间必须包含时区。")
    normalized = current.astimezone(timezone.utc)
    return normalized, normalized.isoformat(timespec="seconds").replace("+00:00", "Z")


def _safe_archive_path(value: object, *, allow_manifest: bool = False) -> str:
    if not isinstance(value, str) or not value or "\\" in value:
        raise BackupError("备份文件清单包含非法路径。")
    path = PurePosixPath(value)
    if (
        path.is_absolute()
        or path.as_posix() != value
        or any(part in {"", ".", ".."} or ":" in part for part in path.parts)
    ):
        raise BackupError("备份文件清单包含非法路径。")
    allowed = (
        (allow_manifest and value == MANIFEST_ARCHIVE_PATH)
        or value == DATABASE_ARCHIVE_PATH
        or value.startswith(f"{IMAGE_ARCHIVE_ROOT}/")
    )
    if not allowed:
        raise BackupError("备份文件清单包含范围外文件。")
    return value


def _image_entries(root: Path) -> list[dict[str, object]]:
    if not root.exists():
        return []
    entries: list[dict[str, object]] = []
    for path in sorted(root.rglob("*")):
        if path.is_symlink():
            raise BackupError("商品图片目录包含不支持的链接文件。")
        if not path.is_file():
            continue
        relative = path.relative_to(root).as_posix()
        archive_path = _safe_archive_path(f"{IMAGE_ARCHIVE_ROOT}/{relative}")
        entries.append(
            {
                "path": archive_path,
                "size": path.stat().st_size,
                "sha256": sha256_file(path),
            }
        )
    return entries


def _image_tree_sha256(entries: list[dict[str, object]]) -> str:
    normalized = json.dumps(entries, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest().upper()


def _copy_images(source: Path, destination: Path) -> list[dict[str, object]]:
    entries = _image_entries(source)
    for entry in entries:
        archive_path = PurePosixPath(str(entry["path"]))
        relative = Path(*archive_path.parts[2:])
        source_file = source / relative
        destination_file = destination / relative
        destination_file.parent.mkdir(parents=True, exist_ok=True)
        # Backup payloads contain business bytes only; do not carry source file
        # metadata into a staging directory that may later be renamed.
        shutil.copyfile(source_file, destination_file)
    return entries


def _write_json_atomic(path: Path, payload: dict[str, object]) -> None:
    pending = path.with_name(f".{path.name}.pending-{uuid.uuid4().hex}")
    pending.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    _replace_path(pending, path)


def _replace_path(source: Path, destination: Path) -> None:
    deadline = time.monotonic() + 2.0
    while True:
        try:
            os.replace(source, destination)
            return
        except PermissionError:
            if time.monotonic() >= deadline:
                raise
            time.sleep(0.05)


def _require_dict(payload: dict[str, object], key: str) -> dict[str, object]:
    value = payload.get(key)
    if not isinstance(value, dict):
        raise BackupError(f"备份清单缺少 {key}。")
    return value


def _require_string(payload: dict[str, object], key: str) -> str:
    value = payload.get(key)
    if not isinstance(value, str) or not value:
        raise BackupError(f"备份清单缺少 {key}。")
    return value


def _require_non_negative_int(payload: dict[str, object], key: str) -> int:
    value = payload.get(key)
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise BackupError(f"备份清单中的 {key} 无效。")
    return value


def _validate_hash(value: object) -> str:
    if not isinstance(value, str) or len(value) != 64:
        raise BackupError("备份文件校验值无效。")
    try:
        int(value, 16)
    except ValueError as error:
        raise BackupError("备份文件校验值无效。") from error
    return value.upper()


def _validate_count_map(value: object, label: str) -> dict[str, int]:
    if not isinstance(value, dict):
        raise BackupError(f"备份清单中的{label}无效。")
    result: dict[str, int] = {}
    for key, count in value.items():
        if not isinstance(key, str) or not isinstance(count, int) or isinstance(count, bool) or count < 0:
            raise BackupError(f"备份清单中的{label}无效。")
        result[key] = count
    return result


def _validate_manifest(
    payload: object,
    expected_mode: str | None,
    expected_layout_version: str | None,
) -> dict[str, object]:
    if not isinstance(payload, dict):
        raise BackupError("备份清单不是有效对象。")
    if payload.get("schema") != BACKUP_SCHEMA or payload.get("format_version") != BACKUP_FORMAT_VERSION:
        raise BackupError("备份版本不受当前 App 支持。")
    backup_id = _require_string(payload, "backup_id")
    try:
        uuid.UUID(backup_id)
    except ValueError as error:
        raise BackupError("备份编号无效。") from error
    source_mode = _require_string(payload, "source_mode")
    if source_mode not in {"internal", "formal"}:
        raise BackupError("备份数据模式无效。")
    if expected_mode is not None and source_mode != expected_mode:
        raise BackupError("备份数据模式与当前 App 不一致，不能恢复。")
    kind = _require_string(payload, "kind")
    if kind not in BACKUP_KINDS:
        raise BackupError("备份类型无效。")
    created_at = _require_string(payload, "created_at")
    try:
        parsed_created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    except ValueError as error:
        raise BackupError("备份时间无效。") from error
    if parsed_created_at.tzinfo is None:
        raise BackupError("备份时间缺少时区。")
    layout_version = _require_string(payload, "layout_version")
    if expected_layout_version is not None and layout_version != expected_layout_version:
        raise BackupError("备份数据目录版本与当前 App 不一致，不能恢复。")
    _require_string(payload, "app_version")
    _validate_count_map(payload.get("business_counts"), "业务计数")
    return payload


def _validate_zip_members(archive: zipfile.ZipFile) -> dict[str, zipfile.ZipInfo]:
    members: dict[str, zipfile.ZipInfo] = {}
    casefold_names: set[str] = set()
    for info in archive.infolist():
        name = _safe_archive_path(info.filename, allow_manifest=True)
        normalized_name = name.casefold()
        if info.is_dir() or name in members or normalized_name in casefold_names:
            raise BackupError("备份包包含重复项或目录项。")
        unix_type = (info.external_attr >> 16) & 0o170000
        if unix_type == 0o120000:
            raise BackupError("备份包包含不支持的链接文件。")
        members[name] = info
        casefold_names.add(normalized_name)
    return members


def _verify_member(
    archive: zipfile.ZipFile,
    members: dict[str, zipfile.ZipInfo],
    entry: dict[str, object],
) -> None:
    path = _safe_archive_path(entry.get("path"))
    expected_size = _require_non_negative_int(entry, "size")
    expected_hash = _validate_hash(entry.get("sha256"))
    info = members.get(path)
    if info is None or info.file_size != expected_size:
        raise BackupError("备份文件大小校验失败。")
    with archive.open(info, "r") as handle:
        actual_hash, actual_size = _sha256_stream(handle)
    if actual_size != expected_size or actual_hash != expected_hash:
        raise BackupError("备份文件校验值不一致。")


def _record_from_manifest(path: Path, manifest: dict[str, object]) -> BackupRecord:
    database = _require_dict(manifest, "database")
    images = _require_dict(manifest, "images")
    table_counts = _validate_count_map(database.get("table_counts"), "数据表计数")
    business_counts = _validate_count_map(manifest.get("business_counts"), "业务计数")
    if business_counts != _business_counts(table_counts):
        raise BackupError("备份业务计数校验失败。")
    alembic_revision = database.get("alembic_revision")
    if alembic_revision is not None and not isinstance(alembic_revision, str):
        raise BackupError("备份数据库版本无效。")
    return BackupRecord(
        backup_id=_require_string(manifest, "backup_id"),
        archive_path=path,
        archive_name=path.name,
        archive_size=path.stat().st_size,
        archive_sha256=sha256_file(path),
        created_at=_require_string(manifest, "created_at"),
        kind=_require_string(manifest, "kind"),
        source_mode=_require_string(manifest, "source_mode"),
        layout_version=_require_string(manifest, "layout_version"),
        app_version=_require_string(manifest, "app_version"),
        format_version=BACKUP_FORMAT_VERSION,
        business_counts=business_counts,
        image_file_count=_require_non_negative_int(images, "file_count"),
        image_total_size=_require_non_negative_int(images, "total_size"),
        database_sha256=_validate_hash(database.get("sha256")),
        alembic_revision=alembic_revision,
        integrity_status="verified",
    )


def verify_backup(
    path: Path,
    *,
    expected_mode: str | None = None,
    expected_layout_version: str | None = None,
) -> BackupRecord:
    archive_path = path.expanduser().resolve()
    if not archive_path.is_file():
        raise BackupError("备份文件不存在。")
    try:
        with zipfile.ZipFile(archive_path, "r") as archive:
            members = _validate_zip_members(archive)
            manifest_info = members.get(MANIFEST_ARCHIVE_PATH)
            if manifest_info is None or manifest_info.file_size > MAX_MANIFEST_BYTES:
                raise BackupError("备份清单缺失或过大。")
            manifest = _validate_manifest(
                json.loads(archive.read(manifest_info).decode("utf-8")),
                expected_mode,
                expected_layout_version,
            )
            database = _require_dict(manifest, "database")
            images = _require_dict(manifest, "images")
            if images.get("root") != IMAGE_ARCHIVE_ROOT:
                raise BackupError("备份商品图片目录无效。")
            database_entry = {
                "path": database.get("path"),
                "size": database.get("size"),
                "sha256": database.get("sha256"),
            }
            if database_entry["path"] != DATABASE_ARCHIVE_PATH:
                raise BackupError("备份数据库路径无效。")
            raw_image_entries = images.get("files")
            if not isinstance(raw_image_entries, list) or not all(isinstance(entry, dict) for entry in raw_image_entries):
                raise BackupError("备份图片清单无效。")
            image_entries = list(raw_image_entries)
            declared_paths = {MANIFEST_ARCHIVE_PATH, DATABASE_ARCHIVE_PATH}
            declared_casefold_paths = {path.casefold() for path in declared_paths}
            for entry in image_entries:
                image_path = _safe_archive_path(entry.get("path"))
                normalized_image_path = image_path.casefold()
                if (
                    not image_path.startswith(f"{IMAGE_ARCHIVE_ROOT}/")
                    or image_path in declared_paths
                    or normalized_image_path in declared_casefold_paths
                ):
                    raise BackupError("备份图片清单包含重复或非法路径。")
                declared_paths.add(image_path)
                declared_casefold_paths.add(normalized_image_path)
            if set(members) != declared_paths:
                raise BackupError("备份包文件与校验清单不一致。")
            _verify_member(archive, members, database_entry)
            for entry in image_entries:
                _verify_member(archive, members, entry)
            if _require_non_negative_int(images, "file_count") != len(image_entries):
                raise BackupError("备份图片数量校验失败。")
            image_total_size = sum(_require_non_negative_int(entry, "size") for entry in image_entries)
            if _require_non_negative_int(images, "total_size") != image_total_size:
                raise BackupError("备份图片大小校验失败。")
            with TemporaryDirectory(prefix="guanlan-backup-verify-") as temporary:
                extracted_database = Path(temporary) / "database.sqlite3"
                with archive.open(members[DATABASE_ARCHIVE_PATH], "r") as source, extracted_database.open("wb") as destination:
                    shutil.copyfileobj(source, destination)
                table_counts = _table_counts(extracted_database)
                if table_counts != _validate_count_map(database.get("table_counts"), "数据表计数"):
                    raise BackupError("备份数据库表计数校验失败。")
                if _alembic_revision(extracted_database) != database.get("alembic_revision"):
                    raise BackupError("备份数据库版本校验失败。")
            return _record_from_manifest(archive_path, manifest)
    except BackupError:
        raise
    except (OSError, UnicodeDecodeError, json.JSONDecodeError, zipfile.BadZipFile) as error:
        raise BackupError("备份文件校验失败，文件可能已损坏。") from error


def create_backup(
    layout: DataLayout,
    *,
    kind: str = "manual",
    created_at: datetime | None = None,
) -> BackupRecord:
    if kind not in BACKUP_KINDS:
        raise BackupError("备份类型无效。")
    if not layout.database_path.is_file():
        raise BackupError("当前业务数据库不存在，无法创建备份。")
    layout.ensure_support_directories()
    timestamp, created_at_text = _utc_timestamp(created_at)
    backup_id = str(uuid.uuid4())
    timestamp_slug = timestamp.strftime("%Y%m%dT%H%M%SZ")
    archive_name = f"shanghaiguanlan-{kind}-{timestamp_slug}-{backup_id[:8]}{BACKUP_ARCHIVE_SUFFIX}"
    destination = layout.backup_dir / archive_name
    pending = layout.backup_dir / f".{archive_name}.partial"

    try:
        with TemporaryDirectory(prefix=".backup-stage-", dir=layout.backup_dir) as temporary:
            stage = Path(temporary)
            staged_database = stage / "database.sqlite3"
            staged_images = stage / "product-images"
            staged_images.mkdir()
            _copy_sqlite(layout.database_path, staged_database)
            image_entries = _copy_images(layout.product_image_storage_dir, staged_images)
            table_counts = _table_counts(staged_database)
            database_size = staged_database.stat().st_size
            database_sha256 = sha256_file(staged_database)
            manifest: dict[str, object] = {
                "schema": BACKUP_SCHEMA,
                "format_version": BACKUP_FORMAT_VERSION,
                "backup_id": backup_id,
                "created_at": created_at_text,
                "kind": kind,
                "app_version": current_app_version(),
                "source_mode": layout.mode,
                "layout_version": layout.layout_version,
                "business_counts": _business_counts(table_counts),
                "database": {
                    "path": DATABASE_ARCHIVE_PATH,
                    "size": database_size,
                    "sha256": database_sha256,
                    "table_counts": table_counts,
                    "alembic_revision": _alembic_revision(staged_database),
                },
                "images": {
                    "root": IMAGE_ARCHIVE_ROOT,
                    "file_count": len(image_entries),
                    "total_size": sum(int(entry["size"]) for entry in image_entries),
                    "files": image_entries,
                },
            }
            with zipfile.ZipFile(pending, "w", compression=zipfile.ZIP_DEFLATED, allowZip64=True) as archive:
                archive.writestr(
                    MANIFEST_ARCHIVE_PATH,
                    json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                )
                archive.write(staged_database, DATABASE_ARCHIVE_PATH)
                for entry in image_entries:
                    archive_path = str(entry["path"])
                    relative = Path(*PurePosixPath(archive_path).parts[2:])
                    archive.write(staged_images / relative, archive_path)
        verified = verify_backup(
            pending,
            expected_mode=layout.mode,
            expected_layout_version=layout.layout_version,
        )
        _replace_path(pending, destination)
        return BackupRecord(
            **{
                **verified.__dict__,
                "archive_path": destination,
                "archive_name": destination.name,
                "archive_size": destination.stat().st_size,
                "archive_sha256": sha256_file(destination),
            }
        )
    except BackupError:
        pending.unlink(missing_ok=True)
        raise
    except (OSError, sqlite3.DatabaseError, zipfile.BadZipFile) as error:
        pending.unlink(missing_ok=True)
        raise BackupError("创建备份失败，当前数据未修改。") from error


def _invalid_record(path: Path, error: BackupError) -> BackupRecord:
    try:
        modified = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc)
        created_at = modified.isoformat(timespec="seconds").replace("+00:00", "Z")
        archive_size = path.stat().st_size
        archive_sha256 = sha256_file(path)
    except OSError:
        created_at = "1970-01-01T00:00:00Z"
        archive_size = 0
        archive_sha256 = ""
    return BackupRecord(
        backup_id=path.stem,
        archive_path=path,
        archive_name=path.name,
        archive_size=archive_size,
        archive_sha256=archive_sha256,
        created_at=created_at,
        kind="unknown",
        source_mode="unknown",
        layout_version="unknown",
        app_version="unknown",
        format_version=0,
        business_counts={label: 0 for label in BUSINESS_COUNT_TABLES},
        image_file_count=0,
        image_total_size=0,
        database_sha256="",
        alembic_revision=None,
        integrity_status="invalid",
        error=str(error),
    )


def list_backups(layout: DataLayout) -> list[BackupRecord]:
    layout.backup_dir.mkdir(parents=True, exist_ok=True)
    records: list[BackupRecord] = []
    for path in layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"):
        if not path.is_file():
            continue
        try:
            records.append(
                verify_backup(
                    path,
                    expected_mode=layout.mode,
                    expected_layout_version=layout.layout_version,
                )
            )
        except BackupError as error:
            records.append(_invalid_record(path.resolve(), error))
    return sorted(records, key=lambda record: (record.created_at, record.archive_name), reverse=True)


def find_local_backup(layout: DataLayout, backup_id: str) -> BackupRecord:
    try:
        uuid.UUID(backup_id)
    except ValueError as error:
        raise BackupError("备份编号无效。") from error
    matches = [record for record in list_backups(layout) if record.backup_id == backup_id]
    if len(matches) != 1 or matches[0].integrity_status != "verified":
        raise BackupError("未找到可用的本机备份。")
    return matches[0]


def export_backup(layout: DataLayout, backup_id: str, destination: Path) -> ExportResult:
    selected = find_local_backup(layout, backup_id)
    output = destination.expanduser()
    if not output.name.endswith(BACKUP_ARCHIVE_SUFFIX):
        output = output.with_name(f"{output.name}{BACKUP_ARCHIVE_SUFFIX}")
    output = output.resolve()
    if output == selected.archive_path.resolve():
        raise BackupError("导出位置不能与本机备份文件相同。")
    output.parent.mkdir(parents=True, exist_ok=True)
    pending = output.with_name(f".{output.name}.partial-{uuid.uuid4().hex}")
    try:
        shutil.copy2(selected.archive_path, pending)
        copied = verify_backup(
            pending,
            expected_mode=layout.mode,
            expected_layout_version=layout.layout_version,
        )
        if copied.backup_id != selected.backup_id or copied.archive_sha256 != selected.archive_sha256:
            raise BackupError("导出备份校验失败。")
        _replace_path(pending, output)
        return ExportResult(
            backup_id=selected.backup_id,
            destination=output,
            size=output.stat().st_size,
            sha256=sha256_file(output),
        )
    except BackupError:
        pending.unlink(missing_ok=True)
        raise
    except OSError as error:
        pending.unlink(missing_ok=True)
        raise BackupError("导出备份失败，本机备份未修改。") from error


def _extract_verified_payload(
    archive_path: Path,
    stage: Path,
    record: BackupRecord,
) -> tuple[Path, Path, list[dict[str, object]]]:
    database = stage / "database.sqlite3"
    images = stage / "product-images"
    images.mkdir(parents=True)
    with zipfile.ZipFile(archive_path, "r") as archive:
        members = _validate_zip_members(archive)
        with archive.open(members[DATABASE_ARCHIVE_PATH], "r") as source, database.open("wb") as destination:
            shutil.copyfileobj(source, destination)
        for name, info in members.items():
            if not name.startswith(f"{IMAGE_ARCHIVE_ROOT}/"):
                continue
            relative = Path(*PurePosixPath(name).parts[2:])
            destination = images / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info, "r") as source, destination.open("wb") as handle:
                shutil.copyfileobj(source, handle)
    if sha256_file(database) != record.database_sha256:
        raise BackupError("恢复暂存数据库校验失败。")
    if _business_counts(_table_counts(database)) != record.business_counts:
        raise BackupError("恢复暂存数据库业务计数校验失败。")
    image_entries = _image_entries(images)
    if len(image_entries) != record.image_file_count or sum(int(entry["size"]) for entry in image_entries) != record.image_total_size:
        raise BackupError("恢复暂存商品图片校验失败。")
    return database, images, image_entries


def _stabilize_sqlite(path: Path) -> None:
    try:
        connection = sqlite3.connect(path)
        try:
            checkpoint = connection.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()
            if checkpoint is not None and int(checkpoint[0]) != 0:
                raise BackupError("SQLite 写入日志仍在使用，无法安全恢复。")
            journal_mode = connection.execute("PRAGMA journal_mode=DELETE").fetchone()
            if journal_mode is None or str(journal_mode[0]).lower() != "delete":
                raise BackupError("SQLite 无法切换为单文件恢复模式。")
            integrity = connection.execute("PRAGMA integrity_check").fetchone()
            if integrity != ("ok",):
                raise BackupError("SQLite 完整性校验未通过。")
            connection.commit()
        finally:
            connection.close()
        for suffix in ("-wal", "-shm"):
            companion = path.with_name(f"{path.name}{suffix}")
            companion.unlink(missing_ok=True)
    except BackupError:
        raise
    except (OSError, sqlite3.DatabaseError) as error:
        raise BackupError("SQLite 无法进入安全恢复状态。") from error


def _remove_path(path: Path) -> None:
    if path.is_dir() and not path.is_symlink():
        shutil.rmtree(path)
    elif path.exists() or path.is_symlink():
        path.unlink()


def _journal_previous_name(journal: dict[str, object], key: str, prefix: str) -> tuple[str, str]:
    value = journal.get(key)
    if not isinstance(value, str) or "/" in value or "\\" in value or not value.startswith(prefix):
        raise BackupError("恢复日志中的数据路径无效。")
    suffix = value.removeprefix(prefix)
    if len(suffix) != 32 or any(character not in "0123456789abcdef" for character in suffix):
        raise BackupError("恢复日志中的数据路径无效。")
    return value, suffix


def _journal_paths(layout: DataLayout, journal: dict[str, object]) -> tuple[Path, Path]:
    old_database_name, database_operation_id = _journal_previous_name(
        journal,
        "old_database",
        ".restore-previous-database-",
    )
    old_images_name, image_operation_id = _journal_previous_name(
        journal,
        "old_images",
        ".restore-previous-images-",
    )
    operation_id = journal.get("operation_id")
    if operation_id != database_operation_id or operation_id != image_operation_id:
        raise BackupError("恢复日志中的操作编号无效。")
    return layout.root / old_database_name, layout.root / old_images_name


def _journal_new_paths(layout: DataLayout, journal: dict[str, object]) -> tuple[Path, Path]:
    old_database, _ = _journal_paths(layout, journal)
    operation_id = old_database.name.removeprefix(".restore-previous-database-")
    return (
        layout.root / f".restore-new-database-{operation_id}",
        layout.root / f".restore-new-images-{operation_id}",
    )


def _journal_hash(journal: dict[str, object], key: str) -> str:
    try:
        return _validate_hash(journal.get(key))
    except BackupError as error:
        raise BackupError("恢复日志中的数据校验值无效。") from error


def _restore_journal_path(layout: DataLayout) -> Path:
    return layout.cache_dir / RESTORE_JOURNAL_NAME


def _rollback_restore(layout: DataLayout, journal: dict[str, object]) -> None:
    old_database, old_images = _journal_paths(layout, journal)
    new_database, new_images = _journal_new_paths(layout, journal)
    _remove_path(new_database)
    _remove_path(new_images)
    if old_database.exists():
        _remove_path(layout.database_path)
        _replace_path(old_database, layout.database_path)
    if old_images.exists():
        _remove_path(layout.product_image_storage_dir)
        _replace_path(old_images, layout.product_image_storage_dir)
    if not layout.database_path.is_file() or not layout.product_image_storage_dir.is_dir():
        raise BackupError("恢复失败且自动回滚未完成，需要人工检查数据目录。")
    if sha256_file(layout.database_path) != _journal_hash(journal, "previous_database_sha256"):
        raise BackupError("回滚后的数据库校验失败，需要人工检查数据目录。")
    restored_image_hash = _image_tree_sha256(_image_entries(layout.product_image_storage_dir))
    if restored_image_hash != _journal_hash(journal, "previous_images_sha256"):
        raise BackupError("回滚后的商品图片校验失败，需要人工检查数据目录。")
    _restore_journal_path(layout).unlink(missing_ok=True)


def recover_interrupted_restore(layout: DataLayout) -> bool:
    journal_path = _restore_journal_path(layout)
    if not journal_path.is_file():
        return False
    try:
        journal = json.loads(journal_path.read_text(encoding="utf-8"))
        if not isinstance(journal, dict) or journal.get("schema") != RESTORE_JOURNAL_SCHEMA:
            raise BackupError("恢复日志无效，不能自动继续启动。")
        old_database, old_images = _journal_paths(layout, journal)
        if journal.get("phase") == "committed":
            new_database, new_images = _journal_new_paths(layout, journal)
            _remove_path(new_database)
            _remove_path(new_images)
            _remove_path(old_database)
            _remove_path(old_images)
            journal_path.unlink(missing_ok=True)
            return True
        _rollback_restore(layout, journal)
        return True
    except BackupError:
        raise
    except (OSError, json.JSONDecodeError) as error:
        raise BackupError("无法恢复上次中断的数据恢复操作。") from error


def restore_backup(
    layout: DataLayout,
    source: Path,
    *,
    database_preparer: Callable[[Path], None] | None = None,
    fault_injector: Callable[[str], None] | None = None,
) -> RestoreResult:
    layout.ensure_support_directories()
    recover_interrupted_restore(layout)
    source_path = source.expanduser().resolve()

    with TemporaryDirectory(prefix=f".{layout.root.name}.restore-", dir=layout.root.parent) as temporary:
        stage = Path(temporary)
        staged_archive = stage / f"selected{BACKUP_ARCHIVE_SUFFIX}"
        try:
            shutil.copy2(source_path, staged_archive)
        except OSError as error:
            raise BackupError("无法读取所选备份文件。") from error
        selected = verify_backup(staged_archive, expected_mode=layout.mode)
        staged_database, staged_images, staged_image_entries = _extract_verified_payload(
            staged_archive,
            stage / "payload",
            selected,
        )
        if database_preparer is not None:
            try:
                database_preparer(staged_database)
            except Exception as error:
                raise BackupError("备份数据库无法升级到当前 App 版本，当前数据未修改。") from error
        _stabilize_sqlite(staged_database)
        prepared_database_sha256 = sha256_file(staged_database)
        prepared_business_counts = _business_counts(_table_counts(staged_database))
        if prepared_business_counts != selected.business_counts:
            raise BackupError("备份数据库升级后的业务计数不一致，当前数据未修改。")

        _stabilize_sqlite(layout.database_path)
        safety_backup = create_backup(layout, kind="pre_restore")
        previous_database_sha256 = sha256_file(layout.database_path)
        previous_images_sha256 = _image_tree_sha256(_image_entries(layout.product_image_storage_dir))

        operation_id = uuid.uuid4().hex
        old_database = layout.root / f".restore-previous-database-{operation_id}"
        old_images = layout.root / f".restore-previous-images-{operation_id}"
        journal: dict[str, object] = {
            "schema": RESTORE_JOURNAL_SCHEMA,
            "operation_id": operation_id,
            "phase": "prepared",
            "old_database": old_database.name,
            "old_images": old_images.name,
            "previous_database_sha256": previous_database_sha256,
            "previous_images_sha256": previous_images_sha256,
            "restored_backup_id": selected.backup_id,
            "safety_backup_id": safety_backup.backup_id,
        }
        journal_path = _restore_journal_path(layout)
        _write_json_atomic(journal_path, journal)

        try:
            new_database, new_images = _journal_new_paths(layout, journal)
            _replace_path(layout.database_path, old_database)
            _replace_path(layout.product_image_storage_dir, old_images)
            journal["phase"] = "current_moved"
            _write_json_atomic(journal_path, journal)

            # Create replacement objects under the formal data root so Windows
            # applies the root's inherited user ACL before the final rename.
            shutil.copyfile(staged_database, new_database)
            new_images.mkdir(parents=True)
            for entry in staged_image_entries:
                archive_path = PurePosixPath(str(entry["path"]))
                relative = Path(*archive_path.parts[2:])
                source_file = staged_images / relative
                destination_file = new_images / relative
                destination_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source_file, destination_file)

            _replace_path(new_database, layout.database_path)
            _replace_path(new_images, layout.product_image_storage_dir)
            journal["phase"] = "replacement_installed"
            _write_json_atomic(journal_path, journal)
            if fault_injector is not None:
                fault_injector("replacement_installed")
            installed_counts = _business_counts(_table_counts(layout.database_path))
            if (
                sha256_file(layout.database_path) != prepared_database_sha256
                or installed_counts != prepared_business_counts
            ):
                raise BackupError("恢复后的数据库校验失败。")
            verified_images = _image_entries(layout.product_image_storage_dir)
            if verified_images != staged_image_entries:
                raise BackupError("恢复后的商品图片校验失败。")
            journal["phase"] = "committed"
            _write_json_atomic(journal_path, journal)
        except Exception as error:
            try:
                _rollback_restore(layout, journal)
            except Exception as rollback_error:
                raise BackupError("恢复失败且自动回滚未完成，需要人工检查数据目录。") from rollback_error
            raise BackupError("恢复失败，当前数据已回滚。") from error

        for previous in (old_database, old_images):
            try:
                _remove_path(previous)
            except OSError:
                pass
        if not old_database.exists() and not old_images.exists():
            journal_path.unlink(missing_ok=True)

    return RestoreResult(
        restored_backup_id=selected.backup_id,
        safety_backup=safety_backup,
        business_counts=prepared_business_counts,
    )
