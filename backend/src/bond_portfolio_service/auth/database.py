from __future__ import annotations

from collections.abc import Iterator
from os import getenv
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from .models import Base


def _default_auth_database_url() -> str:
    database_path = Path(__file__).resolve().parents[4] / "data" / "auth.sqlite3"
    return f"sqlite:///{database_path}"


DATABASE_URL = getenv("BOND_AUTH_DATABASE_URL", _default_auth_database_url())

_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_auth_database() -> None:
    Base.metadata.create_all(bind=engine)


def get_db_session() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
