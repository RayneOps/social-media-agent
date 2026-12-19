.PHONY: help dev-infra down-dev migrate api-dev web-dev worker-dev test test-pg e2e up down ps check-nvidia

PY ?= apps/api/.venv/Scripts/python.exe

help:
	@echo "make dev-infra    Postgres 127.0.0.1:5442 + Redis 127.0.0.1:6392 (project rayneops-social-dev)"
	@echo "make migrate      alembic upgrade head against DATABASE_URL"
	@echo "make api-dev      FastAPI on :4200 (host)"
	@echo "make web-dev      Next.js on :3200 (host)"
	@echo "make test         backend tests (in-memory SQLite, outbound network blocked)"
	@echo "make test-pg      backend tests against Postgres DB rayneops_social_test"
	@echo "make up / down    full container stack (project rayneops-social)"
	@echo "make e2e          Playwright against a running stack"
	@echo "make check-nvidia verify NVIDIA_MODEL against the public catalog"

dev-infra:
	docker compose -f compose.dev.yaml up -d --wait
down-dev:
	docker compose -f compose.dev.yaml down
migrate:
	cd apps/api && ../../$(PY) -m alembic upgrade head
api-dev:
	cd apps/api && ../../$(PY) -m uvicorn main:app --reload --port 4200
worker-dev:
	cd apps/api && ../../$(PY) -m celery -A celery_app.celery_app worker -Q rayneops_social --pool=solo --loglevel=info
web-dev:
	cd apps/web && npm run dev
test:
	$(PY) -m pytest -q
test-pg:
	TEST_DATABASE_URL=postgresql://rayneops_social:rayneops_social_dev@127.0.0.1:5442/rayneops_social_test $(PY) -m pytest -q
up:
	docker compose up -d --build --wait
down:
	docker compose down
ps:
	docker compose ps
e2e:
	cd tests/e2e && npx playwright test
check-nvidia:
	$(PY) scripts/check_nvidia.py
