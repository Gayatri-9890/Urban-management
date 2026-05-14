from fastapi import APIRouter

from .v1 import analytics, auth, bins, complaints, locations, zones
from .v1 import router as v1_router

api_router = APIRouter()
api_router.include_router(v1_router)
api_router.include_router(auth.router)
api_router.include_router(bins.router)
api_router.include_router(analytics.router)
api_router.include_router(complaints.router)
api_router.include_router(locations.router)
api_router.include_router(zones.router)
