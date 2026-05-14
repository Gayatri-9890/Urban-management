from fastapi import APIRouter
from . import auth, bins, analytics, complaints, locations, zones

router = APIRouter(prefix="/v1", tags=["v1"])

@router.get("/health", summary="Health check")
async def health_check():
    return {"status": "ok"}

router.include_router(auth.router)
router.include_router(bins.router)
router.include_router(analytics.router)
router.include_router(complaints.router)
router.include_router(locations.router)
router.include_router(zones.router)
