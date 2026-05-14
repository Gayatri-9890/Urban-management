from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.dependencies import get_current_user, get_db, require_roles
from app.core.broadcaster import broadcast
from app.models.location import WorkerLocation
from app.models.user import User

router = APIRouter()


class LocationPayload(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    workerId: Optional[int] = None
    heading: Optional[float] = None
    speed: Optional[float] = None


def _coords(payload: LocationPayload) -> tuple[float, float]:
    lat = payload.latitude if payload.latitude is not None else payload.lat
    lng = payload.longitude if payload.longitude is not None else payload.lng
    if lat is None or lng is None:
        raise HTTPException(status_code=400, detail="lat/lng are required")
    return lat, lng


def _upsert_location(db: Session, worker_id: int, lat: float, lng: float, heading=None, speed=None) -> WorkerLocation:
    loc = db.query(WorkerLocation).filter(WorkerLocation.user_id == worker_id).first()
    if not loc:
        loc = WorkerLocation(user_id=worker_id)
        db.add(loc)
    loc.latitude = lat
    loc.longitude = lng
    loc.heading = heading
    loc.speed = speed
    loc.last_seen = datetime.utcnow()
    db.commit()
    db.refresh(loc)
    return loc


@router.post("/locations")
async def post_location(payload: LocationPayload, background: BackgroundTasks, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return await post_worker_location(payload, background, db, current)


@router.post("/workers/location")
async def post_worker_location(payload: LocationPayload, background: BackgroundTasks, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if current.role not in ("worker", "supervisor", "admin"):
        raise HTTPException(status_code=403, detail="forbidden")
    worker_id = payload.workerId or current.id
    if current.role == "worker" and worker_id != current.id:
        raise HTTPException(status_code=403, detail="workers can only update their own GPS")
    worker = db.query(User).filter(User.id == worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="worker not found")
    if worker.zone_id != current.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    lat, lng = _coords(payload)
    loc = _upsert_location(db, worker_id, lat, lng, payload.heading, payload.speed)
    background.add_task(
        broadcast,
        {
            "type": "worker_location",
            "user_id": worker_id,
            "workerId": worker_id,
            "workerName": worker.name,
            "lat": loc.latitude,
            "lng": loc.longitude,
            "ts": loc.last_seen.isoformat() if loc.last_seen else None,
        },
    )
    return {"status": "ok", "workerId": worker_id, "lat": loc.latitude, "lng": loc.longitude}


@router.post("/worker/location")
async def post_worker_location_alias(payload: LocationPayload, background: BackgroundTasks, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return await post_worker_location(payload, background, db, current)


@router.get("/locations")
def list_locations(db: Session = Depends(get_db), user: User = Depends(require_roles(["supervisor", "admin"]))):
    return list_worker_locations(db, user)


@router.get("/workers/locations")
def list_worker_locations(db: Session = Depends(get_db), user: User = Depends(require_roles(["supervisor", "admin"]))):
    rows = db.query(WorkerLocation).join(User, User.id == WorkerLocation.user_id).filter(User.zone_id == user.zone_id).all()
    return [
        {
            "workerId": r.user_id,
            "id": r.user_id,
            "name": r.user.name if r.user else f"Worker {r.user_id}",
            "role": r.user.role if r.user else "worker",
            "gps": {"lat": r.latitude, "lng": r.longitude},
            "lat": r.latitude,
            "lng": r.longitude,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "lastUpdated": r.last_seen.isoformat() if r.last_seen else None,
            "last_seen": r.last_seen,
            "status": "active",
        }
        for r in rows
    ]
