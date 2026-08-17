from __future__ import annotations

import hashlib
import os
import re
import struct
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time import utc_iso
from app.core.config import Settings
from app.models.product import Product, ProductImage, ProductSnapshot
from app.services.taobao_snapshots import SUPPORTED_PLATFORM

IMAGE_CATEGORIES = ("main", "sku", "detail", "other")
CATEGORY_ORDER = {category: index for index, category in enumerate(IMAGE_CATEGORIES)}
SUPPORTED_IMAGE_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}
TAOBAO_PRODUCT_ID_PATTERN = re.compile(r"^\d{5,80}$")


@dataclass(frozen=True)
class ImageSignature:
    mime_type: str
    extension: str
    width: int | None = None
    height: int | None = None


def validate_taobao_product_id(value: str) -> None:
    if not TAOBAO_PRODUCT_ID_PATTERN.fullmatch(value):
        raise HTTPException(status_code=422, detail={"code": "invalid_taobao_product_id"})


def normalize_image_category(value: str) -> str:
    if value not in IMAGE_CATEGORIES:
        raise HTTPException(
            status_code=422,
            detail={"code": "unsupported_image_category", "allowed": list(IMAGE_CATEGORIES)},
        )
    return value


def normalize_source_url(value: str | None) -> str | None:
    if value is None or value.strip() == "":
        return None
    if len(value) > 1024:
        raise HTTPException(status_code=422, detail={"code": "invalid_source_url", "message": "source_url is too long"})
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        raise HTTPException(
            status_code=422,
            detail={"code": "invalid_source_url", "message": "source_url must be an HTTPS URL."},
        )
    return value


async def read_limited_upload(file: UploadFile, max_bytes: int) -> bytes:
    data = await file.read(max_bytes + 1)
    if not data:
        raise HTTPException(status_code=422, detail={"code": "empty_image_file"})
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail={"code": "image_too_large", "max_bytes": max_bytes})
    return data


def detect_image_signature(data: bytes) -> ImageSignature:
    if data.startswith(b"\xff\xd8\xff"):
        width, height = parse_jpeg_size(data)
        if width is None or height is None:
            raise HTTPException(status_code=422, detail={"code": "invalid_image_file"})
        return ImageSignature("image/jpeg", "jpg", width, height)
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        width, height = parse_png_size(data)
        if width is None or height is None:
            raise HTTPException(status_code=422, detail={"code": "invalid_image_file"})
        return ImageSignature("image/png", "png", width, height)
    if len(data) >= 12 and data[0:4] == b"RIFF" and data[8:12] == b"WEBP":
        riff_size = int.from_bytes(data[4:8], "little")
        if riff_size != len(data) - 8:
            raise HTTPException(status_code=422, detail={"code": "invalid_image_file"})
        width, height = parse_webp_size(data)
        if width is None or height is None:
            raise HTTPException(status_code=422, detail={"code": "invalid_image_file"})
        return ImageSignature("image/webp", "webp", width, height)
    raise HTTPException(status_code=422, detail={"code": "unsupported_image_signature"})


def validate_client_mime(client_mime: str | None, detected_mime: str) -> None:
    if not client_mime:
        return
    if client_mime not in SUPPORTED_IMAGE_TYPES:
        raise HTTPException(status_code=422, detail={"code": "unsupported_image_mime"})
    if client_mime != detected_mime:
        raise HTTPException(status_code=422, detail={"code": "image_mime_signature_mismatch"})


def parse_png_size(data: bytes) -> tuple[int | None, int | None]:
    if len(data) < 24:
        return None, None
    return struct.unpack(">II", data[16:24])


def parse_jpeg_size(data: bytes) -> tuple[int | None, int | None]:
    index = 2
    while index + 9 < len(data):
        if data[index] != 0xFF:
            index += 1
            continue
        marker = data[index + 1]
        index += 2
        if marker in {0xD8, 0xD9}:
            continue
        if index + 2 > len(data):
            return None, None
        segment_length = int.from_bytes(data[index : index + 2], "big")
        if segment_length < 2 or index + segment_length > len(data):
            return None, None
        if marker in {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}:
            if segment_length >= 7:
                height = int.from_bytes(data[index + 3 : index + 5], "big")
                width = int.from_bytes(data[index + 5 : index + 7], "big")
                return width, height
            return None, None
        index += segment_length
    return None, None


def parse_webp_size(data: bytes) -> tuple[int | None, int | None]:
    index = 12
    while index + 8 <= len(data):
        chunk_type = data[index : index + 4]
        chunk_size = int.from_bytes(data[index + 4 : index + 8], "little")
        chunk_start = index + 8
        chunk_end = chunk_start + chunk_size
        if chunk_end > len(data):
            return None, None
        chunk = data[chunk_start:chunk_end]
        if chunk_type == b"VP8X" and len(chunk) >= 10:
            width = 1 + int.from_bytes(chunk[4:7], "little")
            height = 1 + int.from_bytes(chunk[7:10], "little")
            return width, height
        if chunk_type == b"VP8 " and len(chunk) >= 10:
            width = int.from_bytes(chunk[6:8], "little") & 0x3FFF
            height = int.from_bytes(chunk[8:10], "little") & 0x3FFF
            return width, height
        if chunk_type == b"VP8L" and len(chunk) >= 5:
            bits = int.from_bytes(chunk[1:5], "little")
            width = (bits & 0x3FFF) + 1
            height = ((bits >> 14) & 0x3FFF) + 1
            return width, height
        index = chunk_end + (chunk_size % 2)
    return None, None


