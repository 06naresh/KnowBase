

# KnowBase — Project Progress Tracker

**Project:** KnowBase  
**Document:** `progress-tracker.md`  
**Status:** Phases 9, 10, 11, and 12 committed as `3b77e13`, `b6ed83b`, `51a1719`, and `a205ae7`; authoritative Phase 12 notifications and final integration implemented, fully verified, and committed; configuration source-of-truth and password-visibility fixes committed as `5d9f1a4`; approved Phase 13 QA/security work implemented, fully verified, and committed as `b4868b9`; approved Phase 14 deployment preparation implemented, fully verified locally, committed as `243a0d8`, and pushed to `origin/main`; final tracker record commit also pushed; GitHub Actions CI pipeline committed as `3d5096d` and pushed; hosted frontend URL-env failure fixed and committed as `32ac81e`; Vercel Services root configuration committed as `919ff4d` and pushed; owner confirmed service names, public paths, docs routes, and no bindings; production Neon migrations and lookup seed executed successfully; administrator and agent accounts created; deployed backend 500 root cause confirmed as an incorrect `DATABASE_URL` scheme in the Vercel Production environment; owner connected Vercel CLI access, the Production `DATABASE_URL` and `REFRESH_COOKIE_SECURE` values were corrected, fresh CLI deployments were promoted, and live API/SPA login smoke checks passed; local login 500 traced to a corrupted `JWT_PRIVATE_KEY` in `.env` and fixed, with startup key validation, CORS-correct 500 responses, and a complete backend dependency lock committed as `490d2f8` and pushed to `origin/main` on 2026-11-30
**Development status:** Backend Phases 3–7 plus approved minimal Phase 9 category/notification endpoints, documented Phase 11 admin APIs, and Phase 12 notification creation/integration implemented and verified; frontend Phases 8–11 committed and Phase 12 notification bell/cache integration implemented and verified; all configuration values are now supplied from `.env` and password fields expose accessible show/hide controls; Phase 13 added API security headers, shared PostgreSQL-backed rate limiting, expanded RBAC/security tests, E2E workflow coverage, and a fix for public queries being cancelled by anonymous session restore; Phase 14 added Vercel project configuration, Neon pooled/direct URL documentation, serverless database pooling, TLS validation, a secure one-time admin bootstrap script, and frontend hosting security headers
**Last updated:** 2026-11-30

---

## 1. Purpose

This document is the central progress tracker for the KnowBase project.

It provides a single place to track:

- Planning-document completion.
- Architecture and design approvals.
- Development phases.
- Backend implementation.
- Frontend implementation.
- Database implementation.
- Authentication and authorization.
- Ticket management.
- Knowledge base and FAQ functionality.
- Testing and quality assurance.
- Security verification.
- Deployment and release readiness.

All project contributors and AI coding agents must update this document when completing an approved task.

This tracker records progress. It does not independently authorize implementation, scope changes, or deployment.

---

## 2. Project Status

<text>Status must be updated only when the corresponding work has actually been completed and verified.</text>

| Area | Status | Notes |
|---|---|---|
| Project requirements | Approved | Core customer-support portal requirements |
| Technology stack | Approved | React, TypeScript, Vite, FastAPI, PostgreSQL |
| Database strategy | Approved | Local PostgreSQL; Neon for production |
| Attachment storage | Approved | Neon PostgreSQL BYTEA for MVP; Phase 6 adapter, validation, and authorized upload/download implemented |
| Deployment strategy | Approved | Separate Vercel frontend and backend projects |
| Authentication design | Approved | JWT-based authentication; Phase 3 registration, login, tokens, sessions, logout, and password reset implemented |
| Authorization design | Approved | CUSTOMER, AGENT, ADMIN roles; Phase 4 RBAC and self/administrator checks, Phase 5 ticket ownership/queue/assignment checks, Phase 6 attachment ownership/queue checks, and Phase 7 content-management permission checks implemented |
| Administrator account management | Approved | Phase 4 admin-only creation, listing, updates, lifecycle, role changes, and audit logging implemented |
| Ticket workflow | Approved | Phase 5 ticket creation, retrieval, lifecycle, public messages, internal notes, assignments, and history implemented |
| Attachment workflow | Approved | Phase 6 upload, metadata listing, authorized download, deletion, validation, auditing, and storage abstraction implemented |
| Knowledge base and FAQ workflow | Approved | Phase 7 public published-content APIs, administrative content management, sanitization, visibility enforcement, related articles, and audit records implemented |
| Planning documentation | Completed | All nine documents reviewed for consistency in Phase 0 |
| Development environment | Completed | Phase 1 repository, servers, and automated tests verified |
| Database implementation | Completed | Phase 2 schema plus Phase 3 password-reset-token migration verified; Phase 7 reused existing KB/FAQ tables |
| Backend implementation | Completed for approved Phases 3–7, 9, 11, and 12 | Phases 3–7 complete: foundation/auth, RBAC/user management, ticket workflow, attachments, and knowledge base/FAQ; approved minimal Phase 9 category and customer-notification endpoints added; documented Phase 11 admin dashboard/statistics/summary, reporting, audit-log read, and ticket-category management APIs added; Phase 12 server-generated notification creation/integration added and fully verified |
| Frontend implementation | Completed for Phases 8–12 | Phase 8 public website, authentication, theme system, and shared UI committed as `0ec4069`; Phase 9 customer portal committed as `3b77e13`; authoritative Phase 10 agent portal committed as `b6ed83b`; authoritative Phase 11 admin portal committed as `51a1719`; Phase 12 notification bell and cross-feature cache invalidation implemented, verified, and committed as `a205ae7` |
| Customer portal workflow | Completed | Approved Phase 9 customer layout, dashboard, ticket list/create/detail, public replies/reopen, attachments, profile, notifications, role guard, and tests implemented, verified, and committed as `3b77e13` |
| Agent portal workflow | Completed | Authoritative Phase 10 agent layout, dashboard, queue/filters, workspace, public replies, internal notes, assignment/status/priority controls, attachments, history, notifications, role guard, and tests implemented, verified, and committed as `b6ed83b` |
| Admin portal workflow | Completed | Authoritative Phase 11 admin portal explicitly approved on 2026-11-29; guard, layout, dashboard, users, roles, tickets, categories, knowledge, FAQs, audit logs, and settings fully implemented, verified, and committed as `51a1719` |
| Automated testing | Completed for Phase 12 | Final clean run: backend 90 passed; frontend typecheck/build passed; Vitest 61 passed across 28 files; Playwright 10 passed (5 customer, 3 agent, 2 admin); `git diff --check` clean |
| Deployment | In progress — single-project Vercel Services deployment restored and smoke-tested | Production Neon migrations, administrator/agent accounts, Vercel environment corrections, and fresh CLI deployments completed; `/api/v1/health`, `/api/v1/ready`, `/openapi.json`, `/docs`, `/`, and admin/agent login returned 200; broader production role workflows remain pending |

**Important:** A design marked Approved does not mean the feature has been implemented.

---

## 3. Planning Documentation Tracker

All planning documents, except the two root-level files, must be located directly inside `docs/`.

### 3.1 Root-level documents

| Document | Location | Status |
|---|---|---|
| Agent instructions | `AGENTS.md` | Approved (reviewed in Phase 0; no content changes required) |
| Progress tracker | `progress-tracker.md` | Created and finalized for Phase 0 |

### 3.2 Planning documents

| # | Document | Location | Status |
|---:|---|---|---|
| 1 | Product Requirements Document | `docs/PRD.md` | Approved (reviewed in Phase 0) |
| 2 | System Architecture | `docs/architecture.md` | Approved (reviewed in Phase 0) |
| 3 | Database Design | `docs/database-design.md` | Approved (reviewed in Phase 0) |
| 4 | API Contracts | `docs/api-contracts.md` | Approved (reviewed in Phase 0) |
| 5 | File Storage Design | `docs/file-storage-design.md` | Approved (reviewed in Phase 0) |
| 6 | Security Design | `docs/security-design.md` | Approved (revised with approved admin requirements; reviewed in Phase 0) |
| 7 | Frontend Design | `docs/frontend-design.md` | Approved (revised with approved admin requirements; reviewed in Phase 0) |
| 8 | Development Phases | `docs/development-phases.md` | Approved (revised with approved admin requirements; reviewed in Phase 0) |
| 9 | Testing Strategy | `docs/testing-strategy.md` | Approved (revised with approved admin requirements; reviewed in Phase 0) |

**Documentation preservation rule:** When revising an existing document, preserve its existing requirements, sections, decisions, and technical details. Add approved changes without silently shortening or removing existing content.

Before implementation begins, review the original documents together for consistency and resolve any contradictions.

---

## 4. Approved Project Decisions

The following decisions are approved and must not be changed without explicit project approval.

### 4.1 Technology stack

| Layer | Approved technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Frontend build tool | Vite |
| Backend | FastAPI |
| Backend language | Python |
| Database | PostgreSQL |
| Local database management | pgAdmin 4 |
| Production database | Neon PostgreSQL |
| ORM | SQLAlchemy 2.x |
| Database migrations | Alembic |
| Authentication | JWT |
| Authorization | Role-Based Access Control |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Frontend routing | React Router |
| Server state | TanStack Query |
| Form handling | React Hook Form |
| Validation | Zod |
| Backend testing | Pytest and HTTPX |
| Frontend testing | Vitest and React Testing Library |
| E2E testing | Playwright |
| Deployment | Separate Vercel frontend and backend projects |

Use compatible stable versions and lock dependencies.

### 4.2 User roles

The application has three approved roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

Role permissions must be enforced by the backend.

### 4.3 Ticket statuses

Approved ticket statuses:

- `OPEN`
- `IN_PROGRESS`
- `WAITING_FOR_CUSTOMER`
- `RESOLVED`
- `CLOSED`

### 4.4 Ticket priorities

Approved priorities:

- `LOW`
- `MEDIUM`
- `HIGH`
- `URGENT`

### 4.5 Attachment storage

Approved MVP approach:

- Store attachment binary data in PostgreSQL using BYTEA.
- Use Neon PostgreSQL for production storage.
- Maximum file size: 2 MB.
- Maximum attachments per ticket: 3.
- Allowed formats: PDF, PNG, JPG, JPEG.
- Store attachment metadata separately from binary data.
- Validate extension, MIME type, file signature, and size.
- Use UUID-based attachment identifiers.
- Serve downloads through authorized FastAPI endpoints.
- Keep a storage abstraction so external object storage can be introduced later.

Cloudflare R2 is not part of the initial MVP storage implementation.

### 4.6 Deployment

- Frontend and backend are separate Vercel projects.
- Production database uses Neon PostgreSQL.
- Frontend and backend environment variables must be configured independently.
- CORS must allow only approved frontend origins.
- Production secrets must never be committed to Git.

### 4.7 Administrator-managed account management

The following requirements are approved:

- Administrators can create CUSTOMER accounts.
- Administrators can create AGENT accounts.
- Administrators can create ADMIN accounts.
- All three account types use the same administrator-managed account creation workflow.
- Administrators can assign and change roles.
- Administrators can activate and deactivate accounts.
- Administrators can delete or soft-delete accounts according to the approved retention policy.
- Administrators can restore accounts where supported.
- Account-management actions must be audit logged.
- Account lifecycle changes must revoke sessions as required.
- The last active administrator must be protected against deactivation, deletion, or demotion.
- Backend authorization is mandatory.

There must be no public administrator-registration endpoint.

Public registration creates CUSTOMER accounts only. The first administrator is provisioned through the approved secure bootstrap process. Subsequent administrator accounts are created through the administrator dashboard.

---

## 5. Development Phase Tracker

The following phases define the intended implementation sequence.

A phase must not be marked complete until its deliverables and acceptance criteria have been verified.

| Phase | Description | Status |
|---:|---|---|
| 0 | Documentation and planning approval | Completed |
| 1 | Repository and development environment setup | Completed |
| 2 | Database schema and migrations | Completed |
| 3 | Backend foundation and configuration | Completed |
| 4 | RBAC and user management (approved Phase 4) | Completed |
| 5 | Role-based authorization (included in approved Phase 4 scope) | Completed |
| 6 | Ticket management (approved Phase 5) | Completed |
| 7 | Ticket messages and internal notes (included in approved Phase 5 scope) | Completed |
| 8 | Attachment handling (approved Phase 6) | Completed |
| 9 | Knowledge base and FAQ | Completed |
| 10 | Admin dashboard and administration features | Completed — authorized Phase 11 scope implemented, verified, and committed as `51a1719` |
| 11 | Frontend public website and authentication (authoritative Phase 8) | Completed |
| 12 | Notifications and supporting functionality | Completed — minimal customer notification APIs/UI from authoritative Phase 9 and agent notification UI from authoritative Phase 10 extended with Phase 12 server-generated notifications, unread bell, and cross-feature cache invalidation; implemented, verified, and committed as `a205ae7` |
| 13 | Testing, security, and quality assurance | Completed — implemented, fully verified, and committed as `b4868b9` |
| 14 | Deployment and release verification | In progress locally complete — approved artifacts and documentation implemented, verified, committed as `243a0d8`, and pushed; live Vercel/Neon deployment and smoke tests pending |

**Phase mapping note:** `docs/development-phases.md` is the authoritative phase definition. This tracker retains a finer-grained breakdown (for example, separating ticket messages from ticket management and splitting frontend portals). Authoritative Phase 8 — public website and authentication — is recorded in row 11 and completed; authoritative Phase 9 — customer portal — was explicitly approved on 2026-11-29, implemented, verified, committed as `3b77e13`, and recorded in section 28; authoritative Phase 10 — agent portal — was explicitly approved, implemented, verified, committed as `b6ed83b`, and recorded in section 29; authoritative Phase 11 — admin portal — was explicitly approved on 2026-11-29, implemented, fully verified, committed as `51a1719`, and recorded in sections 31–32; authoritative Phase 12 — notifications and final integration — was explicitly approved on 2026-11-29, implemented, fully verified, recorded in sections 33–34, and committed as `a205ae7`. Authoritative Phase 13 — testing, security, and quality assurance — was explicitly approved, implemented, fully verified, and committed as `b4868b9`, and is recorded in section 36. Authoritative Phase 14 — deployment and production release — was explicitly approved on 2026-11-29; its local release-preparation scope is recorded in section 37. Remaining phase labels still require reconciliation under KB-008. This note does not authorize any scope change.

### Phase completion rules

For each phase, record:

1. Planned tasks.
2. Approved scope.
3. Implementation status.
4. Tests executed.
5. Test results.
6. Outstanding defects.
7. Documentation updates.
8. Approval or review status.

Do not mark a phase complete simply because its code has been generated.

---

## 6. Feature Implementation Tracker

Use this section to monitor individual features.

### 6.1 Authentication

| Feature | Status |
|---|---|
| Customer registration | Completed |
| Login | Completed |
| Logout | Completed |
| JWT access-token handling | Completed |
| Refresh-token handling | Completed |
| Session management | Completed |
| Password hashing | Completed |
| Password reset | Completed |
| JWT signing-key validation | Completed — `Settings` parses `JWT_PRIVATE_KEY` at startup and rejects malformed, truncated, or encrypted PEM values instead of failing on the first login |
| Inactive-account restrictions | Completed |

### 6.2 User and role management

| Feature | Status |
|---|---|
| Customer account creation | Completed |
| Agent account creation | Completed |
| Administrator account creation | Completed |
| User listing | Completed |
| User search and filtering | Completed |
| User detail view | Completed |
| User profile editing | Completed |
| Role assignment | Completed |
| Role changes | Completed |
| Account activation | Completed |
| Account deactivation | Completed |
| Account deletion or soft deletion | Completed |
| Account restoration, where supported | Completed |
| Session revocation after account changes | Completed |
| Last-active-administrator protection | Completed |
| Account-management audit logging | Completed |

### 6.3 Ticket management

| Feature | Status |
|---|---|
| Ticket creation | Completed |
| Ticket listing | Completed |
| Ticket details | Completed |
| Ticket assignment | Completed |
| Ticket reassignment | Completed |
| Ticket status updates | Completed |
| Ticket priority updates | Completed |
| Ticket search | Completed |
| Ticket filtering | Completed |
| Ticket pagination | Completed |
| Ticket history | Completed |

### 6.4 Messages and internal notes

| Feature | Status |
|---|---|
| Customer public replies | Completed |
| Agent public replies | Completed |
| Internal notes | Completed |
| Conversation history | Completed |
| Message ordering | Completed |
| Internal-note confidentiality | Completed |
| Message author information | Completed |

### 6.5 Attachments

| Feature | Status |
|---|---|
| Attachment upload | Completed |
| File-size validation | Completed |
| File-type validation | Completed |
| File-signature validation | Completed |
| Attachment-count validation | Completed |
| Metadata storage | Completed |
| Binary storage | Completed |
| Authorized downloads | Completed |
| Unauthorized download rejection | Completed |
| Attachment metadata retrieval | Completed |
| Safe download headers | Completed |
| Attachment deletion rules | Completed |
| UUID storage identifiers | Completed |
| Storage service abstraction | Completed |

### 6.6 Knowledge base and FAQs

| Feature | Status |
|---|---|
| Knowledge categories | Completed |
| Knowledge category activation and deactivation | Completed |
| Article creation | Completed |
| Article editing | Completed |
| Article publication | Completed |
| Article unpublishing | Completed |
| Article archiving | Completed |
| Article search, filtering, and pagination | Completed |
| Related articles | Completed |
| Article visibility rules | Completed |
| Tag management | Completed |
| FAQ categories | Completed |
| FAQ creation | Completed |
| FAQ editing | Completed |
| FAQ ordering | Completed |
| FAQ publication | Completed |
| FAQ unpublishing | Completed |
| FAQ search and filtering | Completed |
| FAQ visibility rules | Completed |
| Sanitized rich HTML | Completed |
| Content-management audit logging | Completed |

### 6.7 Admin dashboard

| Feature | Status |
|---|---|
| Admin dashboard layout | Completed — implemented and verified with component tests on 2026-11-29 |
| User management | Completed — search/filter/pagination, account creation, role changes, lifecycle actions, confirmations, and backend-error handling implemented and verified |
| Role management | Completed — approved roles and high-level responsibilities displayed; role changes directed through user management |
| Ticket administration | Completed — all-ticket queue with search/status/priority/category/assignment filters, pagination, selected-ticket workspace, separate public conversation and support-team-only internal notes, admin controls, history, and tests verified |
| Ticket category management | Completed — backend CRUD/deactivation and frontend create/edit/deactivate screen with confirmation implemented and verified |
| Knowledge article management | Completed — article create/edit, safe preview, status-based publish/unpublish, delete, categories, tags, published-only notice, and tests verified |
| FAQ management | Completed — FAQ create/edit, publish/unpublish, ordering, delete, categories, published-only notice, and tests verified |
| Audit-log viewing | Completed — read-only records, filters, pagination, detail view, and safe-details allowlist implemented and verified |
| Settings boundary | Completed — environment-managed configuration boundary displayed without invented controls, stored values, or secrets |

### 6.8 Frontend and shared functionality

| Feature | Status |
|---|---|
| Public landing page | Completed |
| Public navigation and footer | Completed |
| Knowledge-base article listing and filters | Completed |
| Article detail page with safe HTML rendering | Completed |
| FAQ listing, filters, and accordion | Completed |
| Login form and API integration | Completed |
| Registration form and API integration | Completed |
| Forgot-password and reset-password screens | Completed |
| In-memory access-token session handling | Completed |
| Customer dashboard | Completed |
| Agent dashboard | Completed |
| Admin dashboard | Completed — implemented and verified with Phase 11 component and E2E tests |
| Responsive layout | Completed |
| Light theme | Completed |
| Dark theme | Completed |
| Theme persistence | Completed |
| Form validation | Completed |
| Error handling | Completed |
| Loading states | Completed |
| Empty states | Completed |
| Accessibility review | Partial — component labels, ARIA state, and focus-visible styles verified; full audit pending |

### 6.9 Customer portal

| Feature | Status |
|---|---|
| Customer-only layout and route guard | Completed |
| Customer dashboard with derived ticket counts and recent requests | Completed |
| Customer ticket list with search, filters, sorting, and pagination | Completed |
| Customer ticket creation with validated form and backend-derived ownership | Completed |
| Customer ticket detail with safe request/conversation display | Completed |
| Customer public replies | Completed |
| Customer reopen of eligible resolved tickets | Completed |
| Customer attachment upload, listing, download, and deletion UI | Completed |
| Customer self-profile read and update | Completed |
| Customer notification listing, filtering, read, read-all, and delete UI | Completed |
| Internal-note absence from customer UI and tests | Completed |

### 6.10 Agent portal

| Feature | Status |
|---|---|
| Agent-only layout and route guard | Completed |
| Agent dashboard with authorized queue counts and recent activity | Completed |
| Agent ticket queue with search, filters, sorting, and pagination | Completed |
| Ticket workspace with summary, customer context, and public conversation | Completed |
| Agent public reply editor | Completed |
| Internal-note editor with explicit support-team-only treatment | Completed |
| Ticket acceptance, assignment, reassignment confirmation, and assignment history | Completed |
| Approved status and priority controls with lifecycle-constrained status options | Completed |
| Attachment viewing and authorized download actions | Completed |
| Ticket history | Completed |
| Agent notification listing, filtering, read, read-all, delete, and ticket links | Completed |
| Agent component and E2E tests | Completed |

---

## 7. Testing Progress Tracker

Testing must be recorded based on actual execution.

