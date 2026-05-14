from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Complaint(Base):
    __tablename__ = 'complaints'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=True)
    bin_id = Column(Integer, ForeignKey('bins.id'), nullable=True)
    zone_id = Column(Integer, ForeignKey('zones.id'), nullable=True)
    reported_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    location = Column(String(255), nullable=True)
    description = Column(String(1024), nullable=True)
    image_path = Column(String(512), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    status = Column(String(50), default='pending')  # pending, accepted, in_progress, completed, escalated
    assigned_to = Column(Integer, ForeignKey('users.id'), nullable=True)
    response_time_seconds = Column(Integer, nullable=True)
    deadline = Column(DateTime(timezone=True), nullable=True)
    accepted_at = Column(DateTime(timezone=True), nullable=True)
    in_progress_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    escalated_at = Column(DateTime(timezone=True), nullable=True)
    qr_verified_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    bin = relationship('Bin')
    zone = relationship('Zone')

    @property
    def binId(self):
        return self.bin_id

    @property
    def zoneId(self):
        return self.zone_id

    @property
    def zoneName(self):
        return self.zone.name if self.zone else None

    @property
    def createdBy(self):
        return self.reported_by

    @property
    def assignedTo(self):
        return self.assigned_to

    @property
    def image(self):
        return self.image_path

    @property
    def imageUrl(self):
        return self.image_path

    @property
    def lat(self):
        return self.latitude

    @property
    def lng(self):
        return self.longitude

    @property
    def createdAt(self):
        return self.created_at

    @property
    def updatedAt(self):
        return self.updated_at

    @property
    def assignedWorker(self):
        return self.assigned_to

    @property
    def assignedWorkerId(self):
        return self.assigned_to
