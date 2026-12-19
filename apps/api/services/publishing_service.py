"""Single publishing code path used by both the HTTP route and the Celery task."""
from __future__ import annotations

from typing import Any, Dict

from sqlalchemy.orm import Session as DbSession

from models import ContentItem, utcnow
from services.social_adapters import get_adapter


class PublishRejected(Exception):
    def __init__(self, detail: str, status_code: int = 409):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def assert_publishable(item: ContentItem) -> None:
    if item.status != "APPROVED":
        raise PublishRejected(f"Only APPROVED content can be published (current status: {item.status})")
    if item.approved_revision is None or item.approved_revision != item.approval_revision:
        raise PublishRejected("Content changed after approval; it must be re-approved before publishing")


def publish_item(db: DbSession, item: ContentItem) -> Dict[str, Any]:
    assert_publishable(item)
    adapter = get_adapter(item.platform)  # raises before any state change if live mode is requested
    item.status = "PUBLISHING"
    db.commit()

    try:
        result = adapter.publish(str(item.id), item.caption, item.media_url)
    except Exception as e:  # adapter crash must not leave the item stuck in PUBLISHING
        result = {"success": False, "simulated": adapter.mode == "mock", "post_id": None, "error": f"Adapter error: {type(e).__name__}"}

    item.publish_mode = adapter.mode
    if result["success"]:
        # A simulated publish is never recorded as PUBLISHED.
        item.status = "SIMULATED_PUBLISHED" if result.get("simulated") else "PUBLISHED"
        item.external_post_id = result["post_id"]
        item.published_at = utcnow()
        item.error_details = None
    else:
        item.status = "FAILED"
        item.error_details = result["error"]
    db.commit()
    return {**result, "status": item.status, "publish_mode": adapter.mode}
