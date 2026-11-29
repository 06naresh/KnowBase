# KnowBase deployment and production release runbook

This runbook prepares KnowBase for separate Vercel deployments of the FastAPI backend and React frontend using Neon PostgreSQL. It contains placeholders only. Never commit real Neon credentials, JWT keys, SMTP passwords, or bootstrap passwords.

## Vercel Services single-project deployment (current approach)

The repository-root `vercel.json` configures one Vercel project with two services. Create the project from the repository root, not from `apps/api` or `apps/web`, and select the Services framework preset. The nested `apps/api/vercel.json` and `apps/web/vercel.json` remain available for standalone-project deployments; the root services configuration is authoritative for this approach.

| Service | Root | Build/runtime settings |
|---|---|---|
| `api` | `apps/api` | FastAPI framework, entrypoint `app.main:app`, 60-second function duration, test/virtualenv/cache exclusions |
| `web` | `apps/web` | Vite framework, `npm run build`, output `dist`, SPA fallback to `/index.html`, frontend security headers |

Public routing is defined only at the top level of `vercel.json`, in this order:

| Path | Destination | Notes |
|---|---|---|
| `/openapi.json`, `/docs`, `/docs/(.*)`, `/redoc` | `api` | Preserves the documented FastAPI docs endpoints on the shared domain |
| `/api/(.*)` | `api` | The service receives the original path, so `/api/v1/...` matches the existing FastAPI router prefix |
| `/(.*)` | `web` | Serves the React SPA and its client-side routes |

No service binding is declared. The browser calls the API directly at the same-origin path `/api/v1`; that is public HTTP ingress, not a server-side service-to-service call. Vercel bindings inject a target URL into server-side functions at runtime only, so they are not usable by browser code or during the static frontend build. If a private backend with a server-side bridge is required later, that is a separate scope and must add a server function plus a caller-side binding.

Set the backend variables from section 4 in the single project. Set the frontend variables to `VITE_API_BASE_URL=/api/v1` and `VITE_CSRF_COOKIE_NAME=knowbase_csrf`. Keep `CORS_ORIGINS` as an explicit list containing the deployed project origin, and use `REFRESH_COOKIE_SAMESITE=lax` for this same-site arrangement. The CI frontend job deliberately uses an absolute localhost API URL because its Vitest assertions parse captured URLs; that value is not the production value.

Run `vercel dev` from the repository root to exercise both services locally. After deployment, verify `https://<PROJECT>.vercel.app/api/v1/health`, `https://<PROJECT>.vercel.app/openapi.json`, `https://<PROJECT>.vercel.app/docs`, and direct navigation to SPA routes.

The remaining sections describe the earlier two-project arrangement and are retained as reference. Use either the single Services project or the two standalone projects, not both for the same production domain.

## 1. Deployment record

Fill these values after the Vercel projects are created.

| Item | Value |
|---|---|
| Neon project | `<NEON_PROJECT_NAME>` |
| Neon database | `<DATABASE>` |
| Neon region | `<REGION>` |
| Vercel Services project, if using the single-project approach | `<VERCEL_PROJECT>` |
| Vercel Services deployment URL, if used | `https://<VERCEL_PROJECT>.vercel.app` |
| Backend Vercel project, if using separate projects | `<BACKEND_PROJECT>` |
| Backend deployment URL | `https://<BACKEND_PROJECT>.vercel.app` |
| Frontend Vercel project | `<FRONTEND_PROJECT>` |
| Frontend deployment URL | `https://<FRONTEND_PROJECT>.vercel.app` |
| Custom domain, if used | `<CUSTOM_DOMAIN>` |
| Release date | `<RELEASE_DATE>` |

## 2. Neon PostgreSQL connection strings

The backend application should use the pooled endpoint. Migrations and the one-time administrator bootstrap should use the direct endpoint because they use session state or advisory locks.

Replace every placeholder with values from the Neon console. URL-encode special characters in the password, especially `@`, `:`, `/`, `%`, and `#`.

### Pooled application URL

```text
postgresql+psycopg://<USER>:<PASSWORD>@<ENDPOINT_ID>-pooler.<REGION>.aws.neon.tech/<DATABASE>?sslmode=require&channel_binding=require
```

Use this exact value as backend `DATABASE_URL` in Vercel. The `-pooler` suffix is required.

### Direct migration/bootstrap URL

