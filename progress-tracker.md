

# KnowBase — Project Progress Tracker

**Project:** KnowBase  
**Document:** `progress-tracker.md`  
**Status:** Planning and documentation phase  
**Development status:** Not yet authorized  
**Last updated:** 2026-11-28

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
| Attachment storage | Approved | Neon PostgreSQL BYTEA for MVP |
| Deployment strategy | Approved | Separate Vercel frontend and backend projects |
| Authentication design | Planned | JWT-based authentication |
| Authorization design | Planned | CUSTOMER, AGENT, ADMIN roles |
| Administrator account management | Approved | Admins can create accounts, assign roles, and manage account lifecycle |
| Planning documentation | In progress | Documents are being prepared |
| Database implementation | Not started | Requires implementation approval |
| Backend implementation | Not started | Requires implementation approval |
| Frontend implementation | Not started | Requires implementation approval |
| Automated testing | Not started | Requires implementation approval |
| Deployment | Not started | Requires implementation approval |

**Important:** A design marked Approved does not mean the feature has been implemented.

---

## 3. Planning Documentation Tracker

All planning documents, except the two root-level files, must be located directly inside `docs/`.

### 3.1 Root-level documents

| Document | Location | Status |
|---|---|---|
| Agent instructions | `AGENTS.md` | Pending |
| Progress tracker | `progress-tracker.md` | Created |

### 3.2 Planning documents

| # | Document | Location | Status |
|---:|---|---|---|
| 1 | Product Requirements Document | `docs/PRD.md` | Prepared |
| 2 | System Architecture | `docs/architecture.md` | Prepared |
| 3 | Database Design | `docs/database-design.md` | Prepared |
| 4 | API Contracts | `docs/api-contracts.md` | Prepared |
| 5 | File Storage Design | `docs/file-storage-design.md` | Prepared |
| 6 | Security Design | `docs/security-design.md` | Revised with approved admin requirements |
| 7 | Frontend Design | `docs/frontend-design.md` | Revised with approved admin requirements |
| 8 | Development Phases | `docs/development-phases.md` | Revised with approved admin requirements |
| 9 | Testing Strategy | `docs/testing-strategy.md` | Revised with approved admin requirements |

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
| 0 | Documentation review and project setup | Not started |
| 1 | Repository and development environment setup | Not started |
| 2 | Database schema and migrations | Not started |
| 3 | Backend foundation and configuration | Not started |
| 4 | Authentication and user management | Not started |
| 5 | Role-based authorization | Not started |
| 6 | Ticket management | Not started |
| 7 | Ticket messages and internal notes | Not started |
| 8 | Attachment handling | Not started |
| 9 | Knowledge base and FAQ | Not started |
| 10 | Admin dashboard and administration features | Not started |
| 11 | Frontend integration and user workflows | Not started |
| 12 | Notifications and supporting functionality | Not started |
| 13 | Testing, security, and quality assurance | Not started |
| 14 | Deployment and release verification | Not started |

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
| Customer registration | Not started |
| Login | Not started |
| Logout | Not started |
| JWT access-token handling | Not started |
| Refresh-token handling | Not started |
| Session management | Not started |
| Password hashing | Not started |
| Password reset | Not started |
| Inactive-account restrictions | Not started |

### 6.2 User and role management

| Feature | Status |
|---|---|
| Customer account creation | Not started |
| Agent account creation | Not started |
| Administrator account creation | Not started |
| User listing | Not started |
| User search and filtering | Not started |
| User detail view | Not started |
| User profile editing | Not started |
| Role assignment | Not started |
| Role changes | Not started |
| Account activation | Not started |
| Account deactivation | Not started |
| Account deletion or soft deletion | Not started |
| Account restoration, where supported | Not started |
| Session revocation after account changes | Not started |
| Last-active-administrator protection | Not started |
| Account-management audit logging | Not started |

### 6.3 Ticket management

| Feature | Status |
|---|---|
| Ticket creation | Not started |
| Ticket listing | Not started |
| Ticket details | Not started |
| Ticket assignment | Not started |
| Ticket reassignment | Not started |
| Ticket status updates | Not started |
| Ticket priority updates | Not started |
| Ticket search | Not started |
| Ticket filtering | Not started |
| Ticket pagination | Not started |
| Ticket history | Not started |

### 6.4 Messages and internal notes

| Feature | Status |
|---|---|
| Customer public replies | Not started |
| Agent public replies | Not started |
| Internal notes | Not started |
| Conversation history | Not started |
| Message ordering | Not started |
| Internal-note confidentiality | Not started |
| Message author information | Not started |

### 6.5 Attachments

| Feature | Status |
|---|---|
| Attachment upload | Not started |
| File-size validation | Not started |
| File-type validation | Not started |
| File-signature validation | Not started |
| Attachment-count validation | Not started |
| Metadata storage | Not started |
| Binary storage | Not started |
| Authorized downloads | Not started |
| Unauthorized download rejection | Not started |

### 6.6 Knowledge base and FAQs

| Feature | Status |
|---|---|
| Knowledge categories | Not started |
| Article creation | Not started |
| Article editing | Not started |
| Article publication | Not started |
| Article unpublishing | Not started |
| Article search | Not started |
| Article visibility rules | Not started |
| FAQ creation | Not started |
| FAQ editing | Not started |
| FAQ publication | Not started |
| FAQ search and filtering | Not started |

### 6.7 Admin dashboard

| Feature | Status |
|---|---|
| Admin dashboard layout | Not started |
| User management | Not started |
| Role management | Not started |
| Ticket category management | Not started |
| Knowledge article management | Not started |
| FAQ management | Not started |
| Audit-log viewing | Not started |

### 6.8 Frontend and shared functionality

