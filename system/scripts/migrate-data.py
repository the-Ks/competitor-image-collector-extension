from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys


SYSTEM_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SYSTEM_ROOT / "src"))

from app.core.data_migration import DataMigrationError, migrate_legacy_data  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="将旧 system/data 迁移到商海观澜正式本机数据目录")
    parser.add_argument("--source", required=True, type=Path, help="旧数据目录，例如 D:/work/012/system/data")
    parser.add_argument("--destination", required=True, type=Path, help="正式数据目录，必须是 .../Shanghaiguanlan/data")
    parser.add_argument("--backup", required=True, type=Path, help="迁移前备份目录，必须不存在")
    args = parser.parse_args()

    try:
        result = migrate_legacy_data(args.source, args.destination, args.backup)
    except (DataMigrationError, OSError, ValueError) as error:
        parser.error(str(error))

    print(json.dumps(result.as_dict(), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
