"""
Configuration de la base de données SQLAlchemy
ORM pour gérer les zones, caméras et détections
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from typing import Generator

# Configuration de la base de données SQLite
DATABASE_URL = "sqlite:///./trash_detection.db"

# Créer l'engine SQLAlchemy
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},  # Nécessaire pour SQLite
    echo=False  # True pour voir les requêtes SQL
)

# Session locale
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base pour les modèles
Base = declarative_base()

def get_db() -> Generator:
    """
    Dépendance pour obtenir une session de base de données
    Utilisation dans FastAPI avec Depends(get_db)
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
