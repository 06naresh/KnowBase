# KnowBase — Development Phases

## 1. Purpose

This document defines the phased implementation roadmap for KnowBase, a customer support portal with a knowledge base and FAQ management system.

The objective is to develop the application incrementally, ensuring that each phase is designed, implemented, tested, and reviewed before moving to the next major phase.

The project will follow a structured development process:

1. Project setup and architecture validation.
2. Database foundation.
3. Backend foundation and authentication.
4. Role-based authorization.
5. Ticket management.
6. Attachment management.
7. Knowledge base and FAQ management.
8. Frontend implementation.
9. Notifications and administrative features.
10. Integration, security, and testing.
11. Deployment and release.

Development must follow the approved architecture and the requirements in the other planning documents.

---

## 2. Development Principles

### 2.1 Incremental development

Implement one clearly defined feature group at a time.

Avoid generating the entire application in one large implementation step.

Each feature should have:

- Defined requirements.
- Database impact analysis.
- API contract.
- Backend implementation.
- Frontend implementation where applicable.
- Automated tests.
- Acceptance criteria.

### 2.2 Backend-first development

The backend should establish the data model, business rules, authorization, and API contracts before dependent frontend features are finalized.

Frontend development may proceed using approved API contracts and mock responses while backend work continues, provided the contracts remain consistent.

### 2.3 Security-first development

Authentication, authorization, ticket ownership, internal-note confidentiality, and attachment security must be implemented before dependent protected features are considered complete.

### 2.4 Test continuously

Do not postpone all testing until the end.

Each development phase must include appropriate unit, integration, and/or end-to-end tests.

### 2.5 Keep scope controlled

Do not add unapproved features or introduce unnecessary infrastructure.

The MVP must prioritize the core customer support workflow.

---

## 3. Project Milestones

| Milestone | Description | Completion condition |
|---|---|---|
| M0 | Planning approval | All planning documents reviewed and approved |
| M1 | Repository foundation | Project structure and development environments work |
| M2 | Database foundation | Schema and migrations are validated |
| M3 | Authentication and RBAC | Secure login and role authorization work |
| M4 | Ticket management | Core ticket lifecycle works |
| M5 | Attachments | Secure attachment upload and download work |
| M6 | Knowledge base and FAQs | Public content and admin management work |
| M7 | Frontend completion | Customer, agent, and admin interfaces work |
| M8 | Integration and quality | Security and E2E tests pass |
| M9 | Deployment | Production application is operational |

Milestones are completion gates, not fixed calendar dates.

---

## 4. Phase 0 — Documentation and Planning Approval

**Goal:** Finalize the project requirements and architecture before source-code implementation.

### Tasks

1. Review the product requirements document.
2. Review the architecture.
3. Review database design.
4. Review API contracts.
5. Review file-storage design.
6. Review security design.
7. Review frontend design.
8. Review development phases.
9. Review testing strategy.
10. Finalize root `AGENTS.md`.
11. Finalize root `progress-tracker.md`.
12. Resolve conflicting or incomplete requirements.

### Deliverables

- Approved planning documents.
- Root-level AI agent instructions.
- Root-level progress tracker.
- Approved project structure.
- Confirmed technology stack.

### Completion criteria

- [ ] All planning documents exist.
- [ ] Documents are mutually consistent.
- [ ] Database entities and relationships are reviewed.
- [ ] API contracts are reviewed.
- [ ] Security architecture is approved.
- [ ] Frontend design is approved.
- [ ] Testing strategy is approved.
- [ ] Development rules are documented.
- [ ] Explicit approval is given to begin implementation.

**Important:** No application source-code implementation should begin before Phase 0 is approved.

---

## 5. Phase 1 — Repository and Development Environment

**Goal:** Establish a clean and reproducible development environment.

### 5.1 Repository setup

Create the approved monorepo structure:

```text
KnowBase/
├── AGENTS.md
├── progress-tracker.md
├── README.md
├── .gitignore
├── .env.example
├── docs/
├── apps/
│   ├── web/
│   └── api/
├── tests/
│   └── e2e/
└── scripts/
```

Follow `architecture.md` for the detailed directory structure.

### 5.2 Backend setup

- Initialize Python project.
- Configure FastAPI.
- Configure SQLAlchemy 2.x.
- Configure Alembic.
- Configure Pydantic settings.
- Configure environment variables.
- Add basic health endpoint.
- Add structured logging.
- Configure Pytest.