| Feature | Status |
|---|---|
| Public landing page | Not started |
| Customer dashboard | Not started |
| Agent dashboard | Not started |
| Admin dashboard | Not started |
| Responsive layout | Not started |
| Light theme | Not started |
| Dark theme | Not started |
| Theme persistence | Not started |
| Form validation | Not started |
| Error handling | Not started |
| Loading states | Not started |
| Empty states | Not started |
| Accessibility review | Not started |

---

## 7. Testing Progress Tracker

Testing must be recorded based on actual execution.

| Testing category | Status | Evidence |
|---|---|---|
| Backend unit tests | Not started | Pending |
| Backend API integration tests | Not started | Pending |
| Database integrity tests | Not started | Pending |
| Authentication tests | Not started | Pending |
| Authorization tests | Not started | Pending |
| Ticket ownership tests | Not started | Pending |
| Internal-note confidentiality tests | Not started | Pending |
| Attachment security tests | Not started | Pending |
| Account lifecycle tests | Not started | Pending |
| Last-active-admin concurrency tests | Not started | Pending |
| Audit logging tests | Not started | Pending |
| Frontend component tests | Not started | Pending |
| Customer E2E tests | Not started | Pending |
| Agent E2E tests | Not started | Pending |
| Admin E2E tests | Not started | Pending |
| Accessibility tests | Not started | Pending |
| Performance tests | Not started | Pending |
| Production smoke tests | Not started | Pending |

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
| Password hashing | Not started |
| JWT validation | Not started |
| Refresh-token rotation | Not started |
| Session revocation | Not started |
| Backend RBAC | Not started |
| Resource-level authorization | Not started |
| Customer ticket ownership | Not started |
| Internal-note confidentiality | Not started |
| Attachment validation | Not started |
| Authorized attachment downloads | Not started |
| CORS restrictions | Not started |
| CSRF protection | Not started |
| Input validation | Not started |
| SQL injection protection | Not started |
| XSS protection | Not started |
| Rate limiting | Not started |
| Secure response headers | Not started |
| Secret management | Not started |
| Audit logging | Not started |
| Last-active-admin protection | Not started |
| Account lifecycle session revocation | Not started |
| Production HTTPS and cookie configuration | Not started |

Critical security requirements must be verified with negative tests and direct API tests.

---

## 9. Database Progress Tracker

| Database task | Status |
|---|---|
| Review database design | Not started |
| Confirm entity relationships | Not started |
| Create SQLAlchemy models | Not started |
| Configure database connection | Not started |
| Configure Alembic | Not started |
| Create initial migration | Not started |
| Apply migration locally | Not started |
| Verify constraints and indexes | Not started |
| Verify session persistence | Not started |
| Verify audit-log persistence | Not started |
| Verify account lifecycle constraints | Not started |
| Verify attachment BYTEA storage | Not started |
| Run database integration tests | Not started |
| Configure Neon production database | Not started |
| Validate production migrations | Not started |

Database schema changes must be performed through approved migrations. Do not make undocumented production schema changes.

---

## 10. Deployment Progress Tracker

### 10.1 Backend deployment

| Task | Status |
|---|---|
| Backend production configuration | Not started |
| Vercel backend project | Not started |
| Python runtime configuration | Not started |
| Backend environment variables | Not started |
| Neon connection configuration | Not started |
| Database migrations | Not started |
| CORS configuration | Not started |
| Health endpoint | Not started |
| API documentation availability | Not started |
| Production API smoke tests | Not started |

### 10.2 Frontend deployment

| Task | Status |
|---|---|
| Frontend production build | Not started |
| Vercel frontend project | Not started |
| Frontend environment variables | Not started |
| Backend API URL configuration | Not started |
| SPA routing configuration | Not started |
| Production frontend smoke tests | Not started |
| Responsive production verification | Not started |

### 10.3 Production verification

| Task | Status |
|---|---|
| HTTPS verification | Not started |
| Authentication workflow | Not started |
| Customer ticket workflow | Not started |
| Agent ticket workflow | Not started |
| Admin workflow | Not started |
| Attachment upload and download | Not started |
| Knowledge base visibility | Not started |
| FAQ visibility | Not started |
| Account-management workflow | Not started |
| Production logging review | Not started |
| Backup and recovery review | Not started |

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
| KB-R001 | Unauthorized access to customer ticket data | Critical | Security / Backend | Open until tested |
| KB-R002 | Internal notes exposed to customers | Critical | Backend / QA | Open until tested |
| KB-R003 | Attachment authorization bypass | Critical | Backend / Security | Open until tested |
| KB-R004 | Administrator privilege escalation | Critical | Backend / Security | Open until tested |
| KB-R005 | Last active administrator can be removed | Critical | Backend / Database | Open until tested |
| KB-R006 | Session remains usable after account deactivation | High | Backend / Security | Open until tested |
| KB-R007 | Attachment storage increases database usage | Medium | Architecture / Backend | Monitor |
| KB-R008 | Serverless database connection limits | Medium | Backend / DevOps | Validate during deployment |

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

The immediate work is documentation completion and consistency review.

| Order | Task | Status |
|---:|---|---|
| 1 | Complete `AGENTS.md` | Pending |
| 2 | Review all planning documents for consistency | Pending |
| 3 | Confirm planning-document approval | Pending |
| 4 | Obtain explicit implementation approval | Pending |
| 5 | Begin approved development phases | Pending |

No application source-code changes, database migrations, dependency installations, or deployments are authorized by this tracker.

---

## 18. Final Project Governance Rule

This tracker is the central record of KnowBase project progress.

Every contributor and AI coding agent must keep it accurate, distinguish planned work from completed work, record actual test results, and respect approved decisions.

**No implementation phase may begin merely because its planning document exists. Explicit project-owner approval is required before implementation begins.**

