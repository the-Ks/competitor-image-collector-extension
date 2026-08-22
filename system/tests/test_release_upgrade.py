from __future__ import annotations

from contextlib import closing
import hashlib
import json
from pathlib import Path
import sqlite3

import pytest

from app.core.data_backup import BACKUP_ARCHIVE_SUFFIX, BackupError, list_backups
from app.core.data_layout import DataLayout
from app.core.release_upgrade import mark_release_ready, prepare_release_upgrade, read_release_marker


def _hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(4096), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _formal_layout(tmp_path: Path) -> DataLayout:
    layout = DataLayout.formal(tmp_path / "Shanghaiguanlan" / "data")
    layout.ensure_support_directories()
    with closing(sqlite3.connect(layout.database_path)) as connection:
        connection.executescript(
            """
            CREATE TABLE products (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
            CREATE TABLE product_snapshots (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE product_images (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, path TEXT NOT NULL);
            CREATE TABLE product_monitoring_targets (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE collection_tasks (id INTEGER PRIMARY KEY, product_id INTEGER);
            CREATE TABLE product_change_events (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL);
            CREATE TABLE alembic_version (version_num TEXT NOT NULL);
            INSERT INTO products VALUES (1, 'Customer product');
            INSERT INTO product_snapshots VALUES (1, 1), (2, 1);
            INSERT INTO product_images VALUES (1, 1, 'product-images/1/main.jpg');
            INSERT INTO product_monitoring_targets VALUES (1, 1);
            INSERT INTO collection_tasks VALUES (1, 1);
            INSERT INTO product_change_events VALUES (1, 1);
            INSERT INTO alembic_version VALUES ('20260818_0009');
            """
        )
        connection.commit()
    image = layout.product_image_storage_dir / "1" / "main.jpg"
    image.parent.mkdir(parents=True)
    image.write_bytes(b"customer-image")
    return layout


def test_release_change_creates_recoverable_backup_and_atomically_prepares_database(tmp_path):
    layout = _formal_layout(tmp_path)

    def prepare(database_path: Path) -> None:
        with closing(sqlite3.connect(database_path)) as connection:
            connection.execute("CREATE TABLE release_schema_marker (version TEXT NOT NULL)")
            connection.execute("INSERT INTO release_schema_marker VALUES ('0.1.0-rc.1')")
            connection.commit()

    result = prepare_release_upgrade(layout, "0.1.0-rc.1", database_preparer=prepare)

    assert result.status == "upgraded"
    assert result.automatic_backup.kind == "automatic"
    assert result.automatic_backup.archive_path.parent == layout.backup_dir
    assert result.safety_backup.kind == "pre_restore"
    assert len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))) == 2
    assert (layout.product_image_storage_dir / "1" / "main.jpg").read_bytes() == b"customer-image"
    with closing(sqlite3.connect(layout.database_path)) as connection:
        assert connection.execute("SELECT title FROM products").fetchone() == ("Customer product",)
        assert connection.execute("SELECT version FROM release_schema_marker").fetchone() == ("0.1.0-rc.1",)
    marker = read_release_marker(layout)
    assert marker is not None
    assert marker["app_version"] == "0.1.0-rc.1"
    assert marker["automatic_backup_id"] == result.automatic_backup.backup_id

    unchanged = prepare_release_upgrade(layout, "0.1.0-rc.1", database_preparer=prepare)

    assert unchanged.status == "current"
    assert unchanged.automatic_backup is None
    assert unchanged.safety_backup is None
    assert len(list_backups(layout)) == 2


def test_failed_release_preparation_keeps_customer_data_and_does_not_advance_marker(tmp_path):
    layout = _formal_layout(tmp_path)
    mark_release_ready(layout, "0.1.0-rc.0")
    database_hash = _hash(layout.database_path)
    image_hash = _hash(layout.product_image_storage_dir / "1" / "main.jpg")

    def fail_preparation(_database_path: Path) -> None:
        raise RuntimeError("injected migration failure")

    with pytest.raises(BackupError, match="无法升级"):
        prepare_release_upgrade(layout, "0.1.0-rc.1", database_preparer=fail_preparation)

    assert _hash(layout.database_path) == database_hash
    assert _hash(layout.product_image_storage_dir / "1" / "main.jpg") == image_hash
    marker = read_release_marker(layout)
    assert marker is not None
    assert marker["app_version"] == "0.1.0-rc.0"
    backups = list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))
    assert len(backups) == 1
    manifest = json.loads(__import__("zipfile").ZipFile(backups[0]).read("manifest.json"))
    assert manifest["kind"] == "automatic"
