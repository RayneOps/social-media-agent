"""NVIDIA adapter and provider-switching tests. No real network: httpx.MockTransport stands in for NVIDIA."""
import json

import httpx
import pytest
from pydantic import ValidationError

import routers.calendar as calendar_router
from config import Settings
from services.ai_service import AIProviderError, GenerationRequest, MockProvider, NvidiaProvider, get_provider

TEST_MODEL = "test-vendor/model-under-test"  # placeholder used only with a mocked transport
REQ = GenerationRequest("linkedin", "Educational", "text", "Acme Bakery", "Food", "Warm")


def nv_settings(**over):
    base = dict(DEFAULT_AI_PROVIDER="nvidia", NVIDIA_API_KEY="nvapi-test-not-real", NVIDIA_MODEL=TEST_MODEL)
    base.update(over)
    return Settings(**base)


def completion(content, model=TEST_MODEL, finish="stop"):
    return {
        "id": "chatcmpl-test",
        "object": "chat.completion",
        "model": model,
        "choices": [{"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": finish}],
        "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
    }


def transport(status=200, body=None, record=None):
    def handler(request: httpx.Request):
        if record is not None:
            record.append(request)
        payload = body if body is not None else completion("Fresh sourdough every morning. #Bakery")
        return httpx.Response(status, json=payload) if isinstance(payload, dict) else httpx.Response(status, text=payload)
    return httpx.MockTransport(handler)


# ---- configuration / switching ----------------------------------------------

def test_default_is_mock_and_labelled():
    p = get_provider(Settings(DEFAULT_AI_PROVIDER="mock"))
    assert isinstance(p, MockProvider)
    r = p.generate(REQ)
    assert r.provider == "mock" and r.caption.startswith("[MOCK]")


@pytest.mark.parametrize("name", ["xai", "grok", "openrouter"])
def test_disabled_providers_refused(name):
    with pytest.raises(ValidationError, match="disabled"):
        Settings(DEFAULT_AI_PROVIDER=name)


def test_unknown_provider_refused():
    with pytest.raises(ValidationError, match="Unknown"):
        Settings(DEFAULT_AI_PROVIDER="openai")


@pytest.mark.parametrize("key", [None, "", "mock-nvidia-key", "nv-mock-key"])
def test_nvidia_requires_real_looking_key(key):
    with pytest.raises(ValidationError, match="NVIDIA_API_KEY"):
        Settings(DEFAULT_AI_PROVIDER="nvidia", NVIDIA_API_KEY=key, NVIDIA_MODEL=TEST_MODEL)


def test_nvidia_requires_model():
    with pytest.raises(ValidationError, match="NVIDIA_MODEL"):
        Settings(DEFAULT_AI_PROVIDER="nvidia", NVIDIA_API_KEY="nvapi-test", NVIDIA_MODEL="")


def test_no_hardcoded_model_default():
    assert Settings.model_fields["NVIDIA_MODEL"].default is None


# ---- request shape ----------------------------------------------------------

def test_nvidia_request_shape():
    seen = []
    p = NvidiaProvider(nv_settings(), transport=transport(record=seen))
    r = p.generate(REQ)
    assert len(seen) == 1
    req = seen[0]
    assert str(req.url) == "https://integrate.api.nvidia.com/v1/chat/completions"
    assert req.method == "POST"
    assert req.headers["authorization"] == "Bearer nvapi-test-not-real"
    body = json.loads(req.content)
    assert body["model"] == TEST_MODEL and body["stream"] is False
    assert [m["role"] for m in body["messages"]] == ["system", "user"]
    assert "Acme Bakery" in body["messages"][0]["content"]
    assert r.provider == "nvidia" and r.model == TEST_MODEL
    assert r.caption == "Fresh sourdough every morning. #Bakery"


def test_base_url_override():
    seen = []
    NvidiaProvider(nv_settings(NVIDIA_BASE_URL="http://127.0.0.1:9/v1/"), transport=transport(record=seen)).generate(REQ)
    assert str(seen[0].url) == "http://127.0.0.1:9/v1/chat/completions"


# ---- response parsing -------------------------------------------------------

def test_strips_reasoning_block_and_quotes():
    body = completion('<think>plan the post...</think>\n"Hot loaves at 7am. #Bakery"')
    r = NvidiaProvider(nv_settings(), transport=transport(body=body)).generate(REQ)
    assert r.caption == "Hot loaves at 7am. #Bakery"


@pytest.mark.parametrize("body,match", [
    (completion(None, finish="length"), "no caption text"),
    (completion("   "), "no caption text"),
    (completion("<think>never finished"), "unterminated"),
    ({"choices": []}, "shape"),
    ({"error": "nope"}, "shape"),
])
def test_bad_bodies_raise(body, match):
    with pytest.raises(AIProviderError, match=match):
        NvidiaProvider(nv_settings(), transport=transport(body=body)).generate(REQ)


@pytest.mark.parametrize("status", [401, 404, 429, 500])
def test_http_errors_raise(status):
    with pytest.raises(AIProviderError, match=str(status)):
        NvidiaProvider(nv_settings(), transport=transport(status=status, body={"detail": "x"})).generate(REQ)


def test_network_error_raises_without_leaking_key():
    def boom(request):
        raise httpx.ConnectError("connection refused")
    with pytest.raises(AIProviderError) as ei:
        NvidiaProvider(nv_settings(), transport=httpx.MockTransport(boom)).generate(REQ)
    assert "nvapi-test-not-real" not in str(ei.value)


# ---- end-to-end through the API: no silent fallback -------------------------

def test_generate_endpoint_records_nvidia_provenance(client, owner, monkeypatch):
    monkeypatch.setattr(calendar_router, "get_provider", lambda: NvidiaProvider(nv_settings(), transport=transport()))
    r = client.post(f"/calendar/generate/{owner['organization_id']}", headers=owner["headers"])
    assert r.status_code == 200, r.text
    assert r.json()["ai_provider"] == "nvidia"
    items = client.get(f"/calendar/items/{owner['organization_id']}", headers=owner["headers"]).json()
    assert {i["ai_provider"] for i in items} == {"nvidia"}
    assert {i["ai_model"] for i in items} == {TEST_MODEL}


def test_nvidia_failure_is_an_error_not_a_mock(client, owner, monkeypatch):
    monkeypatch.setattr(calendar_router, "get_provider",
                        lambda: NvidiaProvider(nv_settings(), transport=transport(status=500, body={"detail": "down"})))
    r = client.post(f"/calendar/generate/{owner['organization_id']}", headers=owner["headers"])
    assert r.status_code == 502
    assert "nvidia" in r.json()["detail"].lower()
    items = client.get(f"/calendar/items/{owner['organization_id']}", headers=owner["headers"]).json()
    assert items == []  # nothing persisted, and certainly nothing labelled as mock


def test_partial_failure_persists_nothing(client, owner, monkeypatch):
    calls = {"n": 0}

    def flaky(request):
        calls["n"] += 1
        if calls["n"] == 3:
            return httpx.Response(503, json={"detail": "busy"})
        return httpx.Response(200, json=completion("ok caption"))

    monkeypatch.setattr(calendar_router, "get_provider", lambda: NvidiaProvider(nv_settings(), transport=httpx.MockTransport(flaky)))
    r = client.post(f"/calendar/generate/{owner['organization_id']}", headers=owner["headers"])
    assert r.status_code == 502
    assert client.get(f"/calendar/items/{owner['organization_id']}", headers=owner["headers"]).json() == []
