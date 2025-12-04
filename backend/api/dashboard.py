"""
API Router pour le Dashboard principal
Statistiques globales, graphiques, carte
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List, Dict

from models.database import get_db
from models.schemas import Zone, Camera, Detection

router = APIRouter()

@router.get("/stats")
async def get_dashboard_stats(db: Session = Depends(get_db)):
    """
    Statistiques globales pour le dashboard principal
    """
    # Zones
    total_zones = db.query(func.count(Zone.id)).scalar()
    avg_cleanliness = db.query(func.avg(Zone.cleanliness_score)).scalar() or 100.0
    
    # Caméras
    total_cameras = db.query(func.count(Camera.id)).scalar()
    active_cameras = db.query(func.count(Camera.id)).filter(
        Camera.is_active == True
    ).scalar()
    
    # Détections aujourd'hui
    today = datetime.utcnow().date()
    detections_today = db.query(func.count(Detection.id)).filter(
        Detection.timestamp >= today
    ).scalar()
    
    # Détections par zone
    detections_by_zone = db.query(
        Zone.name,
        func.count(Detection.id)
    ).join(Detection).group_by(Zone.name).all()
    
    # Détections par classe
    detections_by_class = db.query(
        Detection.class_name,
        func.count(Detection.id)
    ).group_by(Detection.class_name).all()
    
    # Top zones par détections
    top_zones = db.query(
        Zone.id,
        Zone.name,
        func.count(Detection.id).label('count')
    ).join(Detection).group_by(Zone.id, Zone.name).order_by(
        func.count(Detection.id).desc()
    ).limit(5).all()
    
    return {
        'total_zones': total_zones or 0,
        'total_cameras': total_cameras or 0,
        'active_cameras': active_cameras or 0,
        'total_detections_today': detections_today or 0,
        'avg_cleanliness_score': round(float(avg_cleanliness), 1),
        'detections_by_zone': {name: count for name, count in detections_by_zone},
        'detections_by_class': {cls: count for cls, count in detections_by_class},
        'top_zones_by_detections': [
            {'zone_id': zid, 'zone_name': name, 'count': count}
            for zid, name, count in top_zones
        ]
    }

@router.get("/timeline")
async def get_timeline_data(
    days: int = 7,
    db: Session = Depends(get_db)
):
    """
    Données pour le graphique timeline des détections
    Données agrégées par heure ou jour
    """
    from sqlalchemy import extract
    
    time_threshold = datetime.utcnow() - timedelta(days=days)
    
    if days <= 1:
        # Par heure pour 1 jour
        timeline = db.query(
            extract('hour', Detection.timestamp).label('hour'),
            func.count(Detection.id).label('count')
        ).filter(
            Detection.timestamp >= time_threshold
        ).group_by(extract('hour', Detection.timestamp)).all()
        
        return {
            'period': 'hourly',
            'data': [{'hour': int(hour), 'count': count} for hour, count in timeline]
        }
    else:
        # Par jour pour plusieurs jours
        timeline = db.query(
            func.date(Detection.timestamp).label('date'),
            func.count(Detection.id).label('count')
        ).filter(
            Detection.timestamp >= time_threshold
        ).group_by(func.date(Detection.timestamp)).all()
        
        return {
            'period': 'daily',
            'data': [
                {'date': str(date), 'count': count}
                for date, count in timeline
            ]
        }

@router.get("/map-data")
async def get_map_data(db: Session = Depends(get_db)):
    """
    Données pour la carte interactive
    Positions des zones avec niveau de propreté
    """
    zones = db.query(Zone).filter(
        Zone.latitude.isnot(None),
        Zone.longitude.isnot(None)
    ).all()
    
    result = []
    for zone in zones:
        # Détections récentes (dernières 24h)
        recent_detections = db.query(func.count(Detection.id)).filter(
            Detection.zone_id == zone.id,
            Detection.timestamp >= datetime.utcnow() - timedelta(hours=24)
        ).scalar()
        
        # Niveau basé sur le score
        if zone.cleanliness_score >= 80:
            level = "clean"
        elif zone.cleanliness_score >= 60:
            level = "moderate"
        elif zone.cleanliness_score >= 40:
            level = "dirty"
        else:
            level = "critical"
        
        result.append({
            'id': zone.id,
            'name': zone.name,
            'latitude': zone.latitude,
            'longitude': zone.longitude,
            'cleanliness_score': zone.cleanliness_score,
            'level': level,
            'color': zone.color,
            'recent_detections': recent_detections or 0,
            'camera_count': len(zone.cameras)
        })
    
    return result

@router.get("/alerts")
async def get_alerts(db: Session = Depends(get_db)):
    """
    Alertes importantes (zones critiques, caméras en erreur, etc.)
    """
    alerts = []
    
    # Zones avec score faible
    critical_zones = db.query(Zone).filter(
        Zone.cleanliness_score < 50
    ).all()
    
    for zone in critical_zones:
        alerts.append({
            'type': 'critical_zone',
            'severity': 'high',
            'message': f"Zone {zone.name} a un score de propreté critique ({zone.cleanliness_score}%)",
            'zone_id': zone.id,
            'timestamp': datetime.utcnow()
        })
    
    # Caméras en erreur
    error_cameras = db.query(Camera).filter(
        Camera.status == 'error'
    ).all()
    
    for camera in error_cameras:
        alerts.append({
            'type': 'camera_error',
            'severity': 'medium',
            'message': f"Caméra {camera.name} en erreur",
            'camera_id': camera.id,
            'timestamp': datetime.utcnow()
        })
    
    # Détections critiques récentes
    critical_detections = db.query(Detection).filter(
        Detection.severity == 'critical',
        Detection.timestamp >= datetime.utcnow() - timedelta(hours=1)
    ).count()
    
    if critical_detections > 0:
        alerts.append({
            'type': 'critical_detections',
            'severity': 'high',
            'message': f"{critical_detections} détections critiques dans la dernière heure",
            'timestamp': datetime.utcnow()
        })
    
    return alerts

@router.get("/zone-summary")
async def get_zone_summary(db: Session = Depends(get_db)):
    """
    Résumé de toutes les zones pour affichage rapide
    """
    zones = db.query(Zone).all()
    
    result = []
    for zone in zones:
        camera_count = len(zone.cameras)
        active_cameras = sum(1 for cam in zone.cameras if cam.is_active)
        
        # Détections aujourd'hui
        today = datetime.utcnow().date()
        detections_today = db.query(func.count(Detection.id)).filter(
            Detection.zone_id == zone.id,
            Detection.timestamp >= today
        ).scalar()
        
        result.append({
            'id': zone.id,
            'name': zone.name,
            'cleanliness_score': zone.cleanliness_score,
            'camera_count': camera_count,
            'active_cameras': active_cameras,
            'detections_today': detections_today or 0,
            'color': zone.color
        })
    
    return result
