from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import logging

from app.api import api_router
from app.core.config import settings
from app.db import engine
from app.models.base import Base
from app.models import bin, complaint, location, user, wallet, zone  # noqa: F401
from sqlalchemy import inspect, text

LOG = logging.getLogger("uvicorn.error")


def create_app() -> FastAPI:
    app = FastAPI(title="Urban Waste Intelligence - Backend")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.frontend_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.mount("/static", StaticFiles(directory="app/static"), name="static")

    @app.on_event("startup")
    def on_startup() -> None:
        Base.metadata.create_all(bind=engine)
        _ensure_runtime_columns()

    app.include_router(api_router, prefix="/api")
    LOG.info("CORS allow_origins=%s", settings.frontend_origins)
    return app


def _ensure_runtime_columns() -> None:
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    if "complaints" not in table_names:
        existing = set()
    else:
        existing = {column["name"] for column in inspector.get_columns("complaints")}
    statements = []
    complaint_columns = {
        "title": "VARCHAR(255)",
        "zone_id": "INTEGER",
        "location": "VARCHAR(255)",
        "deadline": "DATETIME",
        "accepted_at": "DATETIME",
        "in_progress_at": "DATETIME",
        "completed_at": "DATETIME",
        "escalated_at": "DATETIME",
        "qr_verified_at": "DATETIME",
    }
    for name, column_type in complaint_columns.items():
        if "complaints" in table_names and name not in existing:
            statements.append(f"ALTER TABLE complaints ADD COLUMN {name} {column_type}")

    if "users" in table_names:
        user_existing = {column["name"] for column in inspector.get_columns("users")}
        if "wallet_balance" not in user_existing:
            statements.append("ALTER TABLE users ADD COLUMN wallet_balance INTEGER DEFAULT 0")
        if "zone_id" not in user_existing:
            statements.append("ALTER TABLE users ADD COLUMN zone_id INTEGER")
        if "zone_name" not in user_existing:
            statements.append("ALTER TABLE users ADD COLUMN zone_name VARCHAR(255)")
    if "bins" in table_names:
        bin_existing = {column["name"] for column in inspector.get_columns("bins")}
        if "zone_id" not in bin_existing:
            statements.append("ALTER TABLE bins ADD COLUMN zone_id INTEGER")

    with engine.begin() as conn:
        for statement in statements:
            conn.execute(text(statement))
        if "zones" in table_names:
            conn.execute(text("INSERT INTO zones (name, state, country) SELECT 'Solapur', 'Maharashtra', 'India' WHERE NOT EXISTS (SELECT 1 FROM zones WHERE name='Solapur')"))
            conn.execute(text("INSERT INTO zones (name, state, country) SELECT 'Bengaluru', 'Karnataka', 'India' WHERE NOT EXISTS (SELECT 1 FROM zones WHERE name='Bengaluru')"))
            conn.execute(text("INSERT INTO zones (name, state, country) SELECT 'Mumbai', 'Maharashtra', 'India' WHERE NOT EXISTS (SELECT 1 FROM zones WHERE name='Mumbai')"))
        if "complaints" in table_names:
            conn.execute(text("UPDATE complaints SET status='pending' WHERE status IS NULL OR status='new'"))
            conn.execute(text("UPDATE complaints SET status='assigned' WHERE status='verified' OR status='accepted'"))
            conn.execute(text("UPDATE complaints SET status='completed' WHERE status='resolved'"))
        if "users" in table_names:
            conn.execute(text("UPDATE users SET wallet_balance=salary_bonus WHERE wallet_balance IS NULL"))
        if "zones" in table_names:
            if "users" in table_names:
                conn.execute(text("INSERT INTO zones (name, country) SELECT DISTINCT assigned_zone, 'India' FROM users WHERE assigned_zone IS NOT NULL AND assigned_zone != '' AND assigned_zone NOT IN (SELECT name FROM zones)"))
                conn.execute(text("UPDATE users SET zone_id=(SELECT zones.id FROM zones WHERE zones.name=users.assigned_zone), zone_name=assigned_zone WHERE zone_id IS NULL AND assigned_zone IS NOT NULL AND assigned_zone != ''"))
                conn.execute(text("UPDATE users SET zone_name=(SELECT zones.name FROM zones WHERE zones.id=users.zone_id) WHERE zone_id IS NOT NULL AND (zone_name IS NULL OR zone_name='')"))
            if "bins" in table_names:
                conn.execute(text("INSERT INTO zones (name, country) SELECT DISTINCT zone, 'India' FROM bins WHERE zone IS NOT NULL AND zone != '' AND zone NOT IN (SELECT name FROM zones)"))
                conn.execute(text("UPDATE bins SET zone_id=(SELECT zones.id FROM zones WHERE zones.name=bins.zone) WHERE zone_id IS NULL AND zone IS NOT NULL AND zone != ''"))
            if "complaints" in table_names and "bins" in table_names:
                conn.execute(text("UPDATE complaints SET zone_id=(SELECT bins.zone_id FROM bins WHERE bins.id=complaints.bin_id) WHERE zone_id IS NULL AND bin_id IS NOT NULL"))
                conn.execute(text("UPDATE complaints SET zone_id=(SELECT users.zone_id FROM users WHERE users.id=complaints.reported_by) WHERE zone_id IS NULL AND reported_by IS NOT NULL"))


app = create_app()