### 5.3 Frontend setup

- Initialize React + TypeScript + Vite.
- Configure Tailwind CSS.
- Install and configure shadcn/ui.
- Configure React Router.
- Configure TanStack Query.
- Configure React Hook Form and Zod.
- Configure Lucide React.
- Configure Vitest and React Testing Library.
- Establish theme tokens and global styles.

### 5.4 Development configuration

Prepare:

- Local backend configuration.
- Local frontend configuration.
- Local PostgreSQL connection.
- Test database configuration.
- Environment variable examples.
- Development scripts.

### Deliverables

- Working frontend development server.
- Working FastAPI server.
- Backend health endpoint.
- Database connectivity.
- Initial frontend shell.
- Basic automated test execution.

### Completion criteria

- [ ] Repository structure matches the approved architecture.
- [ ] Frontend runs locally.
- [ ] Backend runs locally.
- [ ] Environment variables load correctly.
- [ ] Database connection works.
- [ ] Backend health endpoint responds.
- [ ] Basic frontend and backend tests pass.

---

## 6. Phase 2 — Database Foundation

**Goal:** Implement the approved PostgreSQL schema and migration workflow.

### Tasks

1. Configure SQLAlchemy models.
2. Implement the approved database entities.
3. Define primary and foreign keys.
4. Add unique constraints.
5. Add check constraints where appropriate.
6. Add indexes.
7. Configure relationships.
8. Initialize Alembic.
9. Generate the initial migration.
10. Apply migrations to the local development database.
11. Validate the resulting schema.
12. Prepare seed-data scripts.

### Core entities

The database implementation must cover the entities in `database-design.md`:

- roles
- permissions
- role_permissions
- users
- user_profiles
- ticket_categories
- tickets
- ticket_messages
- ticket_internal_notes
- ticket_assignments
- ticket_status_history
- ticket_attachments
- knowledge_categories
- knowledge_articles
- knowledge_tags
- article_tags
- faq_categories
- faqs
- notifications
- audit_logs

Authentication session storage must also be implemented as defined in the approved security architecture.

### Seed data

Prepare controlled initial data for:

- CUSTOMER, AGENT, and ADMIN roles.
- Approved permissions.
- Ticket statuses and priorities where modeled.
- Initial ticket categories.
- Initial knowledge categories.
- Initial FAQ categories.

Create administrative accounts through a secure setup or seed process. Never hardcode real credentials into source control.

### Deliverables

- SQLAlchemy models.
- Alembic configuration.
- Initial database migration.
- Seed scripts.
- Database validation tests.

### Completion criteria

- [ ] All approved tables exist.
- [ ] Relationships and constraints are correct.
- [ ] Migrations execute successfully.
- [ ] Local database schema matches the design.
- [ ] Seed data loads correctly.
- [ ] Database tests pass.

---

## 7. Phase 3 — Backend Foundation and Authentication

**Goal:** Implement a secure backend foundation and authentication workflow.

### 7.1 Backend foundation

Implement:

- FastAPI application structure.
- API versioning under `/api/v1`.
- Centralized configuration.
- Database session management.
- Common response and error handling.
- Logging.
- Health and readiness endpoints.
- Reusable dependencies.

### 7.2 Authentication features

Implement:

- User registration.
- Login.
- Access-token generation.
- Refresh-token generation.
- Refresh-token rotation.
- Session storage and revocation.
- Logout.
- Current-user endpoint.
- Password hashing.
- Password reset workflow.
- Account activation/deactivation rules.

Follow `security-design.md` for token storage, cookie configuration, and CSRF protection.

Public registration must create CUSTOMER accounts only. The backend must determine the public registration role rather than trusting a role supplied by the client.

Administrator account creation is handled through the authenticated administrator user-management workflow in Phase 4. Do not implement a public administrator registration endpoint.

### 7.3 Authentication tests

Test:

- Valid login.
- Invalid login.
- Duplicate registration.
- Expired access token.
- Expired refresh token.
- Refresh-token rotation.
- Refresh-token reuse.
- Logout.
- Password reset.
- Inactive account behavior.
- Public registration cannot create an ADMIN or AGENT account by manipulating request data.

### Deliverables

- Authentication endpoints.
- Session management.
- Password hashing utilities.
- Authentication dependencies.
- Authentication tests.

### Completion criteria

