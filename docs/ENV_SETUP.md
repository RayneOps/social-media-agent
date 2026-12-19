# RayneOps Social: Environment Variables

Generated from the actual code on 2026-11-24. The source of truth is `apps/api/config.py` (the `Settings` class). Every variable listed here is read there, in `compose*.yaml`, in a Dockerfile, or by the test tooling. Nothing else reads the environment.

**How values are loaded:** the API reads process environment first, then `media/.env`, then `apps/api/.env`. `compose.yaml` passes an explicit set of variables into the containers and overrides `DATABASE_URL`/`REDIS_URL` with the in-network hostnames.

**Startup validation:** the API refuses to start on an unsafe or inconsistent configuration (for example `DEFAULT_AI_PROVIDER=nvidia` with no key, or `SOCIAL_PUBLISH_MODE=live`). Nothing falls back to a mock silently.

Legend. **Mandatory**: needed for the app to start in that mode. **Mock OK**: whether the app works fully without a real value.

---

## 1. Application core

| Variable | Purpose | Mandatory | Where to obtain | Mock OK |
|---|---|---|---|---|
| `APP_ENV` | `development`, `test` or `production`. `production` turns on hard guards: secret length, no SQLite, no wildcard CORS. | No (default `development`) | Set it yourself | n/a |
| `APP_SECRET_KEY` | Reserved application secret. Sessions are random tokens stored as SHA-256 hashes, so nothing signs with this key yet. It is still validated in production. | **Yes in production** (32+ chars) | `python -c "import secrets; print(secrets.token_urlsafe(48))"` | Yes (dev placeholder) |
| `PUBLIC_APP_URL` | Public web URL (future email links and OAuth redirects). | No | Your domain | Yes (`http://localhost:3200`) |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API. | No (defaults to localhost:3200) | Your web origin(s) | Yes |
| `SESSION_TTL_HOURS` | Lifetime of a login session. | No (default 168) | Choose it | n/a |

## 2. Data stores

| Variable | Purpose | Mandatory | Where to obtain | Mock OK |
|---|---|---|---|---|
| `DATABASE_URL` | SQLAlchemy URL. `postgresql://` is pinned to the psycopg2 driver automatically. | Yes for real use. The default is a local SQLite file (`rayneops_social_dev.db`); production refuses SQLite. | Local: `compose.dev.yaml` (`127.0.0.1:5442`). Prod: managed Postgres (Neon, RDS, Cloud SQL, …) | SQLite works for quick local runs; tests use in-memory SQLite |
| `REDIS_URL` | Celery broker and result backend. `/health/ready` reports 503 if unreachable. | Yes for the worker and readiness | Local: `compose.dev.yaml` (`127.0.0.1:6392`). Prod: managed Redis | No (needs a real Redis, but the local Docker one is fine) |
| `DB_PASSWORD` | Postgres password for the **container** stack (`compose.yaml` only). | No (local default) | Choose a strong value outside local | Yes |
| `TEST_DATABASE_URL` | Optional: run pytest against Postgres. The database name **must contain `test`** (enforced). | No | `postgresql://rayneops_social:rayneops_social_dev@127.0.0.1:5442/rayneops_social_test` | n/a |

## 3. AI (NVIDIA only)

| Variable | Purpose | Mandatory | Where to obtain | Mock OK |
|---|---|---|---|---|
| `DEFAULT_AI_PROVIDER` | `mock` or `nvidia`. `xai`, `grok` and `openrouter` are **refused at startup** (disabled, kept for later). | No (default `mock`) | Set it yourself | Yes: `mock` gives deterministic captions prefixed `[MOCK]` |
| `NVIDIA_API_KEY` | Bearer token for `integrate.api.nvidia.com`. Keys usually start `nvapi-`. Values containing "mock" are treated as missing. | **Yes if provider = nvidia** | build.nvidia.com: sign in, open a model page, "Get API Key" | Yes (mock mode) |
| `NVIDIA_MODEL` | Model ID sent in the request. **There is no default in code**; it must be an ID from the live catalog. | **Yes if provider = nvidia** | `python scripts/check_nvidia.py` lists `GET https://integrate.api.nvidia.com/v1/models` | Yes (mock mode) |
| `NVIDIA_BASE_URL` | OpenAI-compatible base URL; the app calls `{base}/chat/completions`. | No (default `https://integrate.api.nvidia.com/v1`, verified to respond 401 without a key) | Change only for a self-hosted NIM | n/a |
| `NVIDIA_TIMEOUT` | Request timeout in seconds. | No (60) | n/a | n/a |
| `NVIDIA_MAX_TOKENS` | Completion budget. Reasoning models can use this up before producing text; the app then returns an error rather than an empty post. | No (1024) | n/a | n/a |
| `NVIDIA_TEMPERATURE` | Sampling temperature. | No (0.7) | n/a | n/a |
| `NVIDIA_ENABLE_THINKING` | `false` (default) sends `chat_template_kwargs.enable_thinking=false`. The catalog chat models (Nemotron 3/3.5, Mistral Large 4) reason by default and otherwise spend the whole token budget before writing a caption. | No (`false`) | n/a | n/a |
| `XAI_API_KEY`, `OPENROUTER_API_KEY` | **Reserved.** Read into settings but routed nowhere. | No | n/a | n/a |

