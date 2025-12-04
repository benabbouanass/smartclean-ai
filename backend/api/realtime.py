"""
API endpoint pour détection en temps réel sur frames individuelles
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import base64
import cv2
import numpy as np
from typing import List, Dict
from datetime import datetime

router = APIRouter()

# Import du service YOLO (sera injecté par le main)
yolo_service = None

class DetectionFrame(BaseModel):
    image: str  # Base64 encoded image
    zone_id: int = None
    camera_id: int = None

class BoundingBox(BaseModel):
    x: float
    y: float
    width: float
    height: float

class Detection(BaseModel):
    class_name: str
    confidence: float
    bbox: BoundingBox

class DetectionResponse(BaseModel):
    detections: List[Detection]
    frame_id: str
    timestamp: str

@router.post("/detect-frame", response_model=DetectionResponse)
async def detect_frame(frame_data: DetectionFrame):
    """
    Détecte les objets sur une frame individuelle et retourne les détections + image annotée
    """
    try:
        # Décoder l'image base64
        image_data = frame_data.image.split(',')[1] if ',' in frame_data.image else frame_data.image
        image_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            raise HTTPException(status_code=400, detail="Image invalide")
        
        # Utiliser le service YOLO pour détecter
        if yolo_service is None:
            raise HTTPException(status_code=500, detail="Modèle YOLO non chargé")
        
        results = yolo_service.model(image)
        
        # Extraire les détections
        detections = []
        for result in results:
            boxes = result.boxes
            for box in boxes:
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                conf = float(box.conf[0])
                cls = int(box.cls[0])
                class_name = result.names[cls]
                
                detection = Detection(
                    class_name=class_name,
                    confidence=conf,
                    bbox=BoundingBox(
                        x=x1,
                        y=y1,
                        width=x2 - x1,
                        height=y2 - y1
                    )
                )
                detections.append(detection)
        
        # Sauvegarder dans la BD si zone_id et camera_id fournis
        if frame_data.zone_id and frame_data.camera_id and len(detections) > 0:
            # TODO: Sauvegarder dans la base de données
            pass
        
        return DetectionResponse(
            detections=detections,
            frame_id=f"frame_{datetime.now().timestamp()}",
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/detect-frame-annotated")
async def detect_frame_annotated(frame_data: DetectionFrame):
    """
    Détecte et retourne l'image annotée directement (comme test.py avec results[0].plot())
    + Sauvegarde dans la BD pour dashboard dynamique
    """
    from models.database import get_db
    from models.schemas import Detection as DBDetection
    
    try:
        # Décoder l'image base64
        image_data = frame_data.image.split(',')[1] if ',' in frame_data.image else frame_data.image
        image_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            raise HTTPException(status_code=400, detail="Image invalide")
        
        # Utiliser le service YOLO pour détecter
        if yolo_service is None:
            raise HTTPException(status_code=500, detail="Modèle YOLO non chargé")
        
        # Faire la détection
        results = yolo_service.model(image)
        
        # Obtenir l'image annotée (comme test.py)
        annotated_frame = results[0].plot()
        
        # Encoder en base64
        _, buffer = cv2.imencode('.jpg', annotated_frame)
        annotated_b64 = base64.b64encode(buffer).decode('utf-8')
        
        # Sauvegarder les détections dans la BD pour dashboard dynamique
        num_detections = len(results[0].boxes)
        
        if num_detections > 0 and frame_data.zone_id and frame_data.camera_id:
            db = next(get_db())
            try:
                for box in results[0].boxes:
                    cls = int(box.cls[0])
                    conf = float(box.conf[0])
                    class_name = results[0].names[cls]
                    x1, y1, x2, y2 = box.xyxy[0].tolist()
                    
                    # Créer une détection en BD avec bbox JSON
                    detection = DBDetection(
                        zone_id=frame_data.zone_id,
                        camera_id=frame_data.camera_id,
                        class_name=class_name,
                        confidence=conf,
                        bbox={"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                        timestamp=datetime.now()
                    )
                    db.add(detection)
                
                db.commit()
                print(f"✅ {num_detections} détections sauvegardées dans la BD")
            except Exception as db_error:
                print(f"⚠️ Erreur BD: {db_error}")
                db.rollback()
            finally:
                db.close()
        
        return {
            "annotated_image": f"data:image/jpeg;base64,{annotated_b64}",
            "num_detections": num_detections,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def set_yolo_service(service):
    """Injecter le service YOLO"""
    global yolo_service
    yolo_service = service
