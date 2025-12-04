"""
API Router pour les Analytics avancés
Graphiques détaillés, tendances, prédictions
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta
from typing import List

from models.database import get_db
from models.schemas import Detection, Zone, Camera

router = APIRouter()

@router.get("/trends")
async def get_trends(
    zone_id: int = None,
    days: int = 30,
    db: Session = Depends(get_db)
):
    """
    Analyse des tendances de détection
    """
    time_threshold = datetime.utcnow() - timedelta(days=days)
    query = db.query(Detection).filter(Detection.timestamp >= time_threshold)
    
    if zone_id:
        query = query.filter(Detection.zone_id == zone_id)
    
    # Tendance par jour
    daily_trend = db.query(
        func.date(Detection.timestamp).label('date'),
        func.count(Detection.id).label('count'),
        func.avg(Detection.confidence).label('avg_confidence')
    ).filter(Detection.timestamp >= time_threshold)
    
    if zone_id:
        daily_trend = daily_trend.filter(Detection.zone_id == zone_id)
    
    daily_trend = daily_trend.group_by(
        func.date(Detection.timestamp)
    ).order_by(func.date(Detection.timestamp)).all()
    
    return {
        'period': f'{days} days',
        'daily_trend': [
            {
                'date': str(date),
                'count': count,
                'avg_confidence': round(float(avg_conf), 2)
            }
            for date, count, avg_conf in daily_trend
        ]
    }

@router.get("/heatmap")
async def get_heatmap_data(
    zone_id: int = None,
    hours: int = 24,
    db: Session = Depends(get_db)
):
    """
    Données pour heatmap temporelle (heure du jour)
    """
    time_threshold = datetime.utcnow() - timedelta(hours=hours)
    
    query = db.query(
        extract('hour', Detection.timestamp).label('hour'),
        extract('dow', Detection.timestamp).label('day_of_week'),
        func.count(Detection.id).label('count')
    ).filter(Detection.timestamp >= time_threshold)
    
    if zone_id:
        query = query.filter(Detection.zone_id == zone_id)
    
    heatmap = query.group_by(
        extract('hour', Detection.timestamp),
        extract('dow', Detection.timestamp)
    ).all()
    
    return {
        'data': [
            {
                'hour': int(hour),
                'day_of_week': int(dow),
                'count': count
            }
            for hour, dow, count in heatmap
        ]
    }

@router.get("/class-distribution")
async def get_class_distribution(
    zone_id: int = None,
    days: int = 7,
    db: Session = Depends(get_db)
):
    """
    Distribution des classes détectées
    """
    time_threshold = datetime.utcnow() - timedelta(days=days)
    
    query = db.query(
        Detection.class_name,
        func.count(Detection.id).label('count'),
        func.avg(Detection.confidence).label('avg_confidence')
    ).filter(Detection.timestamp >= time_threshold)
    
    if zone_id:
        query = query.filter(Detection.zone_id == zone_id)
    
    distribution = query.group_by(Detection.class_name).all()
    
    total = sum(count for _, count, _ in distribution)
    
    return {
        'total_detections': total,
        'classes': [
            {
                'class_name': cls,
                'count': count,
                'percentage': round((count / total * 100) if total > 0 else 0, 1),
                'avg_confidence': round(float(avg_conf), 2)
            }
            for cls, count, avg_conf in distribution
        ]
    }

@router.get("/camera-performance")
async def get_camera_performance(
    zone_id: int = None,
    db: Session = Depends(get_db)
):
    """
    Performance de chaque caméra
    """
    query = db.query(Camera)
    
    if zone_id:
        query = query.filter(Camera.zone_id == zone_id)
    
    cameras = query.all()
    
    result = []
    for camera in cameras:
        # Détections récentes
        recent = db.query(func.count(Detection.id)).filter(
            Detection.camera_id == camera.id,
            Detection.timestamp >= datetime.utcnow() - timedelta(days=7)
        ).scalar()
        
        # Confiance moyenne
        avg_conf = db.query(func.avg(Detection.confidence)).filter(
            Detection.camera_id == camera.id
        ).scalar()
        
        result.append({
            'camera_id': camera.id,
            'camera_name': camera.name,
            'zone_id': camera.zone_id,
            'total_detections': camera.total_detections,
            'recent_detections': recent or 0,
            'avg_confidence': round(float(avg_conf or 0), 2),
            'status': camera.status,
            'uptime_percentage': 95.5  # Placeholder - à calculer réellement
        })
    
    return result

@router.get("/severity-analysis")
async def get_severity_analysis(
    zone_id: int = None,
    days: int = 7,
    db: Session = Depends(get_db)
):
    """
    Analyse par niveau de sévérité
    """
    time_threshold = datetime.utcnow() - timedelta(days=days)
    
    query = db.query(
        Detection.severity,
        func.count(Detection.id).label('count')
    ).filter(Detection.timestamp >= time_threshold)
    
    if zone_id:
        query = query.filter(Detection.zone_id == zone_id)
    
    severity_data = query.group_by(Detection.severity).all()
    
    total = sum(count for _, count in severity_data)
    
    return {
        'total': total,
        'by_severity': [
            {
                'severity': sev,
                'count': count,
                'percentage': round((count / total * 100) if total > 0 else 0, 1)
            }
            for sev, count in severity_data
        ]
    }

@router.get("/comparison")
async def get_zone_comparison(db: Session = Depends(get_db)):
    """
    Comparaison entre toutes les zones
    """
    zones = db.query(Zone).all()
    
    result = []
    for zone in zones:
        # Détections dernières 24h
        recent = db.query(func.count(Detection.id)).filter(
            Detection.zone_id == zone.id,
            Detection.timestamp >= datetime.utcnow() - timedelta(hours=24)
        ).scalar()
        
        # Moyenne confiance
        avg_conf = db.query(func.avg(Detection.confidence)).filter(
            Detection.zone_id == zone.id
        ).scalar()
        
        result.append({
            'zone_id': zone.id,
            'zone_name': zone.name,
            'cleanliness_score': zone.cleanliness_score,
            'detections_24h': recent or 0,
            'avg_confidence': round(float(avg_conf or 0), 2),
            'camera_count': len(zone.cameras)
        })
    
    return sorted(result, key=lambda x: x['detections_24h'], reverse=True)
