import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from routers import analytics, auth, calendar, engagement, health, onboarding, payments, pricing, publishing
from services.ai_service import provider_status

settings = get_settings()  # validates configuration; raises on unsafe or inconsistent modes
logging.basicConfig(level=logging.INFO)
logging.getLogger("rayneops").info("Startup modes: ai=%s publish=%s email=%s payments=%s",
                                   provider_status(settings), settings.SOCIAL_PUBLISH_MODE,
                                   settings.EMAIL_MODE, settings.PAYMENTS_MODE)

# Schema is managed by Alembic (`alembic upgrade head`); no create_all at import time.
app = FastAPI(
    title="RayneOps Social API",
    description="AI-powered social media management SaaS API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,  # bearer tokens, not cookies
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

for r in (health, auth, onboarding, pricing, calendar, publishing, engagement, analytics, payments):
    app.include_router(r.router)
