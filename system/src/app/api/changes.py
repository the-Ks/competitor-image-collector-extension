from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.deps import get_session
from app.services.product_changes import list_change_events

router = APIRouter(prefix="/changes", tags=["changes"])


@router.get("")
def list_changes(
    session: Session = Depends(get_session),
    product_id: int | None = Query(default=None),
    change_type: str | None = Query(default=None),
    time_range: str = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> dict[str, object]:
    return list_change_events(
        session,
        product_id=product_id,
        change_type=change_type,
        time_range=time_range,
        page=page,
        page_size=page_size,
    )
