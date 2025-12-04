"""
API Router pour la gestion des Zones
CRUD complet: Create, Read, Update, Delete
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta

from models.database import get_db
from models.schemas import Zone, Camera, Detection
from models.pydantic_schemas import ZoneCreate, ZoneUpdate, ZoneResponse

router = APIRouter()

@router.get("/", response_model=List[ZoneResponse])
async def get_all_zones(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Récupérer toutes les zones avec statistiques
    """
    zones = db.query(Zone).offset(skip).limit(limit).all()
    
    # Enrichir avec les stats
    result = []
    for zone in zones:
        camera_count = db.query(Camera).filter(Camera.zone_id == zone.id).count()
        last_detection = db.query(Detection).filter(
            Detection.zone_id == zone.id
        ).order_by(Detection.timestamp.desc()).first()
        
        zone_dict = {
            **zone.__dict__,
            'camera_count': camera_count,
            'last_detection': last_detection.timestamp if last_detection else None
        }
        result.append(ZoneResponse(**zone_dict))
    
    return result

@router.get("/{zone_id}", response_model=ZoneResponse)
async def get_zone(zone_id: int, db: Session = Depends(get_db)):
    """Récupérer une zone spécifique"""
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    camera_count = db.query(Camera).filter(Camera.zone_id == zone.id).count()
    last_detection = db.query(Detection).filter(
        Detection.zone_id == zone.id
    ).order_by(Detection.timestamp.desc()).first()
    
    return ZoneResponse(
        **zone.__dict__,
        camera_count=camera_count,
        last_detection=last_detection.timestamp if last_detection else None
    )

@router.post("/", response_model=ZoneResponse, status_code=status.HTTP_201_CREATED)
async def create_zone(zone: ZoneCreate, db: Session = Depends(get_db)):
    """Créer une nouvelle zone"""
    # Vérifier si le nom existe déjà
    existing = db.query(Zone).filter(Zone.name == zone.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Zone name already exists")
    
    db_zone = Zone(**zone.dict())
    db.add(db_zone)
    db.commit()
    db.refresh(db_zone)
    
    return ZoneResponse(**db_zone.__dict__, camera_count=0, last_detection=None)

@router.put("/{zone_id}", response_model=ZoneResponse)
async def update_zone(
    zone_id: int,
    zone_update: ZoneUpdate,
    db: Session = Depends(get_db)
):
    """Mettre à jour une zone"""
    db_zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not db_zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    # Mettre à jour les champs fournis
    update_data = zone_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_zone, key, value)
    
    db_zone.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_zone)
    
    camera_count = db.query(Camera).filter(Camera.zone_id == zone_id).count()
    last_detection = db.query(Detection).filter(
        Detection.zone_id == zone_id
    ).order_by(Detection.timestamp.desc()).first()
    
    return ZoneResponse(
        **db_zone.__dict__,
        camera_count=camera_count,
        last_detection=last_detection.timestamp if last_detection else None
    )

@router.delete("/{zone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_zone(zone_id: int, db: Session = Depends(get_db)):
    """Supprimer une zone"""
    db_zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not db_zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    # Vérifier s'il y a des caméras associées
    camera_count = db.query(Camera).filter(Camera.zone_id == zone_id).count()
    if camera_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete zone with {camera_count} cameras. Delete cameras first."
        )
    
    # Supprimer les détections associées à cette zone
    db.query(Detection).filter(Detection.zone_id == zone_id).delete()
    
    db.delete(db_zone)
    db.commit()
    return None

@router.get("/{zone_id}/cameras", response_model=List)
async def get_zone_cameras(zone_id: int, db: Session = Depends(get_db)):
    """Récupérer toutes les caméras d'une zone"""
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    cameras = db.query(Camera).filter(Camera.zone_id == zone_id).all()
    return cameras

@router.get("/{zone_id}/stats")
async def get_zone_stats(zone_id: int, db: Session = Depends(get_db)):
    """Obtenir les statistiques détaillées d'une zone"""
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    # Stats aujourd'hui
    today = datetime.utcnow().date()
    detections_today = db.query(Detection).filter(
        Detection.zone_id == zone_id,
        Detection.timestamp >= today
    ).count()
    
    # Stats cette semaine
    week_ago = datetime.utcnow() - timedelta(days=7)
    detections_week = db.query(Detection).filter(
        Detection.zone_id == zone_id,
        Detection.timestamp >= week_ago
    ).count()
    
    # Détections par classe
    from sqlalchemy import func
    detections_by_class = db.query(
        Detection.class_name,
        func.count(Detection.id).label('count')
    ).filter(Detection.zone_id == zone_id).group_by(Detection.class_name).all()
    
    return {
        'zone_id': zone_id,
        'zone_name': zone.name,
        'cleanliness_score': zone.cleanliness_score,
        'detections_today': detections_today,
        'detections_week': detections_week,
        'detections_by_class': {name: count for name, count in detections_by_class},
        'total_cameras': db.query(Camera).filter(Camera.zone_id == zone_id).count(),
        'active_cameras': db.query(Camera).filter(
            Camera.zone_id == zone_id,
            Camera.is_active == True
        ).count()
    }
