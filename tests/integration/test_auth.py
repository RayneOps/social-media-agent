import pytest
from conftest import register

from database import SessionLocal
from models import Session as DbSessionRow
from security import hash_token


def test_register_login_me_logout(client):
    a = register(client, "Auth Org")
    assert a["role"] == "OWNER"
    assert a["email_verified"] is False  # verification is not implemented; must not be faked

    me = client.get("/auth/me", headers=a["headers"])
    assert me.status_code == 200 and me.json()["email"] == a["email"]

    login = client.post("/auth/login", json={"email": a["email"].upper(), "password": a["password"]})
    assert login.status_code == 200
    assert login.json()["organization_id"] == a["organization_id"]
    assert login.json()["access_token"] != a["access_token"]

    out = client.post("/auth/logout", headers=a["headers"])
    assert out.status_code == 200
    assert client.get("/auth/me", headers=a["headers"]).status_code == 401


def test_tokens_are_stored_hashed(client):
    a = register(client)
    db = SessionLocal()
    try:
        rows = db.query(DbSessionRow).all()
        assert len(rows) == 1
        assert rows[0].token_hash == hash_token(a["access_token"])
        assert a["access_token"] not in rows[0].token_hash
    finally:
        db.close()


def test_bad_credentials(client):
    a = register(client)
    assert client.post("/auth/login", json={"email": a["email"], "password": "wrong-password"}).status_code == 401
    assert client.post("/auth/login", json={"email": "nobody@example.com", "password": "whatever1"}).status_code == 401


def test_duplicate_email_rejected(client):
    a = register(client)
    r = client.post("/auth/register", json={"email": a["email"], "password": "another-pass-1", "full_name": "X", "organization_name": "Y"})
    assert r.status_code == 400


@pytest.mark.parametrize("token", [None, "", "Bearer ", "Bearer not-a-real-token", "Basic abc"])
def test_invalid_tokens_rejected(client, owner, token):
    headers = {"Authorization": token} if token is not None else {}
    assert client.get(f"/calendar/items/{owner['organization_id']}", headers=headers).status_code == 401


def test_all_protected_routes_require_auth(client, owner):
    org = owner["organization_id"]
    fake = "00000000-0000-0000-0000-000000000000"
    routes = [
        ("get", f"/calendar/items/{org}"), ("post", f"/calendar/generate/{org}"),
        ("patch", f"/calendar/item/{fake}"), ("post", f"/calendar/approve/{fake}"), ("post", f"/calendar/reject/{fake}"),
        ("post", f"/publishing/trigger/{fake}"), ("get", f"/analytics/summary/{org}"),
        ("get", f"/onboarding/status/{org}"), ("post", f"/onboarding/business-profile/{org}"),
        ("post", f"/onboarding/brand-guidelines/{org}"), ("post", f"/onboarding/knowledge/{org}"),
        ("get", f"/engagement/opportunities/{org}"), ("post", f"/engagement/action/{org}"),
        ("post", f"/payments/checkout/{org}"), ("get", f"/payments/subscription/{org}"),
        ("get", "/auth/me"), ("post", "/auth/logout"),
    ]
    for method, path in routes:
        if method == "get":
            r = client.get(path)
        else:
            r = getattr(client, method)(path, json={})
        assert r.status_code in (401, 422), f"{method.upper()} {path} -> {r.status_code}"
        # 422 is acceptable only if FastAPI validated the body before auth; confirm auth with a valid body too
        if r.status_code == 422:
            pytest.fail(f"{method.upper()} {path} validated body before rejecting missing auth")


def test_expired_session_rejected(client):
    from datetime import timedelta
    from models import utcnow
    a = register(client)
    db = SessionLocal()
    try:
        row = db.query(DbSessionRow).one()
        row.expires_at = utcnow() - timedelta(seconds=1)
        db.commit()
    finally:
        db.close()
    assert client.get("/auth/me", headers=a["headers"]).status_code == 401


def test_public_routes(client):
    assert client.get("/").status_code == 200
    h = client.get("/health").json()
    assert h["modes"]["ai"]["active_provider"] == "mock"
    assert h["modes"]["ai"]["fallback_to_mock"] is False
    assert h["modes"]["social_publish_mode"] == "mock"
    ready = client.get("/health/ready")
    assert ready.status_code == 503  # test env points Redis at an unreachable port on purpose
    assert ready.json()["checks"]["redis"]["ok"] is False