```text
postgresql+psycopg://<USER>:<PASSWORD>@<ENDPOINT_ID>.<REGION>.aws.neon.tech/<DATABASE>?sslmode=require&channel_binding=require
```

Use this value only in a local shell for the migration and bootstrap commands below. Do not put it into Vercel as the application `DATABASE_URL`.

The application validates that production `DATABASE_URL` uses the `postgresql+psycopg` driver and an `sslmode` of `require` or `verify-full`.

## 3. Database preparation

Run these commands from a local checkout with a Python virtual environment already installed.

```powershell
cd apps/api
$env:DATABASE_URL = "postgresql+psycopg://<USER>:<PASSWORD>@<ENDPOINT_ID>.<REGION>.aws.neon.tech/<DATABASE>?sslmode=require&channel_binding=require"
& .\.venv\Scripts\python.exe -m alembic upgrade head
& .\.venv\Scripts\python.exe ..\..\scripts\seed-database.py
```

After migrations and lookup-data seeding, create the first administrator. The script refuses to run when an active administrator already exists and is not exposed as an API endpoint.

```powershell
$env:BOOTSTRAP_ADMIN_EMAIL = "admin@<CUSTOM_DOMAIN>"
& .\.venv\Scripts\python.exe ..\..\scripts\bootstrap_admin.py
```

If `BOOTSTRAP_ADMIN_PASSWORD` is not set, the script generates a strong password and prints it once. Save it immediately. If it is set, the script deliberately does not print it.

Optional bootstrap variables:

```text
BOOTSTRAP_ADMIN_PASSWORD=<ONE_TIME_PASSWORD>
BOOTSTRAP_ADMIN_FIRST_NAME=Initial
BOOTSTRAP_ADMIN_LAST_NAME=Administrator
```

Verify constraints and indexes after release using Neon's SQL editor or `psql` with the direct connection string. Do not use the pooled endpoint for session-level inspection.

## 4. Backend Vercel project

| Setting | Value |
|---|---|
| Root directory | `apps/api` |
| Framework preset | FastAPI/Python, detected from `pyproject.toml` |
| Python version | 3.12 from `apps/api/.python-version` |
| Entrypoint | `app.main:app` from `pyproject.toml` |
| Function configuration | `apps/api/vercel.json` |
| Install source | `apps/api/pyproject.toml` |

The function is configured for a 60-second maximum duration, and tests, virtual environments, and caches are excluded from the bundle.

Set these backend environment variables in the Vercel project:

| Key | Production value |
|---|---|
| `ENVIRONMENT` | `production` |
| `LOG_LEVEL` | `INFO` |
| `DATABASE_URL` | Pooled Neon URL from section 2 |
| `TEST_DATABASE_URL` | Leave empty in the deployed backend |
| `CORS_ORIGINS` | `https://<FRONTEND_PROJECT>.vercel.app` and any trusted custom/preview origins, comma-separated |
| `JWT_PRIVATE_KEY` | 2048-bit RSA private key with escaped `\n` newlines |
| `JWT_ALGORITHM` | `RS256` |
| `JWT_ISSUER` | `knowbase-api` |
| `JWT_AUDIENCE` | `knowbase-web` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `15` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` |
| `PASSWORD_RESET_EXPIRE_MINUTES` | `30` |
| `PASSWORD_RESET_BASE_URL` | `https://<FRONTEND_PROJECT>.vercel.app/reset-password` |
| `REFRESH_COOKIE_NAME` | `knowbase_refresh` |
| `CSRF_COOKIE_NAME` | `knowbase_csrf` |
| `REFRESH_COOKIE_SECURE` | `true` |
| `REFRESH_COOKIE_SAMESITE` | `none` for cross-site frontend/backend domains; `lax` only when they are same-site |
| `RATE_LIMIT_ENABLED` | `true` |
| `RATE_LIMIT_LOGIN_ACCOUNT_PER_15M` | `5` |
| `RATE_LIMIT_LOGIN_IP_PER_MINUTE` | `60` |
| `RATE_LIMIT_PASSWORD_RESET_ACCOUNT_PER_HOUR` | `3` |
| `RATE_LIMIT_PASSWORD_RESET_IP_PER_HOUR` | `20` |
| `RATE_LIMIT_REFRESH_SESSION_PER_MINUTE` | `10` |
| `RATE_LIMIT_TICKET_CREATE_USER_PER_HOUR` | `5` |
| `RATE_LIMIT_SEARCH_IP_PER_MINUTE` | `60` |
| `RATE_LIMIT_UPLOAD_USER_PER_HOUR` | `10` |
| `SMTP_HOST` | SMTP host, or empty if email delivery is not configured |
| `SMTP_PORT` | `587` |
| `SMTP_USERNAME` | SMTP username, or empty |
| `SMTP_PASSWORD` | SMTP password, or empty |
| `SMTP_FROM_EMAIL` | `no-reply@<CUSTOM_DOMAIN>` |
| `SMTP_USE_TLS` | `true` |

