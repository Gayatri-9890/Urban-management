import base64
import json
import os
import tempfile
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.bins import _haversine_meters
from app.api.v1.dependencies import get_current_user, get_db, require_roles
from app.core.broadcaster import broadcast
from app.models.bin import Bin, CollectionHistory
from app.models.complaint import Complaint
from app.models.location import WorkerLocation
from app.models.user import User
from app.models.wallet import WalletTransaction
from app.models.zone import Zone
from app.schemas.complaint import ComplaintRead

router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parents[2] / 'static' / 'uploads'
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

VALID_STATUSES = ("pending", "assigned", "in_progress", "completed", "escalated")
NEXT_STATUS = {
    "pending": "in_progress",
    "assigned": "in_progress",
    "in_progress": "completed",
    "escalated": "in_progress",
}
LEGACY_STATUS_MAP = {
    "new": "pending",
    "verified": "assigned",
    "resolved": "completed",
}


class StatusPayload(BaseModel):
    status: str


class AssignPayload(BaseModel):
    assignedTo: Optional[int] = None
    assigned_to: Optional[int] = None
    assignedWorker: Optional[int] = None
    assignedWorkerId: Optional[int] = None
    workerId: Optional[int] = None


class QRVerifyPayload(BaseModel):
    binId: str
    lat: float
    lng: float
    location: Optional[str] = None
    workerLat: Optional[float] = None
    workerLng: Optional[float] = None
    currentLat: Optional[float] = None
    currentLng: Optional[float] = None
    complaintId: Optional[int] = None
    complaint_id: Optional[int] = None


class ComplaintPatchPayload(BaseModel):
    status: Optional[str] = None
    assignedWorkerId: Optional[int] = None
    assignedWorker: Optional[int] = None
    assignedTo: Optional[int] = None
    assigned_to: Optional[int] = None
    workerId: Optional[int] = None
    verification: Optional[bool] = None
    completedAt: Optional[datetime] = None


def _save_upload(file: UploadFile) -> str:
    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    name = f"{uuid.uuid4().hex}{ext}"
    path = UPLOAD_DIR / name
    with open(path, "wb") as f:
        f.write(file.file.read())
    return f"/static/uploads/{name}"


def _normalize_status(value: Optional[str]) -> str:
    if not value:
        return "pending"
    return LEGACY_STATUS_MAP.get(value, value)


def _normalize_complaint(c: Complaint) -> Complaint:
    normalized = _normalize_status(c.status)
    if c.status != normalized:
        c.status = normalized
    return c


def _set_stage_timestamp(c: Complaint, status_value: str) -> None:
    now = datetime.utcnow()
    if status_value == "assigned" and not c.accepted_at:
        # reuse accepted_at column for assigned timestamp for compatibility
        c.accepted_at = now
    elif status_value == "in_progress" and not c.in_progress_at:
        c.in_progress_at = now
    elif status_value == "completed" and not c.completed_at:
        c.completed_at = now
    elif status_value == "escalated" and not c.escalated_at:
        c.escalated_at = now


def _apply_escalations(db: Session, rows: List[Complaint]) -> bool:
    now = datetime.utcnow()
    dirty = False
    for row in rows:
        _normalize_complaint(row)
        if row.status not in ("completed", "escalated") and row.deadline and row.deadline < now:
            row.status = "escalated"
            row.escalated_at = row.escalated_at or now
            row.updated_at = now
            dirty = True
    if dirty:
        db.commit()
    return dirty


def _credit_worker(db: Session, worker: User, amount: int, reason: str, complaint_id: Optional[int] = None, bin_id: Optional[int] = None) -> None:
    worker.total_collections = (worker.total_collections or 0) + 1
    worker.salary_bonus = (worker.salary_bonus or 0) + amount
    worker.wallet_balance = (worker.wallet_balance or 0) + amount
    worker.compliance_score = min(100, (worker.compliance_score or 0) + 1)
    db.add(worker)
    db.add(WalletTransaction(worker_id=worker.id, complaint_id=complaint_id, bin_id=bin_id, amount=amount, reason=reason))


def _serialize_complaint(c: Complaint) -> Complaint:
    return _normalize_complaint(c)


def _find_complaint(db: Session, complaint_id: int) -> Complaint:
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="complaint not found")
    return _normalize_complaint(c)


def _require_same_zone(current: User, zone_id: Optional[int]) -> None:
    if current.zone_id is None:
        raise HTTPException(status_code=403, detail="user is not assigned to a zone")
    if zone_id != current.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")


