# dashboard.py - Dashboard avec Graphiques Interactifs
import tkinter as tk
import customtkinter as ctk
from matplotlib.figure import Figure
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
import matplotlib.pyplot as plt
from datetime import datetime
import numpy as np

class DashboardWindow(ctk.CTkToplevel):
    def __init__(self, parent, stats):
        super().__init__(parent)
        
        self.title("Dashboard Analytique - Détection de Déchets")
        self.geometry("1200x800")
        self.stats = stats
        
        self.create_dashboard()
    
    def create_dashboard(self):
        """Crée le dashboard avec graphiques"""
        
        # Header
        header = ctk.CTkFrame(self, height=60, corner_radius=0)
        header.pack(fill="x", padx=0, pady=0)
        header.pack_propagate(False)
        
        title = ctk.CTkLabel(
            header,
            text="📊 Dashboard Analytique",
            font=ctk.CTkFont(size=24, weight="bold")
        )
        title.pack(pady=15)
        
        # Container principal
        main_frame = ctk.CTkFrame(self)
        main_frame.pack(fill="both", expand=True, padx=10, pady=10)
        
        # Créer la figure matplotlib
        self.fig = Figure(figsize=(12, 8), facecolor='#2b2b2b')
        
        # Créer les subplots
        gs = self.fig.add_gridspec(3, 3, hspace=0.3, wspace=0.3)
        
        # 1. Graphique à barres - Détections par catégorie
        ax1 = self.fig.add_subplot(gs[0:2, 0:2])
        self.plot_category_bar_chart(ax1)
        
        # 2. Camembert - Distribution
        ax2 = self.fig.add_subplot(gs[0, 2])
        self.plot_pie_chart(ax2)
        
        # 3. KPIs - Indicateurs clés
        ax3 = self.fig.add_subplot(gs[1, 2])
        self.plot_kpis(ax3)
        
        # 4. Graphique temporel simulé
        ax4 = self.fig.add_subplot(gs[2, :])
        self.plot_timeline(ax4)
        
        # Intégrer matplotlib dans tkinter
        canvas = FigureCanvasTkAgg(self.fig, main_frame)
        canvas.draw()
        canvas.get_tk_widget().pack(fill="both", expand=True)
        
        # Boutons d'action
        button_frame = ctk.CTkFrame(self, height=60)
        button_frame.pack(fill="x", padx=10, pady=10)
        
        ctk.CTkButton(
            button_frame,
            text="🔄 Actualiser",
            command=self.refresh_dashboard,
            height=40,
            width=150
        ).pack(side="left", padx=10)
        
        ctk.CTkButton(
            button_frame,
            text="💾 Exporter PNG",
            command=self.export_dashboard,
            height=40,
            width=150
        ).pack(side="left", padx=10)
        
        ctk.CTkButton(
            button_frame,
            text="❌ Fermer",
            command=self.destroy,
            height=40,
            width=150,
            fg_color="red",
            hover_color="darkred"
        ).pack(side="right", padx=10)
    
    def plot_category_bar_chart(self, ax):
        """Graphique à barres des détections par catégorie"""
        categories = list(self.stats['by_category'].keys())
        counts = list(self.stats['by_category'].values())
        
        if not categories:
            ax.text(0.5, 0.5, 'Aucune donnée disponible', 
                   ha='center', va='center', fontsize=12, color='white')
            ax.set_facecolor('#2b2b2b')
            return
        
        colors = plt.cm.viridis(np.linspace(0.3, 0.9, len(categories)))
        bars = ax.barh(categories, counts, color=colors, edgecolor='white', linewidth=1.5)
        
        # Ajouter les valeurs sur les barres
        for i, (bar, count) in enumerate(zip(bars, counts)):
            ax.text(count, i, f' {count}', va='center', fontsize=10, color='white', weight='bold')
        
        ax.set_xlabel('Nombre de Détections', fontsize=12, color='white', weight='bold')
        ax.set_title('Détections par Catégorie', fontsize=14, color='white', weight='bold', pad=15)
        ax.set_facecolor('#2b2b2b')
        ax.tick_params(colors='white', labelsize=10)
        ax.spines['bottom'].set_color('white')
        ax.spines['left'].set_color('white')
        ax.spines['top'].set_visible(False)
        ax.spines['right'].set_visible(False)
        ax.grid(axis='x', alpha=0.3, linestyle='--', color='gray')
    
    def plot_pie_chart(self, ax):
        """Camembert de la distribution"""
        categories = list(self.stats['by_category'].keys())
        counts = list(self.stats['by_category'].values())
        
        if not categories:
            ax.text(0.5, 0.5, 'Aucune donnée', ha='center', va='center', color='white')
            ax.set_facecolor('#2b2b2b')
            return
        
        colors = plt.cm.Set3(np.linspace(0, 1, len(categories)))
        wedges, texts, autotexts = ax.pie(
            counts, 
            labels=categories, 
            autopct='%1.1f%%',
            colors=colors,
            startangle=90,
            textprops={'color': 'white', 'weight': 'bold', 'fontsize': 9}
        )
        
        ax.set_title('Distribution', fontsize=12, color='white', weight='bold', pad=10)
        ax.set_facecolor('#2b2b2b')
    
    def plot_kpis(self, ax):
        """Affiche les KPIs principaux"""
        ax.axis('off')
        ax.set_facecolor('#2b2b2b')
        
        total = self.stats['total_detections']
        frames = self.stats['frames_processed']
        avg = total / frames if frames > 0 else 0
        
        kpi_text = f"""
        📊 INDICATEURS CLÉS
        
        Total Détections
        {total:,}
        
        Frames Analysées
        {frames:,}
        
        Moyenne/Frame
        {avg:.2f}
        """
        
        ax.text(0.5, 0.5, kpi_text, 
               ha='center', va='center',
               fontsize=11, color='white',
               weight='bold',
               bbox=dict(boxstyle='round', facecolor='#1f6aa5', alpha=0.8, edgecolor='white', linewidth=2))
    
    def plot_timeline(self, ax):
        """Graphique temporel simulé"""
        # Simulation de données temporelles
        frames = min(self.stats['frames_processed'], 100)
        
        if frames < 2:
            ax.text(0.5, 0.5, 'Données insuffisantes', ha='center', va='center', color='white')
            ax.set_facecolor('#2b2b2b')
            return
        
        x = np.arange(frames)
        # Simulation: augmentation progressive avec variations
        base = np.linspace(0, self.stats['total_detections'], frames)
        noise = np.random.normal(0, 2, frames)
        y = np.clip(base + noise, 0, None)
        y = np.cumsum(np.abs(np.diff(np.concatenate([[0], y]))))
        
        ax.plot(x, y, color='#00ff00', linewidth=2.5, marker='o', markersize=4, label='Détections cumulées')
        ax.fill_between(x, y, alpha=0.3, color='#00ff00')
        
        ax.set_xlabel('Frames', fontsize=11, color='white', weight='bold')
        ax.set_ylabel('Détections Cumulées', fontsize=11, color='white', weight='bold')
        ax.set_title('Évolution Temporelle des Détections', fontsize=13, color='white', weight='bold', pad=10)
        ax.set_facecolor('#2b2b2b')
        ax.tick_params(colors='white', labelsize=9)
        ax.spines['bottom'].set_color('white')
        ax.spines['left'].set_color('white')
        ax.spines['top'].set_visible(False)
        ax.spines['right'].set_visible(False)
        ax.grid(True, alpha=0.3, linestyle='--', color='gray')
        ax.legend(facecolor='#2b2b2b', edgecolor='white', labelcolor='white')
    
    def refresh_dashboard(self):
        """Actualise le dashboard"""
        for widget in self.winfo_children():
            if isinstance(widget, ctk.CTkFrame):
                for child in widget.winfo_children():
                    if hasattr(child, 'get_tk_widget'):
                        child.get_tk_widget().destroy()
        
        self.create_dashboard()
    
    def export_dashboard(self):
        """Exporte le dashboard en PNG"""
        from tkinter import filedialog
        
        filename = filedialog.asksaveasfilename(
            defaultextension=".png",
            filetypes=[("PNG", "*.png"), ("Tous", "*.*")],
            initialfile=f"dashboard_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
        )
        
        if filename:
            self.fig.savefig(filename, dpi=300, bbox_inches='tight', facecolor='#2b2b2b')
            tk.messagebox.showinfo("Succès", f"Dashboard exporté: {filename}")
