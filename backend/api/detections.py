"""
API Router pour la gestion des Détections
Historique, filtres, recherche
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from models.database import get_db
from models.schemas import Detection, Camera, Zone
from models.pydantic_schemas import DetectionResponse, DetectionFilter

router = APIRouter()

@router.get("/", response_model=List[DetectionResponse])
async def get_detections(
    skip: int = 0,
    limit: int = 100,
    zone_id: Optional[int] = None,
    camera_id: Optional[int] = None,
    class_name: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    min_confidence: Optional[float] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Récupérer les détections avec filtres multiples
    """
    query = db.query(Detection)
    
    # Appliquer les filtres
    if zone_id:
        query = query.filter(Detection.zone_id == zone_id)
    
    if camera_id:
        query = query.filter(Detection.camera_id == camera_id)
    
    if class_name:
        query = query.filter(Detection.class_name.contains(class_name))
    
    if start_date:
        query = query.filter(Detection.timestamp >= start_date)
    
    if end_date:
        query = query.filter(Detection.timestamp <= end_date)
    
    if min_confidence:
        query = query.filter(Detection.confidence >= min_confidence)
    
    if severity:
        query = query.filter(Detection.severity == severity)
    
    # Trier par date décroissante
    detections = query.order_by(Detection.timestamp.desc()).offset(skip).limit(limit).all()
    
    # Enrichir avec les noms
    result = []
    for detection in detections:
        camera = db.query(Camera).filter(Camera.id == detection.camera_id).first()
        zone = db.query(Zone).filter(Zone.id == detection.zone_id).first()
        
        detection_dict = {
            **detection.__dict__,
            'camera_name': camera.name if camera else None,
            'zone_name': zone.name if zone else None
        }
        result.append(DetectionResponse(**detection_dict))
    
    return result

@router.get("/{detection_id}", response_model=DetectionResponse)
async def get_detection(detection_id: int, db: Session = Depends(get_db)):
    """Récupérer une détection spécifique"""
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    camera = db.query(Camera).filter(Camera.id == detection.camera_id).first()
    zone = db.query(Zone).filter(Zone.id == detection.zone_id).first()
    
    return DetectionResponse(
        **detection.__dict__,
        camera_name=camera.name if camera else None,
        zone_name=zone.name if zone else None
    )

@router.get("/recent/list")
async def get_recent_detections(
    limit: int = 50,
    hours: int = 24,
    db: Session = Depends(get_db)
):
    """Récupérer les détections récentes"""
    time_threshold = datetime.utcnow() - timedelta(hours=hours)
    
    detections = db.query(Detection).filter(
        Detection.timestamp >= time_threshold
    ).order_by(Detection.timestamp.desc()).limit(limit).all()
    
    result = []
    for detection in detections:
        camera = db.query(Camera).filter(Camera.id == detection.camera_id).first()
        zone = db.query(Zone).filter(Zone.id == detection.zone_id).first()
        
        result.append({
            'id': detection.id,
            'class_name': detection.class_name,
            'confidence': detection.confidence,
            'timestamp': detection.timestamp,
            'camera_name': camera.name if camera else None,
            'zone_name': zone.name if zone else None,
            'severity': detection.severity,
            'image_path': detection.image_path
        })
    
    return result

@router.delete("/{detection_id}")
async def delete_detection(detection_id: int, db: Session = Depends(get_db)):
    """Supprimer une détection"""
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    db.delete(detection)
    db.commit()
    return {"message": "Detection deleted"}

@router.get("/stats/summary")
async def get_detection_summary(
    days: int = 7,
    db: Session = Depends(get_db)
):
    """Résumé statistique des détections"""
    from sqlalchemy import func
    
    time_threshold = datetime.utcnow() - timedelta(days=days)
    
    # Total détections
    total = db.query(func.count(Detection.id)).filter(
        Detection.timestamp >= time_threshold
    ).scalar()
    
    # Par sévérité
    by_severity = db.query(
        Detection.severity,
        func.count(Detection.id)
    ).filter(
        Detection.timestamp >= time_threshold
    ).group_by(Detection.severity).all()
    
    # Par classe
    by_class = db.query(
        Detection.class_name,
        func.count(Detection.id)
    ).filter(
        Detection.timestamp >= time_threshold
    ).group_by(Detection.class_name).all()
    
    # Confiance moyenne
    avg_conf = db.query(func.avg(Detection.confidence)).filter(
        Detection.timestamp >= time_threshold
    ).scalar()
    
    return {
        'period_days': days,
        'total_detections': total or 0,
        'avg_confidence': round(float(avg_conf or 0), 2),
        'by_severity': {sev: count for sev, count in by_severity},
        'by_class': {cls: count for cls, count in by_class}
    }