def _find_zone_for_complaint(
    db: Session,
    current: User,
    bin_obj: Optional[Bin],
    latitude: Optional[float],
    longitude: Optional[float],
    zone_id: Optional[int],
) -> Zone:
    selected_zone_id = zone_id
    if bin_obj and bin_obj.zone_id:
        selected_zone_id = bin_obj.zone_id
    elif selected_zone_id is None and latitude is not None and longitude is not None:
        nearest = None
        nearest_distance = None
        for candidate in db.query(Bin).filter(Bin.zone_id != None, Bin.latitude != None, Bin.longitude != None).all():
            distance = _haversine_meters(latitude, longitude, candidate.latitude, candidate.longitude)
            if distance is not None and (nearest_distance is None or distance < nearest_distance):
                nearest = candidate
                nearest_distance = distance
        if nearest:
            selected_zone_id = nearest.zone_id
    elif selected_zone_id is None:
        selected_zone_id = current.zone_id

    if selected_zone_id is None:
        raise HTTPException(status_code=400, detail="zoneId is required")
    _require_same_zone(current, selected_zone_id)
    zone = db.query(Zone).filter(Zone.id == selected_zone_id).first()
    if not zone:
        raise HTTPException(status_code=400, detail="invalid zoneId")
    return zone


def _payload_worker_coords(payload: QRVerifyPayload) -> tuple[Optional[float], Optional[float]]:
    lat = payload.workerLat if payload.workerLat is not None else payload.currentLat
    lng = payload.workerLng if payload.workerLng is not None else payload.currentLng
    return lat, lng


def _verified_worker_distance(db: Session, current: User, payload: QRVerifyPayload) -> float:
    worker_lat, worker_lng = _payload_worker_coords(payload)
    if worker_lat is None or worker_lng is None:
        loc = db.query(WorkerLocation).filter(WorkerLocation.user_id == current.id).first()
        if loc:
            worker_lat = loc.latitude
            worker_lng = loc.longitude
    if worker_lat is None or worker_lng is None:
        raise HTTPException(status_code=400, detail="worker GPS is not available")

    distance = _haversine_meters(worker_lat, worker_lng, payload.lat, payload.lng)
    if distance is None or distance >= 50:
        raise HTTPException(status_code=400, detail=f"GPS verification failed: worker is {round(distance or 0, 2)}m from bin")
    return distance


async def _broadcast_change(message: dict, background: Optional[BackgroundTasks]) -> None:
    if background is not None:
        background.add_task(broadcast, message)