| Testing category | Status | Evidence |
|---|---|---|
| Backend unit tests | Completed | Final clean Phase 12 backend suite: 90 passed, 0 failed, 0 skipped, 1 upstream deprecation warning on 2026-11-29 in 133.13s |
| Backend API integration tests | Completed | Phase 3 auth, Phase 4 user/RBAC, Phase 5 ticket endpoints, Phase 6 attachment endpoints, Phase 7 knowledge/FAQ endpoints, Phase 9 category/notification endpoints, and Phase 11 admin summary/reporting/audit/category endpoints tested with Pytest/HTTPX |
| Category and notification API tests | Completed | Phase 9 backend tests cover active-category filtering, authentication, user-scoped notification access, owner-concealing 404 responses, read/read-all/delete, filters, pagination bounds, validation errors, and route registration; Phase 12 adds cross-feature tests for server-generated ticket, assignment, and administrative account notifications |
| Database integrity tests | Completed | Phase 2 schema/constraints plus Phase 3 password-reset-token migration verified |
| Authentication tests | Completed | Phase 3 auth suite: 18 endpoint/security tests passed |
| Authorization tests | Completed | Phase 4 RBAC, Phase 5 ticket ownership/queue/assignment, Phase 6 attachment ownership/queue, Phase 7 content-management denial, Phase 9 customer route-guard/notification-ownership denial, Phase 10 agent route-guard denial, and Phase 12 owner-scoped server-generated notification tests passed |
| Ticket ownership tests | Completed | Phase 5 customer-ownership and cross-customer denial tests passed; Phase 9 Playwright denial covers another customer's ticket without exposing internal notes; Phase 10 UI relies on the existing backend agent-queue authorization |
| Ticket lifecycle tests | Completed | Phase 5 status transition, reopen-policy, priority, and history tests passed; Phase 10 component/E2E tests send only lifecycle-allowed status transitions and priority changes |
| Assignment history tests | Completed | Phase 5 accept, assign, reassign, unassign, and preserved-history tests passed; Phase 10 component tests cover acceptance and reassignment confirmation |
| Internal-note confidentiality tests | Completed | Phase 5 backend tests prove notes are absent from customer details and public messages; Phase 9 frontend/E2E tests prove secret note content is never rendered in the customer portal; Phase 10 tests prove agent notes use a separate endpoint and explicit support-team-only presentation; Phase 12 backend tests prove internal-note content is absent from customer notifications |
| Attachment security tests | Completed | Phase 6 tests cover cross-customer denial, agent queue/assignment access, safe headers, and metadata-only responses; Phase 10 agent list uses authorized blob downloads |
| Attachment validation tests | Completed | Phase 6 backend tests cover size, extension, declared MIME, signature, unsafe filename, conflicting extensions, and all approved formats; Phase 9 frontend tests cover unsupported files and the 2 MB limit before API calls |
| Attachment concurrency tests | Completed | Phase 6 four-worker test confirmed only three attachments are stored and the fourth upload is rejected |
| Account lifecycle tests | Completed | Phase 4 activation, deactivation, soft delete, restore, revocation, and audit tests passed |
| Last-active-admin concurrency tests | Completed | Phase 4 PostgreSQL advisory-lock concurrency test passed |
| KB/FAQ visibility and sanitization tests | Completed | Phase 7 tests cover published-only public reads, administrative authorization, allowlist HTML sanitization, duplicate slugs, search/filtering/pagination, related articles, publication changes, and audit records |
| Audit logging tests | Completed | Phase 4 account-management, Phase 5 ticket lifecycle/assignment, Phase 6 attachment upload/delete, Phase 7 content-management events, and Phase 11 read-only audit-log list/detail/filter/pagination verified |
| Frontend component tests | Completed | Final clean Vitest/RTL suite after Phase 13: 67 passed across 29 files on 2026-11-29, 0 failed, 0 skipped; Node `--localstorage-file` warnings are non-blocking |
| Admin frontend component tests | Completed | Dashboard, users, roles, tickets, categories, knowledge, FAQs, audit logs, settings, guard, and login-redirect tests all passed in the final 56-test suite |
| Customer E2E tests | Completed | Phase 13 full Playwright suite: 8 customer tests passed on 2026-11-29, including registration, ticket workflow, attachments, isolation, and notification-bell visibility |
| Agent E2E tests | Completed | Phase 13 full Playwright suite: 3 agent tests passed on 2026-11-29, including filtered queue work and unread-bell navigation |
| Admin E2E tests | Completed | Phase 13 full Playwright suite: 5 admin tests passed on 2026-11-29, including sign-in, non-admin denial, account management, article publishing, and FAQ publishing |
| Accessibility tests | Not started | Pending |
| Performance tests | Not started | Pending |
| Production smoke tests | Partial — API/SPA and login checks passed | Live checks on `https://knowbase-three.vercel.app` returned 200 for `/api/v1/health`, `/api/v1/ready`, `/openapi.json`, `/docs`, and `/`; admin and agent login returned 200 with a Secure/HttpOnly/SameSite=Lax refresh cookie; customer, ticket, attachment, KB/FAQ, and admin workflow smoke tests remain pending |

For every completed testing category, record:

- Test command.
- Execution date.
- Number of tests passed.
- Number of tests failed.
- Number of tests skipped.
- Coverage where relevant.
- Failure details.
- Evidence or CI run reference.

A test category must not be marked complete if required tests were skipped or have unresolved failures.

---

## 8. Security Verification Tracker

Security is a release requirement, not an optional enhancement.

| Security requirement | Status |
|---|---|
| Password hashing | Completed |
| JWT validation | Completed |
| Refresh-token rotation | Completed |
| Session revocation | Completed |
| Backend RBAC | Completed |
| Resource-level authorization | Completed — Phase 9 notification endpoints derive ownership from the authenticated session and conceal foreign records with 404 responses; Phase 11 admin/report/audit/category endpoints enforce ADMIN, `report.view`, and `audit.view` checks in the backend |
| Notification ownership and confidentiality | Completed — Phase 12 creates notifications only for the authorized recipient, keeps all creation inside the triggering transaction, and backend tests prove foreign notification IDs remain concealed |
| Customer ticket ownership | Completed — Phase 5 backend tests plus Phase 9 customer route and Playwright cross-ticket denial tests passed |
| Internal-note confidentiality | Completed — Phase 5 backend separation plus Phase 9 frontend/E2E tests prove secret note content is absent from customer responses and UI; Phase 10 keeps agent notes on a separate endpoint with an explicit support-team-only label; Phase 12 proves internal-note content is absent from customer notifications |
| Attachment validation | Completed — Phase 6 backend and Phase 9 frontend validation cover approved formats, size, and count limits |
| Authorized attachment downloads | Completed — Phase 6 backend endpoint plus Phase 9 customer UI requests authorized binary downloads |
| Attachment metadata isolation | Completed |
| Customer portal role guard | Completed — unauthenticated visitors are redirected to login with `next`; non-CUSTOMER sessions are redirected away from customer routes |
| Agent portal role guard | Completed — unauthenticated visitors are redirected to login with `next`; non-AGENT sessions are redirected away from agent routes |
| Admin portal role guard | Completed — `RequireAdmin` redirects unauthenticated visitors to login with `next` and non-ADMIN sessions away from admin routes; backend remains authoritative |
| CORS restrictions | Completed — configured origins only; unexpected-error 500 responses that bypass `CORSMiddleware` now receive the same origin-checked CORS headers and baseline security headers |
| CSRF protection | Completed |
| Frontend access-token storage | Completed — Phase 8 keeps access tokens in memory and verifies no access token is persisted to `localStorage` |
| Frontend safe HTML rendering | Completed — Phase 8 sanitizes article/FAQ HTML with an allowlist and tests removal of scripts and unsafe links |
| Input validation | Completed — Phase 9 ticket, reply, attachment, and profile forms and Phase 10 agent note, assignment, and lifecycle forms validate client input while backend schemas remain authoritative |
| SQL injection protection | Partial — SQLAlchemy parameterized queries are used by implemented backend query paths; dedicated negative security review remains pending |
| XSS protection | Partial — Phase 7 sanitizes KB/FAQ rich HTML with a backend allowlist; Phase 8 adds a frontend allowlist sanitizer with passing safe-rendering tests; global output-encoding review remains pending |
| Published-content enforcement | Completed | Phase 7 public KB/FAQ endpoints apply published/active visibility in backend queries and detail checks |
| Content-management authorization | Completed | Phase 7 management endpoints require `knowledge.manage` or `faq.manage`; customer and agent denial tests pass |
| Rate limiting | Completed — Phase 13 added PostgreSQL-backed fixed-window counters for login, password reset, refresh, ticket creation, upload, and search routes; shared counters work across serverless instances |
| Secure response headers | Completed — Phase 13 added global API security headers and production-only HSTS; Phase 14 added frontend hosting headers in `apps/web/vercel.json` |
| Secret management | Completed |
| Audit logging | Completed | Phase 4 account-management, Phase 5 ticket lifecycle/assignment, Phase 6 attachment upload/delete, Phase 7 content-management events, and Phase 11 read-only audit-log access verified |
| Last-active-admin protection | Completed |
| Account lifecycle session revocation | Completed |
| Production HTTPS and cookie configuration | Completed for live API — Vercel HTTPS domain active, CORS restricted to `https://knowbase-three.vercel.app`, Production `REFRESH_COOKIE_SECURE=true`, and login responses set `knowbase_refresh` with Secure and HttpOnly flags |

Critical security requirements must be verified with negative tests and direct API tests.

---

## 9. Database Progress Tracker

| Database task | Status |
|---|---|
| Review database design | Completed |
| Confirm entity relationships | Completed |
| Create SQLAlchemy models | Completed |
| Configure database connection | Completed |
| Configure Alembic | Completed |
| Create initial migration | Completed |
| Apply migration locally | Completed |
| Add password-reset-token migration | Completed |
| Verify constraints and indexes | Completed |
| Verify session persistence | Completed |
| Verify audit-log persistence | Completed |
| Verify account lifecycle constraints | Completed |
| Verify attachment BYTEA storage | Completed |
| Run database integration tests | Completed |
| Verify KB/FAQ schema usage | Completed | Phase 7 reused the existing Phase 2 category, article, tag, and FAQ tables; no migration was required |
| Verify Phase 9 category/notification data access | Completed | Phase 9 reused existing ticket-category and notification tables; no migration was required |
| Verify Phase 10 ticket/assignment/note/notification data access | Completed | Phase 10 reused existing API-backed ticket data; no schema change or migration was required |
| Verify Phase 11 admin/report/audit/category data access | Completed | Phase 11 reused existing user, ticket, assignment, audit, content, and category tables; no schema change or migration was required |
| Verify Phase 12 notification data access | Completed | Phase 12 reused the existing `notifications` table and owner-scoped API; notification creation is an internal service side effect in the caller's transaction, with no schema change or migration |
| Configure Neon production database | Prepared — `docs/deployment.md` documents pooled application and direct migration URLs, TLS requirements, role/database placeholders, and environment separation; manual Neon configuration remains pending |
| Validate production migrations | Pending — `apps/api` is at local Alembic head and production migration commands are documented for direct Neon URL execution; no production migration was executed |

Database schema changes must be performed through approved migrations. Do not make undocumented production schema changes.

---

## 10. Deployment Progress Tracker

### 10.1 Backend deployment

| Task | Status |
|---|---|
| Backend production configuration | Prepared — `apps/api/vercel.json`, `.python-version`, and `[tool.vercel]` entrypoint are verified locally |
| Vercel backend project | Pending — root `apps/api` and settings are documented; project creation remains with owner |
| Python runtime configuration | Completed locally — Python 3.12, FastAPI dependencies from `pyproject.toml`, function duration and bundle exclusions configured |
| Backend environment variables | Completed — Production `DATABASE_URL` uses `postgresql+psycopg` and the pooled Neon host; `REFRESH_COOKIE_SECURE=true`; CORS, frontend URL, and all required backend keys are present in Vercel |
| Neon connection configuration | Prepared — pooled application URL and direct migration URL templates documented; real values remain outside Git |
| Database migrations | Completed — production Neon applied through Alembic to head `9c1d2e3f4a5b`; lookup seed is idempotent and up to date |
| CORS configuration | Prepared — explicit production origins documented and locally validated; final deployed origins must be entered by owner |
| Health endpoint | Completed — `/api/v1/health` returned 200 in production with `status: ok` |
| API documentation availability | Completed — `/openapi.json` and `/docs` returned 200 on the production domain |
| Production API smoke tests | Partial — health, readiness, OpenAPI, docs, and admin/agent login passed; broader endpoint workflow checks remain pending |

### 10.2 Frontend deployment

| Task | Status |
|---|---|
| Frontend production build | Completed locally — `npm run build` passed with 1829 modules transformed |
| Vercel frontend project | Pending — root `apps/web` and build/output settings are documented; project creation remains with owner |
| Frontend environment variables | Completed — Production `VITE_API_BASE_URL=/api/v1` and CSRF cookie name are configured in Vercel Services |
| Backend API URL configuration | Completed — production frontend build uses same-origin `/api/v1` through the Services rewrite |
| SPA routing configuration | Completed locally — `apps/web/vercel.json` rewrites application routes to `/index.html` |
| Production frontend smoke tests | Partial — `/` returned 200 and served the KnowBase SPA; authenticated role workflows remain pending |
| Responsive production verification | Pending — local E2E mobile check passed; live verification pending |

### 10.3 Production verification

| Task | Status |
|---|---|
| HTTPS verification | Completed — live checks used `https://knowbase-three.vercel.app` and succeeded without certificate or redirect failure |
| Authentication workflow | Partial — admin and agent login returned 200 and set Secure/HttpOnly refresh cookies; logout and refresh workflows remain pending |
| Customer ticket workflow | Pending — production customer checks not yet run |
| Agent ticket workflow | Pending — production agent checks not yet run |
| Admin workflow | Pending — production administrator checks not yet run |
| Attachment upload and download | Pending — production BYTEA authorization checks not yet run |
| Knowledge base visibility | Pending — production published/draft checks not yet run |
| FAQ visibility | Pending — production published/draft checks not yet run |
| Account-management workflow | Pending — production RBAC and last-admin checks not yet run |
| Production logging review | Completed — Vercel runtime logs isolated the `DATABASE_URL` and `REFRESH_COOKIE_SECURE` startup failures and confirmed the corrected deployment no longer exits during module import |
| Backup and recovery review | Pending — requires Neon plan/backup configuration review |

---

## 11. Known Decisions and Open Issues

Maintain a record of unresolved technical questions.

| ID | Topic | Decision or issue | Status |
|---|---|---|---|
| KB-001 | Attachment storage | Neon PostgreSQL BYTEA for MVP | Approved |
| KB-002 | Hosting | Separate Vercel projects | Approved |
| KB-003 | Production database | Neon PostgreSQL | Approved |
| KB-004 | Administrator creation | Admin dashboard creates all account roles | Approved |
| KB-005 | Public registration | Customer accounts only | Approved |
| KB-006 | Last administrator protection | Must preserve at least one active administrator | Approved |
| KB-007 | Account deletion | Follow documented retention policy; preserve required history | Approved |
| KB-008 | Phase-label alignment | Tracker phase breakdown is more granular than `docs/development-phases.md`; the phase document is authoritative and labels must be reconciled. Authoritative Phases 8, 9, and 10 were implemented by following the phase document while this label reconciliation remains outstanding. | Open — non-blocking; reconciliation deferred |

When new issues arise:

1. Assign a unique ID.
2. Describe the issue.
3. Record its impact.
4. Propose options.
5. Obtain the required decision.
6. Record the approved outcome.
7. Update affected planning documents.

Do not silently resolve architecture or product decisions through implementation.

---

## 12. Defect and Risk Register

Record significant defects and risks here.

| ID | Description | Severity | Owner | Status |
|---|---|---|---|---|
| KB-R001 | Unauthorized access to customer ticket data | Critical | Security / Backend | Mitigated in Phase 5 by backend ownership/queue filters and cross-customer negative tests |
| KB-R002 | Internal notes exposed to customers | Critical | Backend / QA | Mitigated in Phase 5 by separate note endpoints and customer-response absence tests |
| KB-R003 | Attachment authorization bypass | Critical | Backend / Security | Mitigated in Phase 6 by parent-ticket access checks, attachment-to-ticket validation, role/ownership/assignment policy, and negative tests |
| KB-R004 | Administrator privilege escalation | Critical | Backend / Security | Mitigated in Phase 4 by admin-only creation/role/lifecycle endpoints, live permission checks, and negative tests |
| KB-R005 | Last active administrator can be removed | Critical | Backend / Database | Mitigated in Phase 4 by transactional advisory locking and a concurrency test |
| KB-R006 | Session remains usable after account deactivation | High | Backend / Security | Mitigated; Phase 4 deactivation, role-change, and soft-delete revocation tests passed |
| KB-R007 | Attachment storage increases database usage | Medium | Architecture / Backend | Monitor |
| KB-R008 | Serverless database connection limits | Medium | Backend / DevOps | Validate during deployment |
| KB-R009 | Corrupted local `JWT_PRIVATE_KEY` caused login 500 and masked CORS error | Medium | Backend / Local environment | Mitigated on 2026-11-30 by replacing the key, adding startup PEM validation, adding regression tests, and making 500 responses CORS-correct |

Update this register when risks are resolved or new risks are discovered.

A risk marked resolved must include evidence of the fix and relevant verification.

---

## 13. Progress Update Format

Every significant work update must follow this structure.

```markdown
## Progress Update — YYYY-MM-DD

### Completed
- [x] Task completed and verified.

### In Progress
- [ ] Task currently being implemented.

### Tests Executed
- Command:
- Passed:
- Failed:
- Skipped:

### Issues
- Issue description:
- Severity:
- Impact:

### Decisions Required
- Decision:
- Reason:

### Next Steps
1. Next task.
2. Next task.

### Documentation Updated
- File:
- Changes:

### Approval Status
- Pending / Approved / Rejected
```

Never report a task as completed solely because a file was generated or code was written.

---

## 14. Status Definitions

Use these status values consistently.

| Status | Meaning |
|---|---|
| Not started | Work has not begun |
| Pending | Awaiting approval, information, or dependency |
| In progress | Work is actively being performed |
| Prepared | A draft or implementation artifact exists but may need review |
| Under review | Awaiting review or verification |
| Approved | Explicitly accepted by the project owner |
| Blocked | Cannot continue because of an unresolved issue |
| Completed | Deliverables and required verification are complete |
| Deferred | Intentionally postponed |
| Rejected | Not approved |

**Approved** and **Completed** are different states. Approval of a design does not prove implementation or testing.

---

## 15. Change Management Rules

Any change to an approved project decision must be recorded.

Before modifying an approved design:

1. Identify the affected document and feature.
2. Explain why the change is needed.
3. Describe the impact on other components.
4. Identify migration or compatibility implications.
5. Obtain project-owner approval.
6. Update the affected documentation.
7. Update this tracker.

AI agents must not independently:

- Replace approved technologies.
- Remove approved features.
- Change user roles or permissions.
- Change ticket statuses or priorities.
- Change attachment limits or storage architecture.
- Introduce a new public administrator-registration process.
- Remove last-active-administrator protection.
- Change the deployment strategy.
- Introduce additional paid services without approval.

---

## 16. Documentation and Implementation Consistency

The planning documents are the approved reference for implementation.

If implementation reveals a contradiction:

1. Stop the affected work.
2. Identify the conflicting requirements.
3. Explain the technical impact.
4. Propose a resolution.
5. Obtain approval.
6. Update all affected documents.
7. Resume implementation only after the decision is clear.

Do not resolve contradictions by silently ignoring one of the documents.

---

## 17. Current Next Steps

Phase 7 is committed as `aafed13`, Phase 8 is committed as `0ec4069`, authoritative Phase 9 — the customer portal — is committed as `3b77e13`, authoritative Phase 10 — the agent portal — is committed as `b6ed83b`, and authoritative Phase 11 — the admin portal — is committed as `51a1719`. Authoritative Phase 12 — notifications and final integration — was explicitly approved on 2026-11-29, implemented, fully verified, recorded in sections 33–34, and committed as `a205ae7`.

| Order | Task | Status |
|---:|---|---|
| 1 | Complete `AGENTS.md` | Completed |
| 2 | Review all planning documents for consistency | Completed |
| 3 | Confirm planning-document approval | Completed |
| 4 | Obtain explicit Phase 0 approval | Completed |
| 5 | Obtain explicit Phase 1 implementation approval | Completed |
| 6 | Begin approved development phases | Completed for Phases 1–7 |
| 7 | Obtain explicit Phase 2 implementation approval | Completed |
| 8 | Implement approved Phase 2 scope | Completed |
| 9 | Obtain explicit Phase 3 implementation approval | Completed |
| 10 | Implement approved Phase 3 scope | Completed |
| 11 | Obtain explicit Phase 4 implementation approval | Completed |
| 12 | Implement approved Phase 4 scope | Completed |
| 13 | Obtain explicit Phase 5 implementation approval | Completed |
| 14 | Implement approved Phase 5 scope | Completed |
| 15 | Obtain explicit Phase 6 implementation approval | Completed |
| 16 | Implement approved Phase 6 scope | Completed |
| 17 | Obtain explicit Phase 7 implementation approval | Completed |
| 18 | Implement approved Phase 7 scope | Completed |
| 19 | Commit verified Phase 7 changes, if authorized | Completed as `aafed13` |
| 20 | Obtain explicit Phase 8 implementation approval | Completed |
| 21 | Implement approved Phase 8 scope | Completed |
| 22 | Commit verified Phase 8 changes, if authorized | Completed as `0ec4069` |
| 23 | Obtain explicit Phase 9 implementation approval | Completed |
| 24 | Implement approved Phase 9 customer portal scope | Completed |
| 25 | Commit verified Phase 9 changes, if authorized | Completed as `3b77e13` |
| 26 | Obtain explicit approval for the next development phase | Completed — authoritative Phase 10 agent portal approved |
| 27 | Implement approved Phase 10 agent portal scope | Completed |
| 28 | Commit verified Phase 10 changes, if authorized | Completed as `b6ed83b` |
| 29 | Obtain explicit approval for the next development phase | Completed — authoritative Phase 11 admin portal approved |
| 30 | Implement approved Phase 11 admin portal scope | Completed — fully verified |
| 31 | Commit verified Phase 11 changes, if authorized | Completed as `51a1719` |
| 32 | Obtain explicit approval for authoritative Phase 12 — notifications and final integration | Completed |
| 33 | Implement approved Phase 12 notification creation/integration scope | Completed — fully verified |
| 34 | Commit verified Phase 12 changes, if authorized | Completed as `a205ae7` |

Phase 7 source, test, and dependency changes were made only after explicit project-owner approval and were committed as `aafed13`. Phase 8 was implemented under explicit approval, verified, and committed as `0ec4069`. Phase 9 was explicitly approved on 2026-11-29, implemented, verified, recorded in section 28, and committed as `3b77e13`. Phase 10 was explicitly approved, implemented, verified, recorded in section 29, and committed as `b6ed83b`. Phase 11 was explicitly approved on 2026-11-29, implemented, fully verified, recorded in sections 31–32, and committed as `51a1719`. Phase 12 was explicitly approved on 2026-11-29, implemented, fully verified, recorded in sections 33–34, and committed as `a205ae7`. Any later phase still requires explicit approval; no push, merge, or deployment has been authorized or performed.

---

## 18. Final Project Governance Rule

This tracker is the central record of KnowBase project progress.

Every contributor and AI coding agent must keep it accurate, distinguish planned work from completed work, record actual test results, and respect approved decisions.

**No implementation phase may begin merely because its planning document exists. Explicit project-owner approval is required before implementation begins.**

---

## 19. Phase 0 Completion Record — 2026-11-28

### Completed
- [x] Reviewed root `AGENTS.md` and all nine planning documents in `docs/` in the required order.
- [x] Confirmed the approved technology stack, roles, ticket statuses and priorities, attachment limits and BYTEA storage, Vercel deployment split, JWT/RBAC model, and administrator account-management rules are consistent across the planning documents; no blocking contradiction was found.
- [x] Reviewed root `AGENTS.md`; it is complete and required no content changes.
- [x] Finalized this progress tracker to reflect Phase 0 approval and recorded the non-blocking phase-label discrepancy as KB-008.

### In Progress
- [ ] None. Phase 0 deliverables are complete.

### Tests Executed
- Command: Not applicable — Phase 0 is documentation review only; no automated tests were run.
- Passed: N/A
- Failed: N/A
- Skipped: N/A

### Issues
- Issue: Tracker phase labels are more granular than the phase definitions in `docs/development-phases.md` (KB-008).
- Severity: Low — documentation alignment.
- Impact: Phase labels must be reconciled with the authoritative phase document before implementation begins; no approved requirement is in conflict.

### Decisions Required
- Decision: Explicit approval to begin Phase 1 — repository and development environment setup.
- Reason: Phase 0 completion criteria require explicit project-owner approval before source-code implementation.

### Next Steps
1. Obtain Phase 1 implementation approval from the project owner.
2. After approval, implement only the Phase 1 scope defined in `docs/development-phases.md`.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 0 status updates, approved-document records, KB-008, and this completion record.

