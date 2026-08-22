from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import socket
import sys
import threading

from alembic import command
from alembic.config import Config
import uvicorn

from app.core.config import Settings
from app.core.data_backup import (
    BackupError,
    create_backup,
    export_backup,
    find_local_backup,
    list_backups,
    recover_interrupted_restore,
    restore_backup,
    verify_backup,
)
from app.core.data_layout import DataLayout, DataLayoutError
from app.core.release_upgrade import mark_release_ready, prepare_release_upgrade
from app.core.release_version import current_app_version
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


def load_data_layout() -> DataLayout:
    data_dir_value = os.environ.get("GUANLAN_DATA_DIR")
    if not data_dir_value:
        raise RuntimeError("Desktop sidecar requires an isolated data directory.")

    data_dir = Path(data_dir_value).expanduser().resolve()
    data_mode = os.environ.get("GUANLAN_DATA_MODE", "internal")
    try:
        if data_mode == "internal":
            layout = DataLayout.internal(data_dir)
        elif data_mode == "formal":
            layout = DataLayout.formal(data_dir)
        else:
            raise DataLayoutError(f"未知桌面数据模式：{data_mode}")
    except DataLayoutError as error:
        raise RuntimeError(str(error)) from error
    if data_mode == "formal":
        marker = layout.root / "data-layout.json"
        if not marker.is_file():
            raise RuntimeError("正式数据目录尚未确认，不能直接启动正式数据模式。")
    return layout


def _maintenance_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(add_help=False)
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("backup-list", add_help=False)
    create = subparsers.add_parser("backup-create", add_help=False)
    create.add_argument("--kind", choices=("manual", "automatic", "pre_restore"), default="manual")
    verify = subparsers.add_parser("backup-verify", add_help=False)
    verify.add_argument("--path", required=True)
    export = subparsers.add_parser("backup-export", add_help=False)
    export.add_argument("--backup-id", required=True)
    export.add_argument("--destination", required=True)
    restore = subparsers.add_parser("backup-restore", add_help=False)
    source = restore.add_mutually_exclusive_group(required=True)
    source.add_argument("--backup-id")
    source.add_argument("--path")
    release = subparsers.add_parser("release-prepare", add_help=False)
    release.add_argument("--version", required=True)
    return parser


def _maintenance_success(data: object) -> int:
    print(json.dumps({"ok": True, "data": data}, ensure_ascii=False))
    return 0


def _maintenance_failure(message: str, technical_detail: str | None = None) -> int:
    print(
        json.dumps(
            {
                "ok": False,
                "error": {
                    "code": "BACKUP_OPERATION_FAILED",
                    "message": message,
                    "technical_detail": technical_detail,
                },
            },
            ensure_ascii=False,
        )
    )
    return 2


def run_maintenance(arguments: list[str]) -> int:
    try:
        options = _maintenance_parser().parse_args(arguments)
        layout = load_data_layout()
        if options.command == "backup-list":
            return _maintenance_success(
                {
                    "backups": [record.as_dict() for record in list_backups(layout)],
                    "technical_details": {
                        "backup_directory": str(layout.backup_dir),
                        "data_mode": layout.mode,
                    },
                }
            )
        if options.command == "backup-verify":
            record = verify_backup(
                Path(options.path),
                expected_mode=layout.mode,
                expected_layout_version=layout.layout_version,
            )
            return _maintenance_success(record.as_dict())
        if options.command == "backup-export":
            result = export_backup(layout, options.backup_id, Path(options.destination))
            return _maintenance_success(result.as_dict())

        try:
            assert_port_available()
        except OSError as error:
            return _maintenance_failure(
                "本机服务仍在运行，数据维护未开始。",
                str(error),
            )
        recover_interrupted_restore(layout)
        if options.command == "backup-create":
            return _maintenance_success(create_backup(layout, kind=options.kind).as_dict())
        if options.command == "backup-restore":
            source = (
                find_local_backup(layout, options.backup_id).archive_path
                if options.backup_id
                else Path(options.path)
            )
            return _maintenance_success(
                restore_backup(
                    layout,
                    source,
                    database_preparer=lambda database_path: migrate(sqlite_url(database_path)),
                ).as_dict()
            )
        if options.command == "release-prepare":
            return _maintenance_success(
                prepare_release_upgrade(
                    layout,
                    options.version,
                    database_preparer=lambda database_path: migrate(sqlite_url(database_path)),
                ).as_dict()
            )
        return _maintenance_failure("不支持的数据维护操作。")
    except (BackupError, DataLayoutError, RuntimeError) as error:
        return _maintenance_failure(str(error))
    except SystemExit:
        return _maintenance_failure("数据维护命令参数无效。")
    except Exception as error:
        return _maintenance_failure("数据维护失败，当前数据未修改。", str(error))


def run_server() -> int:
    launch_token = os.environ.get("GUANLAN_DESKTOP_LAUNCH_TOKEN")
    if not launch_token:
        raise RuntimeError("Desktop sidecar requires a launch token in server mode.")
    layout = load_data_layout()
    data_mode = layout.mode
    if data_mode == "formal":
        layout.ensure_support_directories()
    else:
        layout.ensure_runtime_directories()
    recover_interrupted_restore(layout)

    assert_port_available()
    database_url = sqlite_url(layout.database_path)
    migrate(database_url)
    app_version = current_app_version()
    if data_mode == "formal":
        mark_release_ready(layout, app_version)

    settings = Settings(
        app_name="商海观澜本机服务",
        app_env=f"desktop-{data_mode}",
        app_version=app_version,
        database_url=database_url,
        product_image_storage_dir=str(layout.product_image_storage_dir),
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


def main() -> int:
    arguments = sys.argv[1:]
    if arguments and (arguments[0].startswith("backup-") or arguments[0] == "release-prepare"):
        return run_maintenance(arguments)
    return run_server()


if __name__ == "__main__":
    raise SystemExit(main())
