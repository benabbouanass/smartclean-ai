# database.py - Système de Base de Données et Historique
import sqlite3
from datetime import datetime
import json
import os

class DetectionDatabase:
    """Gère la base de données des détections"""
    
    def __init__(self, db_path="detection_history.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialise la base de données"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Table des sessions
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                start_time TIMESTAMP,
                end_time TIMESTAMP,
                source_type TEXT,
                source_path TEXT,
                total_frames INTEGER,
                total_detections INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Table des détections
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS detections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER,
                frame_number INTEGER,
                category TEXT,
                confidence REAL,
                bbox_x REAL,
                bbox_y REAL,
                bbox_width REAL,
                bbox_height REAL,
                timestamp TIMESTAMP,
                FOREIGN KEY (session_id) REFERENCES sessions (id)
            )
        ''')
        
        # Table des statistiques par session
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS session_stats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER,
                category TEXT,
                count INTEGER,
                FOREIGN KEY (session_id) REFERENCES sessions (id)
            )
        ''')
        
        conn.commit()
        conn.close()
        print("✓ Base de données initialisée")
    
    def create_session(self, source_type, source_path=""):
        """Crée une nouvelle session"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO sessions (start_time, source_type, source_path, total_frames, total_detections)
            VALUES (?, ?, ?, 0, 0)
        ''', (datetime.now(), source_type, source_path))
        
        session_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return session_id
    
    def add_detection(self, session_id, frame_number, category, confidence, bbox):
        """Ajoute une détection"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        x, y, w, h = bbox
        cursor.execute('''
            INSERT INTO detections 
            (session_id, frame_number, category, confidence, bbox_x, bbox_y, bbox_width, bbox_height, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (session_id, frame_number, category, confidence, x, y, w, h, datetime.now()))
        
        conn.commit()
        conn.close()
    
    def update_session(self, session_id, stats):
        """Met à jour les statistiques de session"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Mise à jour de la session
        cursor.execute('''
            UPDATE sessions 
            SET end_time = ?, total_frames = ?, total_detections = ?
            WHERE id = ?
        ''', (datetime.now(), stats['frames_processed'], stats['total_detections'], session_id))
        
        # Supprimer les anciennes stats
        cursor.execute('DELETE FROM session_stats WHERE session_id = ?', (session_id,))
        
        # Ajouter les nouvelles stats
        for category, count in stats['by_category'].items():
            cursor.execute('''
                INSERT INTO session_stats (session_id, category, count)
                VALUES (?, ?, ?)
            ''', (session_id, category, count))
        
        conn.commit()
        conn.close()
    
    def get_all_sessions(self):
        """Récupère toutes les sessions"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, start_time, end_time, source_type, source_path, 
                   total_frames, total_detections
            FROM sessions
            ORDER BY start_time DESC
        ''')
        
        sessions = cursor.fetchall()
        conn.close()
        
        return sessions
    
    def get_session_details(self, session_id):
        """Récupère les détails d'une session"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Info session
        cursor.execute('SELECT * FROM sessions WHERE id = ?', (session_id,))
        session = cursor.fetchone()
        
        # Stats par catégorie
        cursor.execute('SELECT category, count FROM session_stats WHERE session_id = ?', (session_id,))
        stats = cursor.fetchall()
        
        # Toutes les détections
        cursor.execute('''
            SELECT frame_number, category, confidence, timestamp
            FROM detections 
            WHERE session_id = ?
            ORDER BY frame_number
        ''', (session_id,))
        detections = cursor.fetchall()
        
        conn.close()
        
        return {
            'session': session,
            'stats': stats,
            'detections': detections
        }
    
    def export_to_json(self, session_id, output_path):
        """Exporte une session en JSON"""
        details = self.get_session_details(session_id)
        
        data = {
            'session_info': {
                'id': details['session'][0],
                'start_time': details['session'][1],
                'end_time': details['session'][2],
                'source_type': details['session'][3],
                'source_path': details['session'][4],
                'total_frames': details['session'][5],
                'total_detections': details['session'][6]
            },
            'statistics': [
                {'category': cat, 'count': count}
                for cat, count in details['stats']
            ],
            'detections': [
                {
                    'frame': d[0],
                    'category': d[1],
                    'confidence': d[2],
                    'timestamp': d[3]
                }
                for d in details['detections']
            ]
        }
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        print(f"✓ Données exportées: {output_path}")
    
    def get_global_statistics(self):
        """Récupère les statistiques globales"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Total de sessions
        cursor.execute('SELECT COUNT(*) FROM sessions')
        total_sessions = cursor.fetchone()[0]
        
        # Total de détections
        cursor.execute('SELECT SUM(total_detections) FROM sessions')
        total_detections = cursor.fetchone()[0] or 0
        
        # Total de frames
        cursor.execute('SELECT SUM(total_frames) FROM sessions')
        total_frames = cursor.fetchone()[0] or 0
        
        # Par catégorie (toutes sessions)
        cursor.execute('''
            SELECT category, SUM(count) as total
            FROM session_stats
            GROUP BY category
            ORDER BY total DESC
        ''')
        by_category = cursor.fetchall()
        
        conn.close()
        
        return {
            'total_sessions': total_sessions,
            'total_detections': total_detections,
            'total_frames': total_frames,
            'by_category': dict(by_category)
        }