**Model ID note.** The previous code hardcoded `nvidia/nemotron-3-ultra`. That ID is **not** in NVIDIA's catalog. On 2026-11-24 the catalog lists 32 models, including `nvidia/nemotron-3-ultra-550b-a55b`, `nvidia/nemotron-3.5-lightning-30b-a3b` and `nvidia/nemotron-3.5-super-vl-120b-a12b`. **Verified 2026-11-25 with a real key:** `nvidia/nemotron-3-ultra-550b-a55b` (configured), `nvidia/nemotron-3.5-lightning-30b-a3b`, `nvidia/nemotron-3.5-super-vl-120b-a12b` and `mistralai/mistral-large-4-1t-a52b` all return HTTP 200. With thinking enabled, each one used all 512 test tokens on reasoning and returned an empty caption. With `enable_thinking=false`, the Nemotron models answered in about 3 s with 0 reasoning tokens. `reasoning_effort` and a `/no_think` system prompt did not reliably disable reasoning. The catalog listed 30 models on 2026-11-25 (32 on 2026-11-24), so re-check with `python scripts/check_nvidia.py`.

**Provenance.** Every content item stores `ai_provider` and `ai_model`. The value is `nvidia` only when NVIDIA actually returned the caption. If NVIDIA fails, generation returns HTTP 502 and **nothing** is saved: no partial batch, and no mock substitute.

## 4. Outbound integrations

| Variable | Purpose | Mandatory | Where to obtain | Mock OK |
|---|---|---|---|---|
| `SOCIAL_PUBLISH_MODE` | Only `mock` exists. It makes no network calls and items end as `SIMULATED_PUBLISHED`. `live` is refused at startup because no real LinkedIn/Meta/X adapters exist. | No (`mock`) | n/a | Yes (it is the only option) |
| `EMAIL_MODE` | `mock` (log only) or `brevo` (sends real email). Nothing in the app sends email today; there is no verification or notification flow yet. | No (`mock`) | n/a | Yes |
| `BREVO_API_KEY` | Brevo transactional API key. | **Yes if EMAIL_MODE = brevo** | app.brevo.com → SMTP & API → API Keys | Yes |
| `BREVO_SENDER_EMAIL` | Sender address; it must be verified in Brevo. | No | Brevo → Senders & Domains | Yes |
| `PAYMENTS_MODE` | Only `mock` exists. Checkout returns a mock reference and **never** activates a subscription. `paystack` is refused at startup. | No (`mock`) | n/a | Yes (it is the only option) |
| `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` | **Reserved** for the future Paystack integration. Not read by any code path. | No | dashboard.paystack.com → Settings → API Keys & Webhooks (use `sk_test_…` first) | Yes |

## 5. Social OAuth and token encryption (reserved, not implemented)

None of these are read by any code path today. No OAuth flow exists, and `social_connections.auth_data` is never written.

| Variable | Purpose | Where to obtain |
|---|---|---|
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth (Share on LinkedIn / Community Management API) | linkedin.com/developers → Create app |
| `META_APP_ID` / `META_APP_SECRET` | Facebook Pages and Instagram Graph publishing | developers.facebook.com → My Apps (requires App Review for publish permissions) |
| `X_CLIENT_ID` / `X_CLIENT_SECRET` | X API v2 OAuth 2.0 | developer.x.com (posting requires a paid tier) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | "Sign in with Google" (not implemented) | console.cloud.google.com → APIs & Services → Credentials |
| `ENCRYPTION_KEY` | Encrypts stored OAuth tokens once OAuth exists | `python -c "import secrets; print(secrets.token_hex(32))"` |

## 6. Frontend and test tooling

| Variable | Purpose | Mandatory | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL used by the browser. **Baked in at build time.** | No (default `http://localhost:4200`) | For Docker it is set as a build arg in `compose.yaml` |
| `E2E_BASE_URL` / `E2E_API_URL` | Playwright targets | No (`http://localhost:3200` / `http://localhost:4200`) | `tests/e2e` |

---

## Local ports (chosen to avoid RayneOps Chat)

| Service | RayneOps Social | RayneOps Chat (observed 2026-11-24) |
|---|---|---|
| Postgres (host) | `127.0.0.1:5442` (dev infra only; the container stack does not publish it) | `127.0.0.1:5434` |
| Redis (host) | `127.0.0.1:6392` (dev infra only) | `127.0.0.1:6381` |
| API | `127.0.0.1:4200` | `8001` |
| Web | `127.0.0.1:3200` | `3001` |
| Compose project | `rayneops-social` / `rayneops-social-dev` | `rayneops-chat` |
| Volumes | `rayneops_social_pgdata`, `rayneops_social_redisdata`, `rayneops_social_dev_*` | `rayneops-chat_*` |

Other local projects also occupy `5432` (novrevents) and `55432` (novrsoc).

## Switching AI mode

```bash
# mock (default): no key needed
DEFAULT_AI_PROVIDER=mock

# NVIDIA: both values required, otherwise the API will not start
DEFAULT_AI_PROVIDER=nvidia
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=<id from scripts/check_nvidia.py>
```

Check the active mode at `GET /health` → `modes.ai.active_provider`, `modes.ai.model`, `fallback_to_mock: false`. The dashboard banner shows the same information.
