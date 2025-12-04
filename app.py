# app.py - Application Flask Moderne pour Détection de Déchets
from flask import Flask, render_template, request, jsonify, send_file, Response
from werkzeug.utils import secure_filename
import cv2
import numpy as np
from ultralytics import YOLO
from datetime import datetime
import os
import json
import base64
from io import BytesIO
from PIL import Image
import threading
import sqlite3

app = Flask(__name__)
app.config['SECRET_KEY'] = 'trash-detection-ai-secret-2025'
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max

# Créer les dossiers nécessaires
os.makedirs('static/uploads', exist_ok=True)
os.makedirs('static/results', exist_ok=True)
os.makedirs('static/reports', exist_ok=True)

# Charger le modèle
model_path = r"weights/best.pt"
model = YOLO(model_path)
model.to('cpu')

# Base de données
class Database:
    def __init__(self):
        self.db_path = "detection_history.db"
        self.init_db()
    
    def init_db(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS detections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                source_type TEXT,
                filename TEXT,
                total_detections INTEGER,
                categories TEXT,
                confidence_avg REAL
            )
        ''')
        conn.commit()
        conn.close()
    
    def add_detection(self, source_type, filename, total, categories, conf_avg):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO detections (source_type, filename, total_detections, categories, confidence_avg)
            VALUES (?, ?, ?, ?, ?)
        ''', (source_type, filename, total, json.dumps(categories), conf_avg))
        conn.commit()
        conn.close()
    
    def get_all_detections(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM detections ORDER BY timestamp DESC LIMIT 100')
        results = cursor.fetchall()
        conn.close()
        return results
    
    def get_stats(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('SELECT COUNT(*) FROM detections')
        total_analyses = cursor.fetchone()[0]
        
        cursor.execute('SELECT SUM(total_detections) FROM detections')
        total_objects = cursor.fetchone()[0] or 0
        
        cursor.execute('SELECT AVG(confidence_avg) FROM detections')
        avg_confidence = cursor.fetchone()[0] or 0
        
        conn.close()
        
        return {
            'total_analyses': total_analyses,
            'total_objects': total_objects,
            'avg_confidence': round(avg_confidence, 2)
        }

db = Database()

# Variables globales pour la caméra
camera_active = False
camera_thread = None

@app.route('/')
def index():
    """Page d'accueil"""
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    """Dashboard avec statistiques"""
    stats = db.get_stats()
    return render_template('dashboard.html', stats=stats)

@app.route('/history')
def history():
    """Historique des détections"""
    detections = db.get_all_detections()
    return render_template('history.html', detections=detections)

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Upload et détection sur image/vidéo"""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f"{timestamp}_{filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    
    # Déterminer le type
    file_ext = filename.lower().split('.')[-1]
    
    if file_ext in ['jpg', 'jpeg', 'png', 'bmp']:
        result = process_image(filepath, filename)
    elif file_ext in ['mp4', 'avi', 'mov', 'mkv']:
        result = process_video(filepath, filename)
    else:
        return jsonify({'error': 'Unsupported file type'}), 400
    
    return jsonify(result)

def process_image(filepath, filename):
    """Traite une image"""
    # Lire l'image
    img = cv2.imread(filepath)
    
    # Détection
    results = model(img, verbose=False, device='cpu')
    
    # Annoter l'image
    annotated = results[0].plot()
    
    # Sauvegarder le résultat
    result_filename = f"result_{filename}"
    result_path = os.path.join('static/results', result_filename)
    cv2.imwrite(result_path, annotated)
    
    # Extraire les statistiques
    boxes = results[0].boxes
    detections = []
    categories = {}
    confidences = []
    
    for box in boxes:
        class_id = int(box.cls[0])
        class_name = results[0].names[class_id]
        confidence = float(box.conf[0])
        
        detections.append({
            'class': class_name,
            'confidence': round(confidence * 100, 2)
        })
        
        categories[class_name] = categories.get(class_name, 0) + 1
        confidences.append(confidence)
    
    avg_conf = sum(confidences) / len(confidences) if confidences else 0
    
    # Sauvegarder en DB
    db.add_detection('image', filename, len(detections), categories, avg_conf)
    
    return {
        'success': True,
        'type': 'image',
        'result_image': f'/static/results/{result_filename}',
        'total_detections': len(detections),
        'detections': detections,
        'categories': categories,
        'avg_confidence': round(avg_conf * 100, 2)
    }

def process_video(filepath, filename):
    """Traite une vidéo et génère une version annotée"""
    cap = cv2.VideoCapture(filepath)
    
    # Propriétés de la vidéo
    fps = int(cap.get(cv2.CAP_PROP_FPS))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    # Préparer la vidéo de sortie annotée
    output_filename = f"annotated_{filename}"
    output_path = os.path.join('static/results', output_filename)
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
    
    frame_count = 0
    all_detections = []
    all_categories = {}
    
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        frame_count += 1
        
        # Détection
        results = model(frame, verbose=False, device='cpu')
        annotated_frame = results[0].plot()
        
        # Sauvegarder la frame annotée
        out.write(annotated_frame)
        
        # Collecter les détections
        for box in results[0].boxes:
            class_id = int(box.cls[0])
            class_name = results[0].names[class_id]
            conf = float(box.conf[0])
            
            all_detections.append({
                'frame': frame_count,
                'class': class_name,
                'confidence': round(conf * 100, 2)
            })
            
            all_categories[class_name] = all_categories.get(class_name, 0) + 1
        
        # Limiter pour les grandes vidéos (optionnel)
        if frame_count >= 300:  # Max 300 frames
            break
    
    cap.release()
    out.release()
    
    avg_conf = sum([d['confidence'] for d in all_detections]) / len(all_detections) if all_detections else 0
    
    # Sauvegarder en DB
    db.add_detection('video', filename, len(all_detections), all_categories, avg_conf / 100)
    
    return {
        'success': True,
        'type': 'video',
        'video_url': f'/static/results/{output_filename}',
        'frames_processed': frame_count,
        'total_frames': total_frames,
        'total_detections': len(all_detections),
        'detections': all_detections[:50],
        'categories': all_categories,
        'avg_confidence': round(avg_conf, 2),
        'fps': fps
    }

@app.route('/api/webcam/start', methods=['POST'])
def start_webcam():
    """Démarre la détection webcam"""
    global camera_active
    camera_active = True
    return jsonify({'success': True, 'message': 'Webcam started'})

@app.route('/api/webcam/stop', methods=['POST'])
def stop_webcam():
    """Arrête la détection webcam"""
    global camera_active
    camera_active = False
    return jsonify({'success': True, 'message': 'Webcam stopped'})

@app.route('/api/rtsp/connect', methods=['POST'])
def connect_rtsp():
    """Connecte à une caméra RTSP"""
    data = request.json
    rtsp_url = data.get('rtsp_url')
    
    if not rtsp_url:
        return jsonify({'error': 'RTSP URL required'}), 400
    
    # Tester la connexion
    cap = cv2.VideoCapture(rtsp_url)
    
    if not cap.isOpened():
        return jsonify({'error': 'Cannot connect to RTSP stream'}), 400
    
    # Lire une frame de test
    ret, frame = cap.read()
    cap.release()
    
    if not ret:
        return jsonify({'error': 'Cannot read from RTSP stream'}), 400
    
    return jsonify({
        'success': True,
        'message': 'RTSP connection successful',
        'rtsp_url': rtsp_url
    })

@app.route('/api/stream/process', methods=['POST'])
def process_stream_frame():
    """Traite un frame de stream (RTSP/Webcam)"""
    try:
        data = request.json
        
        if 'rtsp_url' in data:
            # Stream RTSP
            cap = cv2.VideoCapture(data['rtsp_url'])
            ret, frame = cap.read()
            cap.release()
            
            if not ret:
                return jsonify({'error': 'Cannot read frame'}), 400
        else:
            # Webcam (base64)
            img_data = data['image'].split(',')[1]
            img_bytes = base64.b64decode(img_data)
            img = Image.open(BytesIO(img_bytes))
            frame = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
        
        # Détection
        results = model(frame, verbose=False, device='cpu')
        annotated = results[0].plot()
        annotated_rgb = cv2.cvtColor(annotated, cv2.COLOR_BGR2RGB)
        
        # Convertir en base64
        pil_img = Image.fromarray(annotated_rgb)
        buffered = BytesIO()
        pil_img.save(buffered, format="JPEG", quality=85)
        img_str = base64.b64encode(buffered.getvalue()).decode()
        
        # Détections
        detections = []
        categories = {}
        
        for box in results[0].boxes:
            class_id = int(box.cls[0])
            class_name = results[0].names[class_id]
            conf = float(box.conf[0])
            
            detections.append({
                'class': class_name,
                'confidence': round(conf * 100, 2),
                'bbox': box.xyxy[0].tolist()
            })
            
            categories[class_name] = categories.get(class_name, 0) + 1
        
        return jsonify({
            'image': f'data:image/jpeg;base64,{img_str}',
            'detections': detections,
            'categories': categories,
            'total': len(detections)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/webcam/process', methods=['POST'])
def process_webcam_frame():
    """Traite un frame de la webcam"""
    try:
        data = request.json
        # Décoder l'image base64
        img_data = data['image'].split(',')[1]
        img_bytes = base64.b64decode(img_data)
        img = Image.open(BytesIO(img_bytes))
        img_array = np.array(img)
        
        # Convertir RGB -> BGR pour OpenCV
        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
        
        # Détection
        results = model(img_bgr, verbose=False, device='cpu')
        
        # Annoter
        annotated = results[0].plot()
        annotated_rgb = cv2.cvtColor(annotated, cv2.COLOR_BGR2RGB)
        
        # Convertir en base64
        pil_img = Image.fromarray(annotated_rgb)
        buffered = BytesIO()
        pil_img.save(buffered, format="JPEG", quality=85)
        img_str = base64.b64encode(buffered.getvalue()).decode()
        
        # Extraire les détections
        detections = []
        categories = {}
        
        for box in results[0].boxes:
            class_id = int(box.cls[0])
            class_name = results[0].names[class_id]
            conf = float(box.conf[0])
            
            detections.append({
                'class': class_name,
                'confidence': round(conf * 100, 2)
            })
            
            categories[class_name] = categories.get(class_name, 0) + 1
        
        return jsonify({
            'image': f'data:image/jpeg;base64,{img_str}',
            'detections': detections,
            'categories': categories,
            'total': len(detections)
        })
        
    except Exception as e:
        print(f"Error processing frame: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/stats')
def get_stats():
    """Récupère les statistiques globales"""
    stats = db.get_stats()
    
    # Statistiques par catégorie (agrégées)
    conn = sqlite3.connect(db.db_path)
    cursor = conn.cursor()
    cursor.execute('SELECT categories FROM detections')
    all_cats = {}
    
    for row in cursor.fetchall():
        cats = json.loads(row[0])
        for cat, count in cats.items():
            all_cats[cat] = all_cats.get(cat, 0) + count
    
    conn.close()
    
    stats['by_category'] = all_cats
    
    return jsonify(stats)

@app.route('/api/export/pdf', methods=['POST'])
def export_pdf():
    """Génère un rapport PDF"""
    from report_generator import generate_pdf_report
    
    data = request.json
    stats = data.get('stats', {})
    
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    pdf_filename = f'rapport_{timestamp}.pdf'
    pdf_path = os.path.join('static/reports', pdf_filename)
    
    generate_pdf_report(stats, pdf_path)
    
    return jsonify({
        'success': True,
        'pdf_url': f'/static/reports/{pdf_filename}'
    })

if __name__ == '__main__':
    port = 8080
    
    print("=" * 60)
    print("🚀 Lancement du serveur Flask...")
    print(f"📍 Accès: http://localhost:{port}")
    print("=" * 60)
    print("\n💡 Appuyez sur CTRL+C pour arrêter\n")
    
    try:
        # Désactiver le reloader pour éviter les redémarrages constants
        app.run(debug=False, host='127.0.0.1', port=port, threaded=True, use_reloader=False)
    except KeyboardInterrupt:
        print("\n\n✅ Serveur arrêté")
    except Exception as e:
        print(f"\n❌ Erreur: {e}")
