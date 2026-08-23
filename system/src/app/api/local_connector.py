from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from app.core.time import utc_iso
from app.core.config import Settings
from app.core.connector import (
    CONNECTOR_EXTENSION_NAME,
    CONNECTOR_EXTENSION_VERSION,
    CONNECTOR_HEARTBEAT_SCHEMA,
    CONNECTOR_HEARTBEAT_TIMEOUT_SECONDS,
)
from app.db.deps import get_session
from app.schemas.collection_tasks import (
    CollectionTaskClaimRequest,
    CollectionTaskCompleteRequest,
    CollectionTaskFailRequest,
    CollectionTaskLeaseRenewRequest,
)
from app.schemas.taobao_visible_product import TaobaoVisibleProductPayload
from app.services.collection_tasks import (
    bind_collection_tasks_to_product,
    claim_collection_task,
    complete_collection_task,
    fail_collection_task,
    get_collection_task,
    renew_collection_task,
    schedule_daily_collection_tasks,
    task_to_dict,
)
from app.services.product_changes import process_image_added_change, process_snapshot_change
from app.services.product_images import image_to_public_dict, store_upload_for_taobao_product
from app.services.taobao_snapshots import (
    MAX_TAOBAO_PAYLOAD_BYTES,
    SUPPORTED_PLATFORM,
    SUPPORTED_SCHEMA,
    is_complete_taobao_payload,
    reject_sensitive_content,
    store_taobao_product_snapshot,
)

router = APIRouter(prefix="/local-connector", tags=["local-connector"])


ConnectorTaobaoStatus = Literal["NOT_VERIFIED", "AVAILABLE", "LOGIN_EXPIRED"]


class ConnectorHeartbeatRequest(BaseModel):
    schema_: Literal["local-connector-heartbeat.v1"] = Field(alias="schema")
    extension_name: Literal["商海观澜采集伴侣"]
    extension_version: str = Field(min_length=1, max_length=32, pattern=r"^\d+\.\d+\.\d+$")
    taobao_status: ConnectorTaobaoStatus = "NOT_VERIFIED"


def _record_connector_taobao_status(
    request: Request,
    status: ConnectorTaobaoStatus,
) -> None:
    if status != "NOT_VERIFIED":
        request.app.state.connector_taobao_status = status


def _connector_status(request: Request) -> dict[str, object]:
    heartbeat = getattr(request.app.state, "connector_heartbeat", None)
    now = datetime.now(timezone.utc)
    if not heartbeat:
        return {
            "status": "not_detected",
            "extension_name": None,
            "extension_version": None,
            "expected_extension_version": CONNECTOR_EXTENSION_VERSION,
            "version_status": "unknown",
            "taobao_status": "NOT_VERIFIED",
            "last_seen_at": None,
        }

    last_seen_at = heartbeat["last_seen_at"]
    connected = now - last_seen_at <= timedelta(seconds=CONNECTOR_HEARTBEAT_TIMEOUT_SECONDS)
    extension_version = str(heartbeat["extension_version"])
    return {
        "status": "connected" if connected else "not_detected",
        "extension_name": heartbeat["extension_name"] if connected else None,
        "extension_version": extension_version if connected else None,
        "expected_extension_version": CONNECTOR_EXTENSION_VERSION,
        "version_status": (
            "current" if extension_version == CONNECTOR_EXTENSION_VERSION else "outdated"
        ) if connected else "unknown",
        "taobao_status": (
            getattr(request.app.state, "connector_taobao_status", heartbeat["taobao_status"])
            if connected
            else "NOT_VERIFIED"
        ),
        "last_seen_at": utc_iso(last_seen_at) if connected else None,
    }


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


@router.get("/health")
def local_connector_health(settings: Settings = Depends(get_app_settings)) -> dict[str, object]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "mode": "local",
        "bind_host": settings.local_connector_host,
        "port": settings.local_connector_port,
        "platforms": [SUPPORTED_PLATFORM],
        "schemas": [SUPPORTED_SCHEMA],
    }


@router.get("/status")
def local_connector_status(request: Request) -> dict[str, object]:
    return _connector_status(request)


@router.post("/heartbeat")
def receive_connector_heartbeat(
    payload: ConnectorHeartbeatRequest,
    request: Request,
) -> dict[str, object]:
    _record_connector_taobao_status(request, payload.taobao_status)
    request.app.state.connector_heartbeat = {
        "extension_name": payload.extension_name,
        "extension_version": payload.extension_version,
        "taobao_status": payload.taobao_status,
        "last_seen_at": datetime.now(timezone.utc),
    }
    return {
        "status": "accepted",
        "schema": CONNECTOR_HEARTBEAT_SCHEMA,
        "extension_name": CONNECTOR_EXTENSION_NAME,
        "expected_extension_version": CONNECTOR_EXTENSION_VERSION,
        "connector": _connector_status(request),
    }


