from __future__ import annotations

import os
from pathlib import Path
import socket
import sys
import threading

from alembic import command
from alembic.config import Config
import uvicorn

from app.core.config import Settings
from app.main import create_app


HOST = "127.0.0.1"
PORT = 18012


def resource_root() -> Path:
    frozen_root = getattr(sys, "_MEIPASS", None)
    if frozen_root:
        return Path(frozen_root)
    return Path(__file__).resolve().parents[1]


def sqlite_url(path: Path) -> str:
    return f"sqlite:///{path.resolve().as_posix()}"


def assert_port_available() -> None:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        listener.bind((HOST, PORT))


def migrate(database_url: str) -> None:
    root = resource_root()
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("script_location", str(root / "alembic"))
    config.set_main_option("sqlalchemy.url", database_url)
    os.environ["DATABASE_URL"] = database_url
    command.upgrade(config, "head")


def main() -> int:
    data_dir_value = os.environ.get("GUANLAN_DATA_DIR")
    launch_token = os.environ.get("GUANLAN_DESKTOP_LAUNCH_TOKEN")
    if not data_dir_value or not launch_token:
        raise RuntimeError("Desktop sidecar requires an isolated data directory and launch token.")

    data_dir = Path(data_dir_value).expanduser().resolve()
    image_dir = data_dir / "product-images"
    data_dir.mkdir(parents=True, exist_ok=True)
    image_dir.mkdir(parents=True, exist_ok=True)

    assert_port_available()
    database_url = sqlite_url(data_dir / "guanlan-r2-internal.db")
    migrate(database_url)

    settings = Settings(
        app_name="商海观澜本机服务",
        app_env="desktop-internal",
        app_version="0.2.0",
        database_url=database_url,
        product_image_storage_dir=str(image_dir),
        host=HOST,
        port=PORT,
        local_connector_host=HOST,
        local_connector_port=PORT,
        desktop_launch_token=launch_token,
    )
    server = uvicorn.Server(
        uvicorn.Config(
            create_app(settings),
            host=HOST,
            port=PORT,
            log_level=settings.log_level.lower(),
            access_log=False,
        )
    )

    def stop_when_parent_closes() -> None:
        try:
            sys.stdin.buffer.read(1)
        finally:
            server.should_exit = True

    threading.Thread(target=stop_when_parent_closes, name="parent-lifetime", daemon=True).start()
    server.run()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
