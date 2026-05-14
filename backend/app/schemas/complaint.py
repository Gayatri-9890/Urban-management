from pydantic import BaseModel
from typing import Optional
from datetime import datetime

try:
    from pydantic import ConfigDict
except ImportError:
    ConfigDict = None


if ConfigDict:
    class ORMBaseModel(BaseModel):
        model_config = ConfigDict(from_attributes=True)
else:
    class ORMBaseModel(BaseModel):
        class Config:
            orm_mode = True


class ComplaintCreate(BaseModel):
    title: Optional[str] = None
    bin_id: Optional[int]
    bin_code: Optional[str]
    location: Optional[str] = None
    description: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]


class ComplaintRead(ORMBaseModel):
    id: int
    title: Optional[str] = None
    bin_id: Optional[int] = None
    binId: Optional[int] = None
    zone_id: Optional[int] = None
    zoneId: Optional[int] = None
    zoneName: Optional[str] = None
    reported_by: Optional[int] = None
    createdBy: Optional[int] = None
    location: Optional[str] = None
    description: Optional[str]
    image_path: Optional[str] = None
    image: Optional[str] = None
    imageUrl: Optional[str] = None
    latitude: Optional[float]
    longitude: Optional[float]
    lat: Optional[float] = None
    lng: Optional[float] = None
    status: str
    assigned_to: Optional[int] = None
    assignedTo: Optional[int] = None
    assignedWorker: Optional[int] = None
    assignedWorkerId: Optional[int] = None
    deadline: Optional[datetime] = None
    accepted_at: Optional[datetime] = None
    in_progress_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    escalated_at: Optional[datetime] = None
    qr_verified_at: Optional[datetime] = None
    created_at: datetime
    createdAt: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    updatedAt: Optional[datetime] = None