- [ ] Registration works.
- [ ] Public registration creates CUSTOMER accounts only.
- [ ] Login works.
- [ ] Protected endpoints reject unauthenticated requests.
- [ ] Access tokens expire correctly.
- [ ] Refresh rotation works.
- [ ] Logout revokes sessions.
- [ ] Password reset follows the approved security design.
- [ ] Authentication tests pass.

---

## 8. Phase 4 — RBAC and User Management

**Goal:** Enforce role-based and resource-level access control.

### Tasks

1. Implement role and permission lookup.
2. Implement reusable authorization dependencies.
3. Implement user profile endpoints.
4. Implement user listing for authorized administrators.
5. Implement user updates.
6. Implement account activation/deactivation.
7. Implement role assignment.
8. Implement permission checks.
9. Add authorization tests.

### Required security behavior

- Customers can access only their own resources.
- Agents can access only tickets permitted by assignment and queue policy.
- Administrators can perform permitted administrative operations.
- Role and permission changes must be restricted.
- Inactive accounts must lose protected access.

### Deliverables

- RBAC service and dependencies.
- User management endpoints.
- Permission enforcement.
- Authorization tests.

### Completion criteria

- [ ] All three roles are supported.
- [ ] Permission checks work.
- [ ] Customer ownership checks work.
- [ ] Agent access rules work.
- [ ] Admin access rules work.
- [ ] Unauthorized operations are rejected.
- [ ] Authorization tests pass.

### 8.1 Administrator-managed account creation and lifecycle — Approved Addition

This subsection adds the approved administrator account-management workflow to Phase 4.

Existing Phase 4 tasks and deliverables remain applicable.

#### Account creation

Implement a common administrator-managed account creation operation.

An authenticated ADMIN must be able to create:

- CUSTOMER accounts.
- AGENT accounts.
- ADMIN accounts.

All three roles must be supported through the same administrator-managed account creation workflow.

Do not create a separate public administrator registration endpoint or public administrator registration page.

The backend must validate the requested role and ensure that only an authorized administrator can create accounts through this operation.

Public registration remains CUSTOMER-only.

#### Account listing and details

Implement administrator-authorized operations to:

- List users.
- Search users.
- Filter by role and account status.
- Retrieve account details.
- Paginate user results.

The backend must ensure that only administrators can access the administrative user directory and protected account details.

#### Role assignment and changes

Implement administrator-authorized role changes.

Supported roles:

- CUSTOMER
- AGENT
- ADMIN

The backend must validate every role change and record it in the audit log.

Do not trust role values submitted by customers or agents.

#### Account activation, deactivation, and deletion

Implement the approved account lifecycle operations:

- Activate an account.
- Deactivate an account.
- Delete or soft-delete an account according to the approved retention policy.
- Restore or reactivate an account if supported by the approved lifecycle design.

Deactivation or deletion must prevent further authentication and protected access.

Revoke active sessions when the account lifecycle or security rules require it.

Preserve ticket history, messages, internal notes, assignments, and audit records according to the retention policy. Do not permanently remove records required for operational history or auditability.

#### Last-active-administrator protection

The backend must prevent operations that would leave the application without an active administrator.

Reject attempts to:

- Demote the final active administrator.
- Deactivate the final active administrator.
- Delete or soft-delete the final active administrator when doing so would leave no active administrator.

This protection must be enforced by the backend and implemented safely against concurrent requests. The frontend may provide an additional warning, but it must not be the security boundary.

#### Audit logging

Record account-management operations, including:

- User account creation.
- Administrator account creation.
- Role changes.
- Account activation.
- Account deactivation.
- Account deletion or soft deletion.
- Account restoration or reactivation, where supported.

Audit records should identify the acting administrator, affected account, action, timestamp, and safe relevant metadata.

#### Security and authorization tests

Add tests covering:

- ADMIN can create CUSTOMER accounts.
- ADMIN can create AGENT accounts.
- ADMIN can create ADMIN accounts.
- CUSTOMER cannot create accounts through administrator endpoints.
- AGENT cannot create accounts through administrator endpoints.
- Public registration cannot create an ADMIN account.
- Only ADMIN can list all users.
- Only ADMIN can change roles.
- Only ADMIN can activate, deactivate, or delete accounts.
- Account deactivation prevents authentication.
- Account deletion follows the approved retention behavior.
- Session revocation follows the approved security behavior.
- Last-active-administrator protection works.
- Concurrent requests cannot bypass last-active-administrator protection.
- All required account-management events are audited.

