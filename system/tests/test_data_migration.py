from __future__ import annotations

import hashlib
import json
import sqlite3
from pathlib import Path

import pytest

from app.core.data_layout import DataLayout, DataLayoutError, formal_data_root
from app.core.data_migration import DataMigrationError, migrate_legacy_data


def _hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(4096), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def _create_legacy_data(root: Path) -> tuple[Path, dict[str, str]]:
    database = root / "012-system.db"
    image = root / "product-images" / "1" / "main.jpg"
    image.parent.mkdir(parents=True)
    image.write_bytes(b"legacy-image")
    with sqlite3.connect(database) as connection:
        connection.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, title TEXT NOT NULL)")
        connection.execute("CREATE TABLE product_images (id INTEGER PRIMARY KEY, path TEXT NOT NULL)")
        connection.execute("INSERT INTO products (title) VALUES ('Legacy product')")
        connection.execute("INSERT INTO product_images (path) VALUES (?)", (image.relative_to(root).as_posix(),))
        connection.commit()
    return database, {image.relative_to(root).as_posix(): _hash(image)}


def test_formal_layout_is_brand_scoped_and_separates_support_directories(tmp_path):
    root = formal_data_root(tmp_path)
    layout = DataLayout.formal(root)

    assert layout.database_path == root / "012-system.db"
    assert layout.product_image_storage_dir == root / "product-images"
    assert layout.backup_dir == root / "backups"
    assert layout.log_dir == root / "logs"
    assert layout.cache_dir == root / "cache"

    layout.ensure_support_directories()
    marker = json.loads((root / "data-layout.json").read_text(encoding="utf-8"))
    assert marker["layout_version"] == "project-012-formal-data.v1"
    assert (root / "backups").is_dir()
    assert (root / "logs").is_dir()
    assert (root / "cache").is_dir()

    with pytest.raises(DataLayoutError):
        DataLayout.formal(tmp_path / "wrong" / "data")

    (root / "data-layout.json").write_text(
        json.dumps({"schema": "project-012-data-layout.v1", "layout_version": "wrong"}),
        encoding="utf-8",
    )
    with pytest.raises(DataLayoutError, match="数据目录版本不匹配"):
        layout.ensure_runtime_directories()


def test_migration_backups_source_and_preserves_database_and_images(tmp_path):
    source = tmp_path / "legacy"
    destination = tmp_path / "Shanghaiguanlan" / "data"
    backup = tmp_path / "backup"
    source_database, source_images = _create_legacy_data(source)
    source_database_hash = _hash(source_database)

    result = migrate_legacy_data(source, destination, backup)

    assert result.source_database_sha256 == source_database_hash
    assert result.source_table_counts == result.destination_table_counts
    assert result.image_file_count == 1
    assert result.image_total_size == len(b"legacy-image")
    assert _hash(source_database) == source_database_hash
    assert _hash(destination / "012-system.db") != ""
    for relative_path, image_hash in source_images.items():
        assert _hash(destination / relative_path) == image_hash
    assert (backup / "012-system.db").is_file()
    assert (destination / "backups").is_dir()
    assert (destination / "logs").is_dir()
    assert (destination / "cache").is_dir()
    backup_manifest = json.loads((backup / "manifest.json").read_text(encoding="utf-8"))
    assert backup_manifest["database_sha256"] == source_database_hash
    assert json.loads((destination / "data-layout.json").read_text(encoding="utf-8"))["layout_version"] == "project-012-formal-data.v1"


def test_migration_fails_closed_when_destination_exists(tmp_path):
    source = tmp_path / "legacy"
    destination = tmp_path / "Shanghaiguanlan" / "data"
    backup = tmp_path / "backup"
    source_database, _ = _create_legacy_data(source)
    destination.mkdir(parents=True)
    (destination / "keep.txt").write_text("do not overwrite", encoding="utf-8")

    with pytest.raises(DataMigrationError, match="目标数据目录必须不存在"):
        migrate_legacy_data(source, destination, backup)

    assert _hash(source_database)
    assert (destination / "keep.txt").read_text(encoding="utf-8") == "do not overwrite"
    assert not backup.exists()


def test_migration_rejects_nested_backup_and_corrupt_source(tmp_path):
    source = tmp_path / "legacy"
    destination = tmp_path / "Shanghaiguanlan" / "data"
    source.mkdir()
    (source / "012-system.db").write_bytes(b"not sqlite")

    with pytest.raises(DataMigrationError, match="SQLite 完整性检查失败"):
        migrate_legacy_data(source, destination, tmp_path / "backup")
    assert not destination.exists()
    assert not (tmp_path / "backup").exists()

    valid_source = tmp_path / "valid-legacy"
    _create_legacy_data(valid_source)
    with pytest.raises(DataMigrationError, match="源、目标和备份目录必须互不相同"):
        migrate_legacy_data(valid_source, tmp_path / "Shanghaiguanlan" / "data", valid_source / "backup")
