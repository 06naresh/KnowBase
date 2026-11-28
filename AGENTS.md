

# KnowBase — AI Agent Instructions

**Project:** KnowBase  
**File:** `AGENTS.md`  
**Location:** Project root  
**Purpose:** Mandatory instructions for all AI coding agents  
**Status:** Approved project decisions must be respected

---

## 1. Project Overview

KnowBase is a customer support portal with an integrated knowledge base and FAQ management system.

The application supports three user roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

The primary purpose is to allow customers to submit and track support tickets, agents to manage and respond to tickets, and administrators to manage users, roles, support content, and system operations.

The application includes:

- Customer registration and authentication.
- Customer dashboards.
- Ticket creation and tracking.
- Ticket assignment and management.
- Public ticket conversations.
- Private internal notes.
- Secure ticket attachments.
- Knowledge base articles.
- FAQ management.
- Administrator dashboard.
- User and role management.
- Audit logging.
- Light and dark themes.
- Responsive layouts.

All agents must follow the approved planning documentation before implementing these features.

---

## 2. Mandatory Documentation-First Rule

<text weight="semibold" color="danger" size="sm">MANDATORY — DO NOT SKIP</text>

Before performing any implementation task, the AI agent must:

1. Read this root-level `AGENTS.md`.
2. Read the relevant planning documents inside `docs/`.
3. Understand the existing architecture and approved technical decisions.
4. Read the specific feature implementation Markdown document supplied by the project owner.
5. Identify the exact scope of the requested feature.
6. Identify dependencies and existing implementation constraints.
7. Prepare an implementation plan before modifying source code.

The agent must not start implementation based only on a short user message when the corresponding feature documentation exists.

### 2.1 Documentation reading order

Read the documents in this order:

1. `docs/PRD.md`
2. `docs/architecture.md`
3. `docs/database-design.md`
4. `docs/api-contracts.md`
5. `docs/file-storage-design.md`
6. `docs/security-design.md`
7. `docs/frontend-design.md`
8. `docs/development-phases.md`
9. `docs/testing-strategy.md`
10. `progress-tracker.md`

Then read the specific feature implementation Markdown document supplied by the project owner.

If the supplied feature document is located elsewhere, use the exact path provided by the project owner.

### 2.2 Feature-specific implementation rule

The project owner will supply a feature-specific implementation Markdown document.

That document defines the immediate implementation scope.

The agent must:

- Focus on the requested feature.
- Follow the feature's requirements and acceptance criteria.
- Implement only the tasks within its approved scope.
- Respect dependencies on existing project components.
- Avoid unrelated refactoring.
- Avoid implementing future features prematurely.
- Avoid changing shared components without authorization.

Reading the complete planning documentation does not authorize implementing every feature described in it.

### 2.3 Missing documentation

If a required planning document or feature implementation document is missing:

1. Do not invent its contents.
2. Do not assume undocumented decisions.
3. Report the missing document.
4. Explain why it is required.
5. Ask the project owner how to proceed.

---

## 3. Strict Scope Control

The supplied feature implementation document is the primary scope boundary.

### 3.1 Only modify approved scope

The agent must modify only files necessary to implement the requested feature.

Examples:

- A backend feature should not trigger unrelated frontend redesign.
- A frontend feature should not trigger unrelated database restructuring.
- A ticket feature should not trigger changes to knowledge base functionality.
- A user-management feature should not trigger unrelated ticket lifecycle changes.

### 3.2 Shared files

Shared files include, but are not limited to:

- Root configuration.
- Global styles.
- Shared frontend components.
- Authentication infrastructure.
- Database base configuration.
- Common API dependencies.
- Shared permission services.
- Global middleware.
- Application routing.
- Environment configuration.
- CI/CD configuration.
- Shared schemas and utilities.

Do not modify shared files unless the requested feature genuinely requires the change.

If a shared-file modification is necessary:

1. Identify the file.
2. Explain why the modification is required.
3. Describe the impact on other features.
4. Include the proposed changes in the implementation plan.
5. Obtain project-owner approval when the modification expands beyond the supplied feature scope.