#### Additional completion criteria

- [ ] Admin can create CUSTOMER, AGENT, and ADMIN accounts through one admin-managed workflow.
- [ ] No public administrator registration endpoint exists.
- [ ] Public registration remains CUSTOMER-only.
- [ ] Admin can search, filter, and view users.
- [ ] Admin can change user roles.
- [ ] Admin can activate and deactivate accounts.
- [ ] Admin can perform the approved account deletion workflow.
- [ ] Account lifecycle operations revoke sessions as required.
- [ ] The last active administrator cannot be removed or demoted.
- [ ] Account-management actions are audited.
- [ ] Backend authorization and account-management tests pass.

---

## 9. Phase 5 — Ticket Management

**Goal:** Implement the primary customer support workflow.

### 9.1 Ticket creation

Implement:

- Ticket creation.
- Subject and description validation.
- Category selection.
- Priority rules.
- Initial status.
- Ticket ownership.
- Creation timestamps.

### 9.2 Ticket retrieval

Implement:

- Customer ticket list.
- Customer ticket details.
- Agent queue.
- Agent ticket details.
- Admin ticket listing.
- Search and filtering.
- Sorting and pagination.

Apply role and resource authorization to every endpoint.

### 9.3 Ticket lifecycle

Implement the approved statuses:

- OPEN
- IN_PROGRESS
- WAITING_FOR_CUSTOMER
- RESOLVED
- CLOSED

Implement valid transition rules.

Reject unsupported state changes.

### 9.4 Ticket messages

Implement:

- Customer public replies.
- Agent public replies.
- Message history.
- Message author and timestamp.
- Public message visibility.

Implement internal notes separately from public messages.

### 9.5 Ticket assignment

Implement:

- Accept ticket.
- Assign ticket.
- Reassign ticket.
- Assignment history.
- Assignment authorization.

### 9.6 Ticket history

Record:

- Status changes.
- Assignment changes.
- Priority changes.
- Relevant lifecycle events.

### Deliverables

- Ticket CRUD and lifecycle endpoints.
- Message endpoints.
- Internal-note endpoints.
- Assignment endpoints.
- History endpoints.
- Ticket integration tests.

### Completion criteria

- [ ] Customers can create tickets.
- [ ] Customers can view only their own tickets.
- [ ] Customers can send public replies.
- [ ] Agents can manage authorized tickets.
- [ ] Agents can add internal notes.
- [ ] Internal notes are never exposed to customers.
- [ ] Ticket status transitions are validated.
- [ ] Assignment history is recorded.
- [ ] Administrators can manage tickets.
- [ ] Ticket tests pass.

---

## 10. Phase 6 — Attachment Management

**Goal:** Implement secure file upload and download using PostgreSQL BYTEA.

### Approved MVP limits

- Maximum file size: 2 MB.
- Maximum attachments per ticket: 3.
- Allowed formats: PDF, PNG, JPG, JPEG.
- Binary storage: PostgreSQL BYTEA.
- Metadata: separate attachment records.

### Tasks

1. Implement storage service abstraction.
2. Implement attachment metadata model.
3. Implement upload endpoint.
4. Validate file size.
5. Validate extension.
6. Validate MIME type.
7. Validate file signature.
8. Enforce attachment count.
9. Implement authorized attachment listing.
10. Implement authorized download.
11. Add safe response headers.
12. Implement attachment deletion rules where permitted.

### Security requirements

- Customers may access attachments only for their own tickets.
- Agents may access attachments only for authorized tickets.
- Administrators may access attachments according to their permissions.
- Never expose direct database storage URLs.
- Never rely on local filesystem persistence.

### Deliverables

- Attachment API endpoints.
- Storage service.
- Attachment validation utilities.
- Attachment tests.

### Completion criteria

- [ ] Valid attachments upload successfully.
- [ ] Oversized files are rejected.
- [ ] Unsupported files are rejected.
- [ ] Signature mismatches are rejected.
- [ ] Attachment limits are enforced.
- [ ] Unauthorized downloads are rejected.
- [ ] Attachment tests pass.

---

## 11. Phase 7 — Knowledge Base and FAQ Management

**Goal:** Implement public help content and administrative content management.

### 11.1 Knowledge base

Implement:

- Knowledge category management.
- Article creation.
- Article editing.
- Article publication.
- Article unpublishing.
- Article archiving.
- Tag management.
- Article search.
- Related articles.
- Public article retrieval.

