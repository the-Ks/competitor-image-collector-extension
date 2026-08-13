from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(tags=["capabilities"])


class CapabilitiesResponse(BaseModel):
    api_version: str = "v1"
    snapshot_ingest: bool = False
    binary_image_upload: bool = False
    diff_engine: bool = False
    scheduler: bool = False
    notifications: bool = False
    ai_analysis: bool = False
    admin_ui: bool = False


@router.get("/capabilities", response_model=CapabilitiesResponse)
def capabilities() -> CapabilitiesResponse:
    return CapabilitiesResponse()
