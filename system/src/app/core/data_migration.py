from __future__ import annotations

import hashlib
import json
import shutil
import sqlite3
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

from app.core.data_layout import DataLayout


class DataMigrationError(RuntimeError):
    pass


@dataclass(frozen=True)
class MigrationResult:
    source_root: Path
    destination_root: Path
    backup_root: Path
    source_database_sha256: str
    destination_database_sha256: str
    source_table_counts: dict[str, int]
    destination_table_counts: dict[str, int]
    image_file_count: int
    image_total_size: int

    def as_dict(self) -> dict[str, object]:
        return {
            "schema": "project-012-data-migration.v1",
            "source_root": str(self.source_root),
            "destination_root": str(self.destination_root),
            "backup_root": str(self.backup_root),
            "source_database_sha256": self.source_database_sha256,
            "destination_database_sha256": self.destination_database_sha256,
            "source_table_counts": self.source_table_counts,
            "destination_table_counts": self.destination_table_counts,
            "image_file_count": self.image_file_count,
            "image_total_size": self.image_total_size,
        }


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def _connect_read_only(path: Path) -> sqlite3.Connection:
    if not path.is_file():
        raise DataMigrationError(f"源 SQLite 不存在：{path}")
    try:
        return sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True)
    except sqlite3.DatabaseError as error:
        raise DataMigrationError(f"无法打开源 SQLite：{path}") from error


def _quote_identifier(name: str) -> str:
    return f'"{name.replace(chr(34), chr(34) * 2)}"'


def _table_counts(path: Path) -> dict[str, int]:
    connection = _connect_read_only(path)
    try:
        try:
            integrity = connection.execute("PRAGMA integrity_check").fetchone()
            if integrity != ("ok",):
                raise DataMigrationError(f"SQLite 完整性检查失败：{path}")
            tables = connection.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
            return {
                name: connection.execute(f"SELECT COUNT(*) FROM {_quote_identifier(name)}").fetchone()[0]
                for (name,) in tables
            }
        except sqlite3.DatabaseError as error:
            raise DataMigrationError(f"SQLite 完整性检查失败：{path}") from error
    finally:
        connection.close()


def _copy_sqlite(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    source_connection = _connect_read_only(source)
    destination_connection = sqlite3.connect(destination)
    try:
        try:
            source_connection.backup(destination_connection)
            destination_connection.commit()
        except sqlite3.DatabaseError as error:
            raise DataMigrationError(f"SQLite 备份失败：{source}") from error
    finally:
        source_connection.close()
        destination_connection.close()


def _file_manifest(root: Path) -> list[dict[str, object]]:
    if not root.exists():
        return []
    return [
        {
            "path": path.relative_to(root).as_posix(),
            "size": path.stat().st_size,
            "sha256": sha256_file(path),
        }
        for path in sorted(root.rglob("*"))
        if path.is_file()
    ]


def _copy_images(source: Path, destination: Path) -> list[dict[str, object]]:
    manifest = _file_manifest(source)
    for entry in manifest:
        source_file = source / str(entry["path"])
        destination_file = destination / str(entry["path"])
        destination_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source_file, destination_file)
    return manifest


def _write_json(path: Path, payload: dict[str, object]) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _assert_new_directory(path: Path, label: str) -> None:
    if path.exists():
        raise DataMigrationError(f"{label}必须不存在，避免覆盖已有数据：{path}")
    path.parent.mkdir(parents=True, exist_ok=True)


def _paths_overlap(left: Path, right: Path) -> bool:
    return left == right or left.is_relative_to(right) or right.is_relative_to(left)


def _backup_source(source: DataLayout, backup_root: Path) -> None:
    _assert_new_directory(backup_root, "备份目录")
    backup_root.mkdir(parents=True)
    try:
        _copy_sqlite(source.database_path, backup_root / source.database_path.name)
        image_manifest = _copy_images(source.product_image_storage_dir, backup_root / source.product_image_storage_dir.name)
        if _table_counts(backup_root / source.database_path.name) != _table_counts(source.database_path):
            raise DataMigrationError("迁移前 SQLite 备份表计数不一致")
        if _file_manifest(backup_root / source.product_image_storage_dir.name) != image_manifest:
            raise DataMigrationError("迁移前图片备份清单不一致")
        _write_json(
            backup_root / "manifest.json",
            {
                "schema": "project-012-data-backup.v1",
                "source_root": str(source.root),
                "database_sha256": sha256_file(source.database_path),
                "image_files": image_manifest,
            },
        )
    except Exception as error:
        shutil.rmtree(backup_root, ignore_errors=True)
        if isinstance(error, DataMigrationError):
            raise
        raise DataMigrationError(f"创建迁移前备份失败：{error}") from error


def migrate_legacy_data(
    source_root: Path, destination_root: Path, backup_root: Path
) -> MigrationResult:
    source = DataLayout.legacy(source_root)
    destination = DataLayout.formal(destination_root)
    source_root = source.root
    destination_root = destination.root
    backup_root = backup_root.expanduser().resolve()

    if (
        _paths_overlap(source_root, destination_root)
        or _paths_overlap(source_root, backup_root)
        or _paths_overlap(destination_root, backup_root)
    ):
        raise DataMigrationError("源、目标和备份目录必须互不相同")
    if not source.database_path.is_file():
        raise DataMigrationError(f"源 SQLite 不存在：{source.database_path}")
    _assert_new_directory(destination.root, "目标数据目录")

    source_counts = _table_counts(source.database_path)
    source_database_sha256 = sha256_file(source.database_path)
    _backup_source(source, backup_root)

    with TemporaryDirectory(prefix=f".{destination.root.name}.migration-", dir=destination.root.parent) as staging_parent:
        staging_root = Path(staging_parent) / destination.root.name
        staging = DataLayout._from_root(
            "formal", staging_root, "012-system.db", destination.layout_version
        )
        staging.root.mkdir(parents=True)
        staging.product_image_storage_dir.mkdir(parents=True, exist_ok=True)
        staging.backup_dir.mkdir(parents=True, exist_ok=True)
        staging.log_dir.mkdir(parents=True, exist_ok=True)
        staging.cache_dir.mkdir(parents=True, exist_ok=True)
        _copy_sqlite(source.database_path, staging.database_path)
        image_manifest = _copy_images(source.product_image_storage_dir, staging.product_image_storage_dir)
        destination_counts = _table_counts(staging.database_path)
        if destination_counts != source_counts:
            raise DataMigrationError("迁移后 SQLite 表计数不一致，已清理临时目标目录")

        destination_database_sha256 = sha256_file(staging.database_path)
        _write_json(
            staging.root / "data-layout.json",
            {
                "schema": "project-012-data-layout.v1",
                "layout_version": destination.layout_version,
                "migration": {
                    "schema": "project-012-data-migration.v1",
                    "source_root": str(source.root),
                    "source_database_sha256": source_database_sha256,
                    "destination_database_sha256": destination_database_sha256,
                    "source_table_counts": source_counts,
                    "destination_table_counts": destination_counts,
                    "image_files": image_manifest,
                },
            },
        )

        try:
            staging.root.replace(destination.root)
        except OSError as error:
            raise DataMigrationError(f"无法提交正式数据目录，源数据未修改：{error}") from error

    return MigrationResult(
        source_root=source.root,
        destination_root=destination.root,
        backup_root=backup_root,
        source_database_sha256=source_database_sha256,
        destination_database_sha256=destination_database_sha256,
        source_table_counts=source_counts,
        destination_table_counts=destination_counts,
        image_file_count=len(image_manifest),
        image_total_size=sum(int(entry["size"]) for entry in image_manifest),
    )
