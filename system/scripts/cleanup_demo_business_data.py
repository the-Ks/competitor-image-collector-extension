from __future__ import annotations

import argparse
import json
import shutil
import sqlite3
import sys
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from app.core.config import Settings  # noqa: E402

PRESERVED_TAOBAO_PRODUCT_ID = "1055488863462"
EXPLICIT_DEMO_PRODUCT_IDS = {"12345678901", "1000123"}
DEMO_MARKERS = ("ANON_LOCAL_RECEIVER_SAMPLE", "ANON_TITLE_ALPHA", "demo-", "fixture")


@dataclass(frozen=True)
class CandidateRecord:
    table: str
    id: int
    external_id: str | None
    reason: str

    def to_dict(self) -> dict[str, object]:
        return {
            "table": self.table,
            "id": self.id,
            "external_id": self.external_id,
            "reason": self.reason,
        }


@dataclass(frozen=True)
class ImageDirectoryTarget:
    external_id: str
    path: Path
    reason: str

    def to_dict(self) -> dict[str, object]:
        return {
            "external_id": self.external_id,
            "path": str(self.path),
            "reason": self.reason,
        }


def sqlite_database_path(database_url: str) -> Path:
    url = make_url(database_url)
    if not url.drivername.startswith("sqlite") or not url.database or url.database == ":memory:":
        raise SystemExit("cleanup_demo_business_data only supports a file-based SQLite DATABASE_URL")
    return Path(url.database).expanduser().resolve()


def table_exists(connection: sqlite3.Connection, table: str) -> bool:
    row = connection.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table,),
    ).fetchone()
    return row is not None


def marker_reason(*values: str | None) -> str | None:
    text = "\n".join(value for value in values if value)
    lower = text.lower()
    if "ANON_LOCAL_RECEIVER_SAMPLE" in text:
        return "ANON_LOCAL_RECEIVER_SAMPLE marker"
    for marker in DEMO_MARKERS:
        if marker.lower() in lower:
            return f"{marker} marker"
    return None


def discover_demo_products(connection: sqlite3.Connection) -> list[CandidateRecord]:
    if not table_exists(connection, "products"):
        return []

    rows = connection.execute(
        """
        SELECT
            p.id,
            p.external_product_id,
            p.canonical_url,
            GROUP_CONCAT(COALESCE(s.title, '') || ' ' || COALESCE(s.store, '') || ' ' || COALESCE(s.canonical_payload, ''), char(10)) AS snapshot_text
        FROM products p
        LEFT JOIN product_snapshots s ON s.product_id = p.id
        GROUP BY p.id, p.external_product_id, p.canonical_url
        ORDER BY p.id
        """
    ).fetchall()

    candidates: list[CandidateRecord] = []
    for product_id, external_id, canonical_url, snapshot_text in rows:
        if external_id == PRESERVED_TAOBAO_PRODUCT_ID:
            continue
        reason = None
        if external_id in EXPLICIT_DEMO_PRODUCT_IDS:
            reason = "explicit anonymous demo product id"
        elif str(external_id).startswith("demo-"):
            reason = "demo-* external product id"
        else:
            reason = marker_reason(str(external_id), canonical_url, snapshot_text)
        if reason:
            candidates.append(CandidateRecord("products", int(product_id), str(external_id), reason))
    return candidates


def expand_related_records(connection: sqlite3.Connection, products: list[CandidateRecord]) -> list[CandidateRecord]:
    product_ids = [record.id for record in products]
    records: list[CandidateRecord] = []
    if not product_ids:
        return records
    placeholders = ",".join("?" for _ in product_ids)

    product_external = {record.id: record.external_id for record in products}
    if table_exists(connection, "product_images"):
        for image_id, product_id, sha256 in connection.execute(
            f"SELECT id, product_id, sha256 FROM product_images WHERE product_id IN ({placeholders}) ORDER BY id",
            product_ids,
        ).fetchall():
            records.append(
                CandidateRecord(
                    "product_images",
                    int(image_id),
                    product_external.get(int(product_id)),
                    f"belongs to demo product {product_id}; sha256={sha256}",
                )
            )

    if table_exists(connection, "product_snapshots"):
        for snapshot_id, product_id, payload_sha256 in connection.execute(
            f"SELECT id, product_id, payload_sha256 FROM product_snapshots WHERE product_id IN ({placeholders}) ORDER BY id",
            product_ids,
        ).fetchall():
            records.append(
                CandidateRecord(
                    "product_snapshots",
                    int(snapshot_id),
                    product_external.get(int(product_id)),
                    f"belongs to demo product {product_id}; payload_sha256={payload_sha256}",
                )
            )

    records.extend(products)
    return records


def discover_candidates(connection: sqlite3.Connection) -> list[CandidateRecord]:
    return expand_related_records(connection, discover_demo_products(connection))


