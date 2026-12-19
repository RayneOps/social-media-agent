# RayneOps Social

AI social media team for businesses: a business profile and brand voice feed AI-drafted posts for LinkedIn, Facebook, Instagram and X. Every post goes through human approval before it can be published.

## Current status (2026-11-24): local verification, not production-ready

| Area | State |
|---|---|
| Auth | Email + password (argon2id), hashed bearer sessions, logout, expiry. **No email verification, no Google OAuth.** |
| Multi-tenancy | Every org-scoped route checks membership; roles OWNER, ADMIN, EDITOR, VIEWER are enforced. |
| Approval | Status machine enforced server-side; any edit invalidates approval. |
| AI | `mock` or `nvidia`. NVIDIA is not yet verified with a real key. Grok/xAI and OpenRouter are disabled. |
| Publishing | **Mock only.** No network calls; items end as `SIMULATED_PUBLISHED`. No real social adapters or OAuth. |
| Analytics | Counts of own content only. Platform metrics are `null` (no integration). |
| Payments | **Mock only.** Checkout never activates a subscription. No Paystack integration or webhook. |
| Email | Mock (log) or Brevo; nothing in the app sends email yet. |

## Stack

Next.js 14.2 + TypeScript + Tailwind · FastAPI + SQLAlchemy 2 + Alembic · PostgreSQL (pgvector image; vectors are not used yet) · Redis + Celery.

## Run locally

Ports are chosen so this stack does not collide with RayneOps Chat. See `docs/ENV_SETUP.md`.

### A. Everything in containers

```bash
cp .env.example .env          # mock mode works with no credentials
docker compose up -d --build --wait
# Web http://localhost:3200  ·  API http://localhost:4200/docs  ·  Ready: http://localhost:4200/health/ready
```

### B. API and web on the host, infra in Docker

```bash
cp .env.example .env
make dev-infra                # Postgres 127.0.0.1:5442, Redis 127.0.0.1:6392
cd apps/api && python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt && cd ../..
make migrate
make api-dev                  # :4200
cd apps/web && npm ci && npm run dev   # :3200
```

## Tests

```bash
make test        # backend, in-memory SQLite, all outbound network blocked
make test-pg     # same suite against Postgres DB rayneops_social_test
cd apps/web && npm run typecheck && npm run build
cd tests/e2e && npm ci && npx playwright install chromium && npx playwright test   # needs a running stack
```

## NVIDIA

```bash
python scripts/check_nvidia.py           # lists the live catalog and checks NVIDIA_MODEL (no key, no cost)
python scripts/check_nvidia.py --live    # one real request with your key
```
