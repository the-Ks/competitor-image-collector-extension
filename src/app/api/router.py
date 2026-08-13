from fastapi import APIRouter

from app.api.capabilities import router as capabilities_router

api_router = APIRouter()
api_router.include_router(capabilities_router)
