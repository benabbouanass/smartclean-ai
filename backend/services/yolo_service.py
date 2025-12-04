"""
Service YOLOv8 pour la détection d'objets
Gestion du modèle, traitement des frames, annotations
"""

import cv2
import numpy as np
from ultralytics import YOLO
from typing import List, Tuple, Dict
import base64
from datetime import datetime

class YOLOService:
    """Service centralisé pour la détection YOLOv8"""
    
    def __init__(self, model_path: str = "../weights/best.pt"):
        """
        Initialiser le modèle YOLOv8
        Args:
            model_path: Chemin vers le fichier de poids .pt
        """
        self.model = YOLO(model_path)
        self.model.to('cpu')  # Forcer CPU pour éviter erreurs CUDA
        print(f"✅ Modèle YOLOv8 chargé: {model_path}")
        
    def detect_objects(
        self, 
        frame: np.ndarray, 
        confidence_threshold: float = 0.5,
        classes: List[int] = None
    ) -> Tuple[np.ndarray, List[Dict]]:
        """
        Détecter les objets dans une frame
        
        Args:
            frame: Image numpy array (BGR)
            confidence_threshold: Seuil de confiance minimum
            classes: Liste des classes à détecter (None = toutes)
            
        Returns:
            Tuple[frame annotée, liste des détections]
        """
        # Effectuer la détection
        results = self.model(
            frame, 
            verbose=False, 
            device='cpu',
            conf=confidence_threshold,
            classes=classes
        )
        
        # Extraire les détections
        detections = []
        annotated_frame = results[0].plot()
        
        for box in results[0].boxes:
            class_id = int(box.cls[0])
            class_name = results[0].names[class_id]
            confidence = float(box.conf[0])
            bbox = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
            
            detection = {
                'class_id': class_id,
                'class_name': class_name,
                'confidence': confidence,
                'bbox': {
                    'x1': bbox[0],
                    'y1': bbox[1],
                    'x2': bbox[2],
                    'y2': bbox[3]
                },
                'severity': self._calculate_severity(confidence, class_name)
            }
            detections.append(detection)
        
        return annotated_frame, detections
    
    def _calculate_severity(self, confidence: float, class_name: str) -> str:
        """
        Calculer la sévérité d'une détection
        Basé sur la confiance et le type de déchet
        """
        if confidence > 0.9:
            return "critical"
        elif confidence > 0.75:
            return "high"
        elif confidence > 0.5:
            return "medium"
        else:
            return "low"
    
    def process_frame(
        self, 
        frame: np.ndarray, 
        threshold: float = 0.5
    ) -> Dict:
        """
        Traiter une frame et retourner les résultats formatés
        
        Returns:
            Dict avec frame annotée (base64) et détections
        """
        annotated_frame, detections = self.detect_objects(frame, threshold)
        
        # Encoder la frame en JPEG
        _, buffer = cv2.imencode('.jpg', annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
        frame_base64 = base64.b64encode(buffer).decode('utf-8')
        
        return {
            'frame': f'data:image/jpeg;base64,{frame_base64}',
            'detections': detections,
            'detection_count': len(detections),
            'timestamp': datetime.utcnow().isoformat(),
            'avg_confidence': sum(d['confidence'] for d in detections) / len(detections) if detections else 0
        }
    
    def get_model_info(self) -> Dict:
        """Obtenir les informations sur le modèle"""
        return {
            'model_type': 'YOLOv8',
            'classes': self.model.names,
            'class_count': len(self.model.names),
            'device': 'cpu'
        }
