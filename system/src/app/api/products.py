from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time import utc_iso
from app.db.deps import get_session
from app.models.product import Product, ProductImage, ProductSnapshot
from app.schemas.collection_tasks import CollectionTaskCreateRequest, CollectionTaskLinkCreateRequest
from app.schemas.monitoring import MonitoringStatusPatch
from app.services.collection_tasks import (
    collection_task_summary,
    create_collection_task,
    create_collection_task_from_url,
    latest_collection_task_for_product,
    recover_expired_leases,
    task_to_dict,
)
from app.services.product_changes import (
    create_monitoring_target,
    get_monitoring_target,
    list_change_events,
    monitoring_to_dict,
    set_monitoring_status,
)
from app.services.product_images import (
    image_summary,
    image_to_public_dict,
    list_product_images,
    cover_image_url,
    resolve_image_file_path,
)
from app.services.taobao_snapshots import SUPPORTED_PLATFORM, snapshot_to_safe_dict

router = APIRouter(prefix="/products", tags=["products"])


def get_product_or_404(session: Session, product_id: int) -> Product:
    product = session.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail={"code": "product_not_found"})
    return product


def latest_snapshot_for_product(session: Session, product_id: int) -> ProductSnapshot | None:
    return session.scalar(
        select(ProductSnapshot)
        .where(ProductSnapshot.product_id == product_id)
        .order_by(ProductSnapshot.last_received_at.desc(), ProductSnapshot.server_received_at.desc(), ProductSnapshot.id.desc())
        .limit(1)
    )


def snapshot_count(session: Session, product_id: int) -> int:
    semantic_count = session.scalar(
        select(func.count(func.distinct(ProductSnapshot.semantic_sha256))).where(
            ProductSnapshot.product_id == product_id,
            ProductSnapshot.semantic_sha256.is_not(None),
        )
    )
    if semantic_count is not None and int(semantic_count) > 0:
        return int(semantic_count)
    return int(session.scalar(select(func.count(ProductSnapshot.id)).where(ProductSnapshot.product_id == product_id)) or 0)


def snapshot_state_time_bounds(session: Session, snapshot: ProductSnapshot) -> tuple[datetime, datetime]:
    state_filter = (
        ProductSnapshot.semantic_sha256 == snapshot.semantic_sha256
        if snapshot.semantic_sha256
        else ProductSnapshot.payload_sha256 == snapshot.payload_sha256
    )
    state_rows = session.scalars(
        select(ProductSnapshot).where(
            ProductSnapshot.product_id == snapshot.product_id,
            state_filter,
        )
    ).all()
    rows = state_rows or [snapshot]
    formed_at = min(row.server_received_at for row in rows)
    last_received_at = max(row.last_received_at or row.server_received_at for row in rows)
    return formed_at, last_received_at


def product_to_dict(session: Session, product: Product, include_latest: bool = True) -> dict[str, object]:
    latest = latest_snapshot_for_product(session, product.id) if include_latest else None
    images = image_summary(session, product.id)
    monitoring = get_monitoring_target(session, product.id)
    latest_snapshot = None
    if latest:
        formed_at, last_received_at = snapshot_state_time_bounds(session, latest)
        latest_snapshot = snapshot_to_safe_dict(
            latest,
            status_formed_at=formed_at,
            last_received_at=last_received_at,
        )
    collection_task = latest_collection_task_for_product(
        session,
        product_id=product.id,
        external_product_id=product.external_product_id,
    )
    return {
        "id": product.id,
        "platform": product.platform,
        "external_product_id": product.external_product_id,
        "canonical_url": product.canonical_url,
        "last_successful_page_url": product.last_successful_page_url,
        "first_seen_at": utc_iso(product.first_seen_at),
        "last_seen_at": utc_iso(product.last_seen_at),
        "snapshot_count": snapshot_count(session, product.id),
        "cover_image_url": cover_image_url(session, product.id),
        "image_count": images["total"],
        "image_categories": images["categories"],
        "monitoring": monitoring_to_dict(monitoring, product.id),
        "collection_task": collection_task_summary(collection_task),
        "latest_snapshot": latest_snapshot,
    }


