"""
Modèles SQLAlchemy pour la base de données
Tables: Zone, Camera, Detection
"""

from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class Zone(Base):
    """
    Modèle Zone - Représente une zone géographique à surveiller
    Relations: 1 Zone -> N Cameras
    """
    __tablename__ = "zones"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False, index=True)
    description = Column(String, nullable=True)
    location = Column(String, nullable=True)  # Coordonnées GPS ou adresse
    cleanliness_score = Column(Float, default=100.0)  # Score de propreté 0-100
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    color = Column(String, default="#3b82f6")  # Couleur pour la carte
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relations
    cameras = relationship("Camera", back_populates="zone", cascade="all, delete-orphan")
    detections = relationship("Detection", back_populates="zone")
    
    def __repr__(self):
        return f"<Zone {self.name} (Score: {self.cleanliness_score})>"


class Camera(Base):
    """
    Modèle Camera - Représente une caméra de surveillance
    Relations: N Cameras -> 1 Zone
    """
    __tablename__ = "cameras"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    zone_id = Column(Integer, ForeignKey("zones.id"), nullable=False)
    stream_url = Column(String, nullable=False)  # URL RTSP ou HTTP
    stream_type = Column(String, default="rtsp")  # rtsp, http, file
    status = Column(String, default="inactive")  # active, inactive, error
    is_active = Column(Boolean, default=True)
    
    # Paramètres de détection
    detection_threshold = Column(Float, default=0.5)  # Seuil de confiance
    sensitivity = Column(Float, default=0.7)  # Sensibilité générale
    fps = Column(Integer, default=10)  # Frames par seconde à traiter
    resolution = Column(String, default="1280x720")
    
    # Métadonnées
    last_detection_at = Column(DateTime, nullable=True)
    total_detections = Column(Integer, default=0)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relations
    zone = relationship("Zone", back_populates="cameras")
    detections = relationship("Detection", back_populates="camera", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Camera {self.name} in Zone {self.zone_id} ({self.status})>"


class Detection(Base):
    """
    Modèle Detection - Représente une détection de tache
    Relations: N Detections -> 1 Camera, N Detections -> 1 Zone
    """
    __tablename__ = "detections"
    
    id = Column(Integer, primary_key=True, index=True)
    camera_id = Column(Integer, ForeignKey("cameras.id"), nullable=True)
    zone_id = Column(Integer, ForeignKey("zones.id"), nullable=True)
    
    # Données de détection
    class_name = Column(String, nullable=False)  # Type de déchet détecté
    confidence = Column(Float, nullable=False)  # Niveau de confiance
    bbox = Column(JSON, nullable=True)  # Bounding box [x, y, w, h]
    image_path = Column(String, nullable=True)  # Chemin vers l'image annotée
    
    # Métadonnées
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    frame_number = Column(Integer, nullable=True)
    severity = Column(String, default="low")  # low, medium, high, critical
    
    # Relations
    camera = relationship("Camera", back_populates="detections")
    zone = relationship("Zone", back_populates="detections")
    
    def __repr__(self):
        return f"<Detection {self.class_name} at {self.timestamp} (confidence: {self.confidence})>"


class Statistics(Base):
    """
    Modèle Statistics - Statistiques agrégées par jour/heure
    Permet des requêtes rapides pour le dashboard
    """
    __tablename__ = "statistics"
    
    id = Column(Integer, primary_key=True, index=True)
    zone_id = Column(Integer, ForeignKey("zones.id"), nullable=True)
    date = Column(DateTime, nullable=False, index=True)
    period = Column(String, default="hour")  # hour, day, week, month
    
    # Métriques
    total_detections = Column(Integer, default=0)
    avg_confidence = Column(Float, default=0.0)
    cleanliness_score = Column(Float, default=100.0)
    detections_by_class = Column(JSON, default={})  # {"plastic": 10, "paper": 5}
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f"<Statistics zone={self.zone_id} date={self.date} detections={self.total_detections}>"