Only published articles should be accessible through public endpoints.

### 11.2 FAQ management

Implement:

- FAQ category management.
- FAQ creation.
- FAQ editing.
- FAQ ordering.
- FAQ publication.
- FAQ unpublishing.
- Public FAQ retrieval.
- FAQ search.

### 11.3 Content security

- Validate content input.
- Sanitize permitted rich HTML.
- Safely render article and FAQ content.
- Prevent unauthorized publication.
- Record administrative changes where required.

### Deliverables

- Knowledge base APIs.
- FAQ APIs.
- Administrative content-management APIs.
- Content validation tests.

### Completion criteria

- [ ] Administrators can manage knowledge categories.
- [ ] Administrators can create and edit articles.
- [ ] Publication status is enforced.
- [ ] Public users see only published articles.
- [ ] Administrators can manage FAQs.
- [ ] Public FAQ retrieval works.
- [ ] Content security tests pass.

---

## 12. Phase 8 — Frontend Public Website and Authentication

**Goal:** Build the public-facing website and authentication experience.

### Tasks

1. Implement the design-token system.
2. Implement global theme styles.
3. Implement light and dark mode.
4. Implement public navigation.
5. Implement home page.
6. Implement knowledge listing.
7. Implement article details.
8. Implement FAQ pages.
9. Implement login.
10. Implement registration.
11. Implement forgot-password and reset-password screens.
12. Integrate authentication APIs.
13. Add responsive layouts.
14. Add component tests.

### Design requirements

Follow `frontend-design.md`.

Maintain the approved warm off-white, blush-pink, coral, magenta, and burgundy visual identity.

### Deliverables

- Public website.
- Authentication pages.
- Shared UI components.
- Theme system.
- Frontend tests.

### Completion criteria

- [ ] Public pages work.
- [ ] Knowledge-base browsing works.
- [ ] FAQ browsing works.
- [ ] Authentication forms work.
- [ ] Authentication state is handled securely.
- [ ] Theme switching works.
- [ ] Responsive layouts work.
- [ ] Frontend tests pass.

---

## 13. Phase 9 — Customer Portal

**Goal:** Build the complete customer support experience.

### Tasks

1. Implement customer layout.
2. Implement customer dashboard.
3. Implement ticket list.
4. Implement ticket creation.
5. Implement ticket details.
6. Implement public conversation thread.
7. Implement attachment upload and download.
8. Implement ticket replies.
9. Implement ticket reopening where permitted.
10. Implement customer profile.
11. Implement notifications view.
12. Add role-aware route guards.
13. Add component and integration tests.

### Deliverables

- Customer dashboard.
- Ticket management screens.
- Attachment UI.
- Profile and notification screens.

### Completion criteria

- [ ] Customer dashboard displays correct information.
- [ ] Ticket creation works.
- [ ] Ticket list and details work.
- [ ] Public replies work.
- [ ] Attachments work.
- [ ] Ticket ownership is respected.
- [ ] Internal notes are not displayed.
- [ ] Customer workflows pass E2E tests.

---

## 14. Phase 10 — Agent Portal

**Goal:** Build the support-agent workspace.

### Tasks

1. Implement agent layout and navigation.
2. Implement agent dashboard.
3. Implement ticket queue.
4. Implement filters and search.
5. Implement ticket workspace.
6. Implement public reply editor.
7. Implement internal-note editor.
8. Implement assignment controls.
9. Implement status and priority controls.
10. Implement attachment viewing.
11. Implement ticket history.
12. Implement notifications.
13. Add agent component and E2E tests.

### Deliverables

- Agent dashboard.
- Ticket queue.
- Ticket workspace.
- Assignment controls.
- Internal-note interface.

### Completion criteria

- [ ] Agents can view authorized queues.
- [ ] Agents can accept and manage tickets.
- [ ] Agents can send public replies.
- [ ] Agents can add internal notes.
- [ ] Internal notes are clearly distinguished.
- [ ] Status and priority changes work.
- [ ] Unauthorized ticket access is rejected.
- [ ] Agent workflows pass E2E tests.

---

## 15. Phase 11 — Admin Portal

**Goal:** Implement administrative management features.

### Tasks

1. Implement admin layout.
2. Implement admin dashboard.
3. Implement user management.
4. Implement role and permission management.
5. Implement ticket administration.
6. Implement ticket category management.
7. Implement knowledge category management.
8. Implement article management.
9. Implement FAQ management.
10. Implement audit-log viewer.
11. Implement analytics views.
12. Implement approved settings screens.
13. Add admin tests.

