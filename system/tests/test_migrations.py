import sqlite3
from pathlib import Path

from alembic import command
from alembic.config import Config


def test_alembic_can_upgrade_empty_database_to_head(monkeypatch, tmp_path):
    root = Path(__file__).resolve().parents[1]
    database_path = tmp_path / "m0-alembic.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{database_path}")

    config = Config(str(root / "alembic.ini"))
    config.set_main_option("script_location", str(root / "alembic"))
    command.upgrade(config, "head")

    assert database_path.exists()
    with sqlite3.connect(database_path) as connection:
        tables = {
            row[0]
            for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }

    assert tables == {
        "alembic_version",
        "products",
        "product_snapshots",
        "product_images",
        "product_monitoring_targets",
        "product_change_events",
        "collection_tasks",
    }

    with sqlite3.connect(database_path) as connection:
        snapshot_columns = {
            row[1]: row
            for row in connection.execute("PRAGMA table_info(product_snapshots)")
        }

    assert snapshot_columns["comparison_context_contract_version"][3] == 1
    assert snapshot_columns["context_status"][3] == 1
    assert snapshot_columns["selected_options"][3] == 1
    assert "context_signature" in snapshot_columns
    assert "last_received_at" in snapshot_columns
    assert "semantic_sha256" in snapshot_columns

    with sqlite3.connect(database_path) as connection:
        product_columns = {
            row[1]: row
            for row in connection.execute("PRAGMA table_info(products)")
        }
    assert "last_successful_page_url" in product_columns

    with sqlite3.connect(database_path) as connection:
        task_columns = {
            row[1]: row
            for row in connection.execute("PRAGMA table_info(collection_tasks)")
        }
    assert task_columns["target_url"][2] == "TEXT"
    assert task_columns["collection_scope"][2] == "TEXT"
    assert "lease_token" in task_columns
    assert "lease_expires_at" in task_columns
    assert "dedupe_key" in task_columns
    assert "result_snapshot_id" in task_columns
    assert "target_external_product_id" in task_columns
    assert task_columns["product_id"][3] == 0


def test_context_migration_preserves_existing_products_snapshots_and_images(monkeypatch, tmp_path):
    root = Path(__file__).resolve().parents[1]
    database_path = tmp_path / "m6-ar-existing-data.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{database_path}")

    config = Config(str(root / "alembic.ini"))
    config.set_main_option("script_location", str(root / "alembic"))
    command.upgrade(config, "20260817_0004")

    with sqlite3.connect(database_path) as connection:
        connection.execute(
            """
            INSERT INTO products (id, platform, external_product_id, canonical_url, first_seen_at, last_seen_at)
            VALUES (1, 'TAOBAO', '12345678901', 'https://item.taobao.com/item.htm?id=12345678901', '2026-08-17 00:00:00+00:00', '2026-08-17 00:00:00+00:00')
            """
        )
        connection.execute(
            """
            INSERT INTO product_snapshots (
                id, product_id, schema_version, selector_contract_version, source_captured_at, server_received_at,
                payload_sha256, canonical_payload, title, store, current_price_text, original_price_text,
                sales_text, inventory_text, promotion_texts, parameters, review_state, review_summary_text, visible_comments
            ) VALUES (
                1, 1, 'taobao-visible-product.v1', 'taobao-selector-contract.v1', '2026-08-17 00:00:00+00:00', '2026-08-17 00:00:00+00:00',
                'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '{}', 'ANON_TITLE', NULL, '¥99.00', NULL,
                '已售 1', NULL, '[]', '[]', 'PRESENT_EMPTY', NULL, '[]'
            )
            """
        )
        connection.execute(
            """
            INSERT INTO product_images (
                id, product_id, category, sort_order, source_url, sha256, mime_type, file_size,
                width, height, storage_path, first_snapshot_id, created_at, updated_at
            ) VALUES (
                1, 1, 'main', 1, NULL, 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
                'image/png', 10, 1, 1, 'products/1/main.png', 1, '2026-08-17 00:00:00+00:00', '2026-08-17 00:00:00+00:00'
            )
            """
        )
        connection.commit()

    command.upgrade(config, "head")

    with sqlite3.connect(database_path) as connection:
        product_count = connection.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        snapshot_count = connection.execute("SELECT COUNT(*) FROM product_snapshots").fetchone()[0]
        image_count = connection.execute("SELECT COUNT(*) FROM product_images").fetchone()[0]
        task_count = connection.execute("SELECT COUNT(*) FROM collection_tasks").fetchone()[0]
        context_row = connection.execute(
            """
            SELECT comparison_context_contract_version, context_status, selected_options, context_signature,
                   last_received_at, semantic_sha256
            FROM product_snapshots WHERE id = 1
            """
        ).fetchone()
        source_url = connection.execute(
            "SELECT last_successful_page_url FROM products WHERE id = 1"
        ).fetchone()[0]

    assert (product_count, snapshot_count, image_count, task_count) == (1, 1, 1, 0)
    assert context_row[:4] == ("taobao-snapshot-context.v1", "UNKNOWN", "[]", None)
    assert source_url is None
    assert str(context_row[4]).startswith("2026-08-17 00:00:00")
    assert isinstance(context_row[5], str) and len(context_row[5]) == 64
