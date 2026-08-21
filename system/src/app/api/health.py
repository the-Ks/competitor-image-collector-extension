import logging

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy import text

logger = logging.getLogger(__name__)
router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class ReadinessResponse(BaseModel):
    status: str
    database: str


class DesktopReadinessResponse(BaseModel):
    status: str
    launch_token: str


@router.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    settings = request.app.state.settings
    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        version=settings.app_version,
    )


@router.get("/health/ready", response_model=ReadinessResponse)
def readiness(request: Request) -> ReadinessResponse:
    engine = getattr(request.app.state, "engine", None)
    if engine is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "not_ready", "database": "unavailable"},
        )

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        logger.warning("Database readiness check failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "not_ready", "database": "unavailable"},
        ) from None

    return ReadinessResponse(status="ready", database="available")


@router.get("/health/desktop", response_model=DesktopReadinessResponse)
def desktop_readiness(request: Request) -> DesktopReadinessResponse:
    launch_token = request.app.state.settings.desktop_launch_token
    if not launch_token:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="desktop mode is not active")
    readiness(request)
    return DesktopReadinessResponse(status="ready", launch_token=launch_token)
