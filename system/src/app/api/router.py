from fastapi import APIRouter

from app.api.capabilities import router as capabilities_router
from app.api.changes import router as changes_router
from app.api.collection_tasks import router as collection_tasks_router
from app.api.local_connector import router as local_connector_router
from app.api.products import router as products_router

api_router = APIRouter()
api_router.include_router(capabilities_router)
api_router.include_router(changes_router)
api_router.include_router(collection_tasks_router)
api_router.include_router(local_connector_router)
api_router.include_router(products_router)
