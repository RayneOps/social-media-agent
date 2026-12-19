"""Social publishing adapters.

Only a MOCK adapter exists. It performs no network I/O and returns
``simulated=True``. Live adapters (LinkedIn, Meta, X) are NOT implemented;
selecting live mode is refused at config load and again here.
"""
from __future__ import annotations

import hashlib
from typing import Any, Dict, Optional

from config import get_settings
from models import utcnow

SUPPORTED_PLATFORMS = {"linkedin", "facebook", "instagram", "x"}


class LivePublishingDisabled(RuntimeError):
    pass


class MockSocialAdapter:
    mode = "mock"

    def __init__(self, platform: str):
        self.platform = platform

    def publish(self, item_id: str, caption: str, media_url: Optional[str] = None) -> Dict[str, Any]:
        if self.platform not in SUPPORTED_PLATFORMS:
            return {"success": False, "simulated": True, "post_id": None, "error": f"Unsupported platform '{self.platform}'"}
        if not caption or not caption.strip():
            return {"success": False, "simulated": True, "post_id": None, "error": "Caption is empty"}
        if self.platform == "x" and len(caption) > 280:
            return {"success": False, "simulated": True, "post_id": None, "error": "Caption exceeds X's 280 character limit"}
        digest = hashlib.sha256(f"{item_id}:{caption}".encode()).hexdigest()[:12]
        return {
            "success": True,
            "simulated": True,
            "post_id": f"mock_{self.platform}_{digest}",
            "published_at": utcnow().isoformat() + "Z",
            "error": None,
        }


def get_adapter(platform: str) -> MockSocialAdapter:
    mode = get_settings().SOCIAL_PUBLISH_MODE
    if mode != "mock":
        raise LivePublishingDisabled(f"SOCIAL_PUBLISH_MODE={mode} is not supported; live publishing is not implemented.")
    return MockSocialAdapter(platform.lower())
