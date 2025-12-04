# report_generator.py - Générateur de Rapports PDF Professionnels
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image, PageBreak
from reportlab.platypus import Frame, PageTemplate
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY
from datetime import datetime
import matplotlib.pyplot as plt
import io
import os

def generate_pdf_report(stats, output_path):
    """Génère un rapport PDF professionnel"""
    
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm
    )
    
    # Conteneur pour les éléments
    story = []
    styles = getSampleStyleSheet()
    
    # Style personnalisé pour le titre
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1f6aa5'),
        spaceAfter=30,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    # Style pour les sous-titres
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#2b2b2b'),
        spaceAfter=12,
        spaceBefore=12,
        fontName='Helvetica-Bold'
    )
    
    # Style pour le texte normal
    normal_style = ParagraphStyle(
        'CustomNormal',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.black,
        alignment=TA_JUSTIFY,
        spaceAfter=10
    )
    
    # ===== PAGE DE GARDE =====
    story.append(Spacer(1, 2*cm))
    
    # Logo ou titre principal
    title = Paragraph("RAPPORT D'ANALYSE", title_style)
    story.append(title)
    
    subtitle = Paragraph("Système de Détection Intelligente de Déchets", subtitle_style)
    story.append(subtitle)
    
    story.append(Spacer(1, 1*cm))
    
    # Informations du rapport
    date_str = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    info_data = [
        ["Date du rapport:", date_str],
        ["Type d'analyse:", "Détection automatique par IA"],
        ["Modèle utilisé:", "YOLOv8 Custom"],
        ["Statut:", "✓ Analyse complète"]
    ]
    
    info_table = Table(info_data, colWidths=[5*cm, 8*cm])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#e8f4f8')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('TOPPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))
    
    story.append(info_table)
    story.append(PageBreak())
    
    # ===== RÉSUMÉ EXÉCUTIF =====
    story.append(Paragraph("1. RÉSUMÉ EXÉCUTIF", subtitle_style))
    
    summary_text = f"""
    Ce rapport présente les résultats de l'analyse automatique de détection de déchets réalisée 
    par notre système d'intelligence artificielle. L'analyse a porté sur <b>{stats['frames_processed']}</b> frames 
    et a permis d'identifier <b>{stats['total_detections']}</b> objets au total.
    """
    story.append(Paragraph(summary_text, normal_style))
    story.append(Spacer(1, 0.5*cm))
    
    # ===== STATISTIQUES GLOBALES =====
    story.append(Paragraph("2. STATISTIQUES GLOBALES", subtitle_style))
    
    # Tableau des statistiques
    total = stats['total_detections']
    frames = stats['frames_processed']
    avg_per_frame = total / frames if frames > 0 else 0
    categories_count = len(stats['by_category'])
    
    stats_data = [
        ["Métrique", "Valeur"],
        ["Frames analysées", f"{frames:,}"],
        ["Détections totales", f"{total:,}"],
        ["Catégories détectées", f"{categories_count}"],
        ["Moyenne par frame", f"{avg_per_frame:.2f}"],
    ]
    
    stats_table = Table(stats_data, colWidths=[8*cm, 5*cm])
    stats_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1f6aa5')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('FONTSIZE', (0, 1), (-1, -1), 11),
        ('TOPPADDING', (0, 1), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 10),
    ]))
    
    story.append(stats_table)
    story.append(Spacer(1, 1*cm))
    
    # ===== DÉTECTIONS PAR CATÉGORIE =====
    story.append(Paragraph("3. DÉTECTIONS PAR CATÉGORIE", subtitle_style))
    
    if stats['by_category']:
        # Graphique à barres
        fig, ax = plt.subplots(figsize=(8, 5))
        categories = list(stats['by_category'].keys())
        counts = list(stats['by_category'].values())
        
        bars = ax.barh(categories, counts, color='#1f6aa5', edgecolor='black')
        ax.set_xlabel('Nombre de Détections', fontsize=12, weight='bold')
        ax.set_title('Distribution des Détections', fontsize=14, weight='bold', pad=15)
        ax.grid(axis='x', alpha=0.3, linestyle='--')
        
        # Ajouter les valeurs sur les barres
        for i, (bar, count) in enumerate(zip(bars, counts)):
            ax.text(count, i, f' {count}', va='center', fontsize=10, weight='bold')
        
        plt.tight_layout()
        
        # Sauvegarder le graphique en mémoire
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=150, bbox_inches='tight')
        img_buffer.seek(0)
        plt.close()
        
        # Ajouter l'image au PDF
        img = Image(img_buffer, width=15*cm, height=9*cm)
        story.append(img)
        story.append(Spacer(1, 0.5*cm))
        
        # Tableau détaillé
        category_data = [["Catégorie", "Nombre", "Pourcentage"]]
        for cat, count in sorted(stats['by_category'].items(), key=lambda x: x[1], reverse=True):
            percentage = (count / total * 100) if total > 0 else 0
            category_data.append([cat, str(count), f"{percentage:.1f}%"])
        
        category_table = Table(category_data, colWidths=[7*cm, 3*cm, 3*cm])
        category_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1f6aa5')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.lightblue),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTSIZE', (0, 1), (-1, -1), 10),
            ('TOPPADDING', (0, 1), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
        ]))
        
        story.append(category_table)
    
    story.append(PageBreak())
    
    # ===== RECOMMANDATIONS =====
    story.append(Paragraph("4. ANALYSE ET RECOMMANDATIONS", subtitle_style))
    
    recommendations = """
    <b>Points clés identifiés:</b><br/>
    • Le système a détecté avec succès plusieurs catégories de déchets<br/>
    • L'analyse automatique permet un monitoring en temps réel<br/>
    • Les données peuvent être utilisées pour optimiser la gestion des déchets<br/><br/>
    
    <b>Recommandations:</b><br/>
    • Implémenter un système d'alerte automatique pour les zones à forte concentration<br/>
    • Planifier des collectes ciblées basées sur les données d'analyse<br/>
    • Utiliser ces statistiques pour sensibiliser le public<br/>
    • Déployer le système sur d'autres zones stratégiques<br/>
    """
    
    story.append(Paragraph(recommendations, normal_style))
    story.append(Spacer(1, 1*cm))
    
    # ===== CONCLUSION =====
    story.append(Paragraph("5. CONCLUSION", subtitle_style))
    
    conclusion = f"""
    Le système de détection intelligente a démontré son efficacité avec <b>{total:,}</b> détections 
    réalisées sur <b>{frames:,}</b> frames analysées. Cette technologie d'intelligence artificielle 
    offre une solution innovante pour le monitoring et la gestion des déchets urbains, contribuant 
    ainsi à l'amélioration de l'environnement et de la qualité de vie.
    """
    
    story.append(Paragraph(conclusion, normal_style))
    
    # Footer
    story.append(Spacer(1, 2*cm))
    footer_text = f"<i>Rapport généré automatiquement le {date_str}</i>"
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, textColor=colors.grey, alignment=TA_CENTER)
    story.append(Paragraph(footer_text, footer_style))
    
    # Construire le PDF
    doc.build(story)
    print(f"✓ Rapport PDF généré: {output_path}")


if __name__ == "__main__":
    # Test
    test_stats = {
        'total_detections': 156,
        'by_category': {
            'bouteille_plastique': 45,
            'canette': 32,
            'sac_plastique': 28,
            'carton': 21,
            'papier': 18,
            'autres': 12
        },
        'frames_processed': 245
    }
    
    generate_pdf_report(test_stats, "rapport_test.pdf")