### Approval Status
- Phase 0: Approved by the project owner on 2026-11-28.
- Phase 1: Approved by the project owner on 2026-11-28; completion recorded in section 20.

---

## 20. Phase 1 Completion Record — 2026-11-28

### Completed
- [x] Created the approved monorepo structure: root `README.md`, `.gitignore`, `.env.example`, `apps/api/`, `apps/web/`, `tests/e2e/`, and `scripts/`.
- [x] Backend: FastAPI app with environment settings, logging, SQLAlchemy 2.x engine/session, Alembic configuration, versioned health endpoint, and Pytest/HTTPX tests.
- [x] Frontend: React + TypeScript + Vite shell with Tailwind theme tokens, shadcn/ui configuration, React Router, TanStack Query, React Hook Form, Zod, Lucide, and a Vitest/RTL test.
- [x] Playwright test structure and configuration created; browser binaries were not installed.
- [x] Dependency versions pinned in package files and lock files; npm audit reports zero vulnerabilities in both npm projects.
- [x] Verified both development servers respond and local PostgreSQL connectivity works for `knowbase` and `knowbase_test`.

### In Progress
- [ ] None. Phase 1 deliverables are complete.

### Tests Executed
- `python -m venv apps/api/.venv` then `pip install -e "./apps/api[test]"` — succeeded.
- `python -m pytest apps/api/tests` — 3 passed, 0 failed, 0 skipped (1 upstream deprecation warning from Starlette/AnyIO).
- `npm install --prefix apps/web` and `npm install --prefix tests/e2e` — succeeded.
- `npm test -- --run` in `apps/web` — 1 passed, 0 failed, 0 skipped.
- `npm run build` in `apps/web` (includes `tsc --noEmit`) — succeeded.
- `npm audit` in `apps/web` and `tests/e2e` — 0 vulnerabilities.
- Live servers: `GET http://127.0.0.1:8000/api/v1/health` returned 200 with `status: ok`; `GET http://127.0.0.1:5173/` returned 200 with the KnowBase title. Servers were stopped after verification.
- Database check: SQLAlchemy connected to local `knowbase` and `knowbase_test` databases and a SessionLocal query returned `1`.

### Issues
- Issue: Phase-label alignment remains open (KB-008); no blocking defect was found in Phase 1.
- Issue: Starlette emits a non-blocking AnyIO deprecation warning during backend tests.

### Decisions Required
- Decision: Explicit approval to begin Phase 2 — database schema and migrations.
- Reason: Phase 2 is outside the approved Phase 1 scope.

### Next Steps
1. Obtain Phase 2 implementation approval from the project owner.
2. After approval, implement only the Phase 2 scope defined in `docs/development-phases.md`.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Phase 1 status updates, development-environment row, database-connection status, next-step updates, and this completion record.

### Approval Status
- Phase 1: Approved and completed.
- Phase 2: Approved by the project owner on 2026-11-28; completed and committed as `c596e43`; recorded in section 21.
- Phase 3: Explicitly approved by the project owner; completed and committed as `8ad15e0`; recorded in section 22.
- Phase 4: Explicitly approved by the project owner; completed and recorded in section 23.

---

## 21. Phase 2 Completion Record — 2026-11-28

### Completed
- [x] Created SQLAlchemy 2.x ORM models for all 20 approved Phase 2 entities plus the required authentication-session entity (`user_sessions`).
- [x] Defined primary keys, foreign keys, unique constraints, status/priority check constraints, the partial unique index for one active ticket assignment, and approved query indexes.
- [x] Configured Alembic with the shared metadata, generated initial revision `65f42c016069_initial_schema.py`, and applied it to the local development database.
- [x] Added an idempotent lookup-data seed process for three roles, 14 permissions, role-permission mappings, five ticket categories, three knowledge categories, and four FAQ categories.
- [x] Deliberately did not seed an administrative account or any credential; administrative account provisioning remains a later secure-bootstrap phase.
- [x] Configured backend tests to load the local `.env` before settings are imported and to reject a test database URL that equals the development database URL.

### Implementation Decisions
- Decision: Ticket status and priority use validated string columns with PostgreSQL `CHECK` constraints, not PostgreSQL enum types.
- Reason: `docs/database-design.md` permits either approach and requires one consistent choice; constrained strings keep later service-layer transitions easier to evolve without a database enum migration.
- Decision: Session storage uses `refresh_token_hash`, as required by `docs/security-design.md`, instead of the older `token_hash` wording in `docs/database-design.md`.
- Reason: The security design is the more specific authoritative requirement, and no plaintext refresh token is stored.

### In Progress
- [ ] None. Phase 2 deliverables are complete.

### Tests Executed
- `python -m pytest apps/api/tests` — 20 passed, 0 failed, 0 skipped (1 upstream Starlette/AnyIO deprecation warning).
- `python -m alembic current` — reported `65f42c016069 (head)`.
- `python -m alembic check` — `No new upgrade operations detected.`
- Local schema inspection — 22 relations including `ticket_number_seq`; `tickets.ticket_number` default is `nextval('ticket_number_seq')`; `ck_tickets_status` and `ck_tickets_priority` exist; `uq_ticket_assignments_active` exists.
- Seed command run twice — both runs reported `Seed data is up to date.`; counts remained 3 roles, 14 permissions, 22 role-permission mappings, 5 ticket categories, 3 knowledge categories, and 4 FAQ categories.
- Database tests verified unique email enforcement, invalid ticket/knowledge status rejection, generated ticket numbers, message/note table separation, one active assignment, BYTEA round-trip, session record persistence, audit JSONB/INET persistence, SELF `deleted_by` FK with `RESTRICT`, key indexes, lifecycle columns, and seed idempotency.

### Issues
- Issue: KB-008 phase-label alignment remains open; it did not block Phase 2.
- Issue: Starlette emits a non-blocking AnyIO deprecation warning during backend tests.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 2; no E2E test was executed.

### Decisions Required
- Decision: Explicit approval to begin Phase 3 — backend foundation and configuration.
- Reason: Phase 3 is outside the approved Phase 2 scope.

### Next Steps
1. Obtain Phase 3 implementation approval from the project owner.
2. After approval, implement only the Phase 3 scope defined in `docs/development-phases.md`.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Phase 2 status updates, project/database/testing tracker updates, current-next-step updates, Phase 2 approval status, and this completion record.

### Approval Status
- Phase 2: Approved by the project owner, completed, and committed as `c596e43`.
- Phase 3: Approved by the project owner, completed, and committed as `8ad15e0`; recorded in section 22.
- Phase 4: Explicitly approved by the project owner, completed, and recorded in section 23.

---

## 22. Phase 3 Completion Record — 2026-11-28

### Completed
- [x] Committed the verified Phase 2 work as `c596e43` (`Add Phase 2 database schema and migrations`) without pushing or deploying.
- [x] Implemented the FastAPI foundation: versioned router under `/api/v1`, standardized error envelopes, CORS restrictions, logging integration, health endpoint, readiness endpoint, and reusable database/authentication/email dependencies.
- [x] Centralized configuration for database, JWT, cookie, CORS, password-reset, and SMTP settings; updated root `.env.example` with placeholders and no real secrets.
- [x] Implemented public registration that always assigns `CUSTOMER` and rejects client-supplied role fields.
- [x] Implemented login, logout, current-user, forgot-password, and reset-password endpoints.
- [x] Implemented RS256 access tokens with issuer, audience, expiry, issued-at, JTI, session ID, and minimal role context.
- [x] Implemented Argon2id password hashing with a unique salt and the approved memory/iteration baseline.
- [x] Implemented cryptographically random opaque refresh tokens, stored only as SHA-256 hashes in server-side sessions.
- [x] Implemented refresh-token rotation, revoked-token-family detection, expiry checks, transaction-safe rotation, and session revocation after logout or password reset.
- [x] Implemented signed, session-bound CSRF tokens and strict trusted-origin validation for cookie-authenticated refresh/logout requests.
- [x] Added Alembic revision `1fff41bb81a7` for the `password_reset_tokens` table and applied it locally.
- [x] Added audit records for public registration and successful password resets without logging secrets.
- [x] Added 18 authentication/security endpoint tests and three additional configuration tests.

### Implementation Decisions
- Decision: Access tokens are short-lived RS256 JWTs; refresh tokens are opaque high-entropy values stored only as hashes.
- Reason: This satisfies `docs/security-design.md` while keeping refresh credentials revocable and out of browser JavaScript.
- Decision: The backend validates current user status and the active session for every authenticated request rather than trusting token role/status claims alone.
- Reason: Role and lifecycle changes must take effect without waiting for token expiry.
- Decision: Password-reset tokens are opaque single-use values whose hashes are stored in a dedicated table.
- Reason: `docs/security-design.md` requires high entropy, short expiry, hash-only storage, and invalidation after use.

### In Progress
- [ ] None. Approved Phase 3 deliverables are complete and verified.
- [ ] Phase 4 RBAC and user-management implementation is recorded in section 23.

### Tests Executed
- `git add -A` then `git commit -m "Add Phase 2 database schema and migrations"` — succeeded; commit `c596e43`; staged diff was checked for database credentials before commit.
- `git add -A` then `git commit -m "Add Phase 3 backend foundation and authentication"` — succeeded; commit `8ad15e0`; staged diff was checked for credentials before commit.
- `& ./apps/api/.venv/Scripts/python.exe -m pip install "PyJWT[crypto]==2.15.1" "cryptography==50.0.2" "argon2-cffi==25.1.0"` — succeeded.
- `& ./.venv/Scripts/python.exe -c "from app.main import app; print('routes=', len(app.routes))"` from `apps/api` — succeeded; reported `routes= 13`.
- `& ./.venv/Scripts/python.exe -m alembic revision --autogenerate -m "Add password reset tokens"` from `apps/api` — generated `1fff41bb81a7_add_password_reset_tokens.py`.
- `& ./.venv/Scripts/python.exe -m alembic upgrade head` from `apps/api` — applied `65f42c016069 -> 1fff41bb81a7`.
- `& ./.venv/Scripts/python.exe -m alembic current` from `apps/api` — reported `1fff41bb81a7 (head)`.
- `& ./.venv/Scripts/python.exe -m alembic check` from `apps/api` — `No new upgrade operations detected.`
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 41 passed, 0 failed, 0 skipped in 30.96s.
- `& ./apps/api/.venv/Scripts/python.exe -m compileall -q apps/api/app apps/api/tests` — succeeded.
- `git diff --check` — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Test coverage included successful registration/login, duplicate registration, privileged-role injection rejection, invalid login, unauthenticated `/me`, expired access token, missing/invalid CSRF, untrusted origin, refresh rotation, refresh reuse family revocation, expired refresh token, logout cookie clearing and session revocation, password-reset delivery/single-use/session revocation, unknown-email non-disclosure, inactive-account restrictions, and database readiness.

### Issues
- Issue: KB-008 phase-label alignment remains open; it did not block Phase 3.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 3; no E2E test was executed.
- Issue: Phase 3 source, migration, and tracker changes were uncommitted before this commit; Phase 3 is now being committed at the project owner's request.

### Decisions Required
- Decision: None for Phase 3; the project owner subsequently approved and completed Phases 4 and 5.
- Reason: Phase 5 is outside the original Phase 3 scope but was explicitly approved after the Phase 4 commit.

### Next Steps
1. Implement only the ticket-management scope defined in `docs/development-phases.md`.
2. Update this tracker with verified Phase 5 results.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 3 status updates, project/security/testing/database tracker updates, current-next-step updates, Phase 2 commit record, and this completion record.
- File: `.env.example`
- Changes: Added placeholder environment configuration for local database, JWT, cookie, CSRF, CORS, password-reset, and SMTP settings.

### Approval Status
- Phase 3: Explicitly approved by the project owner, completed, and committed as `8ad15e0`.
- Phase 4: Explicitly approved by the project owner, completed, and committed at the project owner's request; recorded in section 23.

---

## 23. Phase 4 Completion Record — 2026-11-28

### Completed
- [x] Committed the verified Phase 3 work as `8ad15e0` (`Add Phase 3 backend foundation and authentication`) without pushing or deploying.
- [x] Implemented live role and permission lookup from the seeded `roles`, `permissions`, and `role_permissions` tables.
- [x] Added reusable authorization dependencies for role checks, permission checks, self-or-administrator access, administrator role checks, and user-management permission checks.
- [x] Implemented `GET /api/v1/users/me` and `PATCH /api/v1/users/me` with strict allowlisted self-profile fields.
- [x] Implemented administrator user listing with search, role/status filters, pagination, and bounded page size.
- [x] Implemented administrator user detail and general user update endpoints.
- [x] Implemented administrator account activation and deactivation with session revocation and audit records.
- [x] Implemented administrator role assignment and role changes using current server-side role/permission data.
- [x] Implemented the common administrator-controlled account creation endpoint `POST /api/v1/admin/users` for CUSTOMER, AGENT, and ADMIN accounts.
- [x] Implemented soft deletion via `DELETE /api/v1/admin/users/{user_id}` and restoration via `POST /api/v1/admin/users/{user_id}/restore`.
- [x] Preserved historical records by soft-deleting accounts rather than permanently removing user rows.
- [x] Enforced last-active-administrator protection transactionally with a PostgreSQL advisory lock so concurrent demotion/deactivation/soft-delete requests cannot leave zero active administrators.
- [x] Revoked all active sessions after deactivation, role change, and soft deletion.
- [x] Recorded account-management audit events, including role changes, activation, deactivation, soft deletion, restoration, updates, and session revocation, without storing secrets.
- [x] Added 11 authorization, RBAC, lifecycle, audit, and concurrency tests.

### Implementation Decisions
- Decision: Authorization dependencies resolve the current user, role, permissions, account status, and session from the database on every protected request.
- Reason: Role and lifecycle changes must take effect immediately and must not rely on role claims embedded in an access token.
- Decision: Last-active-administrator checks acquire a transaction-scoped PostgreSQL advisory lock before changing any state that can reduce the active administrator set.
- Reason: A plain count-then-update check is vulnerable to concurrent requests; the lock serializes those decisions across application instances.
- Decision: Administrator account deletion is implemented as soft deletion with a separate restoration endpoint.
- Reason: The retention policy requires preserving ticket, message, assignment, and audit history.
- Decision: Public registration remains CUSTOMER-only and administrator creation remains confined to the authenticated administrator endpoint.
- Reason: This satisfies the no-public-admin-registration rule and prevents role escalation.

### In Progress
- [ ] None. Approved Phase 4 deliverables are complete, verified, and committed.
- [ ] Ticket-level ownership and assignment rules are now implemented in approved Phase 5 and recorded in section 24.

### Tests Executed
- `git add -A` then `git commit -m "Add Phase 3 backend foundation and authentication"` from the repository root — succeeded; commit `8ad15e0`.
- `git add -A` then `git commit -m "Add Phase 4 RBAC and user management"` from the repository root — succeeded; commit `01876ec` after a final tracker cleanup amendment; staged diff was checked for credentials before commit.
- `& ./.venv/Scripts/python.exe -m compileall -q app tests` from `apps/api` — succeeded.
- `& ./.venv/Scripts/python.exe -c "from app.main import app; print('routes=', len(app.routes))"` from `apps/api` — succeeded; reported `routes= 23` after Phase 4 routers were included.
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 52 passed, 0 failed, 0 skipped in 41.96s on the final verification run.
- `& ./.venv/Scripts/python.exe -m alembic check` from `apps/api` — `No new upgrade operations detected.`
- `git diff --check` — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Credential-pattern scan over changed application files — no private keys, database passwords, tokens, or password literals found.
- Test coverage included administrator creation for all three roles, non-admin creation denial, anonymous denial, user directory pagination/search/filtering, self-profile read/update, privileged-field rejection, self-or-admin detail access, administrator user updates, activation, deactivation, reactivation, role promotion/demotion, live permission changes, old-session revocation, soft deletion, restoration, last-active-administrator protection, required audit events, role/permission lookup for all roles, and concurrent admin demotion protection.

### Issues
- Issue: KB-008 phase-label alignment remains open; it did not block Phase 4.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 4; no E2E test was executed.
- Issue: No frontend changes were made in Phase 4.
- Issue: Ticket-level customer ownership and agent-assignment checks were covered by reusable RBAC design in Phase 4 and are now exercised through ticket endpoints in Phase 5.

### Decisions Required
- Decision: None for Phase 4; the project owner approved and completed Phase 5.
- Reason: Phase 5 was outside the approved Phase 4 scope but was explicitly approved after the Phase 4 commit.

### Next Steps
1. Implement only the Phase 6 scope defined in `docs/development-phases.md` after explicit approval.
2. Update this tracker with verified Phase 6 results.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 4 status updates across project, phase, feature, testing, security, risk, and next-step sections; Phase 3 commit record; and this completion record.
- No planning document was rewritten. No new migration was added because Phase 4 introduced no schema change.

### Approval Status
- Phase 4: Explicitly approved by the project owner, implemented, verified, and committed as `01876ec`.
- Phase 5: Explicitly approved by the project owner, implemented, verified, recorded in section 24, and committed as `20dcaaf` at the project owner's request.

---

## 24. Phase 5 Completion Record — 2026-11-28

### Completed
- [x] Committed the verified Phase 4 work as `01876ec` (`Add Phase 4 RBAC and user management`) and the verified Phase 5 work as `20dcaaf` (`Add Phase 5 ticket management`) without pushing or deploying.
- [x] Implemented customer ticket creation with server-derived ownership, validated subject/description, active-category selection, approved priorities, initial `OPEN` status, and database-generated ticket numbers.
- [x] Implemented role-aware ticket listing with ownership/customer filters, agent queue and assignment filters, administrator access to all tickets, search, status/priority/category/assignee/date filters, allowlisted sorting, and pagination applied after access filters.
- [x] Implemented authorized ticket details with category, customer summary, current assignment, timestamps, public messages, and attachment metadata only; binary attachment data is not returned.
- [x] Implemented staff ticket updates with strict field allowlists and audit records for priority and category changes.
- [x] Implemented approved ticket status transitions: `OPEN -> IN_PROGRESS`, `IN_PROGRESS -> WAITING_FOR_CUSTOMER`, `WAITING_FOR_CUSTOMER -> IN_PROGRESS`, `IN_PROGRESS/WAITING_FOR_CUSTOMER -> RESOLVED`, `RESOLVED -> CLOSED`, and `RESOLVED/CLOSED -> OPEN`.
- [x] Rejected unsupported status changes with `409 Conflict` and `INVALID_STATUS_TRANSITION`.
- [x] Recorded status history atomically with each status change and updated `resolved_at`/`closed_at` timestamps.
- [x] Implemented role-specific reopening: customers may reopen eligible `RESOLVED` tickets; authorized staff may reopen `RESOLVED` or `CLOSED` tickets.
- [x] Implemented public message listing and creation with the sender derived from authentication.
- [x] Implemented internal notes as a separate private resource with permission checks and no exposure through ticket details, public message endpoints, customer responses, or ticket history.
- [x] Implemented agent ticket acceptance, assignment, reassignment, unassignment, and assignment history while preserving closed assignment records.
- [x] Required active agent/administrator assignees and denied assignment to customers or inactive/deleted users.
- [x] Implemented a combined ticket history endpoint for status changes, assignment records, and priority changes.
- [x] Added 8 Phase 5 integration tests covering ownership, queue access, public/private separation, transitions, priority changes, assignment history, and reopen policy.

### Implementation Decisions
- Decision: Ticket visibility and modification rights are resolved on the backend from the current user, role, permissions, ownership, and active assignment.
- Reason: Frontend role checks are not a security boundary, and agent access must follow the approved queue/assignment policy.
- Decision: Agents may view unassigned and assigned tickets, but public replies, notes, status changes, priority changes, and reassignment require an active assignment to that agent or administrator access.
- Reason: This supports queue acceptance while preventing agents from acting on tickets assigned to other agents.
- Decision: Customers may reopen only `RESOLVED` tickets, while authorized staff may reopen `RESOLVED` or `CLOSED` tickets.
- Reason: The approved contract permits customer reopening only under an approved policy; staff retain broader lifecycle control.
- Decision: Internal notes use a separate model and endpoint and are never embedded in public ticket responses.
- Reason: `docs/security-design.md` and `AGENTS.md` prohibit customer access to private notes through any response path.
- Decision: Unassignment closes the active assignment record instead of deleting it.
- Reason: Assignment history must remain consistent and auditable.
- Decision: Status changes and status-history inserts are committed in one transaction; priority and lifecycle changes write ticket audit records.
- Reason: The API contract requires atomic status/history updates and lifecycle auditability.

### In Progress
- [ ] None. Approved Phase 5 deliverables are complete and verified.
- [ ] None. Phase 5 changes are committed at the project owner's request.
- [ ] Attachment upload/download was implemented in approved Phase 6 and is recorded in section 25.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 60 passed, 0 failed, 0 skipped in 50.21s on the final verification run.
- `& ./apps/api/.venv/Scripts/python.exe -m compileall -q apps/api/app apps/api/tests` from the repository root — succeeded.
- `& ./apps/api/.venv/Scripts/python.exe -c "from app.main import app; print('routes=', len(app.routes))"` from `apps/api` — succeeded; reported `routes= 39` after Phase 5 routers were included.
- `& ./.venv/Scripts/python.exe -m alembic check` from `apps/api` — `No new upgrade operations detected.`
- `git diff --check` — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Credential-pattern scan over changed application files — no private keys, real database credentials, tokens, or production secrets found.
- Test coverage included customer creation identity enforcement, strict request rejection, customer-only listing, cross-customer denial, agent queue visibility, administrator listing and pagination, public message history, internal-note absence from customer responses, staff-only notes, invalid status transition rejection, full valid transition sequence, status history, priority audit/history, privileged-field injection rejection, agent acceptance, duplicate acceptance rejection, invalid assignee rejection, reassignment, former-assignee denial, unassignment, preserved assignment history, customer reopen policy, and staff reopen of closed tickets.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 5 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 5; no E2E test was executed.
- Issue: No frontend changes were made in Phase 5.
- Issue: Attachment upload, validation, download, and deletion were outside Phase 5 and were subsequently implemented in Phase 6.
- Issue: Ticket binary attachment data is not exposed; only safe metadata is included in ticket details.

### Decisions Required
- Decision: None for Phase 5; the project owner authorized the commit and subsequently approved Phase 6.
- Reason: Phase 6 was outside the approved Phase 5 scope but was explicitly approved after the Phase 5 commit.

### Next Steps
1. Record only the Phase 5 scope and results in this section.
2. Implement approved Phase 6 attachment management in section 25.
3. Phase 7 was explicitly approved and is recorded in section 26.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 5 status updates across project, phase, feature, testing, security, risk, and next-step sections; Phase 4 commit correction; and this completion record.
- No planning document was rewritten. No new migration was added because Phase 5 used the ticket tables already present in the approved Phase 2 schema.

### Approval Status
- Phase 5: Explicitly approved by the project owner, implemented, verified, and committed as `20dcaaf`.
- Phase 6: Explicitly approved by the project owner, implemented, verified, committed as `dfd326f`, and recorded in section 25.

---

## 25. Phase 6 Completion Record — 2026-11-28