def count_by_table(records: list[CandidateRecord]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for record in records:
        counts[record.table] = counts.get(record.table, 0) + 1
    return counts


def preserved_product_exists(connection: sqlite3.Connection) -> bool:
    if not table_exists(connection, "products"):
        return False
    row = connection.execute(
        "SELECT 1 FROM products WHERE platform = 'TAOBAO' AND external_product_id = ?",
        (PRESERVED_TAOBAO_PRODUCT_ID,),
    ).fetchone()
    return row is not None


def resolve_image_storage_base(image_storage_dir: Path | None = None) -> Path:
    if image_storage_dir is not None:
        return image_storage_dir.expanduser().resolve()
    return Settings().resolved_product_image_storage_dir


def discover_image_directory_targets(products: list[CandidateRecord], image_storage_dir: Path | None = None) -> list[ImageDirectoryTarget]:
    base = resolve_image_storage_base(image_storage_dir)
    targets: list[ImageDirectoryTarget] = []
    for product in products:
        if not product.external_id:
            continue
        target = (base / "taobao" / product.external_id).resolve()
        if target != base and base not in target.parents:
            raise SystemExit(f"refusing image cleanup outside storage base: {target}")
        if target.exists():
            targets.append(ImageDirectoryTarget(product.external_id, target, f"image directory for demo product {product.external_id}"))
    return targets


def count_files_under(targets: list[ImageDirectoryTarget]) -> int:
    total = 0
    for target in targets:
        if target.path.is_file():
            total += 1
        elif target.path.is_dir():
            total += sum(1 for child in target.path.rglob("*") if child.is_file())
    return total


def delete_image_directories(targets: list[ImageDirectoryTarget]) -> dict[str, int]:
    files = count_files_under(targets)
    removed_dirs = 0
    for target in targets:
        if target.path.is_dir():
            shutil.rmtree(target.path)
            removed_dirs += 1
        elif target.path.exists():
            target.path.unlink()
    return {"directories": removed_dirs, "files": files}


def build_report(
    database_path: Path,
    records: list[CandidateRecord],
    preserved_exists: bool,
    mode: str,
    backup_path: Path | None = None,
    image_targets: list[ImageDirectoryTarget] | None = None,
) -> dict[str, Any]:
    image_targets = image_targets or []
    return {
        "mode": mode,
        "database_path": str(database_path),
        "backup_path": str(backup_path) if backup_path else None,
        "preserved_product_id": PRESERVED_TAOBAO_PRODUCT_ID,
        "preserved_product_exists": preserved_exists,
        "counts": count_by_table(records),
        "records": [record.to_dict() for record in records],
        "image_directory_targets": [target.to_dict() for target in image_targets],
        "image_file_count": count_files_under(image_targets),
    }


def create_backup(database_path: Path, backup_dir: Path | None = None) -> Path:
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    destination_dir = (backup_dir or (ROOT / "data" / "backups")) / f"demo-business-data-cleanup-{timestamp}"
    destination_dir.mkdir(parents=True, exist_ok=False)
    destination = destination_dir / database_path.name
    shutil.copy2(database_path, destination)
    return destination


def delete_records(connection: sqlite3.Connection, records: list[CandidateRecord]) -> None:
    ids_by_table: dict[str, list[int]] = {}
    for record in records:
        ids_by_table.setdefault(record.table, []).append(record.id)

    for table in ("product_images", "product_snapshots", "products"):
        ids = ids_by_table.get(table)
        if not ids:
            continue
        placeholders = ",".join("?" for _ in ids)
        connection.execute(f"DELETE FROM {table} WHERE id IN ({placeholders})", ids)


def run(database_url: str, apply: bool, backup_dir: Path | None = None, image_storage_dir: Path | None = None) -> dict[str, Any]:
    database_path = sqlite_database_path(database_url)
    if not database_path.exists():
        raise SystemExit(f"database does not exist: {database_path}")

    with sqlite3.connect(database_path) as connection:
        before_products = discover_demo_products(connection)
        before_records = expand_related_records(connection, before_products)
        before_image_targets = discover_image_directory_targets(before_products, image_storage_dir)
        preserved_before = preserved_product_exists(connection)
        if not apply:
            return build_report(database_path, before_records, preserved_before, mode="dry-run", image_targets=before_image_targets)

    backup_path = create_backup(database_path, backup_dir)
    with sqlite3.connect(database_path) as connection:
        connection.execute("PRAGMA foreign_keys = ON")
        planned_products = discover_demo_products(connection)
        planned = expand_related_records(connection, planned_products)
        planned_image_targets = discover_image_directory_targets(planned_products, image_storage_dir)
        if [record.to_dict() for record in planned] != [record.to_dict() for record in before_records]:
            raise SystemExit("delete target changed after dry-run discovery; stopped without deleting")
        if [target.to_dict() for target in planned_image_targets] != [target.to_dict() for target in before_image_targets]:
            raise SystemExit("image cleanup target changed after dry-run discovery; stopped without deleting")
        with connection:
            delete_records(connection, planned)
        after_records = discover_candidates(connection)
        preserved_after = preserved_product_exists(connection)
        if preserved_before and not preserved_after:
            raise SystemExit(f"preserved product {PRESERVED_TAOBAO_PRODUCT_ID} was removed; inspect backup {backup_path}")
        deleted_files = delete_image_directories(planned_image_targets)
        report = build_report(database_path, planned, preserved_after, mode="apply", backup_path=backup_path, image_targets=planned_image_targets)
        report["deleted_counts"] = count_by_table(planned)
        report["deleted_file_counts"] = deleted_files
        report["remaining_demo_records"] = [record.to_dict() for record in after_records]
        return report


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Dry-run or apply cleanup for explicitly marked demo business data.")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true", help="Only report candidate records.")
    mode.add_argument("--apply", action="store_true", help="Back up the database and delete reported demo records.")
    parser.add_argument("--database-url", default=None, help="Override DATABASE_URL for tests or maintenance.")
    parser.add_argument("--backup-dir", default=None, help="Override backup directory. Defaults to data/backups.")
    parser.add_argument("--image-storage-dir", default=None, help="Override product image storage directory. Defaults to Settings.product_image_storage_dir.")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    database_url = args.database_url or Settings().database_url
    backup_dir = Path(args.backup_dir).resolve() if args.backup_dir else None
    image_storage_dir = Path(args.image_storage_dir).resolve() if args.image_storage_dir else None
    report = run(database_url, apply=bool(args.apply), backup_dir=backup_dir, image_storage_dir=image_storage_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
