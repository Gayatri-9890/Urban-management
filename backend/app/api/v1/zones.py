from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.dependencies import get_current_user, get_db, require_roles
from app.models.user import User
from app.models.zone import Zone

router = APIRouter()


class ZonePayload(BaseModel):
    name: str
    state: str | None = None
    country: str | None = "India"


def serialize_zone(zone: Zone) -> dict:
    return {
        "id": zone.id,
        "_id": zone.id,
        "name": zone.name,
        "state": zone.state,
        "country": zone.country,
    }


@router.get("/zones")
def list_zones(db: Session = Depends(get_db)):
    return [serialize_zone(zone) for zone in db.query(Zone).order_by(Zone.name.asc()).all()]


@router.post("/zones")
def create_zone(payload: ZonePayload, db: Session = Depends(get_db), user: User = Depends(require_roles(["admin"]))):
    existing = db.query(Zone).filter(Zone.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="zone already exists")
    zone = Zone(name=payload.name, state=payload.state, country=payload.country or "India")
    db.add(zone)
    db.commit()
    db.refresh(zone)
    return serialize_zone(zone)