### Completed
- [x] Committed the verified Phase 5 work as `20dcaaf` (`Add Phase 5 ticket management`) without pushing or deploying.
- [x] Added and pinned `python-multipart==0.0.34` in `apps/api/pyproject.toml` and `apps/api/requirements.lock.txt` because the approved multipart upload contract requires FastAPI's multipart parser.
- [x] Implemented a storage abstraction with conceptual save, retrieve, exists, and delete operations and a PostgreSQL `BYTEA` adapter for the approved MVP.
- [x] Implemented backend upload validation for the 2 MB size limit, approved extensions, declared MIME types, actual file signatures, unsafe filenames, conflicting extensions, empty content, and attachment count.
- [x] Implemented authorized attachment metadata listing, single attachment metadata retrieval, and binary download under `/api/v1/tickets/{ticket_id}/attachments`.
- [x] Implemented upload authorization so customers can upload only to their own tickets, agents must be assigned to the ticket, and administrators may act across tickets.
- [x] Implemented attachment listing and download authorization using ticket visibility rules, attachment-to-ticket checks, and uploader/staff deletion policy.
- [x] Implemented safe download headers using validated stored metadata, `Content-Disposition: attachment`, RFC 5987 filename encoding, `X-Content-Type-Options: nosniff`, and `Cache-Control: no-store`.
- [x] Implemented attachment deletion with audit records, preserving audit history while hard-deleting the attachment row and binary content under the approved MVP policy.
- [x] Added `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`, `ATTACHMENT_LIMIT_REACHED`, `INVALID_FILE_CONTENT`, and `ATTACHMENT_STORAGE_ERROR` stable error codes.
- [x] Added 8 Phase 6 integration tests covering valid formats, validation failures, limit enforcement, concurrent uploads, customer/agent/admin authorization, metadata isolation, safe downloads, deletion, audit records, and storage-failure rollback.

### Implementation Decisions
- Decision: Attachment storage is accessed through an `AttachmentStorage` abstraction with a PostgreSQL `BYTEA` adapter.
- Reason: `docs/file-storage-design.md` requires future object-storage migration without redesigning ticket authorization.
- Decision: Uploads lock the parent ticket row before counting attachments and storing content.
- Reason: Concurrent uploads must not exceed the approved three-attachment limit.
- Decision: Agents may view attachments only on tickets they are authorized to handle, and uploads/deletes require active assignment; customers may act only on their own tickets.
- Reason: Attachment operations align with the approved queue and assignment policy and must be enforced by the backend.
- Decision: An uploader or authorized staff member may delete an attachment, and every deletion writes an audit record.
- Reason: The approved contract permits uploader/staff deletion under policy while requiring auditable lifecycle actions.
- Decision: Hard deletion is used for attachments under the MVP policy because the approved schema has no attachment retention-marker field and the deletion audit record preserves required history.
- Reason: Binary content and metadata are removed consistently without destroying ticket, assignment, status, or account audit records.
- Decision: No new attachment-specific permission was introduced; attachment endpoints reuse the approved ticket roles, ownership, assignment, and administrator rules.
- Reason: Approved permission constants do not define attachment permissions, and adding new permissions would expand the approved RBAC scope.
- Decision: Download responses use safe headers and never expose database paths, direct storage URLs, or binary fields in ordinary JSON responses.
- Reason: `docs/security-design.md` requires backend-mediated downloads and safe content handling.

### In Progress
- [ ] None. Approved Phase 6 deliverables are complete and verified.
- [x] Phase 6 changes were committed as `dfd326f` (`Add Phase 6 attachment management`) at the project owner's request.
- [ ] Frontend attachment UI, E2E workflows, global secure-response headers, and rate limiting remain outside the approved backend scope.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 68 passed, 0 failed, 0 skipped in 59.07s on the final verification run.
- `& ./apps/api/.venv/Scripts/python.exe -m compileall -q apps/api/app apps/api/tests` from the repository root — succeeded.
- `& ./apps/api/.venv/Scripts/python.exe -c "from app.main import app; print('routes=', len(app.routes))"` from the repository root — succeeded; reported `routes= 44` after Phase 6 routers were included.
- OpenAPI route inspection — confirmed the five attachment operations are registered under `/api/v1/tickets/{ticket_id}/attachments`.
- `& ./.venv/Scripts/python.exe -m alembic check` from `apps/api` — `No new upgrade operations detected.`
- `& ./apps/api/.venv/Scripts/python.exe -m pip freeze | Select-String -Pattern '^python-multipart=='` — confirmed `python-multipart==0.0.34`.
- `git diff --check` — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Credential-pattern scan over changed application files — no private keys, database passwords, tokens, or production secrets found.
- Ruff was not installed in the API virtual environment, so no configured lint command was run.
- Test coverage included valid PDF/PNG/JPG/JPEG uploads, oversized rejection, unsupported extension rejection, MIME mismatch rejection, invalid signature rejection, unsafe filename rejection, conflicting extension rejection, metadata-only responses, binary download verification, safe headers, three-attachment limit, four-worker concurrent limit enforcement, customer cross-ticket denial, agent queue/assignment enforcement, former-assignee denial, administrator access, uploader and staff deletion policy, audit records, and storage-failure rollback.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 6 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 6; no E2E test was executed.
- Issue: No frontend changes were made in Phase 6.
- Issue: Global secure-response headers and rate limiting remain pending outside the attachment endpoint scope.
- Issue: No new migration was required because the approved Phase 2 schema already contains `ticket_attachments`.

### Decisions Required
- Decision: None for Phase 6; the project owner authorized and requested the commit.
- Reason: Phase 7 was outside the approved Phase 6 scope but was explicitly approved after the Phase 6 commit.

### Next Steps
1. Record the verified Phase 6 commit hash.
2. Implement only the knowledge base and FAQ scope defined in `docs/development-phases.md` after explicit approval.
3. Update this tracker with verified Phase 7 results.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 6 status updates across project, phase, feature, testing, security, risk, and next-step sections; Phase 5 commit hash correction; and this completion record.
- No planning document was rewritten. No new migration was added because Phase 6 used the `ticket_attachments` table already present in the approved Phase 2 schema.

### Approval Status
- Phase 6: Explicitly approved by the project owner, implemented, verified, committed as `dfd326f`, and recorded in section 25.
- Phase 7: Explicitly approved by the project owner, implemented, verified, committed as `aafed13`, and recorded in section 26.

---

## 26. Phase 7 Completion Record — 2026-11-29

### Completed
- [x] Committed the verified Phase 6 work as `dfd326f` (`Add Phase 6 attachment management`) without pushing or deploying.
- [x] Committed the verified Phase 7 work as `aafed13` (`Add Phase 7 knowledge base and FAQ APIs`) without pushing or deploying.
- [x] Added and pinned `bleach==6.4.0` and its `webencodings==0.6.1` dependency in `apps/api/pyproject.toml` and `apps/api/requirements.lock.txt`.
- [x] Implemented allowlist HTML sanitization for article and FAQ rich text and plain-text cleanup for titles, summaries, questions, category names, descriptions, and tags.
- [x] Implemented knowledge schemas, repositories, services, and endpoints for categories, tags, articles, publication, archiving, search, filtering, pagination, and related articles.
- [x] Implemented FAQ schemas, repositories, services, and endpoints for categories, FAQs, ordering, publication, search, filtering, and pagination.
- [x] Registered `/api/v1/knowledge` and `/api/v1/faqs` routers in the versioned API router; app import reports 67 routes.
- [x] Enforced anonymous public access to published articles, active categories, and published FAQs only; drafts, archived articles, unpublished FAQs, and inactive categories are hidden by backend queries and detail checks.
- [x] Required `knowledge.manage` and `faq.manage` permissions for administrative content operations and denied customer/agent management attempts in tests.
- [x] Derived article authors from the authenticated user, generated collision-safe slugs, validated category references, and protected assigned tags from deletion.
- [x] Recorded safe administrative audit events for category, tag, article, and FAQ creation, update, publication, unpublication, archiving, deactivation, and deletion without logging content bodies or secrets.
- [x] Added 8 Phase 7 integration tests covering public visibility, search/filtering/pagination, related articles, publication changes, unpublishing, archiving, sanitization, duplicate slugs, strict request validation, category/tag management, FAQ ordering, authorization denials, deletion, and audit records.

### Implementation Decisions
- Decision: Phase 7 reused the existing `knowledge_categories`, `knowledge_articles`, `knowledge_tags`, `article_tags`, `faq_categories`, and `faqs` tables.
- Reason: The approved Phase 2 schema already contains all required tables and indexes, so no new migration was justified.
- Decision: Public reads are anonymous and administrative writes use the already-seeded `knowledge.manage` and `faq.manage` permissions.
- Reason: `knowledge.view` and `faq.view` are documented but not seeded; adding or remapping permissions would expand the approved RBAC scope.
- Decision: Article unpublishing uses `PATCH /articles/{article_id}` with `status: DRAFT`, and FAQ unpublishing uses `PATCH /faqs/{faq_id}` with `is_published: false`.
- Reason: The approved API contract does not define separate unpublish endpoints.
- Decision: Related articles are derived from shared category or tag matches and included in public article detail responses.
- Reason: The approved schema has no dedicated related-article relation table.
- Decision: Knowledge and FAQ categories are deactivated through their DELETE endpoints rather than hard-deleted; tags can be deleted only when unassigned.
- Reason: Existing content references and historical continuity remain valid while management can still remove obsolete navigation options.
- Decision: Article and FAQ deletion hard-deletes the content row but retains a safe audit record.
- Reason: The approved contract permits deletion under the retention policy, and the schema has no archive/soft-delete field for these content records.
- Decision: Rich HTML is sanitized with a backend allowlist and dangerous `<script>`/`<style>` blocks are removed before sanitization.
- Reason: `docs/security-design.md` requires XSS protection and safe handling of managed content; frontend rendering remains a later phase.

### In Progress
- [ ] None. Approved Phase 7 backend deliverables are complete and verified.
- [ ] Phase 7 changes are committed as `aafed13`; no push, merge, or deployment has been performed.
- [ ] Frontend rendering and component tests were completed in approved Phase 8; E2E content workflows remain outside the approved Phase 7 backend scope.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests/test_faq_api.py apps/api/tests/test_knowledge_api.py` from the repository root after test-setup corrections — 8 passed, 0 failed, 0 skipped, 1 warning in 9.07s.
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 76 passed, 0 failed, 0 skipped, 1 warning in 63.89s on the final verification run.
- `& ./apps/api/.venv/Scripts/python.exe -m compileall -q apps/api/app apps/api/tests` from the repository root — succeeded.
- `& ./.venv/Scripts/python.exe -c "from app.main import app; print('routes=', len(app.routes))"` from `apps/api` — succeeded; reported `routes= 67` after Phase 7 routers were included.
- `& ./.venv/Scripts/python.exe -m alembic check` from `apps/api` — `No new upgrade operations detected.`
- `& ./apps/api/.venv/Scripts/python.exe -m pip freeze | Select-String -Pattern '^(bleach|webencodings)==' — confirmed `bleach==6.4.0` and `webencodings==0.6.1`.
- `git diff --check` — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Credential-pattern scan over `apps/api/app`, `apps/api/tests`, and `apps/api/pyproject.toml` — no private keys, database passwords, tokens, or production secrets found.
- Test coverage included published-only article/FAQ listing and detail retrieval, draft/archived/unpublished hiding, active-category filtering, search by title/summary/content/question/answer, tag and featured filters, pagination, related articles, publication and archive actions, unpublishing, duplicate slugs, script/style/unsafe-link sanitization, strict extra-field rejection, invalid status/ordering validation, category and tag management, FAQ ordering, customer/agent denial, administrator deletion, and audit events.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 7 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Playwright browser binaries and E2E specs were not part of Phase 7; no E2E test was executed.
- Issue: No frontend changes were made in Phase 7.
- Issue: Global secure-response headers, rate limiting, dedicated SQL-injection negative review, and frontend safe-rendering verification remain pending outside the backend content scope.
- Issue: No new migration was required because the approved Phase 2 schema already contains all KB/FAQ tables.
- Issue: Ruff was not installed in the API virtual environment, so no configured lint command was run.
- Issue: Phase 7 source, test, and dependency changes were uncommitted after verification and were subsequently committed as `aafed13` at the project owner's request.

### Decisions Required
- None. Phase 7 commit authorization and Phase 8 implementation approval were both granted.
- Reason: The remaining decision is whether to commit the verified Phase 8 changes, recorded in section 27.

### Next Steps
1. Phase 7 was committed as `aafed13`.
2. Phase 8 was implemented and verified after explicit approval.
3. Commit the Phase 8 changes only if authorized by the project owner.
4. Obtain explicit approval before beginning Phase 9 — customer portal.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 7 status updates across project, phase, feature, testing, security, database, and next-step sections; Phase 6 commit-hash correction; and this completion record.
- Files: `apps/api/pyproject.toml`, `apps/api/requirements.lock.txt`
- Changes: Pinned `bleach==6.4.0` and `webencodings==0.6.1`.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 7: Explicitly approved by the project owner, implemented, verified, committed as `aafed13`, and recorded here.
- Phase 8: Explicitly approved by the project owner, implemented, verified, committed as `0ec4069`, and recorded in section 27.

---

## 27. Phase 8 Completion Record — 2026-11-29

### Completed
- [x] Committed the verified Phase 7 work as `aafed13` (`Add Phase 7 knowledge base and FAQ APIs`) without pushing or deploying.
- [x] Implemented the approved Phase 8 frontend scope defined in `docs/development-phases.md` section 12 and `docs/frontend-design.md`.
- [x] Replaced the placeholder frontend shell with public routes for home, knowledge base, article details, FAQs, login, registration, forgot-password, reset-password, and not-found.
- [x] Implemented public navigation, mobile menu, footer, page layouts, and responsive Tailwind layouts.
- [x] Implemented light/dark themes with pre-render theme application and persisted theme preference.
- [x] Implemented shared Button, Input, Label, Card, Badge, pagination, theme toggle, safe-HTML, loading, error, and empty-state components.
- [x] Implemented knowledge listing with search, category filtering, pagination, article cards, article detail, related articles, and sanitized rich content rendering.
- [x] Implemented FAQ listing with search, category filtering, pagination, accessible accordion interaction, and sanitized rich content rendering.
- [x] Implemented login, registration, forgot-password, and reset-password forms with React Hook Form and Zod validation.
- [x] Integrated existing authentication, knowledge, and FAQ APIs through a typed API client.
- [x] Kept access tokens in memory, used credentialed refresh/logout requests with CSRF headers, and avoided token persistence in `localStorage`.
- [x] Added 14 frontend component and integration tests covering home rendering, theme switching, safe HTML sanitization, FAQ accordion state, authentication forms and session handling, knowledge listing/details, FAQ filtering/pagination, and API error/header handling.

### Implementation Decisions
- Decision: Phase 8 consumed the existing backend authentication, knowledge, and FAQ APIs; no backend endpoint was changed.
- Reason: The approved Phase 8 scope is frontend-only and the required Phase 3 and Phase 7 APIs already exist.
- Decision: Access tokens are held only in `apiClient`/`AuthProvider` memory state.
- Reason: This avoids persistent token exposure while refresh and logout use credentialed requests and CSRF headers.
- Decision: Rich HTML from articles and FAQs receives a second allowlist sanitization pass in the frontend.
- Reason: The backend already sanitizes managed content; the frontend pass is defense in depth against unexpected or legacy stored markup.
- Decision: The tag filter UI was not added because the public API has no anonymous tag-listing endpoint; the tag query remains supported by the API client.
- Reason: Calling an administrative tag endpoint from a public page would violate the approved authorization model.
- Decision: Role-specific dashboards and protected ticket workflows were not implemented.
- Reason: Those screens belong to later approved phases and were outside the Phase 8 scope.

### In Progress
- [ ] None. Approved Phase 8 deliverables are implemented and verified.
- [x] Phase 8 changes were committed as `0ec4069` after explicit project-owner authorization.
- [ ] Customer portal is in progress under approved Phase 9; agent and admin portals remain pending later phases.

### Files Created or Modified
- Modified: `apps/web/index.html`, `apps/web/.env.example`, `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/app/providers.tsx`, `apps/web/src/services/api-client.ts`, `apps/web/src/test/setup.ts`, `apps/web/src/vite-env.d.ts`.
- Created frontend infrastructure: `apps/web/src/types/api.ts`, `apps/web/src/services/api-client.test.ts`, `apps/web/src/test/fetch.ts`, `apps/web/src/test/render.tsx`, `apps/web/src/lib/sanitize-html.ts`.
- Created providers: `apps/web/src/app/theme-provider.tsx`, `apps/web/src/features/auth/auth-provider.tsx`.
- Created shared components: `apps/web/src/components/common/`, `apps/web/src/components/feedback/`, `apps/web/src/components/ui/badge.tsx`, `apps/web/src/components/ui/card.tsx`, `apps/web/src/components/ui/input.tsx`, `apps/web/src/components/ui/label.tsx`.
- Created layouts and pages: `apps/web/src/layouts/`, `apps/web/src/pages/`.
- Created feature modules: `apps/web/src/features/auth/`, `apps/web/src/features/faqs/`, `apps/web/src/features/knowledge/`.
- Updated: `progress-tracker.md` incrementally, including the Phase 7 commit-hash correction and this Phase 8 record.
- No planning document was rewritten, no production configuration was changed, and no dependency was added.

### Database and API Changes
- Database changes: None. Phase 8 used existing backend APIs and introduced no migration.
- Backend API changes: None. Frontend service wrappers consume existing `/api/v1/auth`, `/api/v1/knowledge`, and `/api/v1/faqs` endpoints.

### Tests Executed
- `npm run typecheck` from `apps/web` — succeeded.
- `npm test -- --run` from `apps/web` — 8 test files passed, 14 tests passed, 0 failed, 0 skipped.
- `npm run build` from `apps/web` — succeeded; Vite reported non-blocking Zod annotation warnings.
- `git diff --check` from the repository root — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Coverage included public home rendering, navigation, theme toggle persistence, safe HTML sanitization, FAQ accordion accessibility, login validation and successful session handling, in-memory token behavior, no role submission from login, registration mismatch validation, forgot-password confirmation, reset-link token absence, knowledge listing and search forwarding, sanitized article details, FAQ filtering and pagination, bearer/CSRF headers, credentialed requests, and API error normalization.

### Issues
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment; an in-memory `localStorage` fallback was added to the test setup.
- Issue: The Vite build emitted non-blocking Rollup warnings about comments inside Zod v4 dependency files; no source error was reported.
- Issue: Playwright E2E specs were not part of the approved Phase 8 scope; no E2E test was executed.
- Issue: Full accessibility audit and global secure-response-header/rate-limiting work remain outside the verified Phase 8 frontend scope.
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 8 scope.
- Issue: Phase 8 changes were uncommitted when originally recorded; they were later committed as `0ec4069` after authorization.

### Decisions Required
- Decision: Authorization to commit the verified Phase 8 changes, if desired.
- Decision: Explicit approval before beginning Phase 9 — customer portal.
- Reason: No push, merge, or deployment has been authorized.

### Next Steps
1. Commit the Phase 8 changes only if authorized by the project owner.
2. Obtain explicit approval before beginning Phase 9.
3. Implement only the customer portal scope if Phase 9 is approved.
4. Continue recording verified progress in this tracker after each approved task.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 7 commit-hash correction and Phase 8 status updates across project, phase, feature, testing, security, and next-step sections, plus this completion record.
- No planning document was rewritten.

### Approval Status
- Phase 7: Explicitly approved by the project owner, implemented, verified, committed as `aafed13`, and recorded in section 26.
- Phase 8: Explicitly approved by the project owner, implemented, verified, committed as `0ec4069`, and recorded here.
- Phase 9: Explicitly approved by the project owner, implemented, verified, recorded in section 28, and committed as `3b77e13`.

---

## 28. Phase 9 Completion Record — 2026-11-29

### Completed
- [x] Implemented the approved Phase 9 customer portal scope defined in `docs/development-phases.md` section 13, including customer layout, dashboard, ticket list, ticket creation, ticket detail, public replies, reopen, attachments, profile, notifications, and route protection.
- [x] Added the approved minimal backend support needed to unblock the portal: `GET /api/v1/categories`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notification_id}/read`, `PATCH /api/v1/notifications/read-all`, and `DELETE /api/v1/notifications/{notification_id}`.
- [x] Registered the new category and notification routers under the versioned API router.
- [x] Derived notification ownership from the authenticated session; foreign and missing notification IDs are concealed as `404` responses.
- [x] Built the customer-only layout with desktop and mobile navigation, theme toggle, sign-out, and links to the public knowledge base and FAQs.
- [x] Added `RequireCustomer` so unauthenticated visitors are redirected to login with a `next` parameter and non-CUSTOMER sessions are redirected away from customer routes.
- [x] Built the customer dashboard with derived ticket counts, recent tickets, and featured help articles.
- [x] Built the customer ticket list with search, status/priority/category filters, sorting, pagination, loading/error/empty states, and customer-scoped ticket cards.
- [x] Built the validated ticket creation form using backend-derived ownership, active categories, and approved priorities only.
- [x] Built the ticket detail page with request details, public conversation, attachment list/upload, public reply editor, and customer reopen for eligible resolved tickets.
- [x] Added client-side attachment validation for approved extensions, declared MIME types, non-empty content, the 2 MB size limit, and the three-file maximum while keeping backend validation authoritative.
- [x] Added authorized attachment download through a blob response with no client-supplied user ID or direct storage access.
- [x] Added a customer profile form that updates only allowlisted fields and never submits role, email, account status, or privileged fields.
- [x] Added notification listing, read/unread filtering, mark-read, mark-all-read, delete, pagination, and ticket deep links.
- [x] Kept access tokens in memory and continued using credentialed refresh/logout requests with CSRF headers.
- [x] Ensured the customer UI never requests or renders internal notes, and added frontend/E2E tests proving secret note content is absent.
- [x] Added Playwright customer workflow specs covering login redirect, ticket creation, ticket list/detail, public replies, reopen, profile updates, notifications, and cross-customer/internal-note denial.

### Implementation Decisions
- Decision: Dashboard counts are derived from filtered `GET /api/v1/tickets` calls because no dedicated dashboard API exists in the approved contract.
- Reason: This avoids inventing an undocumented endpoint while still showing accurate customer-facing counts.
- Decision: The project owner's approved minimal backend option was used for category and notification endpoints.
- Reason: The frontend could not complete the customer portal without active category lookup and user-scoped notifications; no broader notifications phase was implemented.
- Decision: Customer ticket creation and replies derive ownership and sender identity from the authenticated backend session.
- Reason: Frontend values are not a security boundary, and client-supplied ownership or role escalation must be ignored.
- Decision: Customer reopen is offered only for `RESOLVED` tickets.
- Reason: The approved lifecycle permits customer reopening only from `RESOLVED`; staff-only broader reopen behavior remains outside the customer portal.
- Decision: Ticket detail/history assignment data is not surfaced in the customer UI.
- Reason: The API detail response may contain staff-facing assignment information; customer-facing presentation must remain limited to the customer's own request and public conversation.
- Decision: Client-side attachment checks are treated as immediate UX feedback only.
- Reason: Phase 6 backend validation remains the authoritative security control for file signature, MIME mismatch, count, and authorization.
- Decision: Notification ownership and 404 concealment are enforced in the backend service/repository layer.
- Reason: Hiding another user's notification existence is a resource-level authorization requirement and cannot be left to the UI.
- Decision: Playwright uses a dedicated dev-server port and relative `/api/v1` base URL with mocked API routes.
- Reason: This keeps E2E customer workflows deterministic without requiring production credentials or live backend state.

### In Progress
- [ ] None. Approved Phase 9 deliverables are implemented, verified, and committed as `3b77e13`.
- [x] Phase 9 changes were committed as `3b77e13` (`Add Phase 9 customer portal`) after explicit project-owner authorization.

### Files Created or Modified
- Backend created: `apps/api/app/schemas/notification.py`, `apps/api/app/repositories/notifications.py`, `apps/api/app/services/notifications.py`, `apps/api/app/api/v1/endpoints/categories.py`, `apps/api/app/api/v1/endpoints/notifications.py`, `apps/api/tests/test_customer_portal_api.py`.
- Backend modified: `apps/api/app/api/v1/router.py`, `apps/api/app/repositories/tickets.py`, `apps/api/app/schemas/ticket.py`, `apps/api/app/services/tickets.py`.
- Frontend created: `apps/web/src/layouts/CustomerLayout.tsx`, `apps/web/src/routes/require-customer.tsx`, `apps/web/src/lib/format.ts`, `apps/web/src/components/ui/select.tsx`, `apps/web/src/components/ui/textarea.tsx`, `apps/web/src/pages/customer/`, `apps/web/src/features/tickets/`, `apps/web/src/features/attachments/`, `apps/web/src/features/notifications/`, `apps/web/src/features/profile/`.
- Frontend modified: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/features/auth/auth-provider.tsx`, `apps/web/src/features/auth/auth.test.tsx`, `apps/web/src/layouts/PublicLayout.tsx`, `apps/web/src/pages/LoginPage.tsx`, `apps/web/src/services/api-client.ts`, `apps/web/src/test/fetch.ts`, `apps/web/src/types/api.ts`.
- E2E created: `tests/e2e/customer/customer.spec.ts`.
- E2E modified: `tests/e2e/playwright.config.ts`.
- Documentation modified incrementally: `progress-tracker.md`.
- No planning document was rewritten. No new dependency was added. Playwright browsers were already installed locally.

