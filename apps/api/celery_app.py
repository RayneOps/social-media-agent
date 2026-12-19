from celery import Celery

from config import get_settings

_settings = get_settings()

celery_app = Celery("rayneops_social", broker=_settings.REDIS_URL, backend=_settings.REDIS_URL)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,
    worker_prefetch_multiplier=1,
    task_default_queue="rayneops_social",  # explicit queue name; Redis is also a dedicated instance per app
)


@celery_app.task
def health_check():
    return {"status": "healthy"}


@celery_app.task
def publish_content_task(item_id: str):
    """Background publish. Uses the same guarded code path as the HTTP route (approval + mock-only)."""
    from uuid import UUID

    from database import SessionLocal
    from models import ContentItem
    from services.publishing_service import PublishRejected, publish_item

    db = SessionLocal()
    try:
        item = db.get(ContentItem, UUID(item_id))
        if not item:
            return {"success": False, "error": "Content item not found"}
        try:
            return publish_item(db, item)
        except PublishRejected as e:
            return {"success": False, "error": e.detail}
    finally:
        db.close()