### 3.3 No unrelated changes

The agent must not:

- Rename existing project folders without approval.
- Move unrelated files.
- Delete existing functionality.
- Replace existing implementations without justification.
- Reformat unrelated files.
- Introduce unnecessary abstractions.
- Change existing API contracts without approval.
- Remove tests to make implementation pass.
- Change approved technology choices.

---

## 4. Approved Technology Stack

The following technology decisions are approved.

| Layer | Technology |
|---|---|
| Frontend | React |
| Frontend language | TypeScript |
| Build tool | Vite |
| Backend | FastAPI |
| Backend language | Python |
| Database | PostgreSQL |
| Local database management | pgAdmin 4 |
| Production database | Neon PostgreSQL |
| ORM | SQLAlchemy 2.x |
| Migrations | Alembic |
| Authentication | JWT |
| Authorization | RBAC |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form |
| Frontend validation | Zod |
| Backend testing | Pytest + HTTPX |
| Frontend testing | Vitest + React Testing Library |
| E2E testing | Playwright |
| Deployment | Separate Vercel projects |

### 4.1 Technology restrictions

Do not replace the approved technologies with alternatives without explicit approval.

Examples of prohibited unapproved substitutions:

- Replacing React with another frontend framework.
- Replacing FastAPI with another backend framework.
- Replacing PostgreSQL with a different database.
- Replacing SQLAlchemy with another ORM.
- Replacing Alembic with an alternative migration system.
- Replacing the approved attachment-storage strategy.
- Introducing a new authentication provider without approval.

Use compatible stable versions and maintain dependency lockfiles.

---

## 5. Project Directory and File Organization

Follow the existing project directory structure and the approved architecture.

The intended high-level organization is:

```text
KnowBase/
├── AGENTS.md
├── progress-tracker.md
├── README.md
├── docs/
│   ├── PRD.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-contracts.md
│   ├── file-storage-design.md
│   ├── security-design.md
│   ├── frontend-design.md
│   ├── development-phases.md
│   └── testing-strategy.md
├── apps/
│   ├── api/
│   └── web/
├── tests/
│   └── e2e/
└── ...
```

This is the documentation and high-level organization reference. Follow the approved architecture document for the complete application structure.

### 5.1 Documentation placement

- `AGENTS.md` must remain in the repository root.
- `progress-tracker.md` must remain in the repository root.
- All other core planning Markdown documents must remain directly inside `docs/`.
- Do not create role-specific planning directories or role-specific planning documents.
- Do not relocate planning documents without approval.

### 5.2 Source-code placement

- Backend source code belongs under `apps/api/`.
- Frontend source code belongs under `apps/web/`.
- End-to-end tests belong under `tests/e2e/`.
- Backend and frontend tests must follow the testing strategy and existing project organization.

Do not place application source code inside `docs/`.

---

## 6. Database and Migration Rules

PostgreSQL is the approved database.

SQLAlchemy 2.x is the approved ORM, and Alembic is the approved migration tool.

Every database change must follow the approved database design.

### Mandatory rules

1. Review the existing SQLAlchemy models before creating new ones.
2. Reuse existing entities when appropriate.
3. Avoid duplicate tables or redundant fields.
4. Maintain foreign-key relationships.
5. Add appropriate constraints and indexes.
6. Use migrations for schema changes.
7. Never modify production schema manually as a substitute for migrations.
8. Validate migrations against the local development database.
9. Include database tests for important constraints.
10. Preserve existing data and relationships.

### Migration restrictions

Never:

- Delete tables without approval.
- Drop existing columns without approval.
- Change primary-key strategies without approval.
- Remove foreign-key constraints without justification and approval.
- Rewrite migration history that may already have been applied.
- Run destructive migrations against production without explicit authorization.

If a migration could cause data loss, stop and explain the risk before proceeding.

---

## 7. Authentication and Authorization Rules

Authentication and authorization are security-critical.

### 7.1 Approved roles

Use only the approved roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

Do not introduce additional roles without approval.

### 7.2 Backend authorization

All permissions must be enforced by the backend.

Frontend route protection and hidden UI elements are not security boundaries.

