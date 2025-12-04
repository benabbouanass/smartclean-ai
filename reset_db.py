# reset_db.py - Script pour réinitialiser la base de données
import os
import sqlite3

# Supprimer l'ancienne base de données
db_file = "detection_history.db"
if os.path.exists(db_file):
    os.remove(db_file)
    print(f"✓ Ancienne base de données supprimée: {db_file}")

# Créer la nouvelle base de données avec le bon schéma
conn = sqlite3.connect(db_file)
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

print(f"✓ Nouvelle base de données créée avec succès: {db_file}")
print("\n✅ Base de données réinitialisée ! Vous pouvez maintenant relancer l'application.")
