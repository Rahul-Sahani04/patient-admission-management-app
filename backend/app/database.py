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
from sqlalchemy.pool import NullPool

from app.models import Base

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")  # optional; defaults below apply when unset


def _normalize_database_url(url: str) -> str:
    """Use the psycopg3 dialect for plain postgres:// URLs (e.g. from Neon)."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _default_database_url() -> str:
    # Vercel Functions have a read-only filesystem except /tmp, and their
    # instances are ephemeral. DATABASE_URL (Neon Postgres, provisioned via
    # the Vercel Marketplace) is the persistent option in production; this
    # /tmp SQLite fallback only keeps the app bootable if it is unset there.
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/patients.db"
    return f"sqlite:///{BASE_DIR / 'patients.db'}"


DATABASE_URL = _normalize_database_url(os.getenv("DATABASE_URL") or _default_database_url())

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL, connect_args={"check_same_thread": False}
    )
else:
    # Serverless: don't hold pooled connections per instance (Neon's pooled
    # endpoint already pools server-side), and disable psycopg3 prepared
    # statements, which are incompatible with transaction-mode pooling.
    engine = create_engine(
        DATABASE_URL,
        poolclass=NullPool,
        connect_args={"prepare_threshold": None},
    )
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
