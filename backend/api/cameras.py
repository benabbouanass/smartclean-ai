"""
API Router pour la gestion des Caméras
CRUD + gestion du streaming et paramètres
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from models.database import get_db
from models.schemas import Camera, Zone, Detection
from models.pydantic_schemas import CameraCreate, CameraUpdate, CameraResponse

router = APIRouter()

@router.get("/", response_model=List[CameraResponse])
async def get_all_cameras(
    skip: int = 0,
    limit: int = 100,
    zone_id: int = None,
    status_filter: str = None,
    db: Session = Depends(get_db)
):
    """
    Récupérer toutes les caméras avec filtres optionnels
    """
    query = db.query(Camera)
    
    if zone_id:
        query = query.filter(Camera.zone_id == zone_id)
    
    if status_filter:
        query = query.filter(Camera.status == status_filter)
    
    cameras = query.offset(skip).limit(limit).all()
    
    # Enrichir avec le nom de zone
    result = []
    for camera in cameras:
        zone = db.query(Zone).filter(Zone.id == camera.zone_id).first()
        camera_dict = {
            **camera.__dict__,
            'zone_name': zone.name if zone else None
        }
        result.append(CameraResponse(**camera_dict))
    
    return result

@router.get("/{camera_id}", response_model=CameraResponse)
async def get_camera(camera_id: int, db: Session = Depends(get_db)):
    """Récupérer une caméra spécifique"""
    camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    zone = db.query(Zone).filter(Zone.id == camera.zone_id).first()
    return CameraResponse(**camera.__dict__, zone_name=zone.name if zone else None)

@router.post("/", response_model=CameraResponse, status_code=status.HTTP_201_CREATED)
async def create_camera(camera: CameraCreate, db: Session = Depends(get_db)):
    """Créer une nouvelle caméra"""
    # Vérifier que la zone existe
    zone = db.query(Zone).filter(Zone.id == camera.zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    db_camera = Camera(**camera.dict())
    db_camera.status = "inactive"  # Par défaut
    db.add(db_camera)
    db.commit()
    db.refresh(db_camera)
    
    return CameraResponse(**db_camera.__dict__, zone_name=zone.name)

@router.put("/{camera_id}", response_model=CameraResponse)
async def update_camera(
    camera_id: int,
    camera_update: CameraUpdate,
    db: Session = Depends(get_db)
):
    """Mettre à jour une caméra"""
    db_camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not db_camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    # Mettre à jour les champs fournis
    update_data = camera_update.dict(exclude_unset=True)
    
    # Vérifier la zone si elle est mise à jour
    if 'zone_id' in update_data:
        zone = db.query(Zone).filter(Zone.id == update_data['zone_id']).first()
        if not zone:
            raise HTTPException(status_code=404, detail="Zone not found")
    
    for key, value in update_data.items():
        setattr(db_camera, key, value)
    
    db_camera.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_camera)
    
    zone = db.query(Zone).filter(Zone.id == db_camera.zone_id).first()
    return CameraResponse(**db_camera.__dict__, zone_name=zone.name if zone else None)

@router.delete("/{camera_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_camera(camera_id: int, db: Session = Depends(get_db)):
    """Supprimer une caméra"""
    db_camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not db_camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    db.delete(db_camera)
    db.commit()
    return None

@router.post("/{camera_id}/activate")
async def activate_camera(camera_id: int, db: Session = Depends(get_db)):
    """Activer une caméra"""
    camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    camera.is_active = True
    camera.status = "active"
    camera.updated_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Camera activated", "camera_id": camera_id}

@router.post("/{camera_id}/deactivate")
async def deactivate_camera(camera_id: int, db: Session = Depends(get_db)):
    """Désactiver une caméra"""
    camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    camera.is_active = False
    camera.status = "inactive"
    camera.updated_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Camera deactivated", "camera_id": camera_id}

@router.get("/{camera_id}/stats")
async def get_camera_stats(camera_id: int, db: Session = Depends(get_db)):
    """Obtenir les statistiques d'une caméra"""
    camera = db.query(Camera).filter(Camera.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    
    # Stats détections
    from datetime import timedelta
    from sqlalchemy import func
    
    today = datetime.utcnow().date()
    detections_today = db.query(Detection).filter(
        Detection.camera_id == camera_id,
        Detection.timestamp >= today
    ).count()
    
    # Moyenne confiance
    avg_confidence = db.query(func.avg(Detection.confidence)).filter(
        Detection.camera_id == camera_id
    ).scalar() or 0
    
    # Détections par classe
    detections_by_class = db.query(
        Detection.class_name,
        func.count(Detection.id).label('count')
    ).filter(Detection.camera_id == camera_id).group_by(Detection.class_name).all()
    
    return {
        'camera_id': camera_id,
        'camera_name': camera.name,
        'status': camera.status,
        'total_detections': camera.total_detections,
        'detections_today': detections_today,
        'avg_confidence': round(float(avg_confidence), 2),
        'detections_by_class': {name: count for name, count in detections_by_class},
        'last_detection': camera.last_detection_at
    }
