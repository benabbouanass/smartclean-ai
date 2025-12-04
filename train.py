from ultralytics import YOLO

# Charger le modèle pré-entraîné YOLOv8n
model = YOLO('yolov8n.pt')  # Tu peux essayer aussi 'yolov8s.pt' ou 'yolov8m.pt'

# Entraîner le modèle
model.train(
    data='data.yaml',     # Ton fichier de configuration
    epochs=50,            # Nombre d’époques
    imgsz=640,            # Taille des images
    batch=16,             # Batch size
    name='trash_detector' # Nom du dossier de sortie dans runs/
)

# Évaluer le modèle sur les données de validation
metrics = model.val()

# Afficher les métriques (mAP, précision, rappel, etc.)
print(metrics)