def image_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def latest_snapshot_id(session: Session, product_id: int) -> int | None:
    snapshot = session.scalar(
        select(ProductSnapshot.id)
        .where(ProductSnapshot.product_id == product_id)
        .order_by(ProductSnapshot.server_received_at.desc(), ProductSnapshot.id.desc())
        .limit(1)
    )
    return int(snapshot) if snapshot is not None else None


def find_taobao_product(session: Session, taobao_product_id: str) -> Product | None:
    return session.scalar(
        select(Product).where(
            Product.platform == SUPPORTED_PLATFORM,
            Product.external_product_id == taobao_product_id,
        )
    )


def ensure_product_image_limit(session: Session, product_id: int, max_count: int) -> None:
    count = int(session.scalar(select(func.count(ProductImage.id)).where(ProductImage.product_id == product_id)) or 0)
    if count >= max_count:
        raise HTTPException(status_code=409, detail={"code": "product_image_limit_exceeded", "max_images": max_count})


def resolve_storage_base(settings: Settings) -> Path:
    base = settings.resolved_product_image_storage_dir
    base.mkdir(parents=True, exist_ok=True)
    return base


def relative_storage_path(product: Product, sha256: str, extension: str) -> str:
    return Path("taobao", product.external_product_id, f"{sha256}.{extension}").as_posix()


def resolve_image_file_path(settings: Settings, storage_path: str) -> Path:
    base = resolve_storage_base(settings)
    full_path = (base / storage_path).resolve()
    if full_path != base and base not in full_path.parents:
        raise HTTPException(status_code=404, detail={"code": "image_file_not_found"})
    return full_path


def write_image_atomically(settings: Settings, storage_path: str, data: bytes) -> tuple[Path, bool]:
    final_path = resolve_image_file_path(settings, storage_path)
    final_path.parent.mkdir(parents=True, exist_ok=True)
    if final_path.exists():
        return final_path, False

    temp_path = final_path.with_name(f".{final_path.name}.{uuid4().hex}.tmp")
    try:
        with temp_path.open("xb") as handle:
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_path, final_path)
    finally:
        if temp_path.exists():
            temp_path.unlink()
    return final_path, True


def sorted_images(images: list[ProductImage]) -> list[ProductImage]:
    return sorted(
        images,
        key=lambda image: (
            CATEGORY_ORDER.get(image.category, len(CATEGORY_ORDER)),
            image.sort_order,
            image.created_at,
            image.id,
        ),
    )


def image_to_public_dict(image: ProductImage, created: bool | None = None) -> dict[str, object]:
    payload: dict[str, object] = {
        "id": image.id,
        "product_id": image.product_id,
        "category": image.category,
        "sort_order": image.sort_order,
        "source_url": image.source_url,
        "sha256": image.sha256,
        "mime_type": image.mime_type,
        "file_size": image.file_size,
        "width": image.width,
        "height": image.height,
        "first_snapshot_id": image.first_snapshot_id,
        "content_url": f"/api/v1/products/{image.product_id}/images/{image.id}/content",
        "created_at": utc_iso(image.created_at),
        "updated_at": utc_iso(image.updated_at),
    }
    if created is not None:
        payload["created"] = created
    return payload


def list_product_images(session: Session, product_id: int) -> list[ProductImage]:
    return sorted_images(list(session.scalars(select(ProductImage).where(ProductImage.product_id == product_id)).all()))


def category_counts(images: list[ProductImage]) -> dict[str, int]:
    return {category: sum(1 for image in images if image.category == category) for category in IMAGE_CATEGORIES}


def cover_image_url(session: Session, product_id: int) -> str | None:
    images = list_product_images(session, product_id)
    main = [image for image in images if image.category == "main"]
    selected = (main or images)[0] if images else None
    return f"/api/v1/products/{product_id}/images/{selected.id}/content" if selected else None


def image_summary(session: Session, product_id: int) -> dict[str, object]:
    images = list_product_images(session, product_id)
    return {
        "total": len(images),
        "categories": category_counts(images),
    }


async def store_upload_for_taobao_product(
    session: Session,
    settings: Settings,
    *,
    taobao_product_id: str,
    file: UploadFile,
    category: str,
    sort_order: int,
    source_url: str | None,
) -> tuple[ProductImage, bool]:
    validate_taobao_product_id(taobao_product_id)
    category = normalize_image_category(category)
    source_url = normalize_source_url(source_url)

    product = find_taobao_product(session, taobao_product_id)
    if product is None:
        raise HTTPException(status_code=404, detail={"code": "product_not_found"})

    data = await read_limited_upload(file, settings.product_image_max_bytes)
    signature = detect_image_signature(data)
    validate_client_mime(file.content_type, signature.mime_type)
    digest = image_sha256(data)

    existing = session.scalar(select(ProductImage).where(ProductImage.product_id == product.id, ProductImage.sha256 == digest))
    if existing is not None:
        return existing, False

    ensure_product_image_limit(session, product.id, settings.product_image_max_per_product)

    now = datetime.now(timezone.utc)
    storage_path = relative_storage_path(product, digest, signature.extension)
    final_path: Path | None = None
    wrote_file = False
    try:
        final_path, wrote_file = write_image_atomically(settings, storage_path, data)
        image = ProductImage(
            product_id=product.id,
            category=category,
            sort_order=sort_order,
            source_url=source_url,
            sha256=digest,
            mime_type=signature.mime_type,
            file_size=len(data),
            width=signature.width,
            height=signature.height,
            storage_path=storage_path,
            first_snapshot_id=latest_snapshot_id(session, product.id),
            created_at=now,
            updated_at=now,
        )
        session.add(image)
        session.commit()
        session.refresh(image)
        return image, True
    except Exception:
        session.rollback()
        if wrote_file and final_path is not None and final_path.exists():
            final_path.unlink()
        raise
