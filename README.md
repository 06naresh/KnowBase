# KnowBase

KnowBase is a customer support portal with an integrated knowledge base and FAQ system. It supports three roles: `CUSTOMER`, `AGENT`, and `ADMIN`.

All planning documents are in `docs/`. Implementation status is recorded in `progress-tracker.md`. Repository-wide agent rules are in `AGENTS.md`.

## Repository structure

```text
apps/api/     FastAPI backend (SQLAlchemy 2.x, Alembic, Pytest)
apps/web/     React + TypeScript frontend (Vite, Tailwind, shadcn/ui, Vitest)
tests/e2e/    Playwright end-to-end tests
scripts/      Development and test helper scripts
```

## Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL (local development) managed through pgAdmin 4

## Backend setup

```powershell
python -m venv apps/api/.venv
.\apps\api\.venv\Scripts\python -m pip install -e .\apps\api
Copy-Item .env.example .env
# Update DATABASE_URL and TEST_DATABASE_URL with local credentials (never commit .env)
```

Run the API:

```powershell
$env:DATABASE_URL = "postgresql+psycopg://USER:PASSWORD@localhost:5432/knowbase"
.\apps\api\.venv\Scripts\uvicorn app.main:app --app-dir apps/api --reload --port 8000
```

Health check: `http://localhost:8000/api/v1/health`. API docs: `http://localhost:8000/docs`.

Run backend tests:

```powershell
.\apps\api\.venv\Scripts\pytest apps/api/tests
```

## Frontend setup

```powershell
npm install --prefix apps/web
Copy-Item apps/web/.env.example apps/web/.env
npm run dev --prefix apps/web
```

Run frontend tests and type-check:

```powershell
npm test --prefix apps/web -- --run
npm run typecheck --prefix apps/web
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push, pull request, and manual dispatch. It performs three independent checks:

- Backend: disposable PostgreSQL service, Alembic migration check, and the full Pytest suite.
- Frontend: TypeScript check, Vitest suite, and production Vite build.
- E2E: Playwright Chromium workflow suite with mocked API responses.

CI generates a temporary RSA key and uses only local test databases. No production credentials or Neon connection strings are used. The frontend job uses an absolute localhost API placeholder so URL assertions are valid; the E2E job uses a relative API path with mocked routes.

## Helper scripts

- `scripts/setup-dev.ps1` — install backend and frontend dependencies.
- `scripts/test-all.ps1` — run backend and frontend automated tests.

## Environment variables

`.env.example` and `apps/web/.env.example` contain placeholders only. Never commit real credentials. Variables prefixed with `VITE_` are exposed to the browser and must not contain secrets.
