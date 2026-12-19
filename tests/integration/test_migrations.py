"""Alembic migrations apply cleanly and match the ORM models (no drift)."""
import tempfile
import uuid
from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine

from conftest import API_DIR
from database import Base


def test_upgrade_head_and_no_drift():
    db = Path(tempfile.gettempdir()) / f"rayneops_social_migr_{uuid.uuid4().hex[:8]}.db"
    url = f"sqlite:///{db.as_posix()}"
    cfg = Config(str(API_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", url)
    command.upgrade(cfg, "head")
    eng = create_engine(url)
    try:
        with eng.connect() as conn:
            diff = compare_metadata(MigrationContext.configure(conn), Base.metadata)
        assert diff == [], f"Models and migrations differ: {diff}"
        command.downgrade(cfg, "base")
    finally:
        eng.dispose()
        db.unlink(missing_ok=True)