async def read_limited_json(request: Request, settings: Settings) -> object:
    body = await request.body()
    max_bytes = settings.local_connector_max_body_bytes or MAX_TAOBAO_PAYLOAD_BYTES
    if len(body) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail={"code": "payload_too_large", "max_bytes": max_bytes},
        )
    try:
        return json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise HTTPException(
            status_code=400,
            detail={"code": "invalid_json", "message": "Request body must be valid UTF-8 JSON."},
        ) from error


@router.post("/taobao/products")
async def receive_taobao_product(
    request: Request,
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_app_settings),
) -> dict[str, object]:
    raw_payload = await read_limited_json(request, settings)
    try:
        reject_sensitive_content(raw_payload)
        payload = TaobaoVisibleProductPayload.model_validate(raw_payload)
    except ValidationError as error:
        errors = [{key: value for key, value in item.items() if key != "ctx"} for item in error.errors()]
        raise HTTPException(
            status_code=422,
            detail={"code": "invalid_taobao_payload", "errors": errors},
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail={"code": "invalid_taobao_payload", "message": str(error)},
        ) from error

    if not is_complete_taobao_payload(payload):
        raise HTTPException(
            status_code=422,
            detail={
                "code": "incomplete_taobao_payload",
                "message": "淘宝商品页面信息不完整，未保存商品或快照。",
            },
        )

    received_at = datetime.now(timezone.utc)
    product, snapshot, created = store_taobao_product_snapshot(session, payload, received_at=received_at)
    bound_task_ids = bind_collection_tasks_to_product(session, product)
    change_result = process_snapshot_change(session, product.id, snapshot.id) if created else {"status": "skipped", "reason": "existing_snapshot"}
    _record_connector_taobao_status(request, "AVAILABLE")
    return {
        "status": "accepted",
        "product_id": product.id,
        "snapshot_id": snapshot.id,
        "created": created,
        "received_at": utc_iso(received_at),
        "schema_version": payload.schema_version,
        "change_detection": change_result,
        "bound_task_count": len(bound_task_ids),
    }


@router.post("/taobao/products/{taobao_product_id}/images")
async def receive_taobao_product_image(
    taobao_product_id: str,
    file: UploadFile = File(...),
    category: str = Form(...),
    sort_order: int = Form(0),
    source_url: str | None = Form(None),
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_app_settings),
) -> dict[str, object]:
    image, created = await store_upload_for_taobao_product(
        session,
        settings,
        taobao_product_id=taobao_product_id,
        file=file,
        category=category,
        sort_order=sort_order,
        source_url=source_url,
    )
    change_result = process_image_added_change(session, image, created)
    return {
        "status": "accepted",
        "image": image_to_public_dict(image, created=created),
        "change_detection": change_result,
    }


@router.post("/tasks/claim")
def claim_local_collection_task(
    payload: CollectionTaskClaimRequest,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    task = claim_collection_task(session, payload)
    return {"task": task_to_dict(task, include_lease_token=True) if task else None}


@router.post("/tasks/schedule-daily")
def schedule_daily_local_collection_tasks(
    session: Session = Depends(get_session),
) -> dict[str, object]:
    result = schedule_daily_collection_tasks(session)
    tasks = result.pop("tasks")
    return {
        **result,
        "tasks": [task_to_dict(task) for task in tasks],
    }


@router.post("/tasks/{task_id}/complete")
def complete_local_collection_task(
    task_id: int,
    payload: CollectionTaskCompleteRequest,
    request: Request,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    task, idempotent = complete_collection_task(session, task_id, payload)
    _record_connector_taobao_status(request, "AVAILABLE")
    return {
        "status": task.status,
        "idempotent": idempotent,
        "task": task_to_dict(task),
    }


@router.post("/tasks/{task_id}/fail")
def fail_local_collection_task(
    task_id: int,
    payload: CollectionTaskFailRequest,
    request: Request,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    task = fail_collection_task(session, task_id, payload)
    if payload.error_code == "LOGIN_REQUIRED":
        _record_connector_taobao_status(request, "LOGIN_EXPIRED")
    return {"status": task.status, "task": task_to_dict(task)}


@router.post("/tasks/{task_id}/renew")
def renew_local_collection_task(
    task_id: int,
    payload: CollectionTaskLeaseRenewRequest,
    session: Session = Depends(get_session),
) -> dict[str, object]:
    task = renew_collection_task(session, task_id, payload.lease_token)
    return {"status": task.status, "task": task_to_dict(task)}
