from fastapi import APIRouter, Depends, HTTPException, status, Response, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.api.v1.dependencies import get_db, require_roles, get_current_user
from app.models.bin import Bin, CollectionHistory, CollectionAttempt, Anomaly
from app.models.user import User
from app.models.zone import Zone
from app.schemas.bin import BinCreate, BinRead, BinUpdate, CollectionCreate, CollectionRead
from app.core import security
import qrcode
import io
import base64
from datetime import datetime
import os
import uuid
import math
import json
from fastapi import BackgroundTasks
from app.core.broadcaster import broadcast
from pathlib import Path

router = APIRouter()

# uploads dir
UPLOAD_DIR = Path(__file__).resolve().parents[2] / 'static' / 'uploads'
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.get('/bins', response_model=List[BinRead])
def list_bins(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    # allow supervisors and admins and workers to view
    if current.zone_id is None:
        return []
    bins = db.query(Bin).filter(Bin.zone_id == current.zone_id).all()
    return bins


@router.post('/bins', response_model=BinRead)
def create_bin(payload: BinCreate, db: Session = Depends(get_db), user: User = Depends(require_roles(['admin']))):
    if user.zone_id is None:
        raise HTTPException(status_code=403, detail="user is not assigned to a zone")
    existing = db.query(Bin).filter(Bin.bin_id == payload.bin_id).first()
    if existing:
        raise HTTPException(status_code=400, detail='bin_id already exists')
    requested_zone_id = payload.zone_id or payload.zoneId or user.zone_id
    if requested_zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    zone = db.query(Zone).filter(Zone.id == requested_zone_id).first()
    if not zone:
        raise HTTPException(status_code=400, detail="invalid zoneId")
    if payload.assigned_worker:
        worker = db.query(User).filter(User.id == payload.assigned_worker, User.role == "worker", User.zone_id == user.zone_id).first()
        if not worker:
            raise HTTPException(status_code=404, detail="worker not found in this zone")
    b = Bin(
        bin_id=payload.bin_id,
        zone_id=zone.id,
        location=payload.location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        zone=zone.name,
        assigned_worker=payload.assigned_worker,
    )
    db.add(b)
    db.commit()
    db.refresh(b)
    # generate QR
    img_b64 = _generate_qr(b.bin_id, b.latitude, b.longitude, b.location)
    b.qr_code = img_b64
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.get('/bins/{bin_id}', response_model=BinRead)
def get_bin(bin_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    return b


@router.put('/bins/{bin_id}', response_model=BinRead)
def update_bin(bin_id: int, payload: BinUpdate, db: Session = Depends(get_db), user: User = Depends(require_roles(['admin']))):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    updates = payload.dict(exclude_unset=True)
    requested_zone_id = updates.pop("zoneId", None) or updates.pop("zone_id", None)
    if requested_zone_id is not None:
        if requested_zone_id != user.zone_id:
            raise HTTPException(status_code=403, detail="cross-zone access denied")
        zone = db.query(Zone).filter(Zone.id == requested_zone_id).first()
        if not zone:
            raise HTTPException(status_code=400, detail="invalid zoneId")
        b.zone_id = zone.id
        b.zone = zone.name
    if updates.get("assigned_worker"):
        worker = db.query(User).filter(User.id == updates["assigned_worker"], User.role == "worker", User.zone_id == user.zone_id).first()
        if not worker:
            raise HTTPException(status_code=404, detail="worker not found in this zone")
    for field, value in updates.items():
        setattr(b, field, value)
    if any(field in payload.dict(exclude_unset=True) for field in ('bin_id', 'latitude', 'longitude')):
        b.qr_code = _generate_qr(b.bin_id, b.latitude, b.longitude, b.location)
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.delete('/bins/{bin_id}')
def delete_bin(bin_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles(['admin']))):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    db.delete(b)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post('/bins/{bin_id}/assign')
def assign_worker(bin_id: int, payload: dict, db: Session = Depends(get_db), user: User = Depends(require_roles(['admin']))):
    worker_id = payload.get('worker_id')
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    # optional validation if worker exists
    if worker_id:
        w = db.query(User).filter(User.id == int(worker_id), User.role == "worker", User.zone_id == user.zone_id).first()
        if not w:
            raise HTTPException(status_code=404, detail='Worker not found in this zone')
        b.assigned_worker = w.id
    else:
        b.assigned_worker = None
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.post('/bins/{bin_id}/collect', response_model=CollectionRead)
def collect_bin(bin_id: int, payload: CollectionCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    b.last_collected = datetime.utcnow()
    b.collection_count = (b.collection_count or 0) + 1
    db.add(b)
    hist = CollectionHistory(bin_id=b.id, collected_by=payload.collected_by, note=payload.note)
    db.add(hist)
    db.commit()
    db.refresh(hist)
    return hist


@router.get('/bins/{bin_id}/history', response_model=List[CollectionRead])
def bin_history(bin_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    events = db.query(CollectionHistory).filter(CollectionHistory.bin_id == bin_id).order_by(CollectionHistory.created_at.desc()).all()
    return events


@router.get('/bins/{bin_id}/qrcode')
def bin_qr(bin_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    img_b64 = _generate_qr(b.bin_id, b.latitude, b.longitude, b.location)
    b.qr_code = img_b64
    db.add(b)
    db.commit()
    return {'qr': img_b64}


def _generate_qr(value: str, latitude: Optional[float] = None, longitude: Optional[float] = None, location: Optional[str] = None) -> str:
    payload = json.dumps({
        "binId": value,
        "lat": latitude,
        "lng": longitude,
        "location": location,
    })
    img = qrcode.make(payload)
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_b64 = base64.b64encode(buffered.getvalue()).decode('utf-8')
    return f"data:image/png;base64,{img_b64}"


def _haversine_meters(lat1, lon1, lat2, lon2):
    # returns distance in meters
    if None in (lat1, lon1, lat2, lon2):
        return None
    R = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dlambda/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c


def _save_upload(file: UploadFile) -> str:
    # save and return relative path
    ext = os.path.splitext(file.filename)[1] or '.jpg'
    name = f"{uuid.uuid4().hex}{ext}"
    path = UPLOAD_DIR / name
    with open(path, 'wb') as f:
        f.write(file.file.read())
    return str(path)


def _notify_supervisor(db: Session, bin_obj: Bin, user: User, details: str):
    # lightweight placeholder: create Anomaly record and (future) notify
    an = Anomaly(bin_id=bin_obj.id, reported_by=user.id if user else None, details=details)
    db.add(an)
    db.commit()
    # TODO: integrate with email/sms/push



@router.post('/bins/{bin_id}/verify-collect')
def verify_collect(
    bin_id: int,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    note: Optional[str] = Form(None),
    proof: Optional[UploadFile] = File(None),
):
    """Worker verifies collection by scanning QR and submitting proof image + GPS.
    Performs distance check, duplicate/timing checks, route validity, and flags anomalies.
    """
    b = db.query(Bin).filter(Bin.id == bin_id).first()
    if not b:
        raise HTTPException(status_code=404, detail='Bin not found')
    if b.zone_id != current.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")

    # basic route/assignment check
    suspicious_reasons = []
    if b.assigned_worker and current.id != b.assigned_worker:
        suspicious_reasons.append('worker-not-assigned')
    if current.assigned_zone and b.zone and current.assigned_zone != b.zone:
        suspicious_reasons.append('zone-mismatch')

    # distance check
    distance = None
    if latitude is not None and longitude is not None and b.latitude is not None and b.longitude is not None:
        distance = _haversine_meters(latitude, longitude, b.latitude, b.longitude)
        # allow 100 meters tolerance
        if distance is not None and distance > 100:
            suspicious_reasons.append('gps-distance')

    # duplicate / timing check: recent collections
    recent = db.query(CollectionHistory).filter(CollectionHistory.bin_id == b.id).order_by(CollectionHistory.created_at.desc()).first()
    if recent:
        delta = (datetime.utcnow() - recent.created_at).total_seconds()
        if delta < 60 * 2:  # 2 minutes
            suspicious_reasons.append('recent-collection')

    # save attempt record
    image_path = None
    if proof:
        try:
            image_path = _save_upload(proof)
        except Exception as e:
            image_path = None
            suspicious_reasons.append('upload-failed')

    attempt = CollectionAttempt(
        bin_id=b.id,
        attempted_by=current.id,
        latitude=latitude,
        longitude=longitude,
        distance_m=distance,
        image_path=image_path,
        verified=False,
        suspicious=bool(suspicious_reasons),
        reason=';'.join(suspicious_reasons) if suspicious_reasons else None,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    # If suspicious, create anomaly and notify in background
    if suspicious_reasons:
        details = f"Suspicious collect by user {current.id} on bin {b.id}: {attempt.reason}"
        background.add_task(_notify_supervisor, db, b, current, details)
        # broadcast to supervisors
        background.add_task(broadcast, {"type": "anomaly", "bin_id": b.id, "reasons": suspicious_reasons, "user_id": current.id})
        return {"status": "suspicious", "reasons": suspicious_reasons, "attempt_id": attempt.id}

    # mark as collected
    b.last_collected = datetime.utcnow()
    b.collection_count = (b.collection_count or 0) + 1
    db.add(b)

    # record history
    hist = CollectionHistory(bin_id=b.id, collected_by=current.id, note=note)
    db.add(hist)

    # update worker stats
    current.total_collections = (current.total_collections or 0) + 1
    current.salary_bonus = (current.salary_bonus or 0) + 2
    # simple compliance increase (cap 100)
    try:
        current.compliance_score = min(100, (current.compliance_score or 0) + 1)
    except Exception:
        current.compliance_score = 1
    db.add(current)

    # mark attempt verified
    attempt.verified = True
    db.add(attempt)

    db.commit()
    db.refresh(hist)
    # broadcast verified collection
    background.add_task(broadcast, {"type": "collection_verified", "bin_id": b.id, "user_id": current.id, "history_id": hist.id})
    return {"status": "verified", "history_id": hist.id, "attempt_id": attempt.id}