### Deliverables

- Admin dashboard.
- User and role management.
- Ticket administration.
- Knowledge and FAQ management.
- Audit-log interface.
- Analytics screens.

### Completion criteria

- [ ] Admin dashboard works.
- [ ] User management works.
- [ ] Role and permission restrictions work.
- [ ] Ticket administration works.
- [ ] Knowledge and FAQ management works.
- [ ] Audit logs are accessible only to authorized administrators.
- [ ] Admin workflows pass E2E tests.

### 15.1 Administrator account-management frontend — Approved Addition

This subsection supplements the existing user-management tasks in Phase 11.

#### User directory

Implement an administrator-only user directory with:

- Search by user name or email.
- Filtering by role.
- Filtering by account status.
- Pagination.
- Account details.
- Clear role and status indicators.

#### Account creation interface

Implement one account creation form in the admin dashboard.

The form must allow an administrator to create:

- CUSTOMER accounts.
- AGENT accounts.
- ADMIN accounts.

The role selector must be part of this common administrator-managed workflow.

Do not create a separate public administrator registration page or endpoint.

The form must follow the approved API contract for account fields, validation, and credential handling.

#### Role management interface

Implement role changes through the account details or user-management interface.

Before a role change, show the existing role and proposed role and require confirmation.

Refresh the displayed account information only after the backend confirms the change.

#### Account lifecycle interface

Implement administrator controls for:

- Activation.
- Deactivation.
- Approved deletion or soft deletion.
- Restoration or reactivation, where supported.

Require confirmation for deactivation and destructive actions.

Clearly communicate whether an action deactivates, soft-deletes, or permanently erases an account. Follow the backend retention policy.

#### Last-active-administrator feedback

If an administrator attempts an operation that would remove the final active administrator, display the backend rejection clearly.

The frontend may disable or warn about an obviously unsafe action when the relevant information is available, but the backend remains authoritative.

#### Session and permission refresh

After account-management actions:

- Refresh affected user data.
- Invalidate relevant cached data.
- Respond to changed permissions and revoked sessions.
- Redirect an administrator if their own account no longer has access.

Do not rely on hiding UI elements as a substitute for backend authorization.

#### Account-management audit visibility

Where supported by the existing audit-log API, display account-management events with:

- Acting administrator.
- Affected account.
- Action.
- Timestamp.
- Safe event metadata.

Audit history must be read-only.

#### Frontend tests

Test:

- Admin can create all three account roles.
- The same account creation workflow supports CUSTOMER, AGENT, and ADMIN.
- Public registration does not expose administrator creation.
- Admin can search and filter users.
- Admin can view account details.
- Admin can change roles.
- Admin can activate and deactivate accounts.
- Admin can perform the approved deletion workflow.
- Last-active-administrator errors are displayed correctly.
- Successful changes refresh the user directory.
- Failed operations do not incorrectly update displayed account state.
- CUSTOMER and AGENT users cannot access the admin user-management interface.
- Frontend role checks do not replace backend authorization.

---

## 16. Phase 12 — Notifications and Final Integration

**Goal:** Complete cross-feature behavior and improve the overall experience.

### Tasks

1. Implement notification creation rules.
2. Implement notification retrieval.
3. Implement read/unread state.
4. Integrate ticket events with notifications.
5. Integrate assignment events with notifications.
6. Integrate relevant administrative events.
7. Verify frontend cache invalidation.
8. Verify all API contracts.
9. Review error handling.
10. Verify responsive behavior.
11. Review accessibility.
12. Complete integration testing.

Email notifications may be introduced if a suitable email provider is configured. They are not required to complete the initial in-app notification MVP unless separately approved.

### Deliverables

- Notification APIs.
- Notification UI.
- Integrated ticket and notification workflows.
- Cross-feature integration tests.

### Completion criteria

- [ ] Required notification events are generated.
- [ ] Users see only their own notifications.
- [ ] Read/unread state works.
- [ ] Frontend updates correctly after mutations.
- [ ] Cross-feature integration tests pass.

---

## 17. Phase 13 — Security, Performance, and Quality Assurance

**Goal:** Validate the complete application before production deployment.

### 17.1 Backend testing