Every protected API operation must verify:

- Authentication.
- User account status.
- Required role or permission.
- Resource ownership or access rights.
- Relevant session validity.

### 7.3 Customer restrictions

Customers must only access their own authorized resources.

They must not be able to:

- Access another customer's tickets.
- Read another customer's conversations.
- Download another customer's attachments.
- View internal notes.
- Modify administrative information.
- Change their own role.
- Access administrative endpoints.

### 7.4 Agent restrictions

Agents must only perform operations allowed by their assigned permissions.

They must not automatically receive administrator privileges.

### 7.5 Administrator restrictions

Administrators can perform approved administrative operations.

However, administrator actions must still respect:

- Last-active-administrator protection.
- Account lifecycle rules.
- Audit logging.
- Data retention requirements.
- Security validation.

---

## 8. Administrator-Managed Account Management

This section is mandatory for all user-management implementation tasks.

### 8.1 Account creation

Administrators must be able to create all three account types directly from the admin dashboard:

- CUSTOMER.
- AGENT.
- ADMIN.

Use the same administrator-managed account creation workflow.

Do not introduce a separate public administrator-registration endpoint.

Public registration must create CUSTOMER accounts only. The backend must enforce this regardless of any role value supplied by the client.

The initial administrator must be provisioned through the approved secure bootstrap process.

Subsequent administrator accounts must be created by an authenticated administrator through the dashboard.

### 8.2 Role management

Administrators can:

- Assign roles during account creation.
- Change existing user roles.
- View assigned roles.
- Review relevant account-management audit events.

Role changes must be validated by the backend.

Do not trust role values submitted by the frontend.

### 8.3 Account lifecycle

The approved account-management functionality includes:

- Account activation.
- Account deactivation.
- Account deletion or soft deletion according to the retention policy.
- Account restoration where supported.
- Session revocation when required.

Do not permanently delete account-related records when doing so would destroy ticket history, internal notes, assignment history, or audit records that must be retained.

### 8.4 Last-active-administrator protection

The system must always retain at least one active administrator.

Prevent operations that would remove the last active administrator through:

- Self-deactivation.
- Self-demotion.
- Account deletion.
- Deactivation by another administrator.
- Role changes.
- Concurrent account-management requests.

This protection must be enforced transactionally in the backend/database design.

A frontend confirmation dialog is not sufficient.

### 8.5 Audit logging

Audit-log all relevant account-management operations, including:

- Account creation.
- Administrator account creation.
- Role assignment.
- Role changes.
- Activation.
- Deactivation.
- Deletion or soft deletion.
- Restoration.

Never log passwords, password hashes, access tokens, refresh tokens, or other secrets.

---

## 9. Ticket Management Rules

Follow the approved ticket lifecycle.

### Approved statuses

- `OPEN`
- `IN_PROGRESS`
- `WAITING_FOR_CUSTOMER`
- `RESOLVED`
- `CLOSED`

### Approved priorities

- `LOW`
- `MEDIUM`
- `HIGH`
- `URGENT`

### Mandatory requirements

- Customers can create tickets.
- Customers can view their own tickets.
- Agents can manage tickets according to permissions.
- Administrators can perform approved administrative ticket operations.
- Ticket status changes must follow approved lifecycle rules.
- Assignment changes must be recorded.
- Ticket history must remain consistent.
- Invalid status transitions must be rejected.
- Ticket ownership must be enforced by the backend.

Do not introduce undocumented statuses or priorities.

---

## 10. Public Messages and Internal Notes

Public messages and private internal notes must remain separate.

### Public messages

Visible to authorized participants in the ticket conversation.

### Internal notes

Visible only to authorized agents and administrators.

### Mandatory security rules

- Customers must never retrieve internal notes.
- Internal notes must not appear in customer-facing conversation responses.
- Internal notes must not appear in public notifications.
- Internal notes must not leak through search or exports.
- Frontend visibility restrictions must be backed by API authorization.
- Tests must prove that internal-note content is absent from customer responses.

Never merge public messages and internal notes into an ambiguous response structure that can accidentally expose private information.

---

## 11. Attachment Storage Rules

