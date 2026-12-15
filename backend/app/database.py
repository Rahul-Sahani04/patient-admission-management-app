"""Database engine / session setup.

Default database is a local SQLite file (``backend/patients.db``), so records
survive server restarts with zero setup. Set ``DATABASE_URL`` to point at any
other SQLAlchemy-compatible database (e.g. PostgreSQL) without code changes.
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models import Base

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")  # optional; defaults below apply when unset
DEFAULT_DATABASE_URL = f"sqlite:///{BASE_DIR / 'patients.db'}"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def init_db() -> None:
    """Create tables if they do not exist (fine for this app's scale)."""
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