- Unit tests.
- API integration tests.
- Database tests.
- Authentication tests.
- Authorization tests.
- Ticket lifecycle tests.
- Attachment tests.
- Content-management tests.

### 17.2 Frontend testing

- Component tests.
- Form validation tests.
- Authentication tests.
- Role-aware navigation tests.
- Theme tests.
- Loading/error state tests.

### 17.3 End-to-end testing

Use Playwright to test:

- Public knowledge-base browsing.
- FAQ browsing.
- Customer registration and login.
- Customer ticket creation.
- Customer ticket replies.
- Customer attachment upload and download.
- Agent ticket assignment.
- Agent public replies.
- Agent internal notes.
- Admin user management.
- Admin content management.
- Customer access restrictions.
- Theme switching.
- Responsive navigation.

### 17.4 Security review

Verify:

- JWT validation.
- Refresh-token rotation.
- Logout and revocation.
- CSRF protection.
- CORS restrictions.
- RBAC.
- Resource ownership.
- Internal-note confidentiality.
- Attachment validation.
- Rate limiting.
- Input validation.
- Secure headers.
- Secrets management.

### 17.5 Performance review

Review:

- Database query efficiency.
- Pagination.
- API response times.
- Frontend bundle size.
- Unnecessary network requests.
- Rendering performance.
- Connection pooling.

### Deliverables

- Passing automated test suites.
- Security review results.
- Performance findings.
- Fixed critical and high-severity defects.
- Release-readiness report.

### Completion criteria

- [ ] Backend tests pass.
- [ ] Frontend tests pass.
- [ ] Playwright E2E tests pass.
- [ ] Critical security findings are resolved.
- [ ] High-severity defects are resolved or explicitly accepted.
- [ ] No known customer/internal-note confidentiality issue remains.
- [ ] Production configuration is reviewed.
- [ ] Release approval is obtained.

### 17.6 Administrator account-management security verification — Approved Addition

In addition to the existing security review, verify:

- [ ] Only authenticated ADMIN users can create accounts through the administrator account-management API.
- [ ] ADMIN creation is available through the admin dashboard's common account creation workflow.
- [ ] No public administrator registration endpoint is available.
- [ ] Public registration cannot create AGENT or ADMIN accounts through manipulated request data.
- [ ] CUSTOMER and AGENT users cannot list all users or access administrator account-management operations.
- [ ] Role changes are authorized and audited.
- [ ] Account activation and deactivation are authorized and audited.
- [ ] Deactivated accounts cannot authenticate.
- [ ] Account deletion follows the approved retention policy.
- [ ] Required session revocation occurs after account lifecycle changes.
- [ ] The final active administrator cannot be demoted, deactivated, or deleted.
- [ ] Concurrent account-management requests cannot bypass last-active-administrator protection.
- [ ] Audit records cannot be edited or deleted through the ordinary admin interface.
- [ ] Frontend authorization controls are not treated as the security boundary.

---

## 18. Phase 14 — Deployment and Production Release

**Goal:** Deploy KnowBase using separate Vercel projects and a Neon PostgreSQL production database.

### 18.1 Production database

- Create the production Neon PostgreSQL project.
- Configure the production database.
- Create or configure the application database role.
- Configure secure connection strings.
- Enable TLS and appropriate pooling.
- Apply Alembic migrations.
- Create initial administrator account securely.
- Verify database constraints and indexes.

Never use production credentials in local development or commit them to Git.

### 18.2 Backend deployment

Create a separate Vercel project for the FastAPI backend.

Configure:

- Python runtime and dependencies.
- Correct application entry point.
- Production database URL.
- JWT signing configuration.
- Cookie and CSRF settings.
- CORS allowed origins.
- Rate-limit configuration.
- Logging.
- Environment variables.

Verify:

- Health endpoint.
- Authentication endpoints.
- Database connectivity.
- Ticket endpoints.
- Attachment endpoints.
- Production cookie behavior.

### 18.3 Frontend deployment

Create a separate Vercel project for the React frontend.

Configure:

- Correct frontend root directory.
- Build command.
- Output directory.
- Production API base URL.
- Public environment variables.
- SPA route fallback behavior where required.
- Security headers.

Verify public pages and authenticated application routes.

### 18.4 Integration verification

Test the deployed frontend against the deployed backend.

Verify:

- Login and logout.
- Refresh-token behavior.
- CORS and CSRF.
- Ticket creation.
- Ticket replies.
- Internal-note restrictions.
- Attachment upload/download.
- Knowledge-base and FAQ access.
- Admin operations.
- Mobile usability.

