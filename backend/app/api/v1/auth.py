from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.schemas.auth import UserCreate, Token, LoginForm, UserRead
from app.models.user import User, RoleEnum
from app.models.zone import Zone
from app.core import security
from app.db import SessionLocal
from typing import List, Optional
from fastapi import Depends
from .dependencies import get_current_user
from .dependencies import require_roles, get_active_user
import logging

router = APIRouter()
LOG = logging.getLogger(__name__)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _token_extra(user: User) -> dict:
    return {"userId": user.id, "role": user.role, "zoneId": user.zone_id}


@router.post("/auth/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(request: Request, payload: UserCreate, db: Session = Depends(get_db)):
    # Debug: read incoming JSON (do not log passwords in production)
    try:
        json_body = await request.json()
    except Exception:
        json_body = None
    LOG.info(f"Register called from {request.client.host if request.client else 'unknown'} - keys={list(json_body.keys()) if json_body else 'N/A'} email={payload.email} role={payload.role}")

    if not payload.email or not payload.password or not payload.name:
        LOG.warning("Registration missing email or password")
        raise HTTPException(status_code=400, detail="Missing name, email, or password")
    if payload.zone_id is None:
        raise HTTPException(status_code=400, detail="zoneId is required")
    zone = db.query(Zone).filter(Zone.id == payload.zone_id).first()
    if not zone:
        raise HTTPException(status_code=400, detail="invalid zoneId")

    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        LOG.info(f"Registration attempt for existing email: {payload.email}")
        raise HTTPException(status_code=400, detail="Email already registered")

    # Build user record
    try:
        user = User(
            email=payload.email,
            name=payload.name,
            phone=payload.phone,
            worker_id=payload.worker_id,
            assigned_zone=zone.name,
            zone_id=zone.id,
            zone_name=zone.name,
            compliance_score=payload.compliance_score or 0,
            total_collections=payload.total_collections or 0,
            salary_bonus=payload.salary_bonus or 0,
            wallet_balance=payload.wallet_balance or 0,
            hashed_password=security.get_password_hash(payload.password),
            role=(payload.role.value if isinstance(payload.role, RoleEnum) else (payload.role or RoleEnum.citizen.value)),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        LOG.info(f"User created: {user.email} id={user.id}")
        return user
    except Exception as e:
        LOG.exception("Error creating user")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/auth/login", response_model=Token)
def login(form: LoginForm, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username).first()
    if not user or not security.verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    access_token = security.create_access_token(subject=str(user.id), extra=_token_extra(user))
    refresh_token = security.create_refresh_token(subject=str(user.id), extra=_token_extra(user))
    user.refresh_token = refresh_token
    db.add(user)
    db.commit()
    return {"access_token": access_token, "token_type": "bearer", "refresh_token": refresh_token, "user": user}


@router.post("/auth/refresh", response_model=Token)
def refresh_token(refresh_token: dict, db: Session = Depends(get_db)):
    token = refresh_token.get("refresh_token") if isinstance(refresh_token, dict) else None
    if not token:
        raise HTTPException(status_code=400, detail="Missing refresh token")
    try:
        payload = security.decode_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user or user.refresh_token != token:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    access_token = security.create_access_token(subject=str(user.id), extra=_token_extra(user))
    new_refresh = security.create_refresh_token(subject=str(user.id), extra=_token_extra(user))
    user.refresh_token = new_refresh
    db.add(user)
    db.commit()
    return {"access_token": access_token, "token_type": "bearer", "refresh_token": new_refresh, "user": user}


@router.get("/auth/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/me", response_model=UserRead)
def me_alias(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/users", response_model=List[UserRead])
def list_users(role: Optional[str] = None, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["admin", "supervisor"]))):
    query = db.query(User)
    if current_user.zone_id is None:
        return []
    query = query.filter(User.zone_id == current_user.zone_id)
    if role:
        query = query.filter(User.role == role)
    return query.order_by(User.name.asc(), User.id.asc()).all()


@router.get("/workers", response_model=List[UserRead])
def list_workers(db: Session = Depends(get_db), current_user: User = Depends(require_roles(["admin", "supervisor"]))):
    return list_users("worker", db, current_user)


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "supervisor") and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="forbidden")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.zone_id != current_user.zone_id:
        raise HTTPException(status_code=403, detail="cross-zone access denied")
    if "salaryBonus" in payload:
        user.salary_bonus = int(payload["salaryBonus"] or 0)
        user.wallet_balance = user.salary_bonus
    if "salary_bonus" in payload:
        user.salary_bonus = int(payload["salary_bonus"] or 0)
        user.wallet_balance = user.salary_bonus
    if "walletBalance" in payload:
        user.wallet_balance = int(payload["walletBalance"] or 0)
    if "totalEarnings" in payload:
        user.wallet_balance = int(payload["totalEarnings"] or 0)
        user.salary_bonus = user.wallet_balance
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/auth/admin-only")
def admin_only(user: User = Depends(require_roles(["admin"]))):
    return {"message": "welcome admin", "user_id": user.id}