@router.post("/complaints", response_model=ComplaintRead)
async def create_complaint(
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
    title: Optional[str] = Form(None),
    bin_id: Optional[int] = Form(None),
    bin_code: Optional[str] = Form(None),
    zone_id: Optional[int] = Form(None),
    location: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    image: Optional[UploadFile] = File(None),
):
    bin_obj = None
    if bin_id:
        bin_obj = db.query(Bin).filter(Bin.id == bin_id).first()
    elif bin_code:
        bin_obj = db.query(Bin).filter(Bin.bin_id == bin_code).first()
    if bin_obj:
        _require_same_zone(current, bin_obj.zone_id)

    zone = _find_zone_for_complaint(db, current, bin_obj, latitude, longitude, zone_id)

    image_path = None
    if image:
        image_path = _save_upload(image)

    comp = Complaint(
        title=title or (description[:80] if description else "Citizen complaint"),
        bin_id=bin_obj.id if bin_obj else None,
        zone_id=zone.id,
        reported_by=current.id,
        assigned_to=bin_obj.assigned_worker if bin_obj and bin_obj.assigned_worker else None,
        location=location or (bin_obj.location if bin_obj else None),
        description=description,
        image_path=image_path,
        latitude=latitude,
        longitude=longitude,
        status="pending",
        deadline=datetime.utcnow() + timedelta(hours=24),
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    await _broadcast_change({"type": "complaint_created", "complaint_id": comp.id}, background)
    return _serialize_complaint(comp)


@router.get("/complaints", response_model=List[ComplaintRead])
def list_complaints(db: Session = Depends(get_db), current: User = Depends(get_current_user), workerId: Optional[int] = None):
    """
    Return complaints. Admins and supervisors get all complaints.
    Workers get complaints assigned to them. Other users get their own reported complaints.
    """
    if current.zone_id is None:
        return []
    if workerId is not None:
        # allow admin/supervisor to fetch complaints for any worker
        if current.role in ("admin", "supervisor") or (current.role == "worker" and workerId == current.id):
            worker = db.query(User).filter(User.id == workerId, User.role == "worker", User.zone_id == current.zone_id).first()
            if not worker:
                raise HTTPException(status_code=404, detail="worker not found in this zone")
            rows = db.query(Complaint).filter(Complaint.assigned_to == workerId, Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
        else:
            raise HTTPException(status_code=403, detail="forbidden")
    else:
        if current.role in ("admin", "supervisor"):
            rows = db.query(Complaint).filter(Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
        elif current.role == "worker":
            rows = db.query(Complaint).filter(Complaint.assigned_to == current.id, Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
        else:
            rows = db.query(Complaint).filter(Complaint.reported_by == current.id, Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
    _apply_escalations(db, rows)
    return rows


@router.get("/complaints/worker/{worker_id}", response_model=List[ComplaintRead])
def worker_complaints(worker_id: int, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if current.role not in ("admin", "supervisor") and current.id != worker_id:
        raise HTTPException(status_code=403, detail="forbidden")
    worker = db.query(User).filter(User.id == worker_id, User.role == "worker", User.zone_id == current.zone_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="worker not found in this zone")
    rows = (
        db.query(Complaint)
        .filter(Complaint.assigned_to == worker_id, Complaint.zone_id == current.zone_id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    _apply_escalations(db, rows)
    return [_serialize_complaint(row) for row in rows]


@router.get("/complaints/user/{user_id}", response_model=List[ComplaintRead])
def user_complaints(user_id: int, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if current.role != "admin" and current.id != user_id:
        raise HTTPException(status_code=403, detail="forbidden")
    rows = db.query(Complaint).filter(Complaint.reported_by == user_id, Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
    _apply_escalations(db, rows)
    return [_serialize_complaint(row) for row in rows]


@router.get("/users/{user_id}/complaints", response_model=List[ComplaintRead])
def legacy_user_complaints(user_id: int, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return user_complaints(user_id, db, current)


@router.patch("/complaints/{complaint_id}/assign", response_model=ComplaintRead)
async def assign_complaint(
    complaint_id: int,
    payload: AssignPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(["admin", "supervisor"])),
):
    c = _find_complaint(db, complaint_id)
    _require_same_zone(user, c.zone_id)
    worker_id = (
        payload.assignedTo
        if payload.assignedTo is not None
        else payload.assigned_to
        if payload.assigned_to is not None
        else payload.assignedWorker
        if payload.assignedWorker is not None
        else payload.assignedWorkerId
        if payload.assignedWorkerId is not None
        else payload.workerId
    )
    if worker_id is not None:
        try:
            worker_id = int(worker_id)
        except Exception:
            raise HTTPException(status_code=400, detail="invalid worker id")
    if worker_id is not None:
        worker = db.query(User).filter(User.id == worker_id, User.role == "worker", User.zone_id == user.zone_id).first()
        if not worker:
            raise HTTPException(status_code=404, detail="worker not found in this zone")
        c.assigned_to = worker_id
        # set to assigned stage when assigned
        c.status = "assigned"
        _set_stage_timestamp(c, "assigned")
    else:
        # unassign -> revert to pending
        c.assigned_to = None
        c.status = "pending"
    c.updated_at = datetime.utcnow()
    db.add(c)
    db.commit()
    db.refresh(c)
    await _broadcast_change({"type": "complaint_assigned", "complaint_id": c.id, "assigned_to": c.assigned_to}, background)
    return _serialize_complaint(c)


@router.patch("/complaints/{complaint_id}", response_model=ComplaintRead)
async def patch_complaint(
    complaint_id: int,
    payload: ComplaintPatchPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    worker_id = (
        payload.assignedWorkerId
        if payload.assignedWorkerId is not None
        else payload.assignedWorker
        if payload.assignedWorker is not None
        else payload.assignedTo
        if payload.assignedTo is not None
        else payload.assigned_to
        if payload.assigned_to is not None
        else payload.workerId
    )
    if worker_id is not None:
        if current.role not in ("admin", "supervisor"):
            raise HTTPException(status_code=403, detail="forbidden")
        return await assign_complaint(complaint_id, AssignPayload(assignedWorkerId=worker_id), background, db, current)

    if payload.status is not None:
        if payload.verification and payload.status == "completed":
            c = _find_complaint(db, complaint_id)
            _require_same_zone(current, c.zone_id)
            if current.role == "worker" and c.assigned_to != current.id:
                raise HTTPException(status_code=403, detail="complaint is not assigned to this worker")
            c.qr_verified_at = c.qr_verified_at or datetime.utcnow()
            db.add(c)
            db.commit()
        return await update_complaint_status(complaint_id, StatusPayload(status=payload.status), background, db, current)

    c = _find_complaint(db, complaint_id)
    _require_same_zone(current, c.zone_id)
    return _serialize_complaint(c)


@router.patch("/complaints/{complaint_id}/assign-worker", response_model=ComplaintRead)
async def assign_worker_alias(
    complaint_id: int,
    payload: AssignPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(["admin", "supervisor"])),
):
    return await assign_complaint(complaint_id, payload, background, db, user)


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintRead)
async def update_complaint_status(
    complaint_id: int,
    payload: StatusPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    requested = _normalize_status(payload.status)
    if requested not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of {', '.join(VALID_STATUSES)}")

    c = _find_complaint(db, complaint_id)
    _require_same_zone(current, c.zone_id)
    if current.role == "worker":
        if c.assigned_to != current.id:
            raise HTTPException(status_code=403, detail="complaint is not assigned to this worker")
        allowed_next = NEXT_STATUS.get(c.status)
        if requested != allowed_next:
            raise HTTPException(status_code=400, detail=f"next status must be {allowed_next}")
        # completing a job must be backed by QR+GPS verification
        if requested == "completed" and not c.qr_verified_at:
            raise HTTPException(status_code=400, detail="complaint cannot be completed until QR+GPS verification is performed")
    elif current.role not in ("admin", "supervisor"):
        raise HTTPException(status_code=403, detail="forbidden")

    c.status = requested
    _set_stage_timestamp(c, requested)
    c.updated_at = datetime.utcnow()
    db.add(c)
    db.commit()
    db.refresh(c)
    await _broadcast_change({"type": "complaint_status_updated", "complaint_id": c.id, "status": c.status}, background)
    return _serialize_complaint(c)


@router.post("/complaints/{complaint_id}/verify")
async def verify_complaint(
    complaint_id: int,
    background: BackgroundTasks,
    assign_to: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(["admin", "supervisor"])),
):
    c = _find_complaint(db, complaint_id)
    _require_same_zone(user, c.zone_id)
    c.status = "assigned"
    _set_stage_timestamp(c, "assigned")
    if assign_to:
        worker = db.query(User).filter(User.id == assign_to, User.role == "worker", User.zone_id == user.zone_id).first()
        if not worker:
            raise HTTPException(status_code=404, detail="worker not found in this zone")
        c.assigned_to = assign_to
    c.updated_at = datetime.utcnow()
    db.add(c)
    db.commit()
    db.refresh(c)
    await _broadcast_change({"type": "complaint_verified", "complaint_id": c.id, "assigned_to": c.assigned_to}, background)
    return _serialize_complaint(c)


@router.post("/complaints/{complaint_id}/resolve")
async def resolve_complaint(
    complaint_id: int,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(["admin", "supervisor"])),
):
    return await update_complaint_status(complaint_id, StatusPayload(status="completed"), background, db, user)


@router.post("/complaints/{complaint_id}/qr-verify", response_model=ComplaintRead)
async def verify_qr_collection(
    complaint_id: int,
    payload: QRVerifyPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    if current.role != "worker":
        raise HTTPException(status_code=403, detail="only workers can verify collection")
    c = _find_complaint(db, complaint_id)
    _require_same_zone(current, c.zone_id)
    if c.assigned_to != current.id:
        raise HTTPException(status_code=403, detail="complaint is not assigned to this worker")
    if c.status == "completed":
        raise HTTPException(status_code=400, detail="complaint already completed")

    bin_obj = None
    if c.bin_id:
        bin_obj = db.query(Bin).filter(Bin.id == c.bin_id).first()
    if not bin_obj:
        bin_obj = db.query(Bin).filter(Bin.bin_id == payload.binId).first()
    if not bin_obj or bin_obj.bin_id != payload.binId:
        raise HTTPException(status_code=400, detail="QR bin does not match complaint")
    _require_same_zone(current, bin_obj.zone_id)

    distance = _verified_worker_distance(db, current, payload)

    c.status = "completed"
    c.qr_verified_at = datetime.utcnow()
    _set_stage_timestamp(c, "completed")
    c.updated_at = datetime.utcnow()
    if bin_obj:
        bin_obj.last_collected = datetime.utcnow()
        bin_obj.collection_count = (bin_obj.collection_count or 0) + 1
        db.add(bin_obj)
        db.add(CollectionHistory(bin_id=bin_obj.id, collected_by=current.id, note=f"Complaint #{c.id} QR+GPS verified"))
    _credit_worker(db, current, 2, "Complaint QR+GPS verified", complaint_id=c.id, bin_id=bin_obj.id if bin_obj else None)
    db.add(c)
    db.commit()
    db.refresh(c)
    await _broadcast_change(
        {
            "type": "qr_collection_verified",
            "complaint_id": c.id,
            "worker_id": current.id,
            "distance_m": distance,
            "reward_inr": 2,
        },
        background,
    )
    return _serialize_complaint(c)


@router.post("/qr/verify")
async def verify_qr(
    payload: QRVerifyPayload,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    if current.role != "worker":
        raise HTTPException(status_code=403, detail="only workers can verify QR collections")

    complaint_id = payload.complaintId or payload.complaint_id
    if complaint_id:
        complaint = await verify_qr_collection(complaint_id, payload, background, db, current)
        return {"type": "complaint", "complaint": complaint}

    bin_obj = db.query(Bin).filter(Bin.bin_id == payload.binId).first()
    if not bin_obj:
        raise HTTPException(status_code=404, detail="bin not found")
    _require_same_zone(current, bin_obj.zone_id)

    distance = _verified_worker_distance(db, current, payload)

    bin_obj.last_collected = datetime.utcnow()
    bin_obj.collection_count = (bin_obj.collection_count or 0) + 1
    db.add(bin_obj)
    history = CollectionHistory(bin_id=bin_obj.id, collected_by=current.id, note="Independent QR+GPS collection")
    db.add(history)
    _credit_worker(db, current, 2, "Independent bin QR+GPS collection", bin_id=bin_obj.id)
    db.commit()
    db.refresh(history)
    await _broadcast_change(
        {"type": "independent_collection_verified", "bin_id": bin_obj.id, "worker_id": current.id, "distance_m": distance, "reward_inr": 2},
        background,
    )
    return {"type": "independent_collection", "historyId": history.id, "binId": bin_obj.bin_id, "distance_m": distance, "reward_inr": 2}


@router.get("/worker/dashboard")
def worker_dashboard(db: Session = Depends(get_db), current: User = Depends(require_roles(["worker"]))):
    complaints = db.query(Complaint).filter(Complaint.assigned_to == current.id, Complaint.zone_id == current.zone_id).order_by(Complaint.created_at.desc()).all()
    _apply_escalations(db, complaints)
    location = db.query(WorkerLocation).filter(WorkerLocation.user_id == current.id).first()
    transactions = (
        db.query(WalletTransaction)
        .filter(WalletTransaction.worker_id == current.id)
        .order_by(WalletTransaction.created_at.desc())
        .limit(25)
        .all()
    )
    return {
        "worker": {
            "id": current.id,
            "name": current.name,
            "walletBalance": current.wallet_balance or 0,
            "totalEarnings": current.wallet_balance or 0,
            "totalCollections": current.total_collections or 0,
            "complianceScore": current.compliance_score or 0,
            "gps": {"lat": location.latitude, "lng": location.longitude} if location else None,
        },
        "active": [_serialize_complaint(c) for c in complaints if c.status != "completed"],
        "history": [_serialize_complaint(c) for c in complaints if c.status == "completed"],
        "transactions": [
            {"id": tx.id, "amount": tx.amount, "reason": tx.reason, "createdAt": tx.created_at, "complaintId": tx.complaint_id, "binId": tx.bin_id}
            for tx in transactions
        ],
    }


@router.post("/qr/decode")
async def decode_qr(image: UploadFile = File(...), user: User = Depends(get_current_user)):
    try:
        import cv2
    except ImportError:
        raise HTTPException(status_code=503, detail="OpenCV is not installed on the backend")

    content = await image.read()
    suffix = os.path.splitext(image.filename or "")[1] or ".jpg"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(content)
        tmp_path = tmp.name
    try:
        frame = cv2.imread(tmp_path)
        detector = cv2.QRCodeDetector()
        data, bbox, _ = detector.detectAndDecode(frame)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
    if not data:
        raise HTTPException(status_code=400, detail="no QR code detected")
    try:
        parsed = json.loads(data)
    except json.JSONDecodeError:
        try:
            parsed = json.loads(base64.b64decode(data).decode("utf-8"))
        except Exception:
            parsed = {"raw": data}
    # normalize common key names so frontend and verify endpoints can rely on camelCase
    if isinstance(parsed, dict):
        if "bin_id" in parsed and "binId" not in parsed:
            parsed["binId"] = parsed.get("bin_id")
        if "latitude" in parsed and "lat" not in parsed:
            parsed["lat"] = parsed.get("latitude")
        if "longitude" in parsed and "lng" not in parsed:
            parsed["lng"] = parsed.get("longitude")
    return {"data": parsed}
