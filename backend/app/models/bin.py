from sqlalchemy import Boolean, Column, Integer, String, Float, DateTime, func, ForeignKey
from sqlalchemy.orm import relationship
from app.models.base import Base
from datetime import datetime


class Bin(Base):
    __tablename__ = 'bins'

    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(String(128), unique=True, nullable=False, index=True)
    zone_id = Column(Integer, ForeignKey('zones.id'), nullable=True)
    qr_code = Column(String(2048), nullable=True)
    location = Column(String(255), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    zone = Column(String(100), nullable=True)
    fill_status = Column(Integer, default=0)
    assigned_worker = Column(Integer, ForeignKey('users.id'), nullable=True)
    last_collected = Column(DateTime, nullable=True)
    collection_count = Column(Integer, default=0)
    status = Column(String(50), default='active')
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    assigned = relationship('User', backref='bins')
    zone_ref = relationship('Zone')

    @property
    def zoneId(self):
        return self.zone_id

    @property
    def zoneName(self):
        return self.zone_ref.name if self.zone_ref else self.zone


class CollectionHistory(Base):
    __tablename__ = 'collection_history'

    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey('bins.id'), nullable=False)
    collected_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    note = Column(String(512), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    bin = relationship('Bin', backref='history')


class CollectionAttempt(Base):
    __tablename__ = 'collection_attempts'

    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey('bins.id'), nullable=False)
    attempted_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    distance_m = Column(Float, nullable=True)
    image_path = Column(String(512), nullable=True)
    verified = Column(Boolean, default=False)
    suspicious = Column(Boolean, default=False)
    reason = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Anomaly(Base):
    __tablename__ = 'anomalies'

    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey('bins.id'), nullable=True)
    reported_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    details = Column(String(1024), nullable=True)
    resolved = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