### 18.5 Production release

- Review logs.
- Verify backups and database recovery options.
- Confirm environment separation.
- Confirm administrator access.
- Document deployment URLs.
- Document known limitations.
- Create a release tag or release record.

### Completion criteria

- [ ] Production database is connected.
- [ ] Backend is deployed.
- [ ] Frontend is deployed.
- [ ] Production environment variables are configured.
- [ ] Migrations have been applied.
- [ ] Authentication works on deployed domains.
- [ ] CORS and CSRF work correctly.
- [ ] Core user workflows work.
- [ ] Security checks pass.
- [ ] Release documentation is complete.

---

## 19. MVP Scope Control

### Required for MVP

- User registration and login.
- Customer, agent, and admin roles.
- JWT authentication and refresh-session management.
- Backend RBAC and resource-level authorization.
- Customer ticket creation and tracking.
- Agent ticket queue and management.
- Public ticket replies.
- Separate internal notes.
- Ticket assignment and status history.
- Secure attachment upload and download.
- Knowledge base.
- FAQ management.
- Admin user management.
- Audit logs for important actions.
- In-app notifications.
- Responsive frontend.
- Light and dark themes.
- Automated backend, frontend, and E2E tests.
- Separate Vercel frontend/backend deployment.
- Neon PostgreSQL production database.

### Future enhancements

Do not implement these unless separately approved:

- Real-time WebSocket updates.
- AI-powered ticket classification.
- AI-generated suggested replies.
- Advanced analytics.
- SLA automation.
- Customer satisfaction surveys.
- Advanced email integrations.
- External object storage migration.
- Multi-language support.
- Advanced reporting exports.
- Third-party CRM integrations.

---

## 20. Risk Management

| Risk | Impact | Mitigation |
|---|---|---|
| Database schema changes late in development | High | Review schema before implementation and use Alembic |
| Insecure token storage | High | Follow the approved refresh-cookie architecture |
| Internal-note data leakage | Critical | Separate storage and API contracts; test customer access |
| Incorrect ticket ownership checks | Critical | Centralize authorization and add negative tests |
| Vercel serverless limitations | Medium | Avoid in-memory persistence and local file storage |
| Neon connection exhaustion | Medium | Configure pooling and bounded connection usage |
| Attachment abuse | High | Enforce strict file validation and limits |
| UI/backend contract mismatch | Medium | Use the approved API contract as the integration reference |
| Uncontrolled feature growth | Medium | Enforce MVP scope and approval gates |
| Free-tier service limitations | Medium | Monitor quotas, limits, and provider terms |

Free-tier availability and limits can change. Verify current provider terms and quotas before deployment. Do not assume that free services provide unlimited production capacity.

---

## 21. Progress Tracking Rules

Update the root `progress-tracker.md` whenever a development task is completed.

Each task should record:

- Phase number.
- Task name.
- Status.
- Files created or modified.
- Tests executed.
- Test results.
- Known issues.
- Pending dependencies.
- Completion date.

Use these statuses:

- `NOT_STARTED`
- `IN_PROGRESS`
- `BLOCKED`
- `IN_REVIEW`
- `COMPLETED`

Do not mark a task completed solely because files were generated. Completion requires validation against the relevant acceptance criteria.

---

## 22. AI Coding Agent Execution Rules

All AI coding agents must:

1. Read root `AGENTS.md` before starting work.
2. Read the relevant project planning documents before implementing a feature.
3. Check `progress-tracker.md` to understand the current phase and completed work.
4. Work only on the explicitly assigned phase or task.
5. Avoid unrelated modifications.
6. Preserve existing architecture and naming conventions.
7. Implement tests alongside features.
8. Run relevant tests before marking work complete.
9. Report all modified files and validation results.
10. Update `progress-tracker.md` only as authorized by the project workflow.
11. Stop and request clarification when requirements conflict.
12. Never skip a security requirement to accelerate implementation.
13. Never claim a test passed without actually executing it.
14. Never begin a later phase while required dependencies remain incomplete.

The Team Lead or project owner must approve major architecture changes and phase transitions where required.

---

## 23. Final Development Principle

KnowBase must be developed through small, verifiable, secure increments.

**Every phase must produce a working and testable result, satisfy its acceptance criteria, and preserve the approved architecture before the project advances to the next phase.**

