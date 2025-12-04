"""
🎬 Script de Génération de Données de Test pour Démo Portfolio
Génère rapidement des zones, caméras et détections pour l'enregistrement
"""

import requests
import random
from datetime import datetime, timedelta

BASE_URL = "http://127.0.0.1:8000/api"

# Données de test pour le Maroc
ZONES_TEST = [
    {
        "name": "Centre Ville Casablanca",
        "description": "Zone commerciale du centre-ville",
        "latitude": 33.5731,
        "longitude": -7.5898
    },
    {
        "name": "Marina de Rabat",
        "description": "Zone touristique près de la marina",
        "latitude": 34.0209,
        "longitude": -6.8416
    },
    {
        "name": "Médina de Fès",
        "description": "Zone historique - Médina",
        "latitude": 34.0372,
        "longitude": -4.9998
    },
    {
        "name": "Place Jemaa el-Fna",
        "description": "Place centrale de Marrakech",
        "latitude": 31.6258,
        "longitude": -7.9891
    },
    {
        "name": "Corniche Tanger",
        "description": "Front de mer - Zone touristique",
        "latitude": 35.7595,
        "longitude": -5.8340
    }
]

CAMERAS_TEST = [
    {
        "name": "Cam-Casa-01",
        "url": "rtsp://demo.camera/stream1",
        "status": "active"
    },
    {
        "name": "Cam-Rabat-Marina",
        "url": "rtsp://demo.camera/stream2",
        "status": "active"
    },
    {
        "name": "Cam-Fes-Medina",
        "url": "http://demo.camera/mjpeg",
        "status": "inactive"
    },
    {
        "name": "Cam-Marrakech-Place",
        "url": "rtsp://demo.camera/stream3",
        "status": "active"
    }
]

CLASSES = ["bottle", "plastic_bag", "paper", "cardboard", "can"]

def create_zones():
    """Créer les zones de test"""
    print("🗺️  Création des zones...")
    zone_ids = []
    
    for zone_data in ZONES_TEST:
        try:
            response = requests.post(f"{BASE_URL}/zones/", json=zone_data)
            if response.status_code == 200:
                zone = response.json()
                zone_ids.append(zone["id"])
                print(f"   ✅ Zone créée: {zone['name']} (ID: {zone['id']})")
            else:
                print(f"   ❌ Erreur: {response.status_code}")
        except Exception as e:
            print(f"   ❌ Erreur: {e}")
    
    return zone_ids

def create_cameras(zone_ids):
    """Créer les caméras de test"""
    print("\n📹 Création des caméras...")
    camera_ids = []
    
    for i, cam_data in enumerate(CAMERAS_TEST):
        if i < len(zone_ids):
            cam_data["zone_id"] = zone_ids[i]
        
        try:
            response = requests.post(f"{BASE_URL}/cameras/", json=cam_data)
            if response.status_code == 200:
                camera = response.json()
                camera_ids.append(camera["id"])
                print(f"   ✅ Caméra créée: {camera['name']} (ID: {camera['id']})")
            else:
                print(f"   ❌ Erreur: {response.status_code}")
        except Exception as e:
            print(f"   ❌ Erreur: {e}")
    
    return camera_ids

def create_detections(zone_ids, camera_ids, num_detections=50):
    """Créer des détections de test"""
    print(f"\n🎯 Création de {num_detections} détections...")
    
    for i in range(num_detections):
        # Générer une date aléatoire dans les 7 derniers jours
        days_ago = random.randint(0, 6)
        hours_ago = random.randint(0, 23)
        timestamp = datetime.now() - timedelta(days=days_ago, hours=hours_ago)
        
        detection_data = {
            "class_name": random.choice(CLASSES),
            "confidence": round(random.uniform(0.75, 0.99), 2),
            "zone_id": random.choice(zone_ids) if zone_ids else None,
            "camera_id": random.choice(camera_ids) if camera_ids else None,
            "image_path": f"detection_{i+1}.jpg",
            "bbox": {
                "x1": random.randint(10, 200),
                "y1": random.randint(10, 200),
                "x2": random.randint(300, 600),
                "y2": random.randint(300, 500)
            },
            "timestamp": timestamp.isoformat()
        }
        
        try:
            response = requests.post(f"{BASE_URL}/detections/", json=detection_data)
            if response.status_code == 200:
                if (i + 1) % 10 == 0:
                    print(f"   ✅ {i+1}/{num_detections} détections créées...")
        except Exception as e:
            print(f"   ❌ Erreur détection {i+1}: {e}")
    
    print(f"   ✅ Toutes les détections créées!")

def get_stats():
    """Afficher les statistiques"""
    print("\n📊 Statistiques du système:")
    try:
        response = requests.get(f"{BASE_URL}/dashboard/stats")
        if response.status_code == 200:
            stats = response.json()
            print(f"   📍 Zones: {stats.get('total_zones', 0)}")
            print(f"   📹 Caméras: {stats.get('total_cameras', 0)} ({stats.get('active_cameras', 0)} actives)")
            print(f"   🎯 Détections: {stats.get('total_detections', 0)}")
            print(f"   📈 Détections aujourd'hui: {stats.get('total_detections_today', 0)}")
            print(f"   🌟 Score de propreté: {stats.get('avg_cleanliness_score', 100)}%")
        else:
            print(f"   ❌ Erreur: {response.status_code}")
    except Exception as e:
        print(f"   ❌ Erreur: {e}")

def main():
    """Script principal"""
    print("=" * 60)
    print("🎬 GÉNÉRATION DES DONNÉES DE TEST POUR DÉMO PORTFOLIO")
    print("=" * 60)
    
    # Vérifier que le backend est accessible
    try:
        response = requests.get(f"{BASE_URL}/dashboard/stats")
        if response.status_code != 200:
            print("❌ Backend non accessible. Lancez d'abord: python backend/main.py")
            return
    except:
        print("❌ Backend non accessible. Lancez d'abord: python backend/main.py")
        return
    
    print("✅ Backend accessible\n")
    
    # Créer les données
    zone_ids = create_zones()
    camera_ids = create_cameras(zone_ids)
    create_detections(zone_ids, camera_ids, num_detections=50)
    
    # Afficher les stats
    get_stats()
    
    print("\n" + "=" * 60)
    print("✅ DONNÉES DE TEST CRÉÉES AVEC SUCCÈS!")
    print("=" * 60)
    print("\n🎥 Vous pouvez maintenant commencer l'enregistrement:")
    print("   👉 Frontend: http://localhost:3000")
    print("   👉 Backend:  http://127.0.0.1:8000/docs")
    print("\n📖 Consultez TEST_DEMO_PORTFOLIO.md pour le scénario complet\n")

if __name__ == "__main__":
    main()
