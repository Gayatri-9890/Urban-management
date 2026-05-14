from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

try:
    from pydantic import ConfigDict
except ImportError:
    ConfigDict = None


if ConfigDict:
    class ORMBaseModel(BaseModel):
        model_config = ConfigDict(from_attributes=True, populate_by_name=True)
else:
    class ORMBaseModel(BaseModel):
        class Config:
            orm_mode = True
            allow_population_by_field_name = True


class BinCreate(BaseModel):
    bin_id: str
    location: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    zone_id: Optional[int] = None
    zoneId: Optional[int] = None
    zone: Optional[str]
    assigned_worker: Optional[int]


class BinUpdate(BaseModel):
    location: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    zone_id: Optional[int] = None
    zoneId: Optional[int] = None
    zone: Optional[str]
    fill_status: Optional[int]
    assigned_worker: Optional[int]
    status: Optional[str]


class BinRead(ORMBaseModel):
    id: int
    bin_id: str
    zone_id: Optional[int] = None
    zoneId: Optional[int] = None
    zoneName: Optional[str] = None
    qr_code: Optional[str]
    location: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    zone: Optional[str]
    fill_status: int
    assigned_worker: Optional[int]
    last_collected: Optional[datetime]
    collection_count: int = Field(..., alias='collectionCount')
    status: str
    created_at: Optional[datetime]


class CollectionCreate(BaseModel):
    collected_by: Optional[int]
    note: Optional[str]


class CollectionRead(ORMBaseModel):
    id: int
    bin_id: int
    collected_by: Optional[int]
    note: Optional[str]
    created_at: datetime