CORS must contain explicit origins. Do not use `*`. The CSRF cookie name must match the frontend value.

In production the backend uses `NullPool` and delegates connection reuse to Neon's pooled endpoint. In-memory counters, local files, and process-local state are not used for application data.

## 5. Frontend Vercel project

| Setting | Value |
|---|---|
| Root directory | `apps/web` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| SPA fallback | `/(.*)` rewrites to `/index.html` from `apps/web/vercel.json` |
| Security headers | Configured in `apps/web/vercel.json` |

Set these frontend environment variables in the Vercel project:

| Key | Production value |
|---|---|
| `VITE_API_BASE_URL` | `https://<BACKEND_PROJECT>.vercel.app/api/v1` |
| `VITE_CSRF_COOKIE_NAME` | `knowbase_csrf` |

Only `VITE_` variables are exposed to the browser. Never place the Neon URL, JWT private key, SMTP password, or admin password in the frontend project.

The production theme script is a local static file so the configured Content Security Policy does not require inline scripts.

## 6. Production verification

After deployment, verify the following on the deployed HTTPS domains:

- `GET https://<BACKEND_PROJECT>.vercel.app/api/v1/health` returns healthy status.
- `GET https://<BACKEND_PROJECT>.vercel.app/openapi.json` is reachable.
- A new customer can register, log in, refresh the session, and log out.
- The refresh cookie is `Secure`, uses the intended `SameSite` value, and is accepted by the deployed frontend.
- CSRF headers are accepted for authenticated state-changing requests.
- Customers can create tickets, reply publicly, upload attachments, and download only their own attachments.
- Agents can reply publicly, add internal notes, change status/priority, and access assigned tickets.
- Customers cannot read internal notes through any endpoint, search, or export.
- Published knowledge-base articles and FAQs are visible; drafts are not.
- Administrators can manage users, roles, categories, articles, FAQs, tickets, and audit logs.
- Last-active-administrator protection behaves correctly.
- Direct URL navigation to frontend routes works.
- Mobile layouts and light/dark themes render correctly.

## 7. Release checklist

- [ ] Neon project, role, database, and pooled/direct URLs confirmed.
- [ ] Vercel Services project created from the repository root with `api` and `web` services and verified top-level rewrites, or two standalone projects configured from section 4/5.
- [ ] Single-project frontend set to `VITE_API_BASE_URL=/api/v1`; public API/docs routes and the absence of service bindings confirmed.
- [ ] Migrations applied with the direct URL.
- [ ] Lookup data seeded and first administrator created securely.
- [ ] Backend and frontend Vercel projects created with the correct roots.
- [ ] Backend and frontend environment variables entered manually; no secrets committed.
- [ ] HTTPS, HSTS, CORS, cookies, CSRF, and security headers verified.
- [ ] Production smoke tests completed.
- [ ] Runtime logs reviewed for errors and leaked secrets.
- [ ] Neon backups and recovery settings reviewed.
- [ ] Deployment URLs recorded in section 1.
- [ ] Release tag or release record created after project-owner approval.

## 8. Known limitations

- Live Vercel and Neon verification cannot be performed until the environment values and deployment are supplied by the project owner.
- Vercel Services is a Beta feature; confirm current plan availability and service limits before relying on the single-project approach.
- Email delivery is disabled unless SMTP variables are configured; password-reset links require a working SMTP provider.
- Attachments are stored in PostgreSQL `BYTEA` for the MVP. Monitor Neon storage and plan limits.
- The frontend CSP currently allows HTTPS API connections broadly because Vercel configuration files do not interpolate environment variables into header values. Tighten `connect-src` to the exact backend origin after the final domains are known.
- Free-tier quotas and provider terms can change. Verify current Vercel and Neon limits before release.