### Database and API Changes
- Database changes: None. Phase 9 reused the existing ticket-category and notification tables; no Alembic migration was required.
- API additions: authenticated active-category listing and authenticated, user-scoped notification list/read/read-all/delete endpoints.
- API behavior preserved: existing ticket, attachment, user, knowledge, FAQ, and authentication contracts were not changed.
- Frontend service wrappers consume the existing ticket/message/reopen/attachment/profile APIs plus the approved minimal category/notification endpoints.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 80 passed, 0 failed, 0 skipped, 1 warning in 70.24s on the final verification run.
- `npm run typecheck` from `apps/web` — succeeded.
- `npm test -- --run` from `apps/web` — 12 test files passed, 28 tests passed, 0 failed, 0 skipped.
- `npx playwright test` from `tests/e2e` — 5 passed in 9.7s.
- `npm run build` from `apps/web` — succeeded; Vite reported non-blocking Zod annotation warnings.
- `git diff --check` from the repository root — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Backend coverage included active-category filtering and authentication, notification owner isolation, concealed 404 responses, exact response fields, read/read-all/delete behavior, filters, pagination bounds, validation errors, anonymous denial, and route registration.
- Frontend coverage included customer route guards, dashboard rendering, ticket list filters/pagination, ticket form validation and ownership-field absence, public message posting, reopen action, internal-note absence, attachment rejection and FormData upload, binary download authorization, notification filters/actions, profile allowlisted fields, and API error/header handling.
- E2E coverage included customer login redirect, ticket creation/detail navigation, ticket listing, public replies, resolved-ticket reopen, profile update, notification management, and cross-customer/internal-note denial.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 9 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: The Vite build emitted non-blocking Rollup warnings about comments inside Zod v4 dependency files; no source error was reported.
- Issue: `git diff --check` reported only existing LF-to-CRLF working-copy warnings and no whitespace errors.
- Issue: No configured API lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 9.
- Issue: Playwright customer workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: Full accessibility audit, agent/admin portals, global secure-response headers, rate limiting, and deployment remain outside the verified Phase 9 scope.
- Issue: Phase 9 changes were verified but uncommitted when originally recorded; they were subsequently committed as `3b77e13` after authorization.

### Decisions Required
- Decision: Authorization to commit the verified Phase 9 changes — completed as `3b77e13`.
- Decision: Explicit approval before beginning the next development phase — completed; authoritative Phase 10 was approved.
- Reason: No push, merge, or deployment has been authorized.

### Next Steps
1. Commit the Phase 9 changes only if authorized by the project owner — completed as `3b77e13`.
2. Obtain explicit approval before beginning the next development phase — completed for authoritative Phase 10.
3. Continue recording verified progress in this tracker after each approved task.
4. Reconcile the KB-008 phase labels only when explicitly approved.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 9 status updates across project, phase, feature, testing, security, database, known-issue, and next-step sections, plus this completion record.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 9: Explicitly approved by the project owner on 2026-11-29, implemented, verified, recorded here, and committed as `3b77e13`.
- Next phase: Authoritative Phase 10 was explicitly approved, implemented, verified, and recorded in section 29.

---

## 29. Phase 10 Completion Record — 2026-11-29

### Completed
- [x] Committed the verified Phase 9 customer portal as `3b77e13` (`Add Phase 9 customer portal`) without pushing, merging, or deploying.
- [x] Implemented the authoritative Phase 10 agent portal scope defined in `docs/development-phases.md` section 14 and followed the agent UI requirements in `docs/frontend-design.md` section 9.
- [x] Added an agent-only layout with desktop/mobile navigation, theme toggle, sign-out, public knowledge/FAQ links, and a `RequireAgent` route guard.
- [x] Added agent sign-in redirection to `/agent/dashboard` while preserving the approved customer redirect.
- [x] Built the agent dashboard with assigned, unassigned, open, in-progress, waiting-for-customer, and resolved counts derived from authorized ticket results, plus recent activity.
- [x] Built the ticket queue with search, status/priority/category/assignment filters, sorting, pagination, and clear status/priority indicators.
- [x] Built the ticket workspace with the ticket summary, permitted customer information, public conversation, history, attachment viewing/download, and a separate internal-note panel.
- [x] Implemented a validated public reply editor that posts only to the public-message endpoint.
- [x] Implemented a validated internal-note editor that posts only to the separate internal-note endpoint and labels notes as `Internal note — visible only to the support team`.
- [x] Implemented ticket acceptance, self-assignment, reassignment with confirmation, unassignment with confirmation, current assignment display, and assignment history.
- [x] Implemented status changes constrained to approved lifecycle transitions and priority changes constrained to approved priorities.
- [x] Implemented agent notifications with filtering, mark-read, mark-all-read, delete, pagination, and links to authorized tickets.
- [x] Added Vitest/RTL coverage for the dashboard queue counts, internal-note separation and POST behavior, lifecycle status/priority requests, assignment acceptance/confirmation, route guards, login redirect, and API wrappers.
- [x] Added Playwright coverage for the agent login redirect, filtered queue navigation, ticket acceptance, public reply, internal note, status change, priority change, and non-agent portal denial.
- [x] Confirmed customer portal tests still pass after the additive shared frontend changes.

### Implementation Decisions
- Decision: No backend schema, migration, endpoint, or contract changes were made in Phase 10.
- Reason: The approved ticket, message, note, attachment, assignment, history, and notification APIs already provide the required operations and enforce backend authorization.
- Decision: Dashboard metrics are derived from authorized `GET /api/v1/tickets` results because no dedicated agent dashboard API exists in the approved contract.
- Reason: This avoids inventing an undocumented endpoint while reflecting backend queue visibility.
- Decision: Status options are constrained in the UI to the approved lifecycle transitions from the current status.
- Reason: The UI should not invite invalid transitions; the backend remains the authoritative lifecycle validator.
- Decision: Reassignment and unassignment require explicit confirmation.
- Reason: These actions can remove the acting agent's access and are potentially disruptive.
- Decision: Assignment candidates are the acting agent plus assignees already present in authorized assignment history.
- Reason: `GET /api/v1/users` is administrator-only, and inventing a new agent-directory endpoint would exceed the approved scope; the backend still validates every assignment target.
- Decision: Internal notes remain on their own endpoint and within a visually distinct support-team-only panel.
- Reason: Public messages and private notes must never be merged into an ambiguous response structure.
- Decision: Access tokens remain in memory and refresh/logout continue to use credentialed requests with CSRF headers.
- Reason: Existing Phase 8/9 security behavior must remain unchanged.

### In Progress
- [ ] None. Approved Phase 10 deliverables are implemented, verified, and committed as `b6ed83b`.
- [x] Phase 10 changes were committed as `b6ed83b` (`Add Phase 10 agent portal`) after explicit project-owner authorization.

