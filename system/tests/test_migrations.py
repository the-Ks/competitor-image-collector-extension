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
    }
