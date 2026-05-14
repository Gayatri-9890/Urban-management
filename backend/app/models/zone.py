from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.sql import func

from app.models.base import Base


class Zone(Base):
    __tablename__ = "zones"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True, index=True)
    state = Column(String(255), nullable=True)
    country = Column(String(255), nullable=True, default="India")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