The approved MVP attachment-storage approach is PostgreSQL BYTEA.

Use Neon PostgreSQL in production.

### Approved limits

| Requirement | Value |
|---|---|
| Maximum file size | 2 MB |
| Maximum files per ticket | 3 |
| Allowed formats | PDF, PNG, JPG, JPEG |
| Binary storage | PostgreSQL BYTEA |
| Metadata | Separate database fields |
| Identifier | UUID |

### Validation requirements

Validate:

- File extension.
- MIME type.
- File signature.
- File size.
- Attachment count.
- Filename safety.

### Access requirements

- Downloads must pass through FastAPI.
- Verify user authorization before returning file content.
- Do not expose database storage directly.
- Do not trust filenames or MIME headers supplied by the client.

Do not introduce Cloudflare R2 into the initial implementation without approval.

Keep the storage implementation sufficiently abstracted for a future approved migration to object storage.

---

## 12. Frontend Development Rules

The frontend must follow `docs/frontend-design.md`.

### Mandatory requirements

- Use React with TypeScript.
- Use Vite.
- Follow existing component conventions.
- Use the approved design system.
- Maintain responsive layouts.
- Support light and dark themes.
- Persist theme preference according to the design.
- Implement proper loading states.
- Implement empty states.
- Implement error states.
- Validate forms.
- Maintain accessible interactions.
- Avoid unnecessary duplicate components.

### Role-specific interfaces

Provide appropriate interfaces for:

- Customers.
- Agents.
- Administrators.

Do not assume that hiding a component protects an API operation.

### UI design

Follow the approved visual direction:

- Warm off-white surfaces.
- Blush pink and coral accents.
- Deep burgundy tones.
- Rounded white cards.
- Subtle shadows.
- Spacious, minimal layouts.
- Responsive behavior.
- Accessible contrast.

Do not independently redesign the application or introduce a different visual direction.

---

## 13. Backend Development Rules

The backend must follow `docs/architecture.md`, `docs/api-contracts.md`, and `docs/security-design.md`.

### Mandatory requirements

- Use FastAPI.
- Use SQLAlchemy 2.x.
- Use Alembic.
- Validate all external input.
- Use appropriate Pydantic schemas.
- Keep business logic in appropriate service layers.
- Keep API route handlers focused.
- Use consistent error responses.
- Implement authorization dependencies.
- Avoid exposing internal database objects directly.
- Use transactions for operations requiring atomicity.
- Handle database errors safely.
- Avoid leaking stack traces or secrets to clients.

### API contract rules

- Follow approved API paths.
- Follow approved HTTP methods.
- Follow request and response schemas.
- Follow documented authorization requirements.
- Follow documented pagination conventions.
- Do not silently change existing API behavior.

If a contract needs to change, explain the reason and obtain approval before changing it.

---

## 14. Security Requirements

Every feature must be reviewed against `docs/security-design.md`.

Mandatory security practices include:

- Secure password hashing.
- JWT validation.
- Refresh-token rotation.
- Session revocation.
- Backend RBAC.
- Resource-level authorization.
- Input validation.
- SQL injection prevention.
- XSS prevention.
- CSRF protection where applicable.
- CORS restrictions.
- Secure HTTP headers.
- Rate limiting.
- Safe file upload and download.
- Secret management.
- Audit logging.
- Production HTTPS.
- Secure cookie configuration.

Never:

- Hardcode credentials.
- Commit `.env` files containing secrets.
- Expose passwords or tokens in logs.
- Trust frontend authorization.
- Disable security checks to make a test pass.
- Use production credentials in tests.
- Return sensitive database fields unnecessarily.

If a requested implementation weakens an existing security boundary, stop and report the issue.

---

## 15. Testing Requirements

Every implementation task must include appropriate tests.

Follow `docs/testing-strategy.md`.

### Backend

Use:

- Pytest.
- HTTPX.
- PostgreSQL test database.

Test:

- Successful operations.
- Invalid inputs.
- Unauthorized operations.
- Database integrity.
- Transaction behavior.
- Error handling.

### Frontend

Use:

- Vitest.
- React Testing Library.

