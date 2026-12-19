"""Testing must never cause real outbound actions."""
import pytest
from pydantic import ValidationError

import conftest
from config import Settings
from services.notification_service import notification_service
from services.social_adapters import MockSocialAdapter


def test_network_guard_is_active():
    import httpx
    with pytest.raises(Exception):
        httpx.get("https://example.com", timeout=2)
    assert conftest.OUTBOUND_ATTEMPTS, "guard did not record the blocked attempt"
    conftest.OUTBOUND_ATTEMPTS.clear()


@pytest.mark.parametrize("platform", ["linkedin", "facebook", "instagram", "x"])
def test_mock_adapter_is_deterministic_and_simulated(platform):
    a = MockSocialAdapter(platform)
    r1 = a.publish("item-1", "hello world")
    r2 = a.publish("item-1", "hello world")
    assert r1["success"] and r1["simulated"] and r1["post_id"] == r2["post_id"]


def test_mock_adapter_validates():
    assert MockSocialAdapter("x").publish("i", "x" * 281)["success"] is False
    assert MockSocialAdapter("myspace").publish("i", "hi")["success"] is False


@pytest.mark.parametrize("field,value,match", [
    ("SOCIAL_PUBLISH_MODE", "live", "not implemented"),
    ("PAYMENTS_MODE", "paystack", "not implemented"),
    ("EMAIL_MODE", "brevo", "BREVO_API_KEY"),
])
def test_live_modes_refused_at_startup(field, value, match):
    with pytest.raises(ValidationError, match=match):
        Settings(**{field: value})


def test_email_mock_does_not_send():
    r = notification_service.send_email("someone@example.com", "Hi", "<p>x</p>")
    assert r == {"sent": False, "simulated": True}


def test_checkout_never_activates_subscription(client, owner):
    org, h = owner["organization_id"], owner["headers"]
    before = client.get(f"/payments/subscription/{org}", headers=h).json()
    assert before["status"] == "TRIAL"
    r = client.post(f"/payments/checkout/{org}", json={"plan_name": "Growth"}, headers=h)
    assert r.status_code == 200 and r.json()["simulated"] is True and r.json()["authorization_url"] is None
    after = client.get(f"/payments/subscription/{org}", headers=h).json()
    assert after == before


def test_engagement_is_labelled_sample_and_simulated(client, owner):
    org, h = owner["organization_id"], owner["headers"]
    ops = client.get(f"/engagement/opportunities/{org}", headers=h).json()
    assert ops["source"] == "sample" and all(i["sample"] for i in ops["items"])
    act = client.post(f"/engagement/action/{org}", json={"opportunity_id": "sample_1", "action_type": "reply", "comment_text": "hi"}, headers=h)
    assert act.json()["simulated"] is True


def test_production_guards():
    with pytest.raises(ValidationError, match="APP_SECRET_KEY"):
        Settings(APP_ENV="production", DATABASE_URL="postgresql://u:p@h/db")
    with pytest.raises(ValidationError, match="SQLite"):
        Settings(APP_ENV="production", APP_SECRET_KEY="x" * 40, DATABASE_URL="sqlite:///./x.db")
