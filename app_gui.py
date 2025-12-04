# app_gui.py - Interface Professionnelle pour Système de Détection de Déchets
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
import customtkinter as ctk
from PIL import Image, ImageTk
import cv2
import numpy as np
from ultralytics import YOLO
import threading
from datetime import datetime
import json
import os

ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

class TrashDetectionApp(ctk.CTk):
    def __init__(self):
        super().__init__()
        
        self.title("Système de Détection de Déchets - AI Vision")
        self.geometry("1400x900")
        
        # Variables
        self.model = None
        self.model_path = r"C:\Users\Benabbou\Downloads\yolo-trash-detection\weights\best.pt"
        self.video_source = None
        self.is_running = False
        self.detection_stats = {
            'total_detections': 0,
            'by_category': {},
            'frames_processed': 0,
            'start_time': None
        }
        
        # Base de données
        from database import DetectionDatabase
        self.db = DetectionDatabase()
        self.current_session_id = None
        
        # Charger le modèle
        self.load_model()
        
        # Créer l'interface
        self.create_widgets()
        
    def load_model(self):
        """Charge le modèle YOLO"""
        try:
            self.model = YOLO(self.model_path)
            # Forcer l'utilisation du CPU pour éviter les problèmes CUDA
            self.model.to('cpu')
            print("✓ Modèle chargé avec succès (CPU)")
        except Exception as e:
            messagebox.showerror("Erreur", f"Impossible de charger le modèle: {e}")
    
    def create_widgets(self):
        """Crée l'interface utilisateur"""
        
        # Header
        header = ctk.CTkFrame(self, height=80, corner_radius=0)
        header.pack(fill="x", padx=0, pady=0)
        header.pack_propagate(False)
        
        title_label = ctk.CTkLabel(
            header, 
            text="🗑️ Système de Détection Intelligente de Déchets",
            font=ctk.CTkFont(size=28, weight="bold")
        )
        title_label.pack(pady=20)
        
        # Container principal
        main_container = ctk.CTkFrame(self)
        main_container.pack(fill="both", expand=True, padx=10, pady=10)
        
        # Panneau gauche - Contrôles
        left_panel = ctk.CTkFrame(main_container, width=300)
        left_panel.pack(side="left", fill="y", padx=(0, 10))
        left_panel.pack_propagate(False)
        
        # Titre contrôles
        control_title = ctk.CTkLabel(
            left_panel,
            text="Contrôles",
            font=ctk.CTkFont(size=20, weight="bold")
        )
        control_title.pack(pady=20)
        
        # Boutons de source
        source_frame = ctk.CTkFrame(left_panel)
        source_frame.pack(pady=10, padx=20, fill="x")
        
        ctk.CTkLabel(source_frame, text="Source de Détection:", font=ctk.CTkFont(size=14)).pack(pady=5)
        
        self.btn_camera = ctk.CTkButton(
            source_frame,
            text="📹 Caméra en Direct",
            command=self.start_camera,
            height=40
        )
        self.btn_camera.pack(pady=5, fill="x")
        
        self.btn_video = ctk.CTkButton(
            source_frame,
            text="🎥 Charger Vidéo",
            command=self.load_video,
            height=40
        )
        self.btn_video.pack(pady=5, fill="x")
        
        self.btn_image = ctk.CTkButton(
            source_frame,
            text="🖼️ Charger Image",
            command=self.load_image,
            height=40
        )
        self.btn_image.pack(pady=5, fill="x")
        
        # Bouton Stop
        self.btn_stop = ctk.CTkButton(
            source_frame,
            text="⏹️ Arrêter",
            command=self.stop_detection,
            height=40,
            fg_color="red",
            hover_color="darkred"
        )
        self.btn_stop.pack(pady=5, fill="x")
        
        # Statistiques en temps réel
        stats_frame = ctk.CTkFrame(left_panel)
        stats_frame.pack(pady=20, padx=20, fill="both", expand=True)
        
        ctk.CTkLabel(stats_frame, text="Statistiques", font=ctk.CTkFont(size=16, weight="bold")).pack(pady=10)
        
        self.stats_text = ctk.CTkTextbox(stats_frame, height=300, font=ctk.CTkFont(size=12))
        self.stats_text.pack(pady=5, padx=10, fill="both", expand=True)
        
        # Boutons d'export
        export_frame = ctk.CTkFrame(left_panel)
        export_frame.pack(pady=10, padx=20, fill="x")
        
        self.btn_dashboard = ctk.CTkButton(
            export_frame,
            text="📊 Voir Dashboard",
            command=self.open_dashboard,
            height=40,
            fg_color="green",
            hover_color="darkgreen"
        )
        self.btn_dashboard.pack(pady=5, fill="x")
        
        self.btn_report = ctk.CTkButton(
            export_frame,
            text="📄 Générer Rapport",
            command=self.generate_report,
            height=40
        )
        self.btn_report.pack(pady=5, fill="x")
        
        self.btn_history = ctk.CTkButton(
            export_frame,
            text="📜 Historique",
            command=self.open_history,
            height=40,
            fg_color="purple",
            hover_color="darkviolet"
        )
        self.btn_history.pack(pady=5, fill="x")
        
        # Panneau droit - Affichage vidéo
        right_panel = ctk.CTkFrame(main_container)
        right_panel.pack(side="right", fill="both", expand=True)
        
        # Titre affichage
        display_title = ctk.CTkLabel(
            right_panel,
            text="Détection en Direct",
            font=ctk.CTkFont(size=20, weight="bold")
        )
        display_title.pack(pady=10)
        
        # Canvas pour l'affichage vidéo
        self.video_canvas = tk.Canvas(right_panel, bg="black", highlightthickness=0)
        self.video_canvas.pack(fill="both", expand=True, padx=10, pady=10)
        
        # Barre de statut
        status_frame = ctk.CTkFrame(self, height=40, corner_radius=0)
        status_frame.pack(fill="x", padx=0, pady=0)
        status_frame.pack_propagate(False)
        
        self.status_label = ctk.CTkLabel(
            status_frame,
            text="🟢 Système prêt",
            font=ctk.CTkFont(size=12)
        )
        self.status_label.pack(pady=10)
        
    def start_camera(self):
        """Démarre la détection depuis la caméra"""
        self.video_source = 0
        self.is_running = True
        self.detection_stats = {
            'total_detections': 0,
            'by_category': {},
            'frames_processed': 0,
            'start_time': datetime.now()
        }
        self.current_session_id = self.db.create_session("camera", "Caméra 0")
        self.update_status("🔴 Caméra en direct...")
        threading.Thread(target=self.process_video, daemon=True).start()
    
    def load_video(self):
        """Charge et analyse une vidéo"""
        file_path = filedialog.askopenfilename(
            title="Sélectionner une vidéo",
            filetypes=[("Vidéos", "*.mp4 *.avi *.mov *.mkv"), ("Tous", "*.*")]
        )
        if file_path:
            self.video_source = file_path
            self.is_running = True
            self.detection_stats = {
                'total_detections': 0,
                'by_category': {},
                'frames_processed': 0,
                'start_time': datetime.now()
            }
            self.current_session_id = self.db.create_session("video", file_path)
            self.update_status(f"🎥 Analyse de: {os.path.basename(file_path)}")
            threading.Thread(target=self.process_video, daemon=True).start()
    
    def load_image(self):
        """Charge et analyse une image"""
        file_path = filedialog.askopenfilename(
            title="Sélectionner une image",
            filetypes=[("Images", "*.jpg *.jpeg *.png *.bmp"), ("Tous", "*.*")]
        )
        if file_path:
            self.detection_stats = {
                'total_detections': 0,
                'by_category': {},
                'frames_processed': 0,
                'start_time': datetime.now()
            }
            self.current_session_id = self.db.create_session("image", file_path)
            self.update_status(f"🖼️ Analyse de: {os.path.basename(file_path)}")
            self.process_image(file_path)
    
    def stop_detection(self):
        """Arrête la détection"""
        self.is_running = False
        if self.current_session_id:
            self.db.update_session(self.current_session_id, self.detection_stats)
        self.update_status("🟡 Arrêt en cours...")
    
    def process_video(self):
        """Traite le flux vidéo"""
        cap = cv2.VideoCapture(self.video_source)
        
        while self.is_running and cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            
            # Détection (avec device CPU pour éviter les problèmes CUDA)
            results = self.model(frame, verbose=False, device='cpu')
            annotated_frame = results[0].plot()
            
            # Mise à jour des statistiques
            self.update_detection_stats(results[0])
            
            # Affichage
            self.display_frame(annotated_frame)
            
        cap.release()
        if self.current_session_id:
            self.db.update_session(self.current_session_id, self.detection_stats)
        self.update_status("🟢 Détection terminée")
        self.is_running = False
    
    def process_image(self, image_path):
        """Traite une image"""
        frame = cv2.imread(image_path)
        if frame is None:
            messagebox.showerror("Erreur", "Impossible de charger l'image")
            return
        
        # Détection (avec device CPU pour éviter les problèmes CUDA)
        results = self.model(frame, verbose=False, device='cpu')
        annotated_frame = results[0].plot()
        
        # Mise à jour des statistiques
        self.update_detection_stats(results[0])
        
        # Sauvegarde en base
        if self.current_session_id:
            self.db.update_session(self.current_session_id, self.detection_stats)
        
        # Affichage
        self.display_frame(annotated_frame)
        self.update_status("✓ Image analysée")
    
    def display_frame(self, frame):
        """Affiche une frame dans le canvas"""
        # Redimensionner pour s'adapter au canvas
        canvas_width = self.video_canvas.winfo_width()
        canvas_height = self.video_canvas.winfo_height()
        
        if canvas_width > 1 and canvas_height > 1:
            frame_resized = cv2.resize(frame, (canvas_width, canvas_height))
            frame_rgb = cv2.cvtColor(frame_resized, cv2.COLOR_BGR2RGB)
            img = Image.fromarray(frame_rgb)
            imgtk = ImageTk.PhotoImage(image=img)
            
            self.video_canvas.create_image(0, 0, anchor="nw", image=imgtk)
            self.video_canvas.imgtk = imgtk
    
    def update_detection_stats(self, result):
        """Met à jour les statistiques de détection"""
        self.detection_stats['frames_processed'] += 1
        
        for box in result.boxes:
            self.detection_stats['total_detections'] += 1
            class_id = int(box.cls[0])
            class_name = result.names[class_id]
            
            if class_name not in self.detection_stats['by_category']:
                self.detection_stats['by_category'][class_name] = 0
            self.detection_stats['by_category'][class_name] += 1
        
        # Afficher les stats
        self.update_stats_display()
    
    def update_stats_display(self):
        """Met à jour l'affichage des statistiques"""
        stats = self.detection_stats
        
        elapsed_time = ""
        if stats['start_time']:
            elapsed = datetime.now() - stats['start_time']
            elapsed_time = f"{elapsed.seconds}s"
        
        text = f"""
━━━━━━━━━━━━━━━━━━━━━━
📊 STATISTIQUES EN TEMPS RÉEL
━━━━━━━━━━━━━━━━━━━━━━

⏱️ Temps écoulé: {elapsed_time}
🎞️ Frames traitées: {stats['frames_processed']}
🗑️ Détections totales: {stats['total_detections']}

━━━━━━━━━━━━━━━━━━━━━━
📦 PAR CATÉGORIE
━━━━━━━━━━━━━━━━━━━━━━
"""
        
        for category, count in sorted(stats['by_category'].items(), key=lambda x: x[1], reverse=True):
            text += f"\n• {category}: {count}"
        
        self.stats_text.delete("1.0", "end")
        self.stats_text.insert("1.0", text)
    
    def update_status(self, message):
        """Met à jour la barre de statut"""
        self.status_label.configure(text=message)
    
    def open_dashboard(self):
        """Ouvre le dashboard avec graphiques"""
        from dashboard import DashboardWindow
        dashboard = DashboardWindow(self, self.detection_stats)
    
    def generate_report(self):
        """Génère un rapport PDF"""
        from report_generator import generate_pdf_report
        
        if self.detection_stats['total_detections'] == 0:
            messagebox.showwarning("Attention", "Aucune détection à exporter. Lancez d'abord une analyse.")
            return
        
        save_path = filedialog.asksaveasfilename(
            defaultextension=".pdf",
            filetypes=[("PDF", "*.pdf"), ("Tous", "*.*")],
            initialfile=f"rapport_detection_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        )
        
        if save_path:
            try:
                generate_pdf_report(self.detection_stats, save_path)
                messagebox.showinfo("Succès", f"Rapport généré: {save_path}")
                self.update_status(f"✓ Rapport sauvegardé: {os.path.basename(save_path)}")
            except Exception as e:
                messagebox.showerror("Erreur", f"Erreur lors de la génération: {e}")
    
    def open_history(self):
        """Ouvre l'historique des sessions"""
        from database import HistoryWindow
        history = HistoryWindow(self, self.db)


if __name__ == "__main__":
    app = TrashDetectionApp()
    app.mainloop()
