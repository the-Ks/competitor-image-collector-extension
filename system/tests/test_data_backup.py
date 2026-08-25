from __future__ import annotations

from contextlib import closing
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3
import zipfile

import pytest

from app.core import data_backup as data_backup_module
from app.core.data_backup import (
    BACKUP_ARCHIVE_SUFFIX,
    BackupError,
    create_backup,
    export_backup,
    list_backups,
    recover_interrupted_restore,
    restore_backup,
    verify_backup,
)
from app.core.data_layout import DataLayout


def _hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(4096), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def _create_layout(root: Path, *, mode: str = "internal") -> DataLayout:
    layout = DataLayout.internal(root) if mode == "internal" else DataLayout.formal(root)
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
            INSERT INTO products VALUES (1, 'Initial product');
            INSERT INTO product_snapshots VALUES (1, 1), (2, 1);
            INSERT INTO product_images VALUES
                (1, 1, 'product-images/1/main.jpg'),
                (2, 1, 'product-images/1/detail.jpg');
            INSERT INTO product_monitoring_targets VALUES (1, 1);
            INSERT INTO collection_tasks VALUES (1, 1);
            INSERT INTO product_change_events VALUES (1, 1), (2, 1), (3, 1);
            INSERT INTO alembic_version VALUES ('20260818_0009');
            """
        )
        connection.commit()
    image_root = layout.product_image_storage_dir / "1"
    image_root.mkdir(parents=True)
    (image_root / "main.jpg").write_bytes(b"main-image")
    (image_root / "detail.jpg").write_bytes(b"detail-image")
    (layout.log_dir / "sidecar.log").write_text("runtime log", encoding="utf-8")
    (layout.cache_dir / "temporary.bin").write_bytes(b"temporary")
    (layout.root / "browser-extension").mkdir()
    (layout.root / "browser-extension" / "manifest.json").write_text("{}", encoding="utf-8")
    (layout.root / "scratch.tmp").write_text("temporary", encoding="utf-8")
    return layout


def _read_title(layout: DataLayout) -> str:
    with closing(sqlite3.connect(layout.database_path)) as connection:
        return connection.execute("SELECT title FROM products WHERE id = 1").fetchone()[0]


def _mutate_live_data(layout: DataLayout) -> None:
    with closing(sqlite3.connect(layout.database_path)) as connection:
        connection.execute("UPDATE products SET title = 'Current product' WHERE id = 1")
        connection.execute("INSERT INTO product_snapshots VALUES (3, 1)")
        connection.commit()
    (layout.product_image_storage_dir / "1" / "main.jpg").write_bytes(b"current-main")
    (layout.product_image_storage_dir / "1" / "new.jpg").write_bytes(b"current-new")


def _rewrite_archive(source: Path, destination: Path, replacement: tuple[str, bytes]) -> None:
    replacement_path, replacement_content = replacement
    with zipfile.ZipFile(source, "r") as reader, zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED) as writer:
        for info in reader.infolist():
            content = reader.read(info.filename)
            writer.writestr(info, replacement_content if info.filename == replacement_path else content)


def test_backup_contains_only_business_database_and_product_images(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")

    backup = create_backup(
        layout,
        kind="manual",
        created_at=datetime(2026, 8, 22, 4, 30, tzinfo=timezone.utc),
    )

    assert backup.archive_path.parent == layout.backup_dir
    assert backup.archive_path.name.endswith(BACKUP_ARCHIVE_SUFFIX)
    assert backup.kind == "manual"
    assert backup.business_counts == {
        "products": 1,
        "history": 2,
        "images": 2,
        "monitoring_targets": 1,
        "tasks": 1,
        "changes": 3,
    }
    assert backup.image_file_count == 2
    assert backup.integrity_status == "verified"

    with zipfile.ZipFile(backup.archive_path) as archive:
        names = sorted(archive.namelist())
        manifest = json.loads(archive.read("manifest.json"))

    assert names == [
        "data/database.sqlite3",
        "data/product-images/1/detail.jpg",
        "data/product-images/1/main.jpg",
        "manifest.json",
    ]
    assert manifest["schema"] == "shanghaiguanlan-local-backup.v1"
    assert manifest["format_version"] == 1
    assert manifest["source_mode"] == "internal"
    assert "source_root" not in manifest
    assert manifest["database"]["table_counts"]["product_change_events"] == 3
    assert not any("logs/" in name or "cache/" in name or "extension" in name or name.endswith(".tmp") for name in names)
    assert verify_backup(backup.archive_path, expected_mode="internal").backup_id == backup.backup_id
    assert [item.backup_id for item in list_backups(layout)] == [backup.backup_id]


def test_restore_verifies_first_creates_safety_backup_and_preserves_support_files(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    selected = create_backup(layout, kind="manual")
    _mutate_live_data(layout)
    (layout.log_dir / "sidecar.log").write_text("keep current log", encoding="utf-8")
    (layout.cache_dir / "keep.bin").write_bytes(b"keep cache")

    result = restore_backup(layout, selected.archive_path)

    assert result.restored_backup_id == selected.backup_id
    assert result.safety_backup.kind == "pre_restore"
    assert result.safety_backup.archive_path.parent == layout.backup_dir
    assert result.business_counts == selected.business_counts
    assert _read_title(layout) == "Initial product"
    assert (layout.product_image_storage_dir / "1" / "main.jpg").read_bytes() == b"main-image"
    assert not (layout.product_image_storage_dir / "1" / "new.jpg").exists()
    assert (layout.log_dir / "sidecar.log").read_text(encoding="utf-8") == "keep current log"
    assert (layout.cache_dir / "keep.bin").read_bytes() == b"keep cache"
    assert verify_backup(result.safety_backup.archive_path, expected_mode="internal").kind == "pre_restore"


def test_restore_replacement_objects_are_created_under_the_data_root(tmp_path, monkeypatch):
    layout = _create_layout(tmp_path / "r2-internal-test")
    selected = create_backup(layout, kind="manual")
    _mutate_live_data(layout)
    observed: list[tuple[Path, Path]] = []
    original_replace = data_backup_module._replace_path

    def observe_replace(source: Path, destination: Path) -> None:
        if destination in {layout.database_path, layout.product_image_storage_dir}:
            observed.append((source, destination))
        original_replace(source, destination)

    monkeypatch.setattr(data_backup_module, "_replace_path", observe_replace)

    restore_backup(layout, selected.archive_path)

    assert [destination for _, destination in observed] == [
        layout.database_path,
        layout.product_image_storage_dir,
    ]
    assert observed[0][0].parent == layout.root
    assert observed[0][0].name.startswith(".restore-new-database-")
    assert observed[1][0].parent == layout.root
    assert observed[1][0].name.startswith(".restore-new-images-")
    assert not list(layout.root.glob(".restore-new-*"))


def test_corrupt_backup_is_rejected_before_safety_backup_or_live_change(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    original = create_backup(layout, kind="manual")
    corrupt = tmp_path / f"corrupt{BACKUP_ARCHIVE_SUFFIX}"
    _rewrite_archive(
        original.archive_path,
        corrupt,
        ("data/product-images/1/main.jpg", b"tampered-image"),
    )
    live_hash = _hash(layout.database_path)
    backup_count = len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}")))

    with pytest.raises(BackupError, match="校验"):
        restore_backup(layout, corrupt)

    assert _hash(layout.database_path) == live_hash
    assert len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))) == backup_count
    assert _read_title(layout) == "Initial product"


def test_restore_failure_rolls_back_database_and_images(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    selected = create_backup(layout, kind="manual")
    _mutate_live_data(layout)
    live_database_hash = _hash(layout.database_path)
    live_main = (layout.product_image_storage_dir / "1" / "main.jpg").read_bytes()

    def fail_after_install(phase: str) -> None:
        if phase == "replacement_installed":
            raise OSError("injected restore failure")

    with pytest.raises(BackupError, match="已回滚"):
        restore_backup(layout, selected.archive_path, fault_injector=fail_after_install)

    assert _hash(layout.database_path) == live_database_hash
    assert _read_title(layout) == "Current product"
    assert (layout.product_image_storage_dir / "1" / "main.jpg").read_bytes() == live_main
    assert (layout.product_image_storage_dir / "1" / "new.jpg").read_bytes() == b"current-new"
    assert not (layout.cache_dir / "restore-journal.json").exists()


def test_interrupted_restore_removes_new_objects_before_rollback(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    operation_id = "a" * 32
    previous_database_sha256 = _hash(layout.database_path)
    previous_images_sha256 = data_backup_module._image_tree_sha256(
        data_backup_module._image_entries(layout.product_image_storage_dir)
    )
    old_database = layout.root / f".restore-previous-database-{operation_id}"
    old_images = layout.root / f".restore-previous-images-{operation_id}"
    new_database = layout.root / f".restore-new-database-{operation_id}"
    new_images = layout.root / f".restore-new-images-{operation_id}"

    layout.database_path.replace(old_database)
    layout.product_image_storage_dir.replace(old_images)
    new_database.write_bytes(b"partial database")
    (new_images / "1").mkdir(parents=True)
    (new_images / "1" / "partial.jpg").write_bytes(b"partial image")
    (layout.cache_dir / "restore-journal.json").write_text(
        json.dumps(
            {
                "schema": "shanghaiguanlan-restore-journal.v1",
                "operation_id": operation_id,
                "phase": "current_moved",
                "old_database": old_database.name,
                "old_images": old_images.name,
                "previous_database_sha256": previous_database_sha256,
                "previous_images_sha256": previous_images_sha256,
            }
        ),
        encoding="utf-8",
    )

    assert recover_interrupted_restore(layout)
    assert _hash(layout.database_path) == previous_database_sha256
    assert (layout.product_image_storage_dir / "1" / "main.jpg").read_bytes() == b"main-image"
    assert not new_database.exists()
    assert not new_images.exists()
    assert not (layout.cache_dir / "restore-journal.json").exists()


def test_restore_prepares_schema_before_swap_and_rejects_preparation_failure(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    selected = create_backup(layout, kind="manual")
    _mutate_live_data(layout)

    def prepare(database_path: Path) -> None:
        with closing(sqlite3.connect(database_path)) as connection:
            connection.execute("CREATE TABLE restored_schema_marker (version TEXT NOT NULL)")
            connection.execute("INSERT INTO restored_schema_marker VALUES ('current')")
            connection.commit()

    result = restore_backup(layout, selected.archive_path, database_preparer=prepare)

    assert result.business_counts == selected.business_counts
    with closing(sqlite3.connect(layout.database_path)) as connection:
        assert connection.execute("SELECT version FROM restored_schema_marker").fetchone() == ("current",)

    current_hash = _hash(layout.database_path)
    backup_count = len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}")))

    def fail_preparation(_database_path: Path) -> None:
        raise RuntimeError("unsupported schema")

    with pytest.raises(BackupError, match="无法升级"):
        restore_backup(layout, selected.archive_path, database_preparer=fail_preparation)

    assert _hash(layout.database_path) == current_hash
    assert len(list(layout.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))) == backup_count


def test_interrupted_restore_journal_rejects_paths_outside_the_data_root(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    outside = tmp_path / "outside-data"
    outside.write_text("must remain", encoding="utf-8")
    journal = {
        "schema": "shanghaiguanlan-restore-journal.v1",
        "operation_id": "a" * 32,
        "phase": "prepared",
        "old_database": ".restore-previous-database-../../outside-data",
        "old_images": f".restore-previous-images-{'a' * 32}",
        "previous_database_sha256": "A" * 64,
        "previous_images_sha256": "B" * 64,
    }
    (layout.cache_dir / "restore-journal.json").write_text(json.dumps(journal), encoding="utf-8")

    with pytest.raises(BackupError, match="路径"):
        recover_interrupted_restore(layout)

    assert outside.read_text(encoding="utf-8") == "must remain"


def test_export_is_verified_and_restore_rejects_a_different_data_mode(tmp_path):
    internal = _create_layout(tmp_path / "internal" / "r2-internal-test")
    backup = create_backup(internal, kind="manual")
    exported = export_backup(internal, backup.backup_id, tmp_path / "external" / "customer-copy")

    assert exported.destination.name.endswith(BACKUP_ARCHIVE_SUFFIX)
    assert exported.destination.is_file()
    assert exported.sha256 == _hash(exported.destination)
    assert verify_backup(exported.destination, expected_mode="internal").backup_id == backup.backup_id

    formal = _create_layout(tmp_path / "formal" / "Shanghaiguanlan" / "data", mode="formal")
    with pytest.raises(BackupError, match="数据模式"):
        restore_backup(formal, exported.destination)
    assert _read_title(formal) == "Initial product"
    assert not list(formal.backup_dir.glob(f"*{BACKUP_ARCHIVE_SUFFIX}"))


def test_restore_rejects_a_different_data_layout_version(tmp_path):
    layout = _create_layout(tmp_path / "r2-internal-test")
    original = create_backup(layout, kind="manual")
    incompatible = tmp_path / f"incompatible{BACKUP_ARCHIVE_SUFFIX}"
    with zipfile.ZipFile(original.archive_path, "r") as archive:
        manifest = json.loads(archive.read("manifest.json"))
    manifest["layout_version"] = "project-012-future-data.v2"
    _rewrite_archive(
        original.archive_path,
        incompatible,
        ("manifest.json", json.dumps(manifest, ensure_ascii=False).encode("utf-8")),
    )

    with pytest.raises(BackupError, match="目录版本"):
        verify_backup(
            incompatible,
            expected_mode=layout.mode,
            expected_layout_version=layout.layout_version,
        )
