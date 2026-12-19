"""Shared test setup.

* Points the app at in-memory SQLite, or at TEST_DATABASE_URL (must name a *test* DB).
* Forces every integration into mock mode.
* Blocks all non-loopback network connections, so any accidental outbound
  call (social API, NVIDIA, Brevo, Paystack) fails the test loudly.
"""
import ipaddress
import os
import socket
import sys
import uuid
from pathlib import Path

import pytest

API_DIR = Path(__file__).resolve().parent.parent / "apps" / "api"
sys.path.insert(0, str(API_DIR))

os.environ.update(
    {
        "APP_ENV": "test",
        "DATABASE_URL": os.environ.get("TEST_DATABASE_URL", "sqlite://"),
        "REDIS_URL": "redis://127.0.0.1:1/0",  # unreachable on purpose
        "DEFAULT_AI_PROVIDER": "mock",
        "SOCIAL_PUBLISH_MODE": "mock",
        "EMAIL_MODE": "mock",
        "PAYMENTS_MODE": "mock",
        "NVIDIA_API_KEY": "",
        "NVIDIA_MODEL": "",
    }
)

# ---- Outbound network guard -------------------------------------------------
OUTBOUND_ATTEMPTS: list = []
_real_connect = socket.socket.connect
_real_create_connection = socket.create_connection


def _is_loopback(host) -> bool:
    if host in ("localhost",):
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def _guarded_connect(self, address):
    host = address[0] if isinstance(address, tuple) else address
    if isinstance(host, str) and not _is_loopback(host) and self.family in (socket.AF_INET, socket.AF_INET6):
        OUTBOUND_ATTEMPTS.append(address)
        raise ConnectionRefusedError(f"Outbound network blocked during tests: {address}")
    return _real_connect(self, address)


def _guarded_create_connection(address, *a, **kw):
    if not _is_loopback(address[0]):
        OUTBOUND_ATTEMPTS.append(address)
        raise ConnectionRefusedError(f"Outbound network blocked during tests: {address}")
    return _real_create_connection(address, *a, **kw)


socket.socket.connect = _guarded_connect
socket.create_connection = _guarded_create_connection

_real_getaddrinfo = socket.getaddrinfo


def _guarded_getaddrinfo(host, *a, **kw):
    if host and not _is_loopback(host):
        OUTBOUND_ATTEMPTS.append((host, "dns"))
        raise socket.gaierror(f"DNS lookups blocked during tests: {host}")
    return _real_getaddrinfo(host, *a, **kw)


socket.getaddrinfo = _guarded_getaddrinfo

# ---- App + DB fixtures -------------------------------------------------------
from fastapi.testclient import TestClient  # noqa: E402

from database import Base, engine  # noqa: E402
from main import app  # noqa: E402

_url = engine.url
_in_memory = _url.drivername.startswith("sqlite") and not _url.database
assert _in_memory or "test" in (_url.database or ""), (
    f"refusing to run destructive tests against non-test DB {_url.render_as_string(hide_password=True)}"
)


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    OUTBOUND_ATTEMPTS.clear()
    yield
    assert not OUTBOUND_ATTEMPTS, f"Test attempted outbound network calls: {OUTBOUND_ATTEMPTS}"


@pytest.fixture
def client():
    return TestClient(app)


def register(client, org_name="Org", email=None, password="correct-horse-battery"):
    email = email or f"user_{uuid.uuid4().hex[:8]}@example.com"
    r = client.post("/auth/register", json={"email": email, "password": password, "full_name": "Test User", "organization_name": org_name})
    assert r.status_code == 200, r.text
    d = r.json()
    d["headers"] = {"Authorization": f"Bearer {d['access_token']}"}
    d["email"] = email
    d["password"] = password
    return d


PROFILE = {
    "business_name": "Acme Bakery",
    "industry": "Food & Beverage",
    "description": "Neighbourhood sourdough bakery.",
    "country": "NG",
    "time_zone": "Africa/Lagos",
}


def onboard(client, acct):
    r = client.post(f"/onboarding/business-profile/{acct['organization_id']}", json=PROFILE, headers=acct["headers"])
    assert r.status_code == 200, r.text


@pytest.fixture
def owner(client):
    a = register(client, "Org A")
    onboard(client, a)
    return a


@pytest.fixture
def other_owner(client):
    b = register(client, "Org B")
    onboard(client, b)
    return b


def pytest_sessionfinish(session, exitstatus):
    try:
        engine.dispose()
    except OSError:
        pass