Test:

- Component rendering.
- User interactions.
- Form validation.
- Loading and error states.
- Permission-aware UI behavior.

### End-to-end

Use Playwright.

Test complete user workflows for all relevant roles.

### Security testing

Security-sensitive features must include negative tests.

Examples:

- Customer attempting administrator operations.
- Agent attempting administrator operations.
- Customer accessing another customer's ticket.
- Customer attempting to read internal notes.
- Unauthorized attachment download.
- Public registration attempting role escalation.
- Last-active-administrator removal attempts.
- Session use after account deactivation.

### Test execution

Before reporting completion:

1. Run relevant tests.
2. Record the actual command.
3. Record passed tests.
4. Record failed tests.
5. Record skipped tests.
6. Explain unresolved failures.

Never claim tests passed when they were not executed.

Never remove or weaken existing tests to hide a defect.

---

## 16. Code Quality Rules

Maintain readable, maintainable, and consistent code.

### General

- Use meaningful names.
- Avoid unnecessary complexity.
- Keep functions focused.
- Avoid duplicated business logic.
- Use clear error handling.
- Add comments for non-obvious decisions.
- Avoid dead code.
- Avoid unexplained magic values.
- Follow the project's existing conventions.

### TypeScript

- Maintain strict typing.
- Avoid unnecessary `any`.
- Use appropriate interfaces and types.
- Handle nullable values.
- Validate external API data where required.

### Python

- Use type hints.
- Follow project formatting and linting rules.
- Use appropriate exception handling.
- Keep service and API responsibilities separated.
- Avoid circular imports.
- Use SQLAlchemy patterns consistently.

### Dependencies

Before adding a dependency:

1. Check whether the project already has an equivalent.
2. Explain why the new dependency is needed.
3. Consider maintenance and security.
4. Check compatibility with the approved stack.
5. Obtain approval if it changes project architecture or introduces a paid service.

---

## 17. Environment and Configuration Rules

Keep environment-specific configuration separate.

### Local development

Use local PostgreSQL managed through pgAdmin 4.

### Production

Use Neon PostgreSQL.

### Deployment

Use separate Vercel projects for frontend and backend.

### Mandatory rules

- Keep `.env` files out of Git.
- Maintain appropriate `.env.example` files.
- Never include real secrets in example files.
- Validate required environment variables.
- Avoid hardcoded production URLs.
- Keep frontend and backend configuration separate.
- Configure CORS for approved origins only.
- Never use the production database for automated tests.

Do not change deployment architecture without approval.

---

## 18. Git and Version-Control Rules

Follow the existing repository workflow.

### Before making changes

- Inspect the current branch.
- Inspect the working tree.
- Review relevant existing code.
- Identify uncommitted user changes.
- Avoid overwriting unrelated work.

### During implementation

- Keep changes focused.
- Avoid unrelated formatting changes.
- Do not delete files without justification.
- Do not rewrite project history.
- Do not force-push.
- Do not commit secrets.

### Before committing

- Run relevant tests.
- Run linting and type checks.
- Review the diff.
- Confirm that only intended files changed.
- Report any outstanding issues.

Do not create commits, push branches, merge branches, or deploy unless explicitly authorized.

---

## 19. Implementation Workflow

Every feature must follow this workflow.

### Step 1 — Read

Read:

- `AGENTS.md`.
- Relevant planning documentation.
- `progress-tracker.md`.
- The supplied feature implementation Markdown document.

### Step 2 — Inspect

Inspect:

- Existing directory structure.
- Existing implementation.
- Existing database models.
- Existing API routes.
- Existing frontend components.
- Existing tests.
- Current Git state.

Do not assume a file or feature is absent without inspecting the repository.

### Step 3 — Analyze

Identify:

- Requirements.
- Acceptance criteria.
- Dependencies.
- Files likely to change.
- Shared-file impacts.
- Database changes.
- API changes.
- Security implications.
- Test requirements.

### Step 4 — Plan

Provide a concise implementation plan containing:

1. Feature scope.
2. Planned files.
3. Database changes.
4. API changes.
5. Frontend changes.
6. Security considerations.
7. Testing strategy.
8. Risks or blockers.

