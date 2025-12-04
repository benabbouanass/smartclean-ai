"""
Schémas Pydantic pour la validation des données API
Séparation: Request schemas, Response schemas, Update schemas
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, List, Dict, Any
from datetime import datetime

# ============= ZONE SCHEMAS =============

class ZoneBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    color: str = "#3b82f6"

class ZoneCreate(ZoneBase):
    pass

class ZoneUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    color: Optional[str] = None
    cleanliness_score: Optional[float] = Field(None, ge=0, le=100)

class ZoneResponse(ZoneBase):
    id: int
    cleanliness_score: float
    created_at: datetime
    updated_at: datetime
    camera_count: int = 0
    last_detection: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# ============= CAMERA SCHEMAS =============

class CameraBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    zone_id: int
    stream_url: str = Field(..., min_length=1)
    stream_type: str = Field(default="rtsp", pattern="^(rtsp|http|file)$")
    detection_threshold: float = Field(default=0.5, ge=0, le=1)
    sensitivity: float = Field(default=0.7, ge=0, le=1)
    fps: int = Field(default=10, ge=1, le=60)
    resolution: str = "1280x720"
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)

class CameraCreate(CameraBase):
    pass

class CameraUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    zone_id: Optional[int] = None
    stream_url: Optional[str] = None
    stream_type: Optional[str] = Field(None, pattern="^(rtsp|http|file)$")
    status: Optional[str] = Field(None, pattern="^(active|inactive|error)$")
    is_active: Optional[bool] = None
    detection_threshold: Optional[float] = Field(None, ge=0, le=1)
    sensitivity: Optional[float] = Field(None, ge=0, le=1)
    fps: Optional[int] = Field(None, ge=1, le=60)
    resolution: Optional[str] = None

class CameraResponse(CameraBase):
    id: int
    status: str
    is_active: bool
    last_detection_at: Optional[datetime]
    total_detections: int
    created_at: datetime
    updated_at: datetime
    zone_name: Optional[str] = None
    
    class Config:
        from_attributes = True

# ============= DETECTION SCHEMAS =============

class DetectionBase(BaseModel):
    camera_id: int
    zone_id: int
    class_name: str
    confidence: float = Field(..., ge=0, le=1)
    bbox: Optional[Dict[str, float]] = None
    severity: str = Field(default="low", pattern="^(low|medium|high|critical)$")

class DetectionCreate(DetectionBase):
    image_path: Optional[str] = None
    frame_number: Optional[int] = None

class DetectionResponse(DetectionBase):
    id: int
    timestamp: datetime
    image_path: Optional[str]
    frame_number: Optional[int]
    camera_name: Optional[str] = None
    zone_name: Optional[str] = None
    
    class Config:
        from_attributes = True

class DetectionFilter(BaseModel):
    zone_id: Optional[int] = None
    camera_id: Optional[int] = None
    class_name: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    min_confidence: Optional[float] = Field(None, ge=0, le=1)
    severity: Optional[str] = None
    limit: int = Field(default=100, ge=1, le=1000)
    offset: int = Field(default=0, ge=0)

# ============= DASHBOARD SCHEMAS =============

class DashboardStats(BaseModel):
    total_zones: int
    total_cameras: int
    active_cameras: int
    total_detections_today: int
    avg_cleanliness_score: float
    detections_by_zone: Dict[str, int]
    detections_by_class: Dict[str, int]
    detections_timeline: List[Dict[str, Any]]
    top_zones_by_detections: List[Dict[str, Any]]
    alerts: List[Dict[str, Any]]

class ZoneStats(BaseModel):
    zone_id: int
    zone_name: str
    cleanliness_score: float
    total_cameras: int
    active_cameras: int
    total_detections: int
    detections_today: int
    last_detection: Optional[datetime]
    detection_trend: List[Dict[str, Any]]

# ============= WEBSOCKET SCHEMAS =============

class StreamFrame(BaseModel):
    camera_id: int
    frame_data: str  # Base64 encoded image
    timestamp: datetime
    detections: List[Dict[str, Any]]
    fps: float

class StreamStats(BaseModel):
    camera_id: int
    zone_id: int
    active_detections: int
    avg_confidence: float
    fps: float
    status: str
