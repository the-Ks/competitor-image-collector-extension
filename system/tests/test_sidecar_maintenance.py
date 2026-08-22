from __future__ import annotations

from contextlib import closing
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys

from app.core.data_backup import BACKUP_ARCHIVE_SUFFIX
from app.core.data_layout import DataLayout


SYSTEM_ROOT = Path(__file__).resolve().parents[1]
SIDECAR_ENTRY = SYSTEM_ROOT / "desktop" / "sidecar_main.py"


def _create_layout(root: Path, *, mode: str = "internal") -> DataLayout:
    layout = DataLayout.internal(root) if mode == "internal" else DataLayout.formal(root)
    layout.ensure_support_directories()
    with closing(sqlite3.connect(layout.database_path)) as connection:
        connection.executescript(
            """
            CREATE TABLE products (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
            CREATE TABLE product_snapshots (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE product_images (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE product_monitoring_targets (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE collection_tasks (id INTEGER PRIMARY KEY, product_id INTEGER);
            CREATE TABLE product_change_events (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE alembic_version (version_num TEXT NOT NULL);
            INSERT INTO products VALUES (1, 'Before maintenance');
            INSERT INTO product_snapshots VALUES (1, 1);
            INSERT INTO alembic_version VALUES ('20260818_0009');
            """
        )
        connection.commit()
    (layout.product_image_storage_dir / "1").mkdir(parents=True)
    (layout.product_image_storage_dir / "1" / "main.jpg").write_bytes(b"sidecar-image")
    return layout


def _run(layout: DataLayout, *arguments: str) -> tuple[subprocess.CompletedProcess[str], dict[str, object]]:
    environment = os.environ.copy()
    environment.update(
        {
            "GUANLAN_DATA_DIR": str(layout.root),
            "GUANLAN_DATA_MODE": layout.mode,
            "PYTHONUTF8": "1",
            "PYTHONPATH": str(SYSTEM_ROOT / "src"),
        }
    )
    environment.pop("GUANLAN_DESKTOP_LAUNCH_TOKEN", None)
    completed = subprocess.run(
        [sys.executable, str(SIDECAR_ENTRY), *arguments],
        cwd=SYSTEM_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=30,
        check=False,
    )
    lines = [line for line in completed.stdout.splitlines() if line.strip()]
    assert lines, completed.stderr
    return completed, json.loads(lines[-1])


def _read_title(layout: DataLayout) -> str:
    with closing(sqlite3.connect(layout.database_path)) as connection:
        return connection.execute("SELECT title FROM products WHERE id = 1").fetchone()[0]


def test_sidecar_maintenance_create_list_export_and_restore_without_launch_token(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")

    created_process, created = _run(layout, "backup-create", "--kind", "manual")
    assert created_process.returncode == 0
    assert created["ok"] is True
    backup_id = created["data"]["backup_id"]

    listed_process, listed = _run(layout, "backup-list")
    assert listed_process.returncode == 0
    assert listed["data"]["backups"][0]["backup_id"] == backup_id
    assert listed["data"]["backups"][0]["business_counts"]["products"] == 1

    exported_process, exported = _run(
        layout,
        "backup-export",
        "--backup-id",
        backup_id,
        "--destination",
        str(tmp_path / "external" / "portable-copy"),
    )
    assert exported_process.returncode == 0
    exported_path = Path(exported["data"]["technical_details"]["destination"])
    assert exported_path.name.endswith(BACKUP_ARCHIVE_SUFFIX)
    assert exported_path.is_file()

    with closing(sqlite3.connect(layout.database_path)) as connection:
        connection.execute("UPDATE products SET title = 'After maintenance'")
        connection.commit()
    restored_process, restored = _run(layout, "backup-restore", "--backup-id", backup_id)

    assert restored_process.returncode == 0
    assert restored["ok"] is True
    assert restored["data"]["restored_backup_id"] == backup_id
    assert restored["data"]["safety_backup"]["kind"] == "pre_restore"
    assert _read_title(layout) == "Before maintenance"


def test_sidecar_refuses_mutating_maintenance_while_port_is_owned(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
        listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
    listener.bind(("127.0.0.1", 18012))
    listener.listen(1)
    try:
        process, result = _run(layout, "backup-create", "--kind", "manual")
    finally:
        listener.close()

    assert process.returncode == 2
    assert result["ok"] is False
    assert result["error"]["code"] == "BACKUP_OPERATION_FAILED"
    assert "仍在运行" in result["error"]["message"]
    assert not list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))


def test_sidecar_release_prepare_is_atomic_and_idempotent_for_formal_data(tmp_path):
    layout = _create_layout(tmp_path / "Shanghaiguanlan" / "data", mode="formal")

    prepared_process, prepared = _run(layout, "release-prepare", "--version", "0.1.0-rc.1")

    assert prepared_process.returncode == 0
    assert prepared["ok"] is True
    assert prepared["data"]["status"] == "upgraded"
    assert prepared["data"]["automatic_backup"]["kind"] == "automatic"
    assert prepared["data"]["safety_backup"]["kind"] == "pre_restore"
    assert len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))) == 2

    current_process, current = _run(layout, "release-prepare", "--version", "0.1.0-rc.1")

    assert current_process.returncode == 0
    assert current["data"] == {
        "status": "current",
        "app_version": "0.1.0-rc.1",
        "automatic_backup": None,
        "safety_backup": None,
    }
    assert len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))) == 2
