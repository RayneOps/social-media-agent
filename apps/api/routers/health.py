from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session as DbSession

from config import get_settings
from database import get_db
from services.ai_service import provider_status

router = APIRouter(tags=["Health"])


def _modes() -> dict:
    s = get_settings()
    return {
        "app_env": s.APP_ENV,
        "ai": provider_status(s),
        "social_publish_mode": s.SOCIAL_PUBLISH_MODE,
        "email_mode": s.EMAIL_MODE,
        "payments_mode": s.PAYMENTS_MODE,
    }


@router.get("/")
def read_root():
    return {"app": "RayneOps Social API", "status": "ok"}


@router.get("/health")
def liveness():
    return {"status": "ok", "modes": _modes()}


@router.get("/health/ready")
def readiness(db: DbSession = Depends(get_db)):
    checks: dict = {}
    s = get_settings()
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = {"ok": True, "backend": db.bind.dialect.name}
        try:
            rev = db.execute(text("SELECT version_num FROM alembic_version")).scalar()
            checks["migrations"] = {"ok": rev is not None, "revision": rev}
        except Exception:
            db.rollback()
            checks["migrations"] = {"ok": False, "revision": None, "error": "alembic_version table missing"}
    except Exception as e:
        checks["database"] = {"ok": False, "error": type(e).__name__}

    try:
        import redis

        r = redis.Redis.from_url(s.REDIS_URL, socket_connect_timeout=2, socket_timeout=2)
        checks["redis"] = {"ok": bool(r.ping())}
    except Exception as e:
        checks["redis"] = {"ok": False, "error": type(e).__name__}

    ok = all(c.get("ok") for c in checks.values())
    return JSONResponse(status_code=200 if ok else 503, content={"status": "ready" if ok else "not_ready", "checks": checks, "modes": _modes()})