### Files Created or Modified
- Frontend created: `apps/web/src/features/agent/agent-attachment-list.tsx`, `agent-controls.test.tsx`, `agent-conversation.tsx`, `agent-dashboard.test.tsx`, `agent-public-reply-editor.tsx`, `agent-ticket-card.tsx`, `agent-workspace.test.tsx`, `assignment-controls.test.tsx`, `assignment-controls.tsx`, `internal-notes-panel.tsx`, `lifecycle.ts`, `schemas.ts`, and `ticket-controls.tsx` under `apps/web/src/features/agent/`.
- Frontend created: `apps/web/src/layouts/AgentLayout.tsx`, `apps/web/src/routes/require-agent.tsx`, and the four pages under `apps/web/src/pages/agent/`.
- Frontend modified: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/features/auth/auth.test.tsx`, `apps/web/src/features/tickets/api.ts`, `apps/web/src/pages/LoginPage.tsx`, `apps/web/src/test/fetch.ts`, and `apps/web/src/types/api.ts`.
- E2E created: `tests/e2e/agent/agent.spec.ts`.
- Documentation modified incrementally: `progress-tracker.md`.
- No planning document was rewritten, no dependency was added, and no migration was created.

### Database and API Changes
- Database changes: None. Phase 10 reused existing ticket, assignment, message, internal-note, attachment, user, category, and notification tables.
- API changes: None. New frontend wrappers call the existing ticket queue/detail, status, priority, message, internal-note, assignment, history, attachment, category, and notification endpoints.
- Existing customer, backend, knowledge, FAQ, authentication, and administrator behavior was preserved.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 80 passed, 0 failed, 0 skipped, 1 warning in 63.64s on the Phase 10 verification run.
- `npm run typecheck` from `apps/web` — succeeded after fixing the Phase 10 test typings.
- `npm test -- --run` from `apps/web` — 36 passed across 16 test files, 0 failed, 0 skipped.
- `npm test -- --run --reporter=dot` from `apps/web` — final summarized rerun: 36 passed across 16 test files, 0 failed, 0 skipped.
- `npx playwright test` from `tests/e2e` — 7 passed (2 agent and 5 customer tests) in 9.9s.
- `npm run build` from `apps/web` — succeeded; Vite reported non-blocking Zod annotation warnings.
- `git diff --check` from the repository root — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Backend coverage was unchanged in Phase 10 and continued to verify ticket queue authorization, ownership, lifecycle transitions, assignments, internal-note separation, attachment access, and notifications.
- Frontend coverage included agent guard behavior, agent dashboard derivation, internal-note endpoint separation and labeling, allowed status/priority requests, ticket acceptance, reassignment confirmation, and login redirection.
- E2E coverage included a complete mocked agent workflow and rejection of non-agent access to the agent portal.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed the authoritative `docs/development-phases.md` Phase 10 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: The Vite build emitted non-blocking Rollup warnings about comments inside Zod v4 dependency files; no source error was reported.
- Issue: `git diff --check` reported only existing LF-to-CRLF working-copy warnings and no whitespace errors.
- Issue: No configured API lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 10.
- Issue: No agent-accessible user-directory endpoint exists in the approved API contract, so assignment targets are limited to the acting agent and prior assignees until a separately approved endpoint is added.
- Issue: Playwright agent workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: Full accessibility audit, admin portal, global secure-response headers, rate limiting, and deployment remain outside the verified Phase 10 scope.
- Issue: Phase 10 changes were verified but uncommitted when originally recorded; they were subsequently committed as `b6ed83b` after authorization.

### Decisions Required
- Decision: Authorization to commit the verified Phase 10 changes — completed as `b6ed83b`.
- Decision: Explicit approval before beginning authoritative Phase 11 — Admin Portal — completed on 2026-11-29.
- Reason: No push, merge, or deployment has been authorized.

### Next Steps
1. Commit the Phase 10 changes only if authorized by the project owner — completed as `b6ed83b`.
2. Obtain explicit approval before beginning authoritative Phase 11 — Admin Portal — completed.
3. Continue recording verified progress in this tracker after each approved task.
4. Reconcile the KB-008 phase labels only when explicitly approved.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 9 commit correction and Phase 10 status updates across project, phase, feature, testing, security, database, known-issue, next-step, and approval sections, plus this completion record.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 10: Explicitly approved by the project owner on 2026-11-29, implemented, verified, recorded here, and committed as `b6ed83b`.
- Phase 11: Explicitly approved by the project owner on 2026-11-29; implementation and verification completed and recorded in sections 31–32.

---

## 30. Phase 11 Implementation Plan — 2026-11-29

### Feature Scope
- Implement the authoritative Phase 11 Admin Portal scope in `docs/development-phases.md` section 15 and the admin UI requirements in `docs/frontend-design.md` sections 10 and 26.
- Add an ADMIN-only layout, route guard, dashboard, user/role management, ticket administration, ticket-category management, knowledge/article/category/tag management, FAQ management, audit-log viewer, and any analytics/settings screens supported by existing backend APIs.
- Preserve all existing public, customer, agent, backend, security, and authorization behavior.

### Planned Files
- Add admin routes and guard following the existing customer and agent patterns.
- Add an `AdminLayout`, admin pages, and feature modules under the existing frontend structure.
- Extend shared API types and narrowly scoped API wrappers only where required by admin screens.
- Add frontend component tests and an admin Playwright workflow, following existing mocking conventions.

### Database and API Changes
- Do not add a database migration; reuse existing tables.
- The project owner explicitly approved adding documented backend APIs needed unblock the admin portal. Implement only endpoints already defined in `docs/api-contracts.md`: administrative dashboard/statistics/summaries, reporting, audit-log reads, and ticket-category management.
- Do not change approved API contracts otherwise. Consume existing admin/user/ticket/content endpoints and surface backend errors safely.
- Do not introduce a public administrator-registration route or client-side permission escalation.
- No documented settings or role/permission-list API exists, so the settings screen must expose no invented controls and the roles screen must direct role changes through the documented user-role endpoint. No undocumented admin article/FAQ listing endpoint will be added; the UI must state that the current public list exposes only published content.

### Frontend Changes
- Add `/admin/dashboard`, `/admin/users`, `/admin/roles`, `/admin/tickets`, `/admin/categories`, `/admin/knowledge`, `/admin/faqs`, `/admin/audit-logs`, and `/admin/settings` routes as required by the approved design.
- Use role-aware navigation and confirmation dialogs for role changes, deactivation, deletion, and other sensitive actions.
- Show loading, empty, error, and success states; keep audit records read-only.
- Keep access tokens in memory and preserve credentialed refresh/logout with CSRF headers.

### Security Considerations
- Backend RBAC remains authoritative; frontend guards and hidden controls are not security boundaries.
- User and audit data must be requested only through authorized administrator endpoints.
- Role selectors must exist only in the administrator-managed account workflow; public registration remains CUSTOMER-only.
- Last-active-administrator rejections must be displayed without falsely updating account state.
- Account-management operations must invalidate or refresh affected frontend data and react to revoked sessions.

### Testing Strategy
- Run the full backend suite to check for regressions.
- Run frontend typecheck, Vitest/RTL, and production build.
- Run all Playwright suites, including new admin workflows and non-admin denial checks.
- Record exact commands and actual pass/fail/skip results in this tracker before reporting completion.

### Risks or Blockers
- Some Phase 11 screens may lack dedicated backend analytics, settings, roles, or category endpoints. If an approved endpoint is missing, implement only what the existing API supports and report the gap rather than inventing an undocumented endpoint.
- KB-008 phase-label alignment remains open and non-blocking; authoritative `docs/development-phases.md` labels govern this implementation.
- No push, merge, or deployment is authorized.

---

## 31. Phase 11 Verification Snapshot — 2026-11-29

> Historical snapshot: this record is superseded by section 32, which contains the final clean full-suite results and completion status. The snapshot is retained for verification history.

### Completed
- [x] Verified the ADMIN-only route guard, admin layout, `/admin/*` routes, admin sign-in redirect, and unauthenticated/non-admin denial behavior.
- [x] Verified the admin dashboard, user-management, and roles screens with frontend component tests.
- [x] Verified the documented backend additions: administrative dashboard/statistics/summaries, ticket/category/agent reporting, read-only audit-log list/detail with filtering and pagination, and ticket-category create/read/update/deactivate operations.
- [x] Confirmed backend RBAC denials for customer and agent sessions, admin success paths, report/audit permission checks, and category deactivation preserving references.
- [x] Confirmed no database migration was required because Phase 11 reused existing user, ticket, assignment, audit, content, and category tables.
- [x] Confirmed the current full Playwright suite still passes after adding admin sign-in and non-admin denial workflows.
- [x] Confirmed no whitespace errors with `git diff --check`.

### In Progress at Snapshot Time — Subsequently Completed in Section 32
- [x] Admin ticket administration screen and workspace.
- [x] Admin ticket-category management screen.
- [x] Admin knowledge/category/tag management screen.
- [x] Admin FAQ/category management screen.
- [x] Admin audit-log viewer screen.
- [x] Admin settings screen that exposes no invented controls or secrets.
- [x] Final full-suite rerun after all operational screens and their component tests are complete.
- [x] Phase 11 remains uncommitted; commit requires explicit project-owner authorization.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — initial run was invalid because another test process reset the same local test schema concurrently: 1 failed, 72 passed, 7 errors in 171.34s with `duplicate key value violates unique constraint "pg_type_typname_nsp_index"` and `relation "roles" does not exist`.
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — clean serial rerun: 87 passed, 0 failed, 0 skipped, 1 warning in 150.86s.
- `npm run typecheck` from `apps/web` — succeeded.
- `npm test -- --run` from `apps/web` — 16 test files passed, 39 tests passed, 0 failed, 0 skipped.
- `npm run build` from `apps/web` — succeeded; Vite reported non-blocking Zod annotation warnings from dependency files.
- `npx playwright test` from `tests/e2e` — 9 passed, 0 failed, 0 skipped (5 customer, 2 agent, 2 admin).
- `git diff --check` from the repository root — no whitespace errors; Git reported only existing LF-to-CRLF working-copy warnings.
- Backend coverage included admin dashboard/statistics/summary and report response keys, customer/agent denial for admin/report/audit/category-management endpoints, audit-log filters/pagination/detail, safe audit details, category create/update/deactivate behavior, category reference preservation, and unaffected last-active-administrator protection.
- Frontend coverage included admin guard redirection, admin login redirect, dashboard counts/statistics/workload rendering, user search/filter/pagination, creation for all three roles from the same form, role-change confirmation, lifecycle confirmations, backend-error display, and last-active-admin error presentation.
- E2E coverage included admin sign-in redirect to `/admin/dashboard`, admin navigation visibility, and non-admin denial of `/admin/users`.

### Issues
- Issue: The first backend verification run raced with another process that reset `knowbase_test` simultaneously, producing DDL uniqueness errors and cascading missing-table errors. A clean serial rerun passed all 87 tests; no application defect was identified.
- Issue: At the time of this snapshot, admin ticket, category, knowledge, FAQ, audit-log, and settings screens were still being implemented, so the 39-test frontend run and 9-test E2E run were partial Phase 11 evidence. Resolved by the final clean run recorded in section 32.
- Issue: KB-008 phase-label alignment remains open; implementation follows authoritative `docs/development-phases.md` Phase 11 scope.
- Issue: Pytest reports one non-blocking upstream Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: The Vite build emitted non-blocking Rollup warnings about comments inside Zod v4 dependency files; no source error was reported.
- Issue: No configured API lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 11.
- Issue: No settings or role/permission-list API exists in the approved contract; the settings screen must expose no invented controls, and the roles screen must not invent permission mappings.
- Issue: No documented administrator list endpoint exists for drafts or unpublished KB/FAQ content; the admin UI must state that the current list exposes only published content rather than inventing an undocumented API.
- Issue: Playwright workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: No push, merge, or deployment has been authorized or performed.

### Decisions Required
- Decision: Authorization to commit the fully verified Phase 11 changes after the remaining screens and final rerun are complete — screens and final rerun completed in section 32; commit completed as `51a1719`.
- Reason: Phase 11 implementation is now fully verified; no push, merge, or deployment has been authorized.

### Next Steps
1. Finish the remaining admin operational screens and their component tests — completed in section 32.
2. Rerun backend, frontend typecheck/Vitest/build, all Playwright suites, and `git diff --check` against the final working tree — completed in section 32.
3. Append a Phase 11 completion record containing final actual results — completed in section 32.
4. Commit only if explicitly authorized by the project owner; do not push, merge, or deploy.

### Documentation Updated
- File: `progress-tracker.md`
- Changes: Incremental Phase 11 verification status updates across project, phase, feature, testing, security, database, next-step, and approval sections, plus this verification snapshot.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 11: Explicitly approved by the project owner on 2026-11-29; implementation and verification at snapshot time were in progress and are now completed in section 32.
- Commit: Explicitly authorized by the project owner on 2026-11-29 and completed as `51a1719`; no push, merge, or deployment was performed.

---

## 32. Phase 11 Completion Record — 2026-11-29

### Completed
- [x] Implemented the full authorized Phase 11 admin portal: ADMIN-only guard and layout, dashboard, user management, role overview, ticket administration, category management, knowledge management, FAQ management, read-only audit-log viewer, and settings boundary.
- [x] Implemented the documented additive backend APIs: admin dashboard/statistics/user and ticket summaries, ticket/category/agent reports, read-only audit-log list and detail, and ticket-category create/read/update/deactivate.
- [x] Enforced backend authorization with `ADMIN`, `report.view`, and `audit.view` checks; customer and agent denial paths were tested.
- [x] Kept public messages and internal notes separate in the admin ticket workspace and verified that secret note content is not exposed through customer-facing paths.
- [x] Preserved existing public, customer, agent, backend, and security behavior.
- [x] Added no database migration, no dependency, and no undocumented settings, role/permission-list, or draft/unpublished-content API.
- [x] Ran the final clean full suite after all implementation agents completed; all commands passed.
- [x] Updated this tracker incrementally; no planning document was rewritten.

### Files Created
- Backend endpoints: `apps/api/app/api/v1/endpoints/admin.py`, `apps/api/app/api/v1/endpoints/audit_logs.py`, `apps/api/app/api/v1/endpoints/reports.py`.
- Backend schemas: `apps/api/app/schemas/admin.py`, `apps/api/app/schemas/audit.py`, `apps/api/app/schemas/category.py`.
- Backend services: `apps/api/app/services/admin.py`, `apps/api/app/services/audit.py`, `apps/api/app/services/categories.py`.
- Backend tests: `apps/api/tests/test_admin_api.py`.
- Frontend administration: `apps/web/src/features/admin/`, `apps/web/src/layouts/AdminLayout.tsx`, `apps/web/src/routes/require-admin.tsx`, `apps/web/src/components/ui/confirm-dialog.tsx`.
- Frontend admin pages and co-located components/tests: `apps/web/src/pages/admin/`.
- Admin E2E coverage: `tests/e2e/admin/admin.spec.ts`.

### Files Modified
- Backend: `apps/api/app/api/v1/endpoints/categories.py`, `apps/api/app/api/v1/router.py`.
- Frontend shared wiring/types/tests: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/features/auth/auth.test.tsx`, `apps/web/src/pages/LoginPage.tsx`, `apps/web/src/test/fetch.ts`, `apps/web/src/types/api.ts`.
- Progress record: `progress-tracker.md`.

### Database Changes
- None. Phase 11 reused existing user, role, ticket, assignment, audit, article, FAQ, and category tables.
- No Alembic migration was added or executed.
- Category deletion deactivates the existing record instead of deleting it, preserving ticket references.
- The approved category schema has no persisted slug column; responses use a safe derived slug without a schema change.

### API Changes
- Added `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/statistics`, `GET /api/v1/admin/users/summary`, and `GET /api/v1/admin/tickets/summary`.
- Added `GET /api/v1/reports/tickets`, `GET /api/v1/reports/agents`, and `GET /api/v1/reports/categories`.
- Added `GET /api/v1/audit-logs` and `GET /api/v1/audit-logs/{audit_id}`.
- Added `POST /api/v1/categories`, `GET /api/v1/categories/{category_id}`, `PATCH /api/v1/categories/{category_id}`, and `DELETE /api/v1/categories/{category_id}` while preserving existing `GET /api/v1/categories` behavior.
- No undocumented settings, role/permission-list, or administrator draft/unpublished-content endpoints were added.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — 87 passed, 0 failed, 0 skipped, 1 non-blocking upstream deprecation warning in 84.71s.
- `npm run typecheck` from `apps/web` — passed.
- `npm test -- --run` from `apps/web` — 25 test files passed, 56 tests passed, 0 failed, 0 skipped in 43.08s.
- `npm run build` from `apps/web` — passed; 1826 modules transformed; non-blocking Zod/Rollup annotation and chunk-size warnings only.
- `npx playwright test` from `tests/e2e` — 9 passed, 0 failed, 0 skipped in 16.0s (5 customer, 2 agent, 2 admin).
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.
- Final backend coverage included admin summary/report response keys, customer/agent denial of admin and report endpoints, audit permission denial, audit filters/pagination/detail, safe audit details, category create/update/deactivate, category reference preservation, and last-active-administrator protection.
- Final frontend coverage included all admin routes, dashboard counts and workload, user search/filter/pagination and creation for all three roles, role-change and lifecycle confirmations, backend error display, ticket filters and internal-note separation, category deactivation confirmation, knowledge/FAQ management, audit-log filters and secret exclusion, settings boundary, and login/guard redirects.

### Issues
- Earlier intermediate verification runs failed because multiple test processes were running concurrently: the backend test database was reset while another suite used it, and several Vitest tests exceeded the default 5-second timeout under parallel load. An initial TypeScript error from calling `includes` on a `RequestInfo | URL` value was also corrected. All issues were resolved before the final clean run above.
- Issue: KB-008 phase-label alignment remains open; implementation follows authoritative `docs/development-phases.md` Phase 11 scope.
- Issue: Pytest reports one non-blocking Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: The Vite build emitted non-blocking Zod/Rollup annotation and chunk-size warnings; no source error was reported.
- Issue: No configured backend lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 11.
- Issue: No settings, role/permission-list, or documented administrator draft/unpublished-content API exists; the portal reports those boundaries instead of inventing behavior.
- Issue: Playwright workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: Accessibility, performance, and production smoke tests remain outside the completed Phase 11 scope.
- Issue: Phase 11 changes were committed as `51a1719` after explicit project-owner authorization. No push, merge, or deployment has been authorized or performed.

### Decisions Required
- Decision: Authorization to commit the fully verified Phase 11 changes — granted by the project owner on 2026-11-29 and completed as `51a1719`.
- Reason: Implementation and verification were complete; no push, merge, or deployment is authorized.

### Next Steps
1. Phase 11 commit completed as `51a1719`; no push, merge, or deployment was performed.
2. Reconcile KB-008 phase labels only when explicitly approved.
3. Proceed with explicitly approved Phase 12 work while preserving committed Phase 8–11 behavior.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Incremental Phase 11 status updates across project, phase, feature, testing, security, database, next-step, approval, and completion-record sections.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 11: Explicitly approved by the project owner on 2026-11-29; implementation and verification completed and recorded here.
- Commit: Explicitly authorized by the project owner on 2026-11-29 and completed as `51a1719`; no push, merge, or deployment was performed.

---

## 33. Phase 12 Implementation Plan — 2026-11-29

### Feature Scope
- Implement the authoritative Phase 12 notifications and final-integration scope in `docs/development-phases.md` section 16, using the notification requirements in `docs/PRD.md`, `docs/database-design.md`, `docs/api-contracts.md`, `docs/security-design.md`, `docs/frontend-design.md`, and `docs/testing-strategy.md`.
- Generate in-app notifications as internal side effects of existing ticket, assignment, and administrator account workflows.
- Extend the existing customer and agent notification UI with a documented unread notification bell and keep notification caches fresh after related mutations.
- Preserve all existing public, customer, agent, admin, backend, API, database, and security behavior. No email delivery, WebSocket delivery, new public notification-create endpoint, or unapproved storage service is included.

### Planned Files
- Backend: `apps/api/app/models/enums.py`, `apps/api/app/repositories/notifications.py`, `apps/api/app/services/notifications.py`, `apps/api/app/services/tickets.py`, `apps/api/app/services/users.py`, and a dedicated cross-feature test file.
- Frontend: notification query-key helper, notification bell component, customer/agent layouts, customer/agent notification pages, ticket and admin mutation components, and co-located tests.
- E2E: `tests/e2e/customer/customer.spec.ts` and `tests/e2e/agent/agent.spec.ts`.
- Progress record: `progress-tracker.md` updated incrementally with the plan, verification results, and completion record.

### Database and API Changes
- Reuse the existing `notifications` table; no Alembic migration was required.
- Reuse the documented list/read/read-all/delete notification endpoints; no new public endpoint was added.
- Keep notification creation inside the same database transaction as the triggering ticket or account event, with commit/rollback still controlled by the existing service.
- Preserve all documented API paths, methods, request schemas, response schemas, pagination behavior, and owner filtering.

### Frontend Changes
- Add `NotificationBell` with an accessible link label and unread badge, deriving the count from the documented `GET /api/v1/notifications?is_read=false` list response because no unread-count endpoint exists in the approved contract.
- Mount the bell in the customer and agent layouts, linking to the already-approved role-specific notification routes. Do not add an admin bell because no admin notification route is defined in the approved frontend design.
- Introduce a single notification query-key root so notification-page mutations, unread-count queries, and cross-feature ticket/account mutations all invalidate the same cache family.
- Do not add a toast dependency; retain the existing inline feedback and shared loading/error/empty-state patterns.

### Security Considerations
- Notification recipients are derived from the triggering domain record or authenticated workflow, never from client input.
- Active-agent notifications exclude inactive and soft-deleted agents.
- Internal-note content is never included in notification titles or messages, and customer notifications are tested for absence of such content.
- Existing backend RBAC, ticket ownership, assignment rules, last-active-administrator protection, audit logging, and session revocation remain authoritative and unchanged.
- Foreign notification IDs remain concealed by the existing owner-scoped `404` behavior.

### Testing Strategy
- Add backend cross-feature integration tests for new-ticket agent notices, assignment notices, public replies, status changes, administrative account events, owner isolation, and internal-note confidentiality.
- Add frontend unit tests for the unread bell, query-key invalidation, and agent notification behavior.
- Extend mocked Playwright coverage for customer and agent notification bell visibility.
- Run the full backend suite, frontend typecheck/Vitest/build, all Playwright suites, and `git diff --check`; record exact commands and actual results before reporting completion.

### Risks or Blockers
- No separate Phase 12 feature implementation Markdown was supplied; implementation followed the approved core planning documents and the project owner's explicit Phase 12 approval.
- No documented unread-count endpoint exists, so the bell derives its count from the approved paginated list API without changing the contract.
- Adding a bell to protected layouts introduces authenticated notification-list requests in mocked UI tests; all suites were rerun after the change.
- KB-008 phase-label alignment remains open and non-blocking; authoritative `docs/development-phases.md` labels govern this implementation.
- Phase 12 was committed as `a205ae7` after explicit project-owner authorization; no push, merge, or deployment was authorized.

---

## 34. Phase 12 Completion Record — 2026-11-29

### Completed
- [x] Implemented the approved Phase 12 in-app notification creation and integration scope without email, WebSocket, new public create endpoint, migration, dependency, or storage-service changes.
- [x] Added internal notification helpers for new tickets, staff public replies, staff-driven status changes and reopens, assignment/acceptance, and approved administrative account events.
- [x] Added an internal `NotificationType` enum and notification insert/active-agent lookup repository helpers while preserving the existing notification API contract.
- [x] Created each notification in the triggering service's transaction so notification state cannot diverge from the committed domain event.
- [x] Notified eligible active, non-deleted agents when a customer creates a ticket and notified the assigned staff member on assignment/acceptance.
- [x] Notified the ticket customer on staff public replies and staff-driven status changes/reopens; customer-initiated reopen does not generate a redundant self-notification.
- [x] Notified affected users about administrator-managed account creation, activation, deactivation, role change, soft deletion, and restoration without changing last-active-administrator protection or audit behavior.
- [x] Kept internal notes entirely out of generated notifications and added backend proof that secret internal-note content never appears in customer notifications.
- [x] Added the documented `NotificationBell` to customer and agent layouts with an accessible unread label and badge.
- [x] Added a shared notification query-key root and cross-feature invalidation after ticket creation, public replies, reopen/status/assignment actions, admin ticket controls, and account-management mutations.
- [x] Preserved existing list/read/read-all/delete notification behavior, role routes, ticket workflows, admin workflows, and backend authorization.
- [x] Updated this tracker incrementally and recorded final full-suite verification results.
- [x] Committed the fully verified Phase 12 changes as `a205ae7` (`Add Phase 12 notifications and final integration`) after explicit project-owner authorization, without pushing or deploying.

### Files Created
- Backend test: `apps/api/tests/test_notification_integration_api.py`.
- Frontend feature files: `apps/web/src/features/notifications/query-keys.ts`, `apps/web/src/features/notifications/query-keys.test.ts`, `apps/web/src/features/notifications/notification-bell.tsx`, and `apps/web/src/features/notifications/notification-bell.test.tsx`.
- Frontend page test: `apps/web/src/pages/agent/agent-notifications.test.tsx`.

### Files Modified
- Backend: `apps/api/app/models/enums.py`, `apps/api/app/repositories/notifications.py`, `apps/api/app/services/notifications.py`, `apps/api/app/services/tickets.py`, and `apps/api/app/services/users.py`.
- Frontend layouts: `apps/web/src/layouts/CustomerLayout.tsx` and `apps/web/src/layouts/AgentLayout.tsx`.
- Frontend notification pages: `apps/web/src/pages/customer/NotificationsPage.tsx` and `apps/web/src/pages/agent/AgentNotificationsPage.tsx`.
- Frontend cross-feature invalidation: `apps/web/src/features/tickets/public-reply-editor.tsx`, `apps/web/src/features/agent/agent-public-reply-editor.tsx`, `apps/web/src/features/agent/assignment-controls.tsx`, `apps/web/src/features/agent/ticket-controls.tsx`, `apps/web/src/pages/customer/TicketCreatePage.tsx`, `apps/web/src/pages/customer/TicketDetailPage.tsx`, `apps/web/src/pages/admin/admin-ticket-controls.tsx`, and `apps/web/src/pages/admin/AdminUsersPage.tsx`.
- E2E: `tests/e2e/customer/customer.spec.ts` and `tests/e2e/agent/agent.spec.ts`.
- Progress record: `progress-tracker.md`.

### Database Changes
- None. Phase 12 reused the existing `notifications`, `users`, `roles`, `tickets`, and audit tables.
- No Alembic migration was added or executed.
- Notification rows are created with server-derived recipients, approved event labels, safe titles/messages, optional related ticket IDs, and server-generated timestamps.

### API Changes
- No new public endpoint, no changed path/method, and no changed request or response schema.
- Notification creation remains an internal service side effect; clients continue to use `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notification_id}/read`, `PATCH /api/v1/notifications/read-all`, and `DELETE /api/v1/notifications/{notification_id}`.
- Existing public, customer, agent, admin, ticket, attachment, knowledge, FAQ, and authentication behavior was preserved.

### Security Outcomes
- Notification ownership remains tied to the authenticated user and the triggering domain record; foreign IDs continue to return resource-not-found responses.
- Active-agent fan-out excludes inactive and soft-deleted users.
- Internal-note content is not present in notification payloads; backend tests assert absence from customer notifications.
- No client-supplied recipient, role, ticket owner, or notification identifier is trusted for creation.
- Existing backend RBAC, ticket ownership, assignment checks, lifecycle validation, audit logging, last-active-administrator protection, and session revocation were not weakened.

### Tests Executed
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests/test_notification_integration_api.py -q` during implementation — 3 passed, 0 failed, 0 skipped, 1 non-blocking deprecation warning.
- `& ./apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests` from the repository root — final clean run: 90 passed, 0 failed, 0 skipped, 1 non-blocking Starlette/AnyIO deprecation warning in 133.13s.
- `npm run typecheck` from `apps/web` — passed.
- `npm test -- --run --reporter=dot` from `apps/web` — 28 test files passed, 61 tests passed, 0 failed, 0 skipped in 69.38s.
- `npm run build` from `apps/web` — passed; 1828 modules transformed; non-blocking Zod/Rollup annotation and chunk-size warnings only.
- `npx playwright test` from `tests/e2e` — 10 passed, 0 failed, 0 skipped in 43.0s (5 customer, 3 agent, 2 admin).
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.
- Backend coverage included agent fan-out on ticket creation, assignment recipient isolation, staff public-reply notices, customer status-change notices, customer-initiated reopen suppression, administrative account event notices, owner-scoped foreign-notification denial, and absence of internal-note text from customer notifications.
- Frontend coverage included derived unread count without a new endpoint, accessible bell link/navigation, zero-unread badge suppression, agent notification listing/deep links, mark-read refresh, and notification query-root invalidation.
- E2E coverage included customer bell visibility during notification management and a new agent bell/notification-inbox workflow.

### Issues
- Issue: KB-008 phase-label alignment remains open; implementation followed authoritative `docs/development-phases.md` Phase 12 scope.
- Issue: No separate Phase 12 feature implementation Markdown was supplied; the approved core planning documents and explicit owner approval defined the scope.
- Issue: No documented unread-count endpoint exists; the bell derives its count from the approved notification list response with `page_size=1` rather than changing the API contract.
- Issue: No toast dependency was added because adding one would require explicit approval; existing inline feedback patterns were retained.
- Issue: No admin notification bell/route was added because the approved frontend design defines only customer and agent notification screens.
- Issue: Pytest reports one non-blocking Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: The Vite build emitted non-blocking Zod/Rollup annotation and chunk-size warnings; no source error was reported.
- Issue: No configured backend lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 12.
- Issue: Playwright workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: Accessibility, performance, production smoke tests, and deployment remain outside the completed Phase 12 scope.
- Issue: Phase 12 changes were verified and committed as `a205ae7` after explicit project-owner authorization. No push, merge, or deployment has been authorized or performed.

### Decisions Required
- Decision: Authorization to commit the fully verified Phase 12 changes, if desired.
- Reason: Implementation and verification are complete; no push, merge, or deployment is authorized.

### Next Steps
1. Commit the Phase 12 changes only if explicitly authorized by the project owner.
2. Reconcile KB-008 phase labels only when explicitly approved.
3. Proceed with a later phase only after explicit project-owner approval.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Incremental Phase 12 status updates across project, phase, feature, testing, security, database, next-step, approval, implementation-plan, and completion-record sections; corrected stale Phase 11 uncommitted entries after commit `51a1719` and recorded the Phase 12 commit as `a205ae7`.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Phase 12: Explicitly approved by the project owner on 2026-11-29; implementation and verification completed and recorded here.
- Commit: Explicitly authorized by the project owner on 2026-11-29 and completed as `a205ae7`; no push, merge, or deployment was performed.

---

## 35. Configuration and Password Visibility Fixes — 2026-11-29

### Feature Scope
- Fix the reported backend CORS configuration source problem that produced an invalid CORS value during account creation.
- Remove code-level defaults for backend and frontend configuration so values come only from environment files.
- Add an accessible show/hide password icon button to every password field: login, registration, reset password, and administrator account creation.
- Preserve all approved API contracts, backend authorization, account-management behavior, ticket workflows, and notification behavior.

### Files Created
- `apps/web/src/components/ui/password-input.tsx`.
- `apps/web/src/components/ui/password-input.test.tsx`.

### Files Modified
- Backend configuration: `apps/api/app/core/config.py` and `apps/api/app/core/logging.py`.
- Backend tests: `apps/api/tests/conftest.py` and `apps/api/tests/test_config.py`.
- Frontend configuration: `apps/web/src/services/api-client.ts` and `apps/web/src/vite-env.d.ts`.
- Frontend password fields: `apps/web/src/pages/LoginPage.tsx`, `apps/web/src/pages/RegisterPage.tsx`, `apps/web/src/pages/ResetPasswordPage.tsx`, and `apps/web/src/pages/admin/AdminUsersPage.tsx`.
- Frontend tests: `apps/web/src/features/auth/auth.test.tsx`.
- E2E locators: `tests/e2e/admin/admin.spec.ts`, `tests/e2e/agent/agent.spec.ts`, and `tests/e2e/customer/customer.spec.ts`.
- Environment examples: `.env.example` and `apps/web/.env.example`.
- Local ignored environment files: `.env` and `apps/web/.env` were supplemented with the required non-secret values without removing or exposing the existing JWT private key.
- Progress record: `progress-tracker.md`.

### Database and API Changes
- None. No model, migration, endpoint path, HTTP method, request schema, or response schema was changed.
- The existing CORS middleware and trusted-origin behavior were preserved; only configuration sourcing and validation changed.

### Configuration Security Outcomes
- All `Settings` fields are now explicitly required through environment variables; no configuration defaults remain in `apps/api/app/core/config.py`.
- `CORS_ORIGINS` is validated as a non-empty comma-separated list of HTTP(S) origins with no embedded whitespace or adjacent key text; malformed values such as a merged `JWT_PRIVATE_KEY` line are rejected with a clear validation error.
- `configure_logging` no longer has a code-level default; the application always passes `settings.log_level`.
- Frontend `VITE_API_BASE_URL` and `VITE_CSRF_COOKIE_NAME` no longer have code fallbacks; missing values raise an explicit error instead of silently using an unintended environment.
- Backend test setup no longer generates fallback credentials or database URLs; it requires all documented environment keys after loading the local `.env`.
- Real secrets remain only in ignored local environment files. `.env.example` contains placeholders only.

### Frontend Security and Accessibility Outcomes
- `PasswordInput` is a focusable, keyboard-operable, non-submitting button with `aria-label`, `aria-pressed`, and `aria-controls`, revealing the value only while toggled.
- The button is disabled with the input and uses an icon-only accessible label.
- Form registration refs, validation state, autocomplete behavior, and existing error/hint descriptions were preserved.
- The show/hide control has no backend effect and does not weaken password validation, hashing, or authentication.

### Tests Executed
- `& ./.venv/Scripts/python.exe -m pytest -q tests/test_config.py` from `apps/api` — 7 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- Settings verification command from `apps/api` — reported `origins_count 1`, `origins ['http://localhost:5173']`, `environment local`, and `log_level INFO`.
- `& ./.venv/Scripts/python.exe -m pytest -q` from `apps/api` — 92 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- `npm run typecheck` from `apps/web` — passed.
- `npm test -- --run` from `apps/web` — 29 test files passed, 64 tests passed, 0 failed, 0 skipped; non-blocking Node `--localstorage-file` warnings only.
- `npm run build` from `apps/web` — passed; non-blocking Zod/Rollup annotation and chunk-size warnings only.
- Initial `npm run test:e2e` from `tests/e2e` — 7 passed and 3 failed because Playwright's non-exact `getByLabel("Password")` matched the new accessible show-password button as well as the input.
- E2E password locators were changed to `getByLabel("Password", { exact: true })`, and `npm run test:e2e` from `tests/e2e` was rerun — 10 passed, 0 failed, 0 skipped.
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.

### Issues
- Issue: No separate feature implementation Markdown was supplied for these fixes; implementation followed the approved core planning documents, `AGENTS.md`, and the project owner's direct requirements.
- Issue: `.env` and `apps/web/.env` are intentionally ignored; a fresh clone must copy the example files and provide real local values before backend/frontend commands are run.
- Issue: Docker-style or deployment environment variables must now be configured explicitly because code fallbacks were removed.
- Issue: Pytest reports one non-blocking Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings.
- Issue: Vite build emitted non-blocking Zod/Rollup annotation and chunk-size warnings.
- Issue: No configured backend lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added.
- Issue: Playwright workflows use mocked API responses and do not exercise a live backend or production credentials.
- Issue: These changes were verified and committed as `5d9f1a4`. No push, merge, or deployment has been authorized or performed.

### Decisions Required
- Decision: None. The project owner explicitly authorized the commit, and the verified fixes were committed as `5d9f1a4`.
- Reason: All requested work is complete, verified, and recorded; no further approval is needed for these fixes.

### Next Steps
1. Treat the configuration and password-visibility fixes as committed under `5d9f1a4`.
2. Confirm deployment environment variables include every required backend and frontend key before any deployment.
3. Do not push, merge, or deploy without explicit authorization.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Incremental status update, correction of the stale uncommitted status after commit `5d9f1a4`, and this configuration/password-visibility completion record.
- No planning document was rewritten and no database migration was added.

### Approval Status
- Configuration and password visibility fixes: Implemented, fully verified, and committed as `5d9f1a4` on 2026-11-29.
- Commit: Explicitly authorized by the project owner and completed as `5d9f1a4`.
- Push, merge, and deployment: Not authorized or performed for these fixes.

---

## 36. Phase 13 QA, Security, and Release Readiness — 2026-11-29

### Feature Scope
- Implemented the approved Phase 13 scope from `docs/development-phases.md` section 17 (sections 17.1–17.6): review test gaps, review security and performance gaps, fix safe defects, add missing coverage, and report release-readiness findings.
- No separate Phase 13 feature implementation Markdown was supplied; the authoritative development-phase document and explicit owner approval defined the scope.
- Preserved all approved API paths, request/response schemas, role definitions, ticket lifecycle rules, attachment rules, and frontend visual direction.
- Phase 13 changes were committed as `b4868b9` after explicit owner authorization. No push, merge, or deployment was performed immediately as part of Phase 13; `b4868b9` was later pushed to `origin/main` with the approved Phase 14 commit.

### Files Created
- Backend migration: `apps/api/alembic/versions/9c1d2e3f4a5b_add_rate_limit_counters.py`.
- Backend rate limiting: `apps/api/app/core/rate_limiting.py`.
- Backend model: `apps/api/app/models/rate_limit_counter.py`.
- Backend tests: `apps/api/tests/test_rate_limiting.py` and `apps/api/tests/test_security_review.py`.
- E2E tests: `tests/e2e/public/content.spec.ts`, `tests/e2e/admin/user-management.spec.ts`, and `tests/e2e/admin/content-management.spec.ts`.

### Files Modified
- Backend configuration and application: `.env.example`, `apps/api/app/core/config.py`, `apps/api/app/main.py`, and `apps/api/app/models/__init__.py`.
- Backend tests: `apps/api/tests/conftest.py`, `apps/api/tests/test_auth.py`, and `apps/api/tests/test_users.py`.
- Frontend session handling: `apps/web/src/features/auth/auth-provider.tsx`.
- Frontend tests: `apps/web/src/features/auth/auth.test.tsx` and `apps/web/src/features/tickets/tickets.test.tsx`.
- E2E tests: `tests/e2e/customer/customer.spec.ts`.
- Ignored local `.env` was supplemented with required rate-limit keys using test-safe high values; `.env.example` documents the required keys with placeholders only.
- Progress record: `progress-tracker.md`.

### Database Changes
- Added migration `9c1d2e3f4a5b` and model `RateLimitCounter` for a new `rate_limit_counters` table.
- The table stores a hashed identifier, scope, fixed-window start, count, and timestamps, with a unique constraint on `(scope, identifier_hash, window_start)` and an index on `window_start`.
- Migration was applied to the local development database with `& .\.venv\Scripts\python.exe -m alembic upgrade head` from `apps/api`.
- No existing table or column was dropped, renamed, or rewritten; no production migration was executed.

### API Changes
- No documented endpoint path, HTTP method, request schema, or response schema was changed.
- Abuse-prone routes now return the standard error envelope with HTTP `429` and a `Retry-After` header when a shared rate limit is exceeded.
- Global API responses now include baseline security headers: `Content-Security-Policy`, `Permissions-Policy`, `Referrer-Policy`, `X-Content-Type-Options`, and `X-Frame-Options`.
- `Strict-Transport-Security` is added only when `ENVIRONMENT=production`; production HTTPS itself remains deployment work.

### Security and Performance Outcomes
- Rate limits are shared through PostgreSQL fixed-window counters with atomic upserts, so multiple backend instances enforce the same limits without a new dependency.
- Identifiers are SHA-256 digests; raw client IPs, refresh tokens, and account emails are not persisted in the counter table.
- Client-supplied forwarding headers are ignored; rate-limit identity uses the transport peer address or a validated JWT subject.
- Covered scopes: login by IP and account, password reset by IP and account, refresh session, ticket creation, attachment upload, and public knowledge/FAQ search.
- Security-header middleware applies to every API response and uses `setdefault` so route-specific values are not overwritten.
- Expanded backend tests cover privileged-role registration rejection, absence of a public administrator-registration route, invalid claims, tampered signatures, `USER_ACTIVATED` audit events, CUSTOMER/AGENT administrative RBAC denial, and soft-delete retention of ticket history.
- Public-content E2E coverage revealed that a failed initial anonymous refresh called `queryClient.clear()` and cancelled already-running public queries, leaving pages permanently loading. The fix separates anonymous-state restoration from cache clearing, while explicit logout/login failures still clear the cache. A frontend regression test now proves public queries survive anonymous restore failure.
- Last-active-administrator protection, internal-note isolation, attachment authorization, backend RBAC, session revocation, and audit logging were not weakened.

### Tests Executed
- `& .\.venv\Scripts\python.exe -m alembic upgrade head` from `apps/api` — local migration applied successfully.
- `& .\.venv\Scripts\python.exe -m pytest -q tests/test_rate_limiting.py tests/test_security_review.py` from `apps/api` — 5 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- `& .\.venv\Scripts\python.exe -m pytest -q` from `apps/api` — 106 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- `npm run typecheck` from `apps/web` — passed.
- `npm test -- --run src/features/auth/auth.test.tsx` from `apps/web` — 10 passed, 0 failed, 0 skipped.
- `npm test -- --run` from `apps/web` — 29 test files passed, 67 tests passed, 0 failed, 0 skipped; non-blocking Node `--localstorage-file` warnings only.
- `npm run build` from `apps/web` — passed; 1829 modules transformed; non-blocking Zod/Rollup annotation and chunk-size warnings only.
- Targeted E2E runs from `tests/e2e`: `npm run test:e2e -- content.spec.ts` — 4 passed; `npm run test:e2e -- customer.spec.ts` — 8 passed; `npm run test:e2e -- user-management.spec.ts` — 1 passed; `npm run test:e2e -- content-management.spec.ts` — 2 passed.
- Full E2E suite `npm run test:e2e` from `tests/e2e` — final clean runs: 20 passed, 0 failed, 0 skipped in 24.8s each; stable across consecutive runs after the anonymous-restore fix.
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.
- `git status --short` from the repository root — confirmed only the expected Phase 13 files are modified or untracked.

### Issues
- Issue: Production HTTPS, frontend hosting security headers, and production smoke tests remain Phase 14/deployment work and are not locally verifiable.
- Issue: Final live release approval and production deployment remain pending; Phase 14 local deployment preparation was subsequently approved by the project owner.
- Issue: A local administrator account was created for manual testing through a one-off controlled bootstrap script outside Git; no public administrator-registration endpoint was added. Credentials were provided directly to the project owner and are intentionally not stored in this tracker.
- Issue: Local rate-limit values are intentionally high so automated tests are not throttled; deployment values must be set explicitly through environment configuration.
- Issue: Pytest reports one non-blocking Starlette/AnyIO deprecation warning.
- Issue: Vitest emitted non-blocking Node `--localstorage-file` warnings in this environment.
- Issue: Vite build emitted non-blocking Zod/Rollup annotation and chunk-size warnings; no source error was reported.
- Issue: No configured backend lint or type-check tool was run because none is defined in `apps/api/pyproject.toml`; no lint tool was added in Phase 13.
- Issue: Playwright workflows use mocked API responses and do not exercise production credentials.
- Issue: Phase 13 changes were verified and subsequently committed as `b4868b9`; no Phase 13 push, merge, or deployment was performed.

### Decisions Required
- Resolved: Explicit authorization to commit the verified Phase 13 changes was granted, and the commit was created as `b4868b9`.
- Resolved for local preparation: Explicit Phase 14 deployment authorization was granted for Vercel/Neon configuration, hosting headers, and production smoke-test planning.
- Pending: Live production deployment and smoke tests require the owner to enter environment values in Vercel and deploy.

### Next Steps
1. Record the Phase 13 commit in this tracker — completed.
2. Configure production rate-limit and security environment values before any deployment — documented in `docs/deployment.md`, manual entry pending.
3. Complete Phase 14 live deployment checks, including HTTPS, hosting security headers, and production smoke tests, after Vercel deployment.
4. Do not merge or deploy on behalf of the owner; only the explicitly approved GitHub push is authorized.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Incremental status update, correction of the stale configuration/password-visibility commit status after `5d9f1a4`, and this Phase 13 QA/security completion record.
- No planning document was rewritten and no approved requirement was removed.

### Approval Status
- Phase 13: Implemented, fully verified, and committed as `b4868b9` on 2026-11-29.
- Commit: Completed for Phase 13 after explicit authorization.
- Push: Completed later under explicit owner authorization when `b4868b9` and `243a0d8` were pushed to `origin/main`.
- Merge and deployment: Not performed.

---

## 37. Phase 14 Deployment and Production Release Preparation — 2026-11-29

### Feature Scope
- Implemented the approved Phase 14 scope from `docs/development-phases.md` section 18 for local release preparation: production database guidance, backend deployment configuration, frontend deployment configuration, security headers, secure bootstrap, and release documentation.
- Explicit owner approval covered implementation and a subsequent GitHub push. Live Vercel deployment, live Neon configuration, and production smoke tests remain owner-controlled and were not performed by the agent.
- No planning document was rewritten. No approved API path, role, ticket rule, attachment rule, or frontend visual direction was changed.
- Phase 14 implementation changes were verified locally, committed as `243a0d8`, and pushed to `origin/main` with the previously authorized Phase 13 commit `b4868b9`.

### Files Created
- Backend deployment: `apps/api/vercel.json` and `apps/api/.python-version`.
- Backend tests: `apps/api/tests/test_database_engine.py` and `apps/api/tests/test_bootstrap_admin.py`.
- Secure bootstrap: `scripts/bootstrap_admin.py`.
- Frontend deployment: `apps/web/vercel.json` and `apps/web/public/theme-init.js`.
- Deployment runbook: `docs/deployment.md`.

### Files Modified
- Backend configuration and sessions: `apps/api/app/core/config.py`, `apps/api/app/db/session.py`, and `apps/api/pyproject.toml`.
- Backend tests: `apps/api/tests/test_config.py`.
- Frontend entry HTML: `apps/web/index.html`.
- Environment examples: `.env.example` and `apps/web/.env.example`.
- Progress record: `progress-tracker.md`.

### Database Changes
- No new schema migration, table, column, or constraint was introduced in Phase 14.
- `apps/api/app/db/session.py` now selects `NullPool` in production so Neon's pooled endpoint owns connection reuse across short-lived Vercel function instances; local development retains a pre-pinging SQLAlchemy pool.
- `apps/api/app/core/config.py` requires the approved `postgresql+psycopg` driver for all environments and requires `sslmode=require` or `verify-full` when `ENVIRONMENT=production`.
- `docs/deployment.md` documents pooled application and direct migration/bootstrap Neon URL templates with placeholders only.
- Local `& .\.venv\Scripts\python.exe -m alembic upgrade head` from `apps/api` reported no pending migrations. No production migration was executed.
- `scripts/bootstrap_admin.py` seeds lookup data, takes a transaction-scoped advisory lock, refuses when an active administrator exists, records an audit event without secrets, and is not exposed as an API endpoint.

### API and Hosting Changes
- No documented endpoint path, HTTP method, request schema, or response schema was changed.
- Backend Vercel uses root `apps/api`, Python 3.12 from `.python-version`, and custom entrypoint `app.main:app` from `pyproject.toml`.
- `apps/api/vercel.json` sets a 60-second function duration and excludes tests, virtual environments, and caches from the bundle.
- Frontend Vercel uses root `apps/web`, Vite build command `npm run build`, output directory `dist`, SPA rewrite to `/index.html`, and hosting security headers.
- The inline theme script was moved to a local static file so the production Content Security Policy does not require inline scripts.

### Security Considerations
- Production secrets remain outside Git; only placeholders are committed.
- Production configuration requires HTTPS-only refresh cookies, explicit CORS origins, TLS database connections, and shared PostgreSQL-backed rate limits.
- Production application traffic uses the Neon pooled endpoint; migrations and bootstrap use the direct endpoint.
- Frontend receives only `VITE_` variables; no database URL, JWT key, SMTP password, or bootstrap password is exposed in the browser bundle.
- Bootstrap password is generated with `secrets.token_urlsafe`, displayed once only when generated, and never written to audit records or logs.
- Last-active-administrator protection, RBAC, internal-note isolation, attachment authorization, and audit logging were not weakened.

### Tests Executed
- `Get-Content vercel.json | ConvertFrom-Json | Out-Null; Get-Content ..\web\vercel.json | ConvertFrom-Json | Out-Null` from `apps/api` — both Vercel JSON files parsed successfully.
- `& .\.venv\Scripts\python.exe -m pytest -q tests/test_config.py tests/test_database_engine.py tests/test_bootstrap_admin.py` from `apps/api` — 14 passed, 0 failed, 0 skipped after correcting the password-verification argument order in the new bootstrap test.
- `& .\.venv\Scripts\python.exe -m pytest -o addopts= -q` from `apps/api` — 113 passed, 0 failed, 0 skipped, 1 non-blocking Starlette/AnyIO deprecation warning in 98.64s.
- `& .\.venv\Scripts\python.exe -m alembic upgrade head` from `apps/api` — successful; no pending migrations.
- `npm run typecheck` from `apps/web` — passed.
- `npm test -- --run` from `apps/web` — 29 test files passed, 67 tests passed, 0 failed, 0 skipped; non-blocking Node `--localstorage-file` warnings only.
- `npm run build` from `apps/web` — passed; 1829 modules transformed; non-blocking Zod/Rollup annotation and chunk-size warnings only.
- `npm run test:e2e` from `tests/e2e` — 20 passed, 0 failed, 0 skipped in 25.3s.
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.
- `git push origin main` from the repository root — `b418ef3..243a0d8  main -> main`; includes `5d9f1a4`, `b4868b9`, and `243a0d8`.
- `git status --short --branch` after push — clean working tree and `main...origin/main` in sync before the final tracker record was added.

### Issues
- Issue: Live Vercel/Neon deployment and production smoke tests cannot run until the owner enters environment values and deploys.
- Issue: Production URLs and release date remain placeholders in `docs/deployment.md`.
- Issue: A release tag or formal release record still requires owner approval; none was created.
- Issue: Production SMTP delivery remains disabled unless the owner supplies SMTP variables.
- Issue: Frontend CSP uses a broad `https:` `connect-src` because Vercel static configuration cannot interpolate environment variables into header values; tighten after final domains are known.
- Issue: Non-blocking warnings remain from Starlette/AnyIO, Node `--localstorage-file`, Zod/Rollup annotations, Vite chunk size, and LF-to-CRLF working-copy conversion.

### Decisions Required
- Pending: Owner must create the two Vercel projects, enter backend/frontend environment variables manually, create/configure Neon, apply migrations, bootstrap the first administrator, and run production smoke tests.
- Pending: Owner approval is required before creating a release tag or performing any merge/deploy action.

### Next Steps
1. Commit the verified Phase 14 changes and push the approved commits to GitHub — completed; implementation commit `243a0d8` and Phase 13 commit `b4868b9` reached `origin/main`.
2. Owner: create the Neon database role/database and copy pooled/direct connection strings from `docs/deployment.md`.
3. Owner: create separate Vercel projects using roots `apps/api` and `apps/web`, then enter environment values from `docs/deployment.md`.
4. Owner: apply migrations with the direct Neon URL, seed lookup data, and bootstrap the first administrator.
5. Owner: deploy both projects, verify HTTPS/CORS/CSRF/cookies, and complete the production smoke-test checklist.
6. Record final deployment URLs and, after approval, create a release tag or release record.

### Documentation Updated
- File: `docs/deployment.md`.
- Changes: Added the production Neon pooled/direct URL templates, backend/frontend Vercel settings, environment-variable tables, migration/bootstrap commands, verification checklist, deployment URL record, and known limitations.
- Files: `.env.example` and `apps/web/.env.example`.
- Changes: Added production placeholder guidance without real credentials.
- File: `progress-tracker.md`.
- Changes: Incremental status updates and this Phase 14 preparation record; no existing section was removed.

### Approval Status
- Phase 14 local deployment preparation: Implemented, fully verified, committed as `243a0d8`, and pushed on 2026-11-29.
- Commit/push: Completed under explicit owner authorization; `b4868b9` and `243a0d8` reached `origin/main`.
- Live deployment: Not performed; remains with the project owner.

---

## 38. GitHub Actions CI Pipeline — 2026-11-29

### Feature Scope
- Added `.github/workflows/ci.yml` to run automated checks on every push, pull request, and manual dispatch.
- The workflow contains three independent jobs: backend, frontend, and end-to-end checks.
- No production credentials, Neon URLs, or deployment actions were added. CI uses a disposable PostgreSQL service and a generated ephemeral RSA key.
- Source code, API contracts, database schema, and approved deployment configuration were not changed.

### Files Created
- `.github/workflows/ci.yml`.

### Files Modified
- `README.md`: Added a concise continuous-integration section describing triggers, checks, and the absence of production credentials.
- `progress-tracker.md`: Added this incremental CI record.

### Pipeline Details
- Backend job: Python 3.12 from `apps/api/.python-version`, dependencies from `apps/api/pyproject.toml`, PostgreSQL 16 service, separate `knowbase` and `knowbase_test` databases, Alembic upgrade, and `python -m pytest`.
- Frontend job: Node.js 22, `npm ci` from `apps/web/package-lock.json`, TypeScript check, Vitest suite, and production Vite build.
- E2E job: Node.js 22, locked frontend and Playwright dependencies, Chromium with system dependencies, `npm run test:e2e`, and failure-only trace artifact upload.
- Concurrency control cancels superseded runs for the same workflow and ref.
- Job permissions are limited to `contents: read`.

### Security Considerations
- All database and JWT values used by CI are local, disposable, and generated at runtime.
- CI never targets Neon or any production database.
- No real secret is stored in the repository or workflow file.
- The workflow does not deploy, create releases, or push changes.

### Tests Executed
- `python -c "import yaml, pathlib; ... yaml.safe_load(...)"` from `apps/api` — workflow YAML parsed successfully with three jobs: backend, frontend, and e2e.
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.
- `git push origin main` from the repository root — `df7842f..3d5096d  main -> main`; includes the CI workflow and documentation updates.
- The first GitHub-hosted CI run was triggered by the push but has not been inspected by the agent.

### Issues
- Issue: The first hosted GitHub Actions run still requires review; local verification covered workflow syntax only.
- Issue: The E2E job downloads Chromium system dependencies on every run; this is intentional for reliability but increases setup time.
- Issue: No production deployment or smoke test is performed by this pipeline.

### Decisions Required
- Resolved: The project owner explicitly authorized committing and pushing the CI workflow.

### Next Steps
1. Review the first GitHub Actions run for the pushed commit `3d5096d`.
2. Address any runner-specific failures from the first live CI execution.
3. No further CI implementation action is pending.

### Documentation Updated
- File: `README.md`.
- Changes: Added the continuous-integration workflow description and safety notes.
- File: `progress-tracker.md`.
- Changes: Added this CI record without removing existing project history.

### Approval Status
- CI workflow: Implemented, locally YAML-validated, committed as `3d5096d`, and pushed to `origin/main` on 2026-11-29.
- Commit/push: Completed under explicit owner authorization.
- GitHub execution: First hosted run was reviewed by the project owner and reported the frontend configuration failure recorded below.

### Hosted-Run Failure and Fix — 2026-11-29
- Reported failure: 4 frontend test files and 4 tests failed with `TypeError: Invalid URL` because the workflow supplied `VITE_API_BASE_URL=/api/v1` globally, and affected tests call `new URL(...)` on the captured request URL.
- Root cause: CI configuration mismatch, not an application regression. The relative API path is correct for the Playwright dev server with mocked routes, but Vitest requires an absolute base URL for URL-parsing assertions.
- Fix applied locally: Removed the global `VITE_API_BASE_URL`; the frontend job now uses `http://localhost:8000/api/v1`, while the E2E job retains `/api/v1`.
- Files changed by the fix: `.github/workflows/ci.yml`, `README.md`, and `progress-tracker.md`.
- Verification performed locally:
  - Reproduced the exact 4 failed tests with `VITE_API_BASE_URL=/api/v1`.
  - `$env:VITE_API_BASE_URL = "http://localhost:8000/api/v1"; npm test -- --run` from `apps/web` — 29 test files passed, 67 tests passed, 0 failed, 0 skipped.
  - `npm run test:e2e` from `tests/e2e` — 20 passed, 0 failed, 0 skipped in 26.3s with the relative URL.
- Commit/push: Completed under explicit owner authorization as `32ac81e`; included `.github/workflows/ci.yml` and `README.md`. Pushed to `origin/main` together with the Vercel Services commit `919ff4d`.

---

## 39. Vercel Services single-project configuration — 2026-11-29

### Feature Scope
- Added a repository-root `vercel.json` implementing the Vercel Services configuration suggested by Vercel during the owner's manual deployment attempt.
- Configured two services: `api` for the FastAPI backend and `web` for the React/Vite frontend.
- Added top-level public rewrites so `/api/v1/...` reaches the existing FastAPI router, FastAPI docs remain available on the shared domain, and all other paths serve the SPA.
- No application source code, API contract, database schema, authentication flow, or approved technology choice was changed.

### Files Created
- `vercel.json`: root services definition, per-service build/runtime settings, and ordered public rewrites.

### Files Modified
- `docs/deployment.md`: Added a Vercel Services single-project section, deployment-record rows, checklist items, and a Beta limitation note while preserving the existing two-project runbook.
- `apps/web/.env.example`: Added a commented production example for the same-origin `/api/v1` value used by Services mode.
- `progress-tracker.md`: Added this incremental record and corrected the CI fix commit status.

### Configuration Details
- `api` service: root `apps/api`, framework `fastapi`, entrypoint `app.main:app`, 60-second function duration, and the existing test/virtualenv/cache exclusions.
- `web` service: root `apps/web`, framework `vite`, build command `npm run build`, output `dist`, SPA fallback to `/index.html`, and the existing frontend security headers.
- Top-level rewrite order: `/openapi.json`, `/docs/(.*)`, `/docs`, `/redoc`, `/api/(.*)`, then `/(.*)` to `web`.
- The API service receives the original request path, so no FastAPI prefix change is needed.
- Production frontend value for the single project is `VITE_API_BASE_URL=/api/v1`; CI continues to use the absolute localhost value required by its Vitest URL assertions.
- The nested `apps/api/vercel.json` and `apps/web/vercel.json` are retained for standalone-project deployments; the root services configuration is authoritative when deploying from the repository root.

### Binding Decision
- No `bindings` entries were added.
- The browser calls the API over public same-origin ingress at `/api/v1`. That is not a server-side service-to-service call.
- Inspection found no hardcoded internal hostnames, localhost ports, or server-side fetches between the two applications. The backend only builds password-reset URLs from the configured `PASSWORD_RESET_BASE_URL`, and the frontend only calls the API through `VITE_API_BASE_URL`.
- Vercel bindings inject URLs into server-side functions at runtime, not into browser code or static builds. A binding on the static `web` service would be unused and misleading.
- If the owner wants the API to be private with a server-side bridge, that requires a new server function and binding and is outside the currently approved scope.

### Verification
- `Get-Content vercel.json -Raw | ConvertFrom-Json` plus the same check for both nested Vercel JSON files — all three parsed successfully; services are `api` and `web`; rewrite order printed as expected.
- `$env:VITE_API_BASE_URL = "/api/v1"; $env:VITE_CSRF_COOKIE_NAME = "knowbase_csrf"; npm run build` from `apps/web` — TypeScript check and Vite production build passed with the services-mode relative URL; only pre-existing Zod/Rollup annotation and chunk-size warnings appeared.
- `$env:VITE_API_BASE_URL = "http://localhost:8000/api/v1"; npm test -- --run` from `apps/web` — 29 test files passed, 67 tests passed, 0 failed.
- `git diff --check` from the repository root — no whitespace errors; only existing LF-to-CRLF working-copy warnings.

### Issues
- Issue: Vercel Services is Beta; hosted build/deployment has not been executed by the agent and remains with the owner.
- Issue resolved: Service names, public paths, the no-bindings decision, and public FastAPI docs routes were confirmed by the owner on 2026-11-29.
- Issue: The single project's `CORS_ORIGINS`, `PASSWORD_RESET_BASE_URL`, and Neon variables still require owner-entered values; no secrets were added.
- Issue: Preview/production database isolation remains an owner decision; this change does not provision Neon resources.

### Decisions Required
- Resolved: Owner confirmed service names `api` and `web`.
- Resolved: Owner confirmed both services are public as configured (`api` on `/api/v1`, `/docs`, `/docs/(.*)`, `/redoc`, `/openapi.json`; `web` on the SPA catch-all; no service kept fully internal).
- Resolved: Owner confirmed no bindings, because no server-side service calls exist in the current code.
- Resolved: Owner confirmed the FastAPI docs routes should remain publicly reachable.

### Next Steps
1. Owner confirms the service names, public paths, and binding decision — completed on 2026-11-29.
2. Owner creates/configures the Vercel Services project from the repository root and enters backend/frontend environment values, including `VITE_API_BASE_URL=/api/v1`.
3. Owner applies Neon migrations, bootstraps the first administrator, deploys, and runs the production smoke checks.
4. Record final deployment URLs and, after approval, create a release tag or release record.

### Documentation Updated
- File: `docs/deployment.md`.
- Changes: Added the single-project Services runbook while preserving the existing two-project reference.
- File: `apps/web/.env.example`.
- Changes: Added the Services-mode production value as a comment without changing the local default.
- File: `progress-tracker.md`.
- Changes: Added this section and corrected the CI fix record without removing earlier history.

### Approval Status
- Implementation and local verification: Complete.
- Commit/push: Explicitly authorized by the owner; CI fix committed as `32ac81e` and Vercel Services configuration committed as `919ff4d`; both pushed to `origin/main`.
- Owner confirmation: Received on 2026-11-29 for service names, public paths, public FastAPI docs routes, and the absence of service bindings.
- Hosted deployment: Not performed by the agent; remains with the project owner.

---

## 40. Production database migration executed — 2026-11-29

### Scope
- Applied the existing Alembic migrations to the production Neon database used by the deployed `knowbase-three` Vercel Services project.
- Ran the idempotent lookup-data seed process after the migration.
- No application source code, Vercel configuration, Alembic revision, or committed file was changed by this operation.

### Environment Handling
- The owner added a `DATABASE_URL` to the gitignored local `.env`.
- Its scheme was verified as `postgresql+psycopg` without printing credentials.
- The supplied host was the Neon pooled endpoint; the migration command derived the corresponding direct endpoint by removing `-pooler` from the host and used it only for the local process.
- The Vercel runtime `DATABASE_URL` remains pooled and was not changed.
- No secret value was printed or committed.

### Commands and Results
- Masked `.env` inspection from the repository root — confirmed `scheme=postgresql+psycopg` and `endpoint=pooled`; local virtual environment was present.
- `python -c` SQLAlchemy `SELECT 1` from `apps/api` with the derived direct URL — `connect=ok 1`.
- `python -m alembic current` before upgrade — no revision applied.
- `python -m alembic upgrade head` from `apps/api` — applied `65f42c016069` initial schema, `1fff41bb81a7` password reset tokens, and `9c1d2e3f4a5b` shared rate-limit counters.
- `python -m alembic current` after upgrade — `9c1d2e3f4a5b (head)`.
- Table verification query — 24 public tables present, including `alembic_version`, `users`, `roles`, `tickets`, `ticket_messages`, `ticket_internal_notes`, `ticket_attachments`, `knowledge_articles`, `faqs`, `audit_logs`, and `rate_limit_counters`.
- `python ..\..\scripts\seed-database.py` from `apps/api` — `Seed data is up to date.`

### Outstanding Items
- Resolved: The first administrator was bootstrapped; see section 41. Passwords are not recorded here.
- Automatic migration on future Vercel pushes has been discussed but not implemented or approved.
- Live registration/login and admin smoke tests are blocked by a deployed backend 500; see section 41.

### Decisions Required
- Resolved: Owner supplied the administrator email and password; bootstrap completed.
- Pending: Owner approval before implementing automatic production migrations on push.

### Next Steps
1. Bootstrap the first administrator with `scripts/bootstrap_admin.py` — completed; see section 41.
2. Fix the deployed backend runtime configuration so health/login stop returning 500.
3. Verify registration, login, refresh, and admin sign-in on `https://knowbase-three.vercel.app`.
4. If desired, approve and implement the planned `apps/api/scripts/deploy_setup.py` plus Vercel `buildCommand` for automatic migrations.

### Approval Status
- Production migration and seed: Executed under the owner's explicit instruction on 2026-11-29.
- Source changes: None.
- Tracker record: Added incrementally; commit/push not yet authorized for this record.

---

## 41. Administrator and agent account creation — 2026-11-29

### Scope
- Created the first administrator with the email supplied by the owner.
- Created one AGENT account through the existing administrator workflow service logic.
- No source code, Vercel configuration, or schema was changed.

### Accounts Created
- Administrator: `admin@knowbase.com`, role `ADMIN`.
- Agent: `agent@knowbase.com`, role `AGENT`, id `c5b80177-4cc8-47ad-b554-66a0b6bc7240`.
- The owner supplied the administrator password. The agent password was generated with `secrets.token_urlsafe(18)` and displayed once in the conversation.
- No password or password hash is recorded in this tracker or in Git.

### Commands and Results
- Administrator bootstrap from `apps/api` using the derived direct Neon URL and `scripts/bootstrap_admin.py` — output confirmed `BOOTSTRAP_ADMIN_EMAIL=admin@knowbase.com`, role `ADMIN`; supplied password was not displayed.
- Agent creation through `app.services.users.create_user` with `AdminCreateUserRequest(role="AGENT")` and the new administrator as actor — returned id, email, and role above; audit event and account-created notification were written by the service.
- Local FastAPI import check — `import=ok`, 85 routes, so the source code imports successfully with the local environment.
- `GET https://knowbase-three.vercel.app/api/v1/health` — `500 FUNCTION_INVOCATION_FAILED`.
- `POST https://knowbase-three.vercel.app/api/v1/auth/login` — `500 FUNCTION_INVOCATION_FAILED`.
- After the owner edited `DATABASE_URL`, `VITE_API_BASE_URL`, and `CORS_ORIGINS` and redeployed, `/api/v1/health`, `/api/v1/ready`, and `/openapi.json` still returned `500 FUNCTION_INVOCATION_FAILED`, so the remaining cause is still unresolved runtime configuration.
- Vercel CLI inspection was attempted but could not resolve the project scope; no environment values were read or printed.

### Blocking Issue
- The deployed backend was failing before requests could reach application logic because `Settings` validation failed during import.
- Runtime logs supplied by the owner confirmed the exact cause: Vercel Production `DATABASE_URL` still begins with `postgresql://` instead of the required `postgresql+psycopg://`.
- The log also showed a duplicated `sslmode=require` query parameter in the runtime value.
- See section 42 for the confirmed diagnosis and owner-side remediation steps.
- Resolved in section 43 after the owner connected Vercel CLI access and the Production environment was corrected.

### Decisions Required
- Resolved: Owner supplied Vercel Runtime Logs; the exact invalid variable value shape was identified without printing credentials.
- Pending: Owner must correct `DATABASE_URL` in the Production environment of Vercel project `knowbase` under team `naresh-dev1`, then redeploy.
- Pending: Owner should consider rotating the weak administrator password after login is restored.

### Next Steps
1. Open Vercel Runtime Logs for the `FUNCTION_INVOCATION_FAILED` request and identify the settings/import error — completed; see section 42.
2. Add or correct the required backend environment variables in the Vercel project and redeploy.
3. Verify `GET /api/v1/health`, then sign in as the administrator and agent.
4. Optionally rotate the administrator password through the authenticated profile/admin workflow.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Added this account-creation and runtime-failure record without removing prior history.

### Approval Status
- Account creation: Executed under explicit owner instruction on 2026-11-29.
- Secrets: Not committed or recorded; agent password displayed once only.
- Tracker record: Added incrementally; commit/push not yet authorized for this record or the preceding migration record.

---

## 42. Deployed backend failure root cause confirmed — 2026-11-29

### Scope
- Diagnosed the persisted `500 FUNCTION_INVOCATION_FAILED` responses from the deployed FastAPI service.
- No source code, Vercel configuration, database, or environment value was changed by the agent.

### Evidence
- The owner supplied Vercel Runtime Logs for project `knowbase` (`prj_KQsDayC6sVnEu3dqp6pufGz81eWz`), team `naresh-dev1`, domain `knowbase-three.vercel.app`.
- Every failure occurred during module import in `app/db/session.py` → `app/core/config.py` → `Settings()`.
- Pydantic reported one validation error for `DATABASE_URL`.
- The masked input value in the log began with `postgresql://`, not `postgresql+psycopg://`.
- The masked input value also appeared to contain `sslmode=require` twice.
- Failures appeared on multiple deployments and domains, including `knowbase-three.vercel.app`, `knowbase-f5vagyrpj-naresh-dev1.vercel.app`, and `knowbase-9gq087urg-naresh-dev1.vercel.app`.

### Diagnosis
- The backend error is caused by the Vercel Production `DATABASE_URL` value, not by missing tables, authentication, CORS, or frontend routing.
- The local database migration used the correct `postgresql+psycopg` scheme, so the production schema is present.
- `VITE_API_BASE_URL` only affects the browser bundle and `CORS_ORIGINS` only affects browser response headers; neither can fix this backend import failure.
- The approved backend configuration intentionally requires the SQLAlchemy psycopg 3 driver prefix; changing code to accept `postgresql://` would weaken an approved validation boundary and is not recommended.

### Owner-Side Remediation
1. Open `https://vercel.com/naresh-dev1/knowbase/settings/environment-variables`.
2. Edit the `DATABASE_URL` variable for the Production environment. The project name is `knowbase`; `knowbase-three` is the domain, not the project name.
3. Delete or replace any stale `DATABASE_URL` rows still containing `postgresql://`.
4. Set the value to a single URL with this shape:

   ```text
   postgresql+psycopg://<USER>:<URL_ENCODED_PASSWORD>@<ENDPOINT_ID>-pooler.<REGION>.aws.neon.tech/<DATABASE>?sslmode=require&channel_binding=require
   ```

5. Use the Neon pooled host for Vercel runtime. URL-encode special characters in the password. Keep only one `sslmode` parameter.
6. Redeploy with a fresh build so the corrected environment variable is applied to the runtime.
7. Recheck `GET https://knowbase-three.vercel.app/api/v1/health`.

### Current Status
- Root cause: Confirmed.
- Fix owner: Vercel Production environment value correction and fresh redeploy.
- Post-diagnosis live check: `GET https://knowbase-three.vercel.app/api/v1/health` still returned `500 FUNCTION_INVOCATION_FAILED` with request id `c7rth-1795945268041-54d1c7565e67`, so the corrected Vercel value has not reached the active production deployment.
- The owner re-pasted the same `2026-11-29T08:59:00.000Z` to `2026-11-29T09:29:00.000Z` log window; it contains the earlier deployment ids and does not show a corrected deployment.
- Code/config change required from repository: None.
- Commit/push: Not applicable.
- Resolution: Vercel CLI access was connected by the owner; Production `DATABASE_URL` was verified correct, `REFRESH_COOKIE_SECURE` was corrected to `true`, and fresh CLI deployments restored the API. See section 43.

### Approval Status
- Diagnosis: Performed from owner-supplied runtime logs on 2026-11-29.
- Secrets: No credentials were printed, copied into this tracker, or committed.
- Tracker record: Added incrementally; commit/push not yet authorized for this record or the preceding records.

---

## 43. Production runtime restored via Vercel CLI — 2026-11-29

### Scope
- Diagnosed and fixed the deployed FastAPI `500 FUNCTION_INVOCATION_FAILED` failures after the owner connected Vercel CLI access.
- Corrected Vercel Production environment values and promoted fresh deployments from a clean Git archive of `HEAD`.
- No application source code, API contract, schema, migration, dependency, committed Vercel configuration, or Git commit was changed.
- The only working-tree change from this task is this incremental `progress-tracker.md` update.

### CLI Access and Environment Verification
- `npx --yes vercel@latest whoami` — `06naresh`.
- `npx --yes vercel@latest env ls --scope naresh-dev1 --project prj_KQsDayC6sVnEu3dqp6pufGz81eWz` — confirmed project `naresh-dev1/knowbase` and all required Production/Preview variables.
- Production `vercel env pull` into a temporary ignored file, with values masked after inspection, confirmed:
  - `DATABASE_URL` scheme: `postgresql+psycopg`.
  - Host: pooled Neon endpoint.
  - `sslmode` count: 1.
  - `channel_binding` present.
  - `CORS_ORIGINS=https://knowbase-three.vercel.app`.
  - `VITE_API_BASE_URL=/api/v1`.
- No secret value was printed, copied into this tracker, or committed.

### Diagnosed Runtime Errors
- First fresh production deployment: `dpl_8Ww29vgdGFkkaM41Xdoey8yg4r15`.
- Runtime logs showed the old `DATABASE_URL must use the postgresql+psycopg driver` error was gone.
- The new import failure was:
  - `ValidationError: 1 validation error for Settings`
  - `Value error, REFRESH_COOKIE_SECURE must be enabled in production`
- `apps/api/app/core/config.py` intentionally rejects non-production-safe cookie settings when `ENVIRONMENT=production`; the code was not weakened.

### Environment Fix and Deployment
- Corrected the Vercel Production value with:
  - `npx vercel env add REFRESH_COOKIE_SECURE production --scope naresh-dev1 --project prj_KQsDayC6sVnEu3dqp6pufGz81eWz --force --sensitive --value true`
  - CLI result: `Overrode REFRESH_COOKIE_SECURE`, Project `naresh-dev1/knowbase`, Environment `Production`, Type `Secret`.
- Created a clean deployment archive from `git archive HEAD` so uncommitted tracker edits were excluded.
- Final production deployment: `dpl_45qSEqn7ZjNfXuTHMkqr6q5oEgeo`.
- Deployment result: `READY`, target `production`, aliased to `https://knowbase-three.vercel.app`.

### Commands and Live Results
- `GET https://knowbase-three.vercel.app/api/v1/health` — `200`, body `{"status":"ok","service":"knowbase-api","environment":"production"}`.
- `GET https://knowbase-three.vercel.app/api/v1/ready` — `200`, body `{"status":"ready","service":"knowbase-api","environment":"production"}`.
- `GET https://knowbase-three.vercel.app/openapi.json` — `200`, OpenAPI `3.1.0`, title `KnowBase API`.
- `GET https://knowbase-three.vercel.app/docs` — `200`, served Swagger UI HTML.
- `GET https://knowbase-three.vercel.app/` — `200`, served the KnowBase SPA HTML.
- `POST https://knowbase-three.vercel.app/api/v1/auth/login` for `admin@knowbase.com` — `200`, response key `data`; `knowbase_refresh` cookie flags: `Secure`, `HttpOnly`, `SameSite=lax`.
- `POST https://knowbase-three.vercel.app/api/v1/auth/login` for `agent@knowbase.com` — `200`, response key `data`; same refresh-cookie flags.
- Access tokens and cookie values were not printed or stored.

### Security and Configuration Outcomes
- The approved `postgresql+psycopg` driver requirement was preserved.
- Production secure-cookie validation was satisfied with `REFRESH_COOKIE_SECURE=true` rather than by relaxing backend validation.
- CORS remains restricted to the production domain.
- Refresh cookies are Secure and HttpOnly in the live login responses.
- Production database traffic uses the Neon pooled endpoint; migrations continue to use the direct endpoint and are not run automatically by Vercel.

### Outstanding Items
- Rotate the weak administrator password after first use; the password was owner-supplied and is not recorded here.
- Run broader production smoke tests for registration, refresh/logout, customer/agent/admin ticket workflows, attachments, KB/FAQ, and account management.
- Automatic migration on future Vercel pushes remains unapproved and unimplemented.
- The tracker updates are uncommitted; commit/push requires explicit owner authorization.

### Approval Status
- Owner explicitly requested log inspection and a fix after connecting Vercel CLI access.
- Environment correction and production redeploy were executed under that instruction.
- No Git commit, push, merge, or release tag was performed for this task.

---

## 44. Local login 500 — corrupted JWT signing key and CORS error masking — 2026-11-30

### Diagnostic Scope
- Investigated the reported browser error on `POST http://localhost:8000/api/v1/auth/login`: `CORS Missing Allow Origin` with status 500.
- Reviewed `app/services/auth.py`, `app/api/v1/endpoints/auth.py`, `app/core/security.py`, `app/core/config.py`, `app/api/deps.py`, and `app/main.py`.
- Owner explicitly authorized all fixes, dependency-lock completion, debug-artifact cleanup, and this progress record.

### Root Cause
- The browser CORS error was a symptom, not the cause. A 500 generated by the generic `Exception` handler in `app/main.py` is produced inside Starlette's outermost `ServerErrorMiddleware`, outside `CORSMiddleware`, so it carried no `Access-Control-Allow-Origin` header; the browser then reported a CORS failure.
- The underlying 500 was `jwt.exceptions.InvalidKeyError: Could not parse the provided public key.` from `create_access_token()`.
- PyJWT 2.15.1 `RSAAlgorithm.prepare_key` (`jwt/algorithms.py:542-561`) tries `load_pem_private_key()` and then `load_pem_public_key()`; its message names the public-key fallback even for signing keys. The runtime key parsed as neither.
- The gitignored `.env` value of `JWT_PRIVATE_KEY` was a corrupted, single-line copy of `apps/api/debug.pem`: its base64 body was 1623 characters instead of 1624, with the `/` at index 663 missing. `load_pem_private_key()` failed with `Invalid symbol 61, offset 1621` because the trailing `==` padding was shifted.
- The earlier standalone script succeeded only because `apps/api/test_jwt.py` read a different, valid key from `D:\Res_project\private.pem`. No differing settings instance, stale `@lru_cache`, startup override, or environment-variable precedence was involved: `get_settings()` is injected through `SettingsDependency` into the login endpoint and passed unchanged to `create_access_token()`, and `JWT_PRIVATE_KEY` was not present in the shell environment.

### Files Modified
- `.env` (gitignored): replaced only the `JWT_PRIVATE_KEY` value with the valid unencrypted PEM from `D:\Res_project\private.pem`, escaped as one line with `\n`; all other lines were left untouched. No secret was printed or committed.
- `apps/api/app/core/config.py`: `normalize_private_key` now calls `serialization.load_pem_private_key(..., password=None)` and raises a clear `ValueError` for malformed, truncated, or encrypted keys, so configuration fails at startup instead of on the first login.
- `apps/api/app/main.py`: the unexpected-error handler now applies the baseline security headers and origin-checked CORS headers (`Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials`, `Vary: Origin`) to 500 responses that bypass the normal middleware stack. Disallowed origins still receive no CORS headers.
- `apps/api/tests/test_config.py`: added `test_corrupted_pem_jwt_key_is_rejected`.
- `apps/api/tests/test_security_review.py`: added allowed- and disallowed-origin regression tests for unexpected-error 500 responses, including security-header verification.
- `apps/api/requirements.lock.txt`: completed the lock file to all 43 installed distributions and verified it matches `pip freeze` exactly.
- `progress-tracker.md`: incremental status updates, KB-R009, and this record.

### Files Removed
- `apps/api/debug.pem` — corrupted key copy used during diagnosis.
- `apps/api/test_jwt.py` — standalone script that read the external valid key and caused the misleading comparison.

### Environment and Dependency Changes
- Created the missing local `knowbase_test` PostgreSQL database so the backend suite could run; no production database was touched.
- `requirements.lock.txt` previously omitted six installed and required distributions: `argon2-cffi==25.1.0`, `argon2-cffi-bindings==26.2.0`, `cffi==2.1.1`, `cryptography==50.0.2`, `pycparser==3.12`, and `PyJWT==2.15.1`. All 37 originally supplied pins were preserved, including `psycopg==3.2.13` and `psycopg-binary==3.2.13`.
- No schema, migration, API path, HTTP method, request schema, or response schema was changed.

### Security Considerations
- Startup key validation rejects encrypted or damaged keys rather than weakening the RS256 requirement; `JWT_ALGORITHM` still accepts only `RS256`.
- CORS headers on 500 responses are added only when the request `Origin` is in `settings.allowed_cors_origins`; no wildcard origin and no trust of arbitrary origins was introduced.
- Backend authorization, RBAC, session handling, internal-note isolation, and attachment rules were not changed.
- The JWT private key remains in the gitignored `.env`; no key value appears in source, tests, the lock file, or this tracker.

### Tests Executed
- `& ./.venv/Scripts/python.exe -c "from app.core.config import get_settings; from app.core.security import create_access_token, decode_token; ..."` from `apps/api` — valid RS256 token created and decoded successfully after the key replacement.
- `& ./.venv/Scripts/python.exe -m pytest -q tests/test_config.py tests/test_security_review.py` from `apps/api` — 16 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- `& ./.venv/Scripts/python.exe -m pytest -q` from `apps/api` — 116 passed, 0 failed, 0 skipped; one non-blocking Starlette/AnyIO deprecation warning.
- `& ./.venv/Scripts/python.exe -m pytest --collect-only -q -o addopts=""` from `apps/api` — 116 tests collected.
- `& ./.venv/Scripts/python.exe -m pip freeze` compared with `requirements.lock.txt` (sorted) — no differences.
- `git diff --check` from the repository root — no whitespace errors; only the pre-existing LF-to-CRLF working-copy warning for `requirements.lock.txt`.

### Issues
- Issue: The first targeted test run failed because `knowbase_test` did not exist locally; the database was created and the same tests then passed. No application defect was involved.
- Issue: `apps/api/pyproject.toml` still pins `psycopg[binary]==3.2.6` while the supplied and completed lock file uses `3.2.13`; owner confirmation is required before changing the project dependency declaration.
- Issue: No separate feature implementation Markdown was supplied; work followed the owner's explicit authorization, `AGENTS.md`, and the approved planning documents.
- Issue: No configured backend lint or type-check tool exists in `apps/api/pyproject.toml`; no tool was added.
- Issue: No Git commit, push, merge, or deployment had been performed when these fixes were first verified; the owner subsequently authorized commit and push on 2026-11-30. The six tracked files were committed as `490d2f8` and pushed to `origin/main`; no merge or deployment was performed.

### Decisions Required
- Decision: Whether to align `apps/api/pyproject.toml` from `psycopg==3.2.6` to the locked `3.2.13`.
- Reason: The attached lock file and local environment use 3.2.13; changing the project dependency declaration is a separate dependency decision.

### Next Steps
1. Restart the local backend process so it reloads the corrected ignored `.env` value through the cached `get_settings()`.
2. Confirm in the browser that login succeeds and no CORS error appears.
3. Align `psycopg` in `pyproject.toml` only if the owner approves.
4. Commit these verified changes and push to `origin/main` — completed as `490d2f8` on 2026-11-30.

### Documentation Updated
- File: `progress-tracker.md`.
- Changes: Incremental header, authentication, CORS security, defect-register, and testing status updates plus this completion record; no existing section was removed or shortened.
- No planning document was rewritten; no database migration was added.

### Approval Status
- All fixes, dependency-lock completion, and debug-artifact cleanup: Explicitly authorized by the project owner on 2026-11-30.
- Verification: Completed locally with the results recorded above.
- Commit/push: Explicitly authorized by the project owner on 2026-11-30; six tracked files committed as `490d2f8` and pushed to `origin/main`.
- Deployment: Not authorized and not performed.

