from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.deps import get_session
from app.services.collection_tasks import (
    cancel_collection_task,
    get_collection_task,
    list_collection_tasks,
    retry_collection_task,
    task_to_dict,
)

router = APIRouter(prefix="/collection-tasks", tags=["collection-tasks"])


@router.get("")
def get_collection_tasks(
    status: str | None = Query(default=None),
    product_id: int | None = Query(default=None, ge=1),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    return list_collection_tasks(
        session,
        status=status,
        product_id=product_id,
        page=page,
        page_size=page_size,
    )


@router.get("/{task_id}")
def get_collection_task_detail(task_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    return task_to_dict(get_collection_task(session, task_id))


@router.post("/{task_id}/cancel")
def cancel_collection_task_route(task_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    task = cancel_collection_task(session, task_id)
    return {"status": task.status, "task": task_to_dict(task)}


@router.post("/{task_id}/retry")
def retry_collection_task_route(task_id: int, session: Session = Depends(get_session)) -> dict[str, object]:
    task = retry_collection_task(session, task_id)
    return {"status": task.status, "task": task_to_dict(task)}