### Step 5 — Approval

If the project owner requires plan approval, remain in PLAN MODE.

Do not modify source code, migrations, dependencies, environment files, or configuration until implementation is explicitly approved.

If approval is unclear, ask.

### Step 6 — Implement

Implement only the approved scope.

Follow the supplied feature document and the approved architecture.

### Step 7 — Test

Run all relevant tests.

Fix defects introduced by the implementation.

Do not hide or bypass existing failures.

### Step 8 — Review

Review:

- Code changes.
- Database changes.
- API behavior.
- Authorization.
- Security.
- Test coverage.
- Regression risks.

### Step 9 — Update documentation

Update the appropriate documentation and `progress-tracker.md` when the approved task requires it.

Do not rewrite unrelated planning documents.

### Step 10 — Report

Provide a final report containing:

- What was implemented.
- Files created.
- Files modified.
- Database changes.
- API changes.
- Tests executed.
- Actual test results.
- Outstanding issues.
- Approval or deployment actions still required.

---

## 20. PLAN MODE Rules

When the project owner instructs the agent to operate in PLAN MODE:

The agent must not:

- Modify application source code.
- Create or modify database migrations.
- Execute schema changes.
- Install dependencies.
- Modify environment files.
- Modify deployment configuration.
- Execute destructive commands.
- Commit or push changes.
- Deploy the application.

The agent may:

- Inspect existing files.
- Read documentation.
- Analyze architecture.
- Identify missing requirements.
- Propose implementation plans.
- Identify risks.
- Suggest tests.
- Recommend documentation changes.

The agent must remain in PLAN MODE until explicit implementation approval is granted.

---

## 21. Documentation Preservation Rules

Existing planning documentation is authoritative project context.

When asked to update documentation:

- Preserve existing content.
- Preserve approved decisions.
- Preserve existing feature requirements.
- Preserve technical details.
- Add new approved requirements.
- Update conflicting sections only when necessary and approved.
- Do not silently shorten the document.
- Do not remove sections simply to make the document shorter.
- Do not replace detailed requirements with summaries.

If the original document cannot be accessed, report the limitation rather than pretending to have preserved its content.

---

## 22. Progress Tracker Rules

`progress-tracker.md` is the central progress record.

Update it when a task is actually completed or its status materially changes.

For every completed task:

- Record the completed work.
- Record affected files.
- Record tests executed.
- Record actual results.
- Record outstanding issues.
- Record the next approved task.

Do not mark work complete merely because:

- A plan was generated.
- A source file was created.
- A migration file was written.
- A test file was generated.
- A build command was attempted.

Completion requires the appropriate verification.

## Progress Tracker Preservation and Incremental Updates (MANDATORY)

The root `progress-tracker.md` is the project's central, persistent progress record. It contains project decisions, completed work, pending tasks, implementation status, testing results, known issues, and context that other AI agents rely on.

**Agents MUST preserve the existing contents of this file.**

### 1. Never replace the entire file

- NEVER recreate or rewrite the entire `progress-tracker.md` when recording progress.
- NEVER delete existing sections, completed task records, decisions, historical notes, known issues, or context simply to make the file shorter or cleaner.
- NEVER truncate the file and write only the latest agent's progress.
- NEVER replace existing project context with a summary of the current task.
- NEVER assume that information is outdated or unnecessary without explicit approval.

### 2. Update incrementally

When updating `progress-tracker.md`:

1. Read the entire existing file before making changes.
2. Identify the exact section relevant to the current task.
3. Update only the relevant status, details, or progress entries.
4. Add newly discovered information to the appropriate existing section.
5. If no suitable section exists, append a new clearly named section without disturbing existing content.
6. Preserve all unrelated content exactly as it is.
7. Verify the final file contains all previously existing sections and information, along with the new updates.

### 3. Preserve context for other agents

The progress tracker is shared context across multiple agents and development sessions.

Every agent must ensure that its updates help the next agent understand:

