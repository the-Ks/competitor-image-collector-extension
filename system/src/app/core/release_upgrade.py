from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sqlite3
from typing import Callable
import uuid

from app.core.data_backup import (
    BackupError,
    BackupRecord,
    create_backup,
    recover_interrupted_restore,
    restore_backup,
)
from app.core.data_layout import DataLayout
from app.core.release_version import validate_app_version


RELEASE_MARKER_SCHEMA = "shanghaiguanlan-app-release.v1"
RELEASE_MARKER_FILE_NAME = "app-release.json"


@dataclass(frozen=True)
class ReleaseUpgradeResult:
    status: str
    app_version: str
    automatic_backup: BackupRecord | None
    safety_backup: BackupRecord | None

    def as_dict(self) -> dict[str, object]:
        return {
            "status": self.status,
            "app_version": self.app_version,
            "automatic_backup": self.automatic_backup.as_dict() if self.automatic_backup else None,
            "safety_backup": self.safety_backup.as_dict() if self.safety_backup else None,
        }


def _marker_path(layout: DataLayout) -> Path:
    return layout.root / RELEASE_MARKER_FILE_NAME


def read_release_marker(layout: DataLayout) -> dict[str, object] | None:
    path = _marker_path(layout)
    if not path.is_file():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return None
    if not isinstance(payload, dict) or payload.get("schema") != RELEASE_MARKER_SCHEMA:
        return None
    app_version = payload.get("app_version")
    if not isinstance(app_version, str):
        return None
    try:
        validate_app_version(app_version)
    except ValueError:
        return None
    return payload


def _alembic_revision(database_path: Path) -> str | None:
    try:
        with sqlite3.connect(database_path) as connection:
            row = connection.execute("SELECT version_num FROM alembic_version LIMIT 1").fetchone()
    except sqlite3.DatabaseError as error:
        raise BackupError("升级后的数据库版本无法验证。") from error
    return str(row[0]) if row and row[0] is not None else None


def _write_release_marker(layout: DataLayout, payload: dict[str, object]) -> None:
    layout.ensure_support_directories()
    destination = _marker_path(layout)
    pending = layout.root / f".{RELEASE_MARKER_FILE_NAME}.pending-{uuid.uuid4().hex}"
    previous = layout.root / f".{RELEASE_MARKER_FILE_NAME}.previous"
    try:
        pending.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if destination.is_file():
            if previous.exists():
                previous.unlink()
            os.replace(destination, previous)
        os.replace(pending, destination)
        previous.unlink(missing_ok=True)
    except OSError as error:
        pending.unlink(missing_ok=True)
        if not destination.exists() and previous.is_file():
            os.replace(previous, destination)
        raise BackupError("升级数据已准备，但版本标记写入失败；重新启动后会再次安全检查。") from error


def mark_release_ready(layout: DataLayout, app_version: str) -> None:
    version = validate_app_version(app_version)
    marker = read_release_marker(layout)
    if marker and marker.get("app_version") == version:
        return
    _write_release_marker(
        layout,
        {
            "schema": RELEASE_MARKER_SCHEMA,
            "app_version": version,
            "prepared_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "automatic_backup_id": None,
            "safety_backup_id": None,
            "alembic_revision": _alembic_revision(layout.database_path),
        },
    )


def prepare_release_upgrade(
    layout: DataLayout,
    app_version: str,
    *,
    database_preparer: Callable[[Path], None],
) -> ReleaseUpgradeResult:
    version = validate_app_version(app_version)
    if layout.mode != "formal":
        return ReleaseUpgradeResult("not_formal", version, None, None)
    if not layout.database_path.is_file():
        return ReleaseUpgradeResult("new_workspace", version, None, None)

    recover_interrupted_restore(layout)
    previous_marker = read_release_marker(layout)
    if previous_marker and previous_marker.get("app_version") == version:
        return ReleaseUpgradeResult("current", version, None, None)

    automatic_backup = create_backup(layout, kind="automatic")
    restored = restore_backup(
        layout,
        automatic_backup.archive_path,
        database_preparer=database_preparer,
    )
    _write_release_marker(
        layout,
        {
            "schema": RELEASE_MARKER_SCHEMA,
            "app_version": version,
            "previous_app_version": previous_marker.get("app_version") if previous_marker else None,
            "prepared_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "automatic_backup_id": automatic_backup.backup_id,
            "safety_backup_id": restored.safety_backup.backup_id,
            "alembic_revision": _alembic_revision(layout.database_path),
        },
    )
    return ReleaseUpgradeResult("upgraded", version, automatic_backup, restored.safety_backup)
