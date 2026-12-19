"""AI content generation.

Provider policy
---------------
* ``nvidia`` is the only live provider. It calls NVIDIA's OpenAI-compatible
  ``POST {NVIDIA_BASE_URL}/chat/completions`` endpoint.
* ``mock`` returns deterministic template text and is always labelled ``mock``.
* ``xai``/``grok`` and ``openrouter`` are registered but DISABLED. Their entries
  are kept so they can be re-enabled later without restructuring.
* There is NO fallback. If NVIDIA fails, generation fails with ``AIProviderError``.
  Every result carries the provider and model that actually produced it.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Callable, Dict, Optional

import httpx

from config import DISABLED_AI_PROVIDERS, Settings, get_settings


class AIProviderError(RuntimeError):
    """Raised when the configured provider cannot produce content. Never swallowed into a mock."""


@dataclass(frozen=True)
class GenerationRequest:
    platform: str
    category: str
    format_type: str
    business_name: str
    industry: str
    brand_tone: str
    description: str | None = None
    target_audience: str | None = None
    words_to_avoid: str | None = None
    preferred_hashtags: str | None = None


@dataclass(frozen=True)
class GenerationResult:
    caption: str
    media_url: Optional[str]
    provider: str
    model: Optional[str]


PLATFORM_GUIDANCE = {
    "linkedin": "Write a professional LinkedIn post. Use line breaks. Include 3-5 relevant hashtags at the end.",
    "facebook": "Write an engaging Facebook business-page post. Conversational and community-oriented. 2-4 hashtags.",
    "instagram": "Write an Instagram caption. Visual-first, may use emojis, 5-10 hashtags, end with a 'Link in bio' CTA.",
    "x": "Write one X post under 280 characters. Punchy, with 1-3 hashtags.",
}

# Placeholder media only; no media generation exists. These are public stock URLs and are clearly marked as such.
PLACEHOLDER_MEDIA = {
    "image": "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1200&q=80",
    "carousel": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
}

_THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


class MockProvider:
    name = "mock"

    def __init__(self, settings: Settings):
        self.model = "mock-template-v1"

    def generate(self, req: GenerationRequest) -> GenerationResult:
        b, ind = req.business_name, req.industry
        captions = {
            "linkedin": f"[MOCK] At {b}, we help {ind} teams turn strategy into disciplined execution. How is your team approaching this quarter? #Leadership #Growth",
            "facebook": f"[MOCK] Big things are happening at {b}! Tell us what you're working on in {ind} today. #Community #BusinessGrowth",
            "instagram": f"[MOCK] Behind the scenes at {b} - crafting great {ind} experiences every day. Link in bio! #BehindTheScenes #SmallBusiness",
            "x": f"[MOCK] Building the future of {ind} at {b}. #Startup",
        }
        return GenerationResult(
            caption=captions.get(req.platform, f"[MOCK] Updates from {b}."),
            media_url=PLACEHOLDER_MEDIA.get(req.format_type),
            provider=self.name,
            model=self.model,
        )


class NvidiaProvider:
    name = "nvidia"

    def __init__(self, settings: Settings, transport: httpx.BaseTransport | None = None):
        if not settings.nvidia_key_configured:
            raise AIProviderError("NVIDIA_API_KEY is missing or a mock placeholder.")
        if not settings.NVIDIA_MODEL:
            raise AIProviderError("NVIDIA_MODEL is not configured.")
        self.api_key = settings.NVIDIA_API_KEY
        self.base_url = settings.NVIDIA_BASE_URL.rstrip("/")
        self.model = settings.NVIDIA_MODEL
        self.timeout = settings.NVIDIA_TIMEOUT
        self.max_tokens = settings.NVIDIA_MAX_TOKENS
        self.temperature = settings.NVIDIA_TEMPERATURE
        self.enable_thinking = settings.NVIDIA_ENABLE_THINKING
        self._transport = transport

    def build_messages(self, req: GenerationRequest) -> list[dict]:
        extras = []
        if req.description:
            extras.append(f"About the business: {req.description}")
        if req.target_audience:
            extras.append(f"Target audience: {req.target_audience}")
        if req.words_to_avoid:
            extras.append(f"Never use these words: {req.words_to_avoid}")
        if req.preferred_hashtags:
            extras.append(f"Prefer these hashtags where relevant: {req.preferred_hashtags}")
        system = (
            f"You are an expert social media copywriter for {req.business_name}, a {req.industry} business.\n"
            f"Brand tone: {req.brand_tone}. Content category: {req.category}. Platform: {req.platform}. "
            f"Format: {req.format_type}.\n"
            + ("\n".join(extras) + "\n" if extras else "")
            + PLATFORM_GUIDANCE.get(req.platform, "Write engaging social media content.")
            + "\nReturn ONLY the final caption text. No explanations, no markdown, no surrounding quotes."
        )
        user = f"Create a {req.category.lower()} {req.format_type} post for {req.platform}."
        return [{"role": "system", "content": system}, {"role": "user", "content": user}]

    @staticmethod
    def parse_caption(data: dict) -> str:
        """Extract the caption from an OpenAI-compatible chat completion body."""
        try:
            choice = data["choices"][0]
            content = choice["message"].get("content")
        except (KeyError, IndexError, TypeError, AttributeError) as e:
            raise AIProviderError(f"Unexpected NVIDIA response shape: missing {e}") from e
        if not content or not str(content).strip():
            reason = choice.get("finish_reason")
            raise AIProviderError(
                f"NVIDIA returned no caption text (finish_reason={reason!r}). "
                "Reasoning models may spend the whole token budget thinking; raise NVIDIA_MAX_TOKENS."
            )
        text = _THINK_RE.sub("", str(content)).strip()
        # Unterminated reasoning block: keep only what follows the last closing tag, else fail.
        if text.lower().startswith("<think>"):
            raise AIProviderError("NVIDIA response contained only an unterminated reasoning block.")
        text = text.strip().strip('"').strip()
        if not text:
            raise AIProviderError("NVIDIA response was empty after removing reasoning output.")
        return text

    def generate(self, req: GenerationRequest) -> GenerationResult:
        payload = {
            "model": self.model,
            "messages": self.build_messages(req),
            "temperature": self.temperature,
            "top_p": 0.9,
            "max_tokens": self.max_tokens,
            "stream": False,
        }
        if not self.enable_thinking:
            # Verified 2026-11-25 against integrate.api.nvidia.com: only this flag disables reasoning reliably.
            payload["chat_template_kwargs"] = {"enable_thinking": False}
        headers = {"Authorization": f"Bearer {self.api_key}", "Accept": "application/json"}
        try:
            with httpx.Client(timeout=self.timeout, transport=self._transport) as client:
                resp = client.post(f"{self.base_url}/chat/completions", json=payload, headers=headers)
        except httpx.RequestError as e:
            raise AIProviderError(f"NVIDIA request failed: {type(e).__name__}") from e
        if resp.status_code != 200:
            # Body may echo the request; truncate and never include the key.
            raise AIProviderError(f"NVIDIA API error {resp.status_code}: {resp.text[:300]}")
        try:
            data = resp.json()
        except ValueError as e:
            raise AIProviderError("NVIDIA returned non-JSON body") from e
        caption = self.parse_caption(data)
        return GenerationResult(
            caption=caption,
            media_url=PLACEHOLDER_MEDIA.get(req.format_type),
            provider=self.name,
            model=data.get("model") or self.model,
        )


class DisabledProvider:
    def __init__(self, name: str):
        self.name = name

    def generate(self, req: GenerationRequest) -> GenerationResult:  # pragma: no cover - guarded at config load
        raise AIProviderError(f"AI provider '{self.name}' is disabled in this build.")


PROVIDERS: Dict[str, Callable[[Settings], object]] = {
    "mock": MockProvider,
    "nvidia": NvidiaProvider,
}
# Future integration hooks, intentionally not routable.
for _name in DISABLED_AI_PROVIDERS:
    PROVIDERS.setdefault(_name, lambda s, _n=_name: DisabledProvider(_n))


def get_provider(settings: Settings | None = None):
    settings = settings or get_settings()
    name = settings.DEFAULT_AI_PROVIDER
    if name in DISABLED_AI_PROVIDERS:
        raise AIProviderError(f"AI provider '{name}' is disabled in this build.")
    factory = PROVIDERS.get(name)
    if factory is None:
        raise AIProviderError(f"Unknown AI provider '{name}'.")
    return factory(settings)


def provider_status(settings: Settings | None = None) -> dict:
    s = settings or get_settings()
    return {
        "active_provider": s.DEFAULT_AI_PROVIDER,
        "model": s.NVIDIA_MODEL if s.DEFAULT_AI_PROVIDER == "nvidia" else "mock-template-v1",
        "nvidia_key_configured": s.nvidia_key_configured,
        "nvidia_base_url": s.NVIDIA_BASE_URL,
        "disabled_providers": sorted(DISABLED_AI_PROVIDERS),
        "fallback_to_mock": False,
    }