# Historique Window
import customtkinter as ctk
from tkinter import ttk, messagebox

class HistoryWindow(ctk.CTkToplevel):
    """Fenêtre d'historique des sessions"""
    
    def __init__(self, parent, db):
        super().__init__(parent)
        
        self.title("Historique des Sessions")
        self.geometry("1000x600")
        self.db = db
        
        self.create_ui()
        self.load_sessions()
    
    def create_ui(self):
        """Crée l'interface"""
        
        # Header
        header = ctk.CTkFrame(self, height=60)
        header.pack(fill="x", padx=0, pady=0)
        header.pack_propagate(False)
        
        ctk.CTkLabel(
            header,
            text="📜 Historique des Analyses",
            font=ctk.CTkFont(size=20, weight="bold")
        ).pack(pady=15)
        
        # Frame principal
        main_frame = ctk.CTkFrame(self)
        main_frame.pack(fill="both", expand=True, padx=10, pady=10)
        
        # Treeview pour la liste
        tree_frame = ctk.CTkFrame(main_frame)
        tree_frame.pack(fill="both", expand=True, padx=10, pady=10)
        
        columns = ("ID", "Date", "Type", "Frames", "Détections")
        self.tree = ttk.Treeview(tree_frame, columns=columns, show="headings", height=15)
        
        for col in columns:
            self.tree.heading(col, text=col)
            self.tree.column(col, width=150, anchor="center")
        
        scrollbar = ttk.Scrollbar(tree_frame, orient="vertical", command=self.tree.yview)
        self.tree.configure(yscrollcommand=scrollbar.set)
        
        self.tree.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")
        
        # Boutons
        button_frame = ctk.CTkFrame(self)
        button_frame.pack(fill="x", padx=10, pady=10)
        
        ctk.CTkButton(
            button_frame,
            text="📊 Voir Détails",
            command=self.show_details,
            width=150
        ).pack(side="left", padx=5)
        
        ctk.CTkButton(
            button_frame,
            text="💾 Exporter JSON",
            command=self.export_json,
            width=150
        ).pack(side="left", padx=5)
        
        ctk.CTkButton(
            button_frame,
            text="🔄 Actualiser",
            command=self.load_sessions,
            width=150
        ).pack(side="left", padx=5)
        
        ctk.CTkButton(
            button_frame,
            text="❌ Fermer",
            command=self.destroy,
            width=150,
            fg_color="red"
        ).pack(side="right", padx=5)
    
    def load_sessions(self):
        """Charge les sessions"""
        for item in self.tree.get_children():
            self.tree.delete(item)
        
        sessions = self.db.get_all_sessions()
        
        for session in sessions:
            session_id, start, end, source, path, frames, detections = session
            date_str = datetime.fromisoformat(start).strftime("%Y-%m-%d %H:%M")
            
            self.tree.insert("", "end", values=(
                session_id,
                date_str,
                source,
                frames,
                detections
            ))
    
    def show_details(self):
        """Affiche les détails d'une session"""
        selection = self.tree.selection()
        if not selection:
            messagebox.showwarning("Attention", "Veuillez sélectionner une session")
            return
        
        item = self.tree.item(selection[0])
        session_id = item['values'][0]
        
        details = self.db.get_session_details(session_id)
        
        # Fenêtre de détails
        detail_window = ctk.CTkToplevel(self)
        detail_window.title(f"Session #{session_id}")
        detail_window.geometry("600x500")
        
        text = ctk.CTkTextbox(detail_window, font=ctk.CTkFont(size=12))
        text.pack(fill="both", expand=True, padx=10, pady=10)
        
        info = f"""
SESSION #{session_id}
{'='*50}

Début: {details['session'][1]}
Fin: {details['session'][2]}
Type: {details['session'][3]}
Source: {details['session'][4]}

Frames traitées: {details['session'][5]}
Détections totales: {details['session'][6]}

{'='*50}
STATISTIQUES PAR CATÉGORIE
{'='*50}

"""
        for cat, count in details['stats']:
            info += f"  • {cat}: {count}\n"
        
        text.insert("1.0", info)
        text.configure(state="disabled")
    
    def export_json(self):
        """Exporte la session sélectionnée"""
        selection = self.tree.selection()
        if not selection:
            messagebox.showwarning("Attention", "Veuillez sélectionner une session")
            return
        
        item = self.tree.item(selection[0])
        session_id = item['values'][0]
        
        from tkinter import filedialog
        filename = filedialog.asksaveasfilename(
            defaultextension=".json",
            filetypes=[("JSON", "*.json")],
            initialfile=f"session_{session_id}.json"
        )
        
        if filename:
            self.db.export_to_json(session_id, filename)
            messagebox.showinfo("Succès", f"Session exportée: {filename}")
