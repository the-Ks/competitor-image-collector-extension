from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path


FORMAL_DATA_LAYOUT_VERSION = "project-012-formal-data.v1"
INTERNAL_DATA_LAYOUT_VERSION = "project-012-r2-internal-data.v1"
FORMAL_APP_DIRECTORY_NAME = "Shanghaiguanlan"
FORMAL_DATA_DIRECTORY_NAME = "data"
INTERNAL_DATA_DIRECTORY_NAME = "r2-internal-test"


class DataLayoutError(ValueError):
    pass


@dataclass(frozen=True)
class DataLayout:
    mode: str
    root: Path
    database_path: Path
    product_image_storage_dir: Path
    backup_dir: Path
    log_dir: Path
    cache_dir: Path
    layout_version: str

    @classmethod
    def formal(cls, root: Path) -> "DataLayout":
        root = root.expanduser().resolve()
        if root.name != FORMAL_DATA_DIRECTORY_NAME or root.parent.name != FORMAL_APP_DIRECTORY_NAME:
            raise DataLayoutError(
                f"正式数据目录必须是 %LOCALAPPDATA%/{FORMAL_APP_DIRECTORY_NAME}/{FORMAL_DATA_DIRECTORY_NAME}"
            )
        return cls._from_root("formal", root, "012-system.db", FORMAL_DATA_LAYOUT_VERSION)

    @classmethod
    def internal(cls, root: Path) -> "DataLayout":
        root = root.expanduser().resolve()
        if root.name != INTERNAL_DATA_DIRECTORY_NAME:
            raise DataLayoutError(
                f"R2 内部数据目录必须以 {INTERNAL_DATA_DIRECTORY_NAME} 结尾"
            )
        return cls._from_root("internal", root, "guanlan-r2-internal.db", INTERNAL_DATA_LAYOUT_VERSION)

    @classmethod
    def legacy(cls, root: Path) -> "DataLayout":
        root = root.expanduser().resolve()
        return cls._from_root("legacy", root, "012-system.db", "project-012-legacy-data.v1")

    @classmethod
    def _from_root(
        cls, mode: str, root: Path, database_name: str, layout_version: str
    ) -> "DataLayout":
        return cls(
            mode=mode,
            root=root,
            database_path=root / database_name,
            product_image_storage_dir=root / "product-images",
            backup_dir=root / "backups",
            log_dir=root / "logs",
            cache_dir=root / "cache",
            layout_version=layout_version,
        )

    def ensure_runtime_directories(self) -> None:
        self.root.mkdir(parents=True, exist_ok=True)
        self.product_image_storage_dir.mkdir(parents=True, exist_ok=True)
        marker = self.root / "data-layout.json"
        if marker.exists():
            try:
                metadata = json.loads(marker.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError) as error:
                raise DataLayoutError(f"数据目录标记文件不可读：{marker}") from error
            if metadata.get("schema") != "project-012-data-layout.v1" or metadata.get("layout_version") != self.layout_version:
                raise DataLayoutError(f"数据目录版本不匹配：{marker}")
        else:
            try:
                marker.write_text(
                    json.dumps(self.metadata(), ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
            except OSError as error:
                raise DataLayoutError(f"数据目录标记文件不可写：{marker}") from error

    def ensure_support_directories(self) -> None:
        self.ensure_runtime_directories()
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        self.log_dir.mkdir(parents=True, exist_ok=True)
        self.cache_dir.mkdir(parents=True, exist_ok=True)

    def metadata(self) -> dict[str, str]:
        return {
            "schema": "project-012-data-layout.v1",
            "mode": self.mode,
            "layout_version": self.layout_version,
            "database": self.database_path.name,
            "product_images": self.product_image_storage_dir.name,
        }


def formal_data_root(local_data_root: Path) -> Path:
    return (local_data_root / FORMAL_APP_DIRECTORY_NAME / FORMAL_DATA_DIRECTORY_NAME).expanduser().resolve()
