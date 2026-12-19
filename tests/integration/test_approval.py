import uuid

from conftest import register

from database import SessionLocal
from models import OrganizationMember, User


def _items(client, acct):
    return client.get(f"/calendar/items/{acct['organization_id']}", headers=acct["headers"]).json()


def _generate(client, acct):
    r = client.post(f"/calendar/generate/{acct['organization_id']}", headers=acct["headers"])
    assert r.status_code == 200, r.text
    return _items(client, acct)


def test_generation_requires_business_profile(client):
    a = register(client)
    assert client.post(f"/calendar/generate/{a['organization_id']}", headers=a["headers"]).status_code == 409


def test_full_happy_path_is_simulated(client, owner):
    items = _generate(client, owner)
    assert len(items) == 4
    assert all(i["status"] == "AWAITING_APPROVAL" for i in items)
    assert all(i["ai_provider"] == "mock" and i["caption"].startswith("[MOCK]") for i in items)
    item = items[0]

    assert client.post(f"/calendar/approve/{item['id']}", headers=owner["headers"]).json()["status"] == "APPROVED"
    pub = client.post(f"/publishing/trigger/{item['id']}", headers=owner["headers"])
    assert pub.status_code == 200, pub.text
    body = pub.json()
    assert body["simulated"] is True and body["publish_mode"] == "mock"
    assert body["status"] == "SIMULATED_PUBLISHED"
    assert body["post_id"].startswith("mock_")

    summary = client.get(f"/analytics/summary/{owner['organization_id']}", headers=owner["headers"]).json()
    assert summary["published_posts"] == 0 and summary["simulated_published_posts"] == 1
    assert summary["total_impressions"] is None and summary["platform_metrics_source"] == "unavailable"


def test_cannot_publish_unapproved(client, owner):
    item = _generate(client, owner)[0]
    assert client.post(f"/publishing/trigger/{item['id']}", headers=owner["headers"]).status_code == 409
    assert _items(client, owner)[0]["status"] == "AWAITING_APPROVAL"


def test_patch_cannot_set_status(client, owner):
    item = _generate(client, owner)[0]
    for status in ("APPROVED", "PUBLISHED", "SIMULATED_PUBLISHED"):
        r = client.patch(f"/calendar/item/{item['id']}", json={"caption": "x", "status": status}, headers=owner["headers"])
        assert r.status_code == 422
    assert _items(client, owner)[0]["status"] == "AWAITING_APPROVAL"


def test_edit_after_approval_requires_reapproval(client, owner):
    item = _generate(client, owner)[0]
    h = owner["headers"]
    client.post(f"/calendar/approve/{item['id']}", headers=h)
    r = client.patch(f"/calendar/item/{item['id']}", json={"caption": "Edited after approval"}, headers=h)
    assert r.status_code == 200
    assert r.json()["status"] == "AWAITING_APPROVAL" and r.json()["approval_revision"] == 2
    assert client.post(f"/publishing/trigger/{item['id']}", headers=h).status_code == 409
    client.post(f"/calendar/approve/{item['id']}", headers=h)
    assert client.post(f"/publishing/trigger/{item['id']}", headers=h).status_code == 200


def test_state_machine_guards(client, owner):
    item = _generate(client, owner)[0]
    h = owner["headers"]
    assert client.post(f"/calendar/approve/{item['id']}", headers=h).status_code == 200
    assert client.post(f"/calendar/approve/{item['id']}", headers=h).status_code == 409
    assert client.post(f"/publishing/trigger/{item['id']}", headers=h).status_code == 200
    assert client.post(f"/publishing/trigger/{item['id']}", headers=h).status_code == 409
    assert client.patch(f"/calendar/item/{item['id']}", json={"caption": "late edit"}, headers=h).status_code == 409


def test_reject_returns_to_draft(client, owner):
    item = _generate(client, owner)[0]
    h = owner["headers"]
    r = client.post(f"/calendar/reject/{item['id']}", headers=h)
    assert r.status_code == 200 and r.json()["status"] == "DRAFT"
    assert client.post(f"/calendar/approve/{item['id']}", headers=h).status_code == 409
    client.patch(f"/calendar/item/{item['id']}", json={"caption": "Rewritten"}, headers=h)
    assert client.post(f"/calendar/approve/{item['id']}", headers=h).status_code == 200


def _add_member(client, owner, role):
    other = register(client, "Throwaway")
    db = SessionLocal()
    try:
        u = db.query(User).filter(User.email == other["email"]).one()
        db.add(OrganizationMember(organization_id=uuid.UUID(owner["organization_id"]), user_id=u.id, role=role))
        db.commit()
    finally:
        db.close()
    return other


def test_role_enforcement(client, owner):
    item = _generate(client, owner)[0]
    viewer = _add_member(client, owner, "VIEWER")
    editor = _add_member(client, owner, "EDITOR")
    org = owner["organization_id"]

    assert client.get(f"/calendar/items/{org}", headers=viewer["headers"]).status_code == 200
    assert client.post(f"/calendar/generate/{org}", headers=viewer["headers"]).status_code == 403
    assert client.patch(f"/calendar/item/{item['id']}", json={"caption": "v"}, headers=viewer["headers"]).status_code == 403
    assert client.post(f"/calendar/approve/{item['id']}", headers=viewer["headers"]).status_code == 403

    assert client.patch(f"/calendar/item/{item['id']}", json={"caption": "editor text"}, headers=editor["headers"]).status_code == 200
    assert client.post(f"/calendar/approve/{item['id']}", headers=editor["headers"]).status_code == 403
    assert client.post(f"/calendar/approve/{item['id']}", headers=owner["headers"]).status_code == 200
    assert client.post(f"/publishing/trigger/{item['id']}", headers=editor["headers"]).status_code == 403
    assert client.post(f"/payments/checkout/{org}", json={"plan_name": "Growth"}, headers=editor["headers"]).status_code == 403


def test_celery_task_uses_same_guards(client, owner):
    from celery_app import publish_content_task
    item = _generate(client, owner)[0]
    res = publish_content_task.run(item["id"])
    assert res["success"] is False and "APPROVED" in res["error"]
    client.post(f"/calendar/approve/{item['id']}", headers=owner["headers"])
    res = publish_content_task.run(item["id"])
    assert res["success"] is True and res["simulated"] is True and res["status"] == "SIMULATED_PUBLISHED"
