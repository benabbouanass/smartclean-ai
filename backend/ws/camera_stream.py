"""
Service de streaming caméra
Gestion des connexions WebSocket et streaming vidéo
"""

import asyncio
import cv2
import numpy as np
from typing import Dict, Optional
from fastapi import WebSocket
from datetime import datetime
import base64

class CameraManager:
    """Gestionnaire des connexions caméra WebSocket"""
    
    def __init__(self):
        # {camera_id: {websocket: ws, stream: VideoCapture, active: bool}}
        self.active_connections: Dict[int, Dict] = {}
        self.tasks: Dict[int, asyncio.Task] = {}
        
    async def connect(self, websocket: WebSocket, camera_id: int, yolo_service):
        """
        Connecter un client WebSocket à une caméra
        Lance le streaming de détection en temps réel
        """
        await websocket.accept()
        
        # Récupérer les infos de la caméra depuis la DB
        from models.database import SessionLocal
        from models.schemas import Camera
        
        db = SessionLocal()
        camera = db.query(Camera).filter(Camera.id == camera_id).first()
        
        if not camera:
            await websocket.send_json({"error": "Camera not found"})
            await websocket.close()
            db.close()
            return
        
        # Ouvrir le flux vidéo
        stream = cv2.VideoCapture(camera.stream_url)
        
        if not stream.isOpened():
            await websocket.send_json({"error": "Cannot open camera stream"})
            await websocket.close()
            db.close()
            return
        
        # Enregistrer la connexion
        self.active_connections[camera_id] = {
            'websocket': websocket,
            'stream': stream,
            'active': True,
            'camera': camera,
            'yolo_service': yolo_service,
            'db': db
        }
        
        # Lancer le streaming en arrière-plan
        task = asyncio.create_task(self._stream_loop(camera_id))
        self.tasks[camera_id] = task
        
        print(f"✅ Client connecté à la caméra {camera_id}")
    
    def disconnect(self, websocket: WebSocket, camera_id: int):
        """Déconnecter un client WebSocket"""
        if camera_id in self.active_connections:
            connection = self.active_connections[camera_id]
            connection['active'] = False
            
            if connection['stream']:
                connection['stream'].release()
            
            if connection['db']:
                connection['db'].close()
            
            if camera_id in self.tasks:
                self.tasks[camera_id].cancel()
                del self.tasks[camera_id]
            
            del self.active_connections[camera_id]
            print(f"❌ Client déconnecté de la caméra {camera_id}")
    
    async def _stream_loop(self, camera_id: int):
        """
        Boucle principale de streaming
        Lit les frames, effectue la détection, envoie au client
        """
        connection = self.active_connections[camera_id]
        websocket = connection['websocket']
        stream = connection['stream']
        camera = connection['camera']
        yolo_service = connection['yolo_service']
        db = connection['db']
        
        frame_count = 0
        fps_target = camera.fps or 10
        frame_delay = 1.0 / fps_target
        
        try:
            while connection['active']:
                ret, frame = stream.read()
                
                if not ret:
                    await websocket.send_json({"error": "Cannot read frame"})
                    break
                
                frame_count += 1
                
                # Traiter seulement certaines frames (performance)
                if frame_count % 2 == 0:  # Traiter 1 frame sur 2
                    # Redimensionner pour performance
                    frame = cv2.resize(frame, (640, 480))
                    
                    # Détection YOLOv8
                    result = yolo_service.process_frame(
                        frame, 
                        threshold=camera.detection_threshold
                    )
                    
                    # Envoyer au client
                    await websocket.send_json({
                        'type': 'frame',
                        'camera_id': camera_id,
                        'frame': result['frame'],
                        'detections': result['detections'],
                        'detection_count': result['detection_count'],
                        'avg_confidence': result['avg_confidence'],
                        'timestamp': result['timestamp'],
                        'frame_number': frame_count
                    })
                    
                    # Enregistrer les détections en DB si nécessaire
                    if result['detections']:
                        await self._save_detections(
                            camera_id, 
                            camera.zone_id, 
                            result['detections'],
                            db
                        )
                
                # Contrôle du FPS
                await asyncio.sleep(frame_delay)
                
        except Exception as e:
            print(f"❌ Erreur streaming caméra {camera_id}: {e}")
            await websocket.send_json({"error": str(e)})
        finally:
            self.disconnect(websocket, camera_id)
    
    async def _save_detections(self, camera_id: int, zone_id: int, detections: list, db):
        """Sauvegarder les détections en base de données"""
        from models.schemas import Detection, Camera
        
        try:
            for det in detections:
                detection = Detection(
                    camera_id=camera_id,
                    zone_id=zone_id,
                    class_name=det['class_name'],
                    confidence=det['confidence'],
                    bbox=det['bbox'],
                    severity=det['severity'],
                    timestamp=datetime.utcnow()
                )
                db.add(detection)
            
            # Mettre à jour la caméra
            camera = db.query(Camera).filter(Camera.id == camera_id).first()
            if camera:
                camera.last_detection_at = datetime.utcnow()
                camera.total_detections += len(detections)
            
            db.commit()
        except Exception as e:
            print(f"❌ Erreur sauvegarde détections: {e}")
            db.rollback()
    
    async def disconnect_all(self):
        """Déconnecter tous les clients"""
        for camera_id in list(self.active_connections.keys()):
            connection = self.active_connections[camera_id]
            self.disconnect(connection['websocket'], camera_id)
    
    async def get_zone_stats(self, zone_id: int) -> Dict:
        """Obtenir les statistiques d'une zone en temps réel"""
        # Récupérer toutes les caméras actives de cette zone
        active_cameras = [
            conn for cid, conn in self.active_connections.items()
            if conn['camera'].zone_id == zone_id
        ]
        
        return {
            'zone_id': zone_id,
            'active_cameras': len(active_cameras),
            'timestamp': datetime.utcnow().isoformat()
        }

# Instance globale
camera_manager = CameraManager()