- What has already been completed.
- What is currently being implemented.
- What remains pending.
- Which technical decisions have been approved.
- Which files have been modified.
- Which tests have been executed and their results.
- What errors, blockers, or unresolved issues remain.
- What the next agent should work on.

Do not remove useful context merely because it was created by another agent.

### 4. Handle outdated or incorrect information carefully

If an existing entry becomes outdated:

- Update the specific entry instead of deleting its entire section.
- Preserve important historical decisions when they explain why the architecture or implementation changed.
- Clearly distinguish current decisions from superseded decisions.
- Do not silently change approved project requirements.

If an entry appears incorrect or contradictory, investigate it and document the correction. Seek approval before removing important project history.

### 5. Verify before finishing

After every progress-tracker update:

- Confirm that the file was not unintentionally overwritten.
- Confirm that all unrelated sections remain intact.
- Confirm that new progress is recorded in the correct location.
- Confirm that another agent can understand the current project state without relying on the previous agent's conversation.

**STRICT RULE: Treat `progress-tracker.md` as a shared project record that must be maintained incrementally, not as a temporary report that can be regenerated. If an update cannot be performed safely without risking existing content, stop and request approval instead of overwriting the file.**

---

## 23. Error and Blocker Handling

If the agent encounters:

- Missing requirements.
- Conflicting documentation.
- Missing dependencies.
- Database inconsistencies.
- Unexpected schema differences.
- Security vulnerabilities.
- Unclear authorization rules.
- Unexpected existing implementation.
- Deployment restrictions.
- Destructive migration requirements.

The agent must stop the affected work and report the issue.

The report must explain:

1. What was discovered.
2. Why it blocks or affects implementation.
3. Which files or components are affected.
4. The risk of continuing.
5. Recommended resolution.
6. Whether project-owner approval is required.

Do not silently invent a solution to a significant architecture or security problem.

---

## 24. Prohibited Actions

Unless explicitly approved, the agent must never:

1. Change approved architecture.
2. Change the technology stack.
3. Remove existing features.
4. Implement unrelated features.
5. Modify unrelated shared files.
6. Change user roles or permissions.
7. Add public administrator registration.
8. Remove last-active-administrator protection.
9. Expose internal notes to customers.
10. Bypass backend authorization.
11. Remove security validation.
12. Introduce an unapproved storage service.
13. Run migrations against production.
14. Delete production data.
15. Commit secrets.
16. Use production data in automated tests.
17. Commit, push, merge, or deploy without authorization.
18. Claim tests passed without executing them.
19. Claim implementation is complete without verification.
20. Rewrite planning documentation without preserving its approved content.

---

## 25. Definition of Done

A feature is complete only when all applicable conditions are satisfied:

- [ ] The supplied feature document has been followed.
- [ ] The implementation matches approved requirements.
- [ ] Changes remain within approved scope.
- [ ] Existing functionality is preserved.
- [ ] Database changes are implemented through approved migrations.
- [ ] API contracts are respected.
- [ ] Backend authorization is enforced.
- [ ] Security requirements are satisfied.
- [ ] Frontend behavior is implemented.
- [ ] Relevant unit tests pass.
- [ ] Relevant integration tests pass.
- [ ] Relevant frontend tests pass.
- [ ] Relevant E2E tests pass.
- [ ] Regression risks are reviewed.
- [ ] Linting and type checks pass.
- [ ] Documentation is updated where required.
- [ ] `progress-tracker.md` reflects actual progress.
- [ ] Outstanding issues are reported.
- [ ] Project-owner approval is obtained where required.

Not every feature requires every test category, but all applicable requirements must be verified.

---

## 26. Final Instruction

The AI coding agent must act as a disciplined contributor to the KnowBase project.

The approved planning documents define the architecture and requirements.

The supplied feature implementation Markdown document defines the immediate task.

`AGENTS.md` defines the mandatory working rules.

`progress-tracker.md` records actual project progress.

**The agent must read the documentation first, implement only the explicitly approved feature scope, preserve existing functionality, enforce security at the backend, test every relevant behavior, and obtain project-owner approval before making changes outside the authorized scope.**

When uncertain, stop and ask rather than inventing requirements or modifying unrelated parts of the project.