@router.get("")
def list_products(
    session: Session = Depends(get_session),
    platform: str = Query(default=SUPPORTED_PLATFORM),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict[str, object]:
    if platform != SUPPORTED_PLATFORM:
        raise HTTPException(status_code=422, detail={"code": "unsupported_platform"})
    recover_expired_leases(session, datetime.now(timezone.utc))
    session.commit()
    total = int(session.scalar(select(func.count(Product.id)).where(Product.platform == platform)) or 0)
    products = session.scalars(
        select(Product)
        .where(Product.platform == platform)
        .order_by(Product.last_seen_at.desc(), Product.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": [product_to_dict(session, product) for product in products],
        "page": page,
        "page_size": page_size,
        "total": total,
    }


@router.get("/{product_id}")
def get_product(product_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    recover_expired_leases(session, datetime.now(timezone.utc))
    session.commit()
    product = get_product_or_404(session, product_id)
    return product_to_dict(session, product)


@router.get("/{product_id}/images")
def get_product_images(product_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    images = list_product_images(session, product.id)
    return {
        "product_id": product.id,
        "items": [image_to_public_dict(image) for image in images],
        "total": len(images),
        "categories": image_summary(session, product.id)["categories"],
    }


@router.get("/{product_id}/images/{image_id}/content")
def get_product_image_content(product_id: int, image_id: int, request: Request, session: Session = Depends(get_session)) -> FileResponse:
    product = get_product_or_404(session, product_id)
    image = session.get(ProductImage, image_id)
    if image is None or image.product_id != product.id:
        raise HTTPException(status_code=404, detail={"code": "image_not_found"})

    settings = request.app.state.settings
    path = resolve_image_file_path(settings, image.storage_path)
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail={"code": "image_file_not_found"})
    return FileResponse(
        path,
        media_type=image.mime_type,
        headers={"Cache-Control": "private, max-age=86400, immutable"},
    )


@router.get("/{product_id}/snapshots")
def list_product_snapshots(product_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    snapshots = session.scalars(
        select(ProductSnapshot)
        .where(ProductSnapshot.product_id == product.id)
        .order_by(ProductSnapshot.last_received_at.desc(), ProductSnapshot.server_received_at.desc(), ProductSnapshot.id.desc())
    ).all()
    unique_snapshots: list[dict[str, object]] = []
    seen_semantic: set[str] = set()
    for snapshot in snapshots:
        key = snapshot.semantic_sha256 or f"payload:{snapshot.payload_sha256}"
        if key in seen_semantic:
            continue
        seen_semantic.add(key)
        same_state = [
            candidate
            for candidate in snapshots
            if (candidate.semantic_sha256 or f"payload:{candidate.payload_sha256}") == key
        ]
        formed_at = min(candidate.server_received_at for candidate in same_state)
        received_at = max(
            getattr(candidate, "last_received_at", None) or candidate.server_received_at
            for candidate in same_state
        )
        unique_snapshots.append(
            snapshot_to_safe_dict(
                snapshot,
                status_formed_at=formed_at,
                last_received_at=received_at,
            )
        )
    return {
        "product_id": product.id,
        "items": unique_snapshots,
        "total": len(unique_snapshots),
    }


@router.post("/monitoring-links")
def create_monitoring_link(
    payload: CollectionTaskLinkCreateRequest,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    task, created = create_collection_task_from_url(session, payload)
    return {"created": created, "task": task_to_dict(task)}


@router.post("/{product_id}/collection-tasks")
def create_product_collection_task(
    product_id: int,
    payload: CollectionTaskCreateRequest | None = Body(default=None),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    task, created = create_collection_task(session, product, payload or CollectionTaskCreateRequest())
    return {"created": created, "task": task_to_dict(task)}


@router.post("/{product_id}/monitoring")
def create_product_monitoring(product_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    target = create_monitoring_target(session, product)
    return monitoring_to_dict(target, product.id)


@router.patch("/{product_id}/monitoring")
def update_product_monitoring(
    product_id: int,
    payload: MonitoringStatusPatch,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    target = set_monitoring_status(session, product, payload.status)
    return monitoring_to_dict(target, product.id)


@router.get("/{product_id}/monitoring")
def get_product_monitoring(product_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    return monitoring_to_dict(get_monitoring_target(session, product.id), product.id)


@router.get("/{product_id}/changes")
def get_product_changes(
    product_id: int,
    session: Session = Depends(get_session),
    change_type: str | None = Query(default=None),
    time_range: str = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> dict[str, object]:
    product = get_product_or_404(session, product_id)
    return list_change_events(
        session,
        product_id=product.id,
        change_type=change_type,
        time_range=time_range,
        page=page,
        page_size=page_size,
    )
