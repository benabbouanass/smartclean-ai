"""
FastAPI Backend pour le système de détection de taches YOLOv8
Architecture: FastAPI + SQLAlchemy + WebSockets + YOLOv8
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
from contextlib import asynccontextmanager

from api import zones, cameras, detections, dashboard, analytics, realtime
from ws.camera_stream import camera_manager
from models.database import engine, Base
from services.yolo_service import YOLOService

# Initialiser le modèle YOLOv8 au démarrage
yolo_service = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Gestion du cycle de vie de l'application"""
    global yolo_service
    
    # Startup: Créer les tables et charger le modèle
    print("🚀 Démarrage du serveur...")
    Base.metadata.create_all(bind=engine)
    print("✅ Base de données initialisée")
    
    yolo_service = YOLOService(model_path="../weights/best.pt")
    print("✅ Modèle YOLOv8 chargé")
    
    # Injecter le service YOLO dans le module realtime
    realtime.set_yolo_service(yolo_service)
    
    yield
    
    # Shutdown: Nettoyer les ressources
    print("🛑 Arrêt du serveur...")
    await camera_manager.disconnect_all()
    print("✅ Toutes les connexions fermées")

# Créer l'application FastAPI
app = FastAPI(
    title="YOLOv8 Trash Detection SaaS",
    description="API pour la détection de taches en temps réel",
    version="2.0.0",
    lifespan=lifespan
)

# Configuration CORS pour React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001", 
        "http://localhost:3002",
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Monter les fichiers statiques
app.mount("/static", StaticFiles(directory="../static"), name="static")

# Inclure les routers
app.include_router(zones.router, prefix="/api/zones", tags=["Zones"])
app.include_router(cameras.router, prefix="/api/cameras", tags=["Cameras"])
app.include_router(detections.router, prefix="/api/detections", tags=["Detections"])
app.include_router(realtime.router, prefix="/api/detections", tags=["Realtime"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])

@app.get("/")
async def root():
    """Endpoint racine - Health check"""
    return {
        "status": "online",
        "service": "YOLOv8 Trash Detection API",
        "version": "2.0.0",
        "model_loaded": yolo_service is not None
    }

@app.get("/api/health")
async def health_check():
    """Vérifier l'état de santé du système"""
    return {
        "status": "healthy",
        "database": "connected",
        "yolo_model": "loaded" if yolo_service else "not loaded",
        "active_streams": len(camera_manager.active_connections)
    }

@app.websocket("/ws/camera/{camera_id}")
async def websocket_camera_stream(websocket: WebSocket, camera_id: int):
    """
    WebSocket endpoint pour le streaming vidéo en temps réel
    - Connexion à une caméra spécifique
    - Détection YOLOv8 frame par frame
    - Envoi des frames annotées au client
    """
    await camera_manager.connect(websocket, camera_id, yolo_service)
    try:
        while True:
            # Garder la connexion ouverte
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        camera_manager.disconnect(websocket, camera_id)

@app.websocket("/ws/live/{zone_id}")
async def websocket_zone_stream(websocket: WebSocket, zone_id: int):
    """
    WebSocket endpoint pour le monitoring d'une zone complète
    - Agrège les données de toutes les caméras d'une zone
    - Envoie des statistiques en temps réel
    """
    await websocket.accept()
    try:
        while True:
            # Logique d'agrégation des données de zone
            stats = await camera_manager.get_zone_stats(zone_id)
            await websocket.send_json(stats)
            await asyncio.sleep(2)  # Mise à jour toutes les 2 secondes
    except WebSocketDisconnect:
        pass

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )
