

# KnowBase — Testing Strategy

## 1. Purpose

This document defines the complete testing strategy for KnowBase, a customer support portal with a knowledge base and FAQ management system.

The objective is to ensure that every feature is functional, secure, reliable, and consistent with the approved architecture.

Testing must cover:

- Backend business logic.
- API contracts.
- Database operations.
- Authentication and authorization.
- Ticket management.
- Attachment storage.
- Knowledge base and FAQ functionality.
- Frontend components and workflows.
- Cross-role access restrictions.
- Security and privacy.
- Production deployment behavior.

Testing must be performed continuously throughout development rather than postponed until the final release.

---

## 2. Testing Technology Stack

| Testing area | Technology | Purpose |
|---|---|---|
| Backend unit testing | Pytest | Test individual backend functions and services |
| API integration testing | HTTPX | Test FastAPI endpoints |
| Database testing | Pytest + PostgreSQL | Validate persistence and constraints |
| Frontend unit testing | Vitest | Test frontend logic |
| Component testing | React Testing Library | Test React components |
| Browser automation | Playwright | Test complete user workflows |
| API documentation validation | OpenAPI | Verify generated API contracts |
| Static frontend checks | TypeScript compiler | Detect type errors |
| Backend code quality | Ruff | Linting and formatting |
| Frontend code quality | ESLint | Linting |
| Accessibility testing | axe-core / Playwright | Detect common accessibility issues |

Use compatible stable versions and lock dependency versions.

---

## 3. Testing Principles

### 3.1 Test early

Write tests alongside implementation.

A feature must not be considered complete simply because its UI or API endpoint exists.

### 3.2 Test behavior

Focus on observable behavior and business requirements rather than implementation details.

### 3.3 Test negative scenarios

For every permission or validation rule, include tests that demonstrate what must be rejected.

### 3.4 Isolate test environments

Tests must not modify production data.

Use separate test configuration and a dedicated test database.

### 3.5 Reproducibility

Tests must be repeatable and must not depend on manually created records, execution order, or developer-specific state.

### 3.6 No false success

Never mark a test as passing unless it was actually executed and its result was verified.

---

## 4. Testing Levels

KnowBase will use the following testing levels:

| Level | Scope | Primary tools |
|---|---|---|
| Unit | Individual functions, services, and components | Pytest, Vitest |
| Integration | Database and API interactions | Pytest, HTTPX |
| Component | React component behavior | React Testing Library |
| End-to-end | Complete browser workflows | Playwright |
| Security | Authentication, authorization, privacy, and input handling | Pytest, HTTPX, Playwright |
| Regression | Previously implemented functionality | All relevant suites |
| Deployment verification | Production configuration and workflows | Playwright, HTTPX |

---

## 5. Test Project Structure

### 5.1 Backend tests

Backend tests must remain under `apps/api/tests/`.

Suggested structure:

```text
apps/api/tests/
├── conftest.py
├── unit/
│   ├── test_auth_service.py
│   ├── test_password_service.py
│   ├── test_ticket_service.py
│   ├── test_permission_service.py
│   ├── test_attachment_service.py
│   └── test_content_service.py
├── integration/
│   ├── test_auth_api.py
│   ├── test_users_api.py
│   ├── test_tickets_api.py
│   ├── test_messages_api.py
│   ├── test_internal_notes_api.py
│   ├── test_assignments_api.py
│   ├── test_attachments_api.py
│   ├── test_knowledge_api.py
│   ├── test_faq_api.py
│   └── test_admin_api.py
├── security/
│   ├── test_auth_security.py
│   ├── test_authorization.py
│   ├── test_ticket_ownership.py
│   ├── test_internal_note_privacy.py
│   ├── test_attachment_security.py
│   ├── test_input_security.py
│   └── test_rate_limiting.py
└── factories/
    ├── user_factory.py
    ├── ticket_factory.py
    └── attachment_factory.py
```

Adapt the structure to actual implementation needs without creating unnecessary empty files.

### 5.2 Frontend tests

Frontend tests must remain under `apps/web/`.

Suggested structure:

```text
apps/web/
└── src/
    ├── features/
    │   ├── auth/
    │   │   └── __tests__/
    │   ├── tickets/
    │   │   └── __tests__/
    │   ├── knowledge/
    │   │   └── __tests__/
    │   └── faqs/
    │       └── __tests__/
    └── test/
        ├── setup.ts
        ├── mocks/
        └── utilities/
```

Keep tests close to the features they validate.

### 5.3 End-to-end tests

Playwright tests must remain under the root `tests/e2e/` directory.

Suggested structure:

```text
tests/e2e/
├── auth/
│   ├── registration.spec.ts
│   ├── login.spec.ts
│   └── logout.spec.ts
├── customer/
│   ├── dashboard.spec.ts
│   ├── ticket-creation.spec.ts
│   ├── ticket-details.spec.ts
│   ├── ticket-replies.spec.ts
│   └── attachments.spec.ts
├── agent/
│   ├── dashboard.spec.ts
│   ├── ticket-queue.spec.ts
│   ├── assignment.spec.ts
│   ├── public-replies.spec.ts
│   └── internal-notes.spec.ts
├── admin/
│   ├── user-management.spec.ts
│   ├── role-management.spec.ts
│   ├── knowledge-management.spec.ts
│   └── faq-management.spec.ts
├── security/
│   ├── role-access.spec.ts
│   ├── ticket-ownership.spec.ts
│   └── internal-note-isolation.spec.ts
├── fixtures/
│   ├── auth.fixture.ts
│   └── test-data.fixture.ts
└── playwright.config.ts
```

---

## 6. Test Environment Strategy

Maintain separate environments for development, automated testing, and production.

| Environment | Database | Purpose |
|---|---|---|
| Local development | Local PostgreSQL | Developer implementation |
| Automated testing | Dedicated test PostgreSQL database | Automated test execution |
| Production | Neon PostgreSQL | Live application |

### 6.1 Test database rules

- Never use the production database for automated tests.
- Use a dedicated database or isolated test schema.
- Apply migrations before integration tests.
- Use deterministic test data.
- Roll back or clean up test data safely.
- Avoid tests that depend on execution order.
- Do not assume that local PostgreSQL and Neon behave identically in every operational detail.

### 6.2 Environment variables

Use a separate test configuration.

Example:

```env
TEST_DATABASE_URL=postgresql+psycopg://test_user:test_password@localhost:5432/knowbase_test
```

This is a placeholder. Real test credentials must remain outside source control.

The test configuration must fail safely if it detects a production database URL.

---

## 7. Backend Unit Testing

Use Pytest for backend unit tests.

### 7.1 Authentication services

Test:

- Password hashing.
- Password verification.
- Invalid password handling.
- Access-token creation.
- Access-token validation.
- Refresh-token generation.
- Refresh-token hashing.
- Expiration handling.
- Token rotation logic.
- Session revocation.

### 7.2 Permission services

Test:

- Role lookup.
- Permission lookup.
- Role-permission mapping.
- Permission inheritance or aggregation if implemented.
- Inactive-user restrictions.
- Unauthorized role changes.

### 7.3 Ticket services

Test:

- Ticket creation.
- Ticket ownership.
- Ticket status transitions.
- Priority updates.
- Ticket reopening rules.
- Assignment and reassignment.
- Ticket history creation.
- Message creation.
- Internal-note creation.

### 7.4 Attachment services

Test:

- File-size validation.
- Extension validation.
- MIME validation.
- File-signature validation.
- Attachment-count validation.
- UUID generation.
- Metadata persistence.
- Binary persistence and retrieval.

### 7.5 Content services

Test:

- Knowledge article creation.
- Article publication.
- Article unpublishing.
- Category assignment.
- Tag association.
- FAQ creation and editing.
- Public visibility rules.
- Content validation and sanitization.

### Unit test requirements

- Tests must be independent.
- Mock external dependencies where appropriate.
- Do not mock the function or behavior that the test is supposed to validate.
- Test both successful and unsuccessful outcomes.

---

## 8. Backend API Integration Testing

Use HTTPX with FastAPI's test application integration.

Test endpoints against a real test database where persistence or database behavior matters.

### 8.1 Authentication API

Test:

- Registration.
- Duplicate registration.
- Login.
- Invalid credentials.
- Current-user endpoint.
- Access-token expiration.
- Refresh-token rotation.
- Refresh-token reuse detection.
- Logout.
- Password reset.

### 8.2 User API

Test:

- Profile retrieval.
- Profile updates.
- User listing.
- User creation or activation where permitted.
- Role assignment.
- User deactivation.
- Unauthorized administrative operations.

### 8.3 Ticket API

Test:

- Ticket creation.
- Ticket listing.
- Ticket details.
- Ticket updates.
- Status transitions.
- Priority changes.
- Ticket reopening.
- Search and filters.
- Sorting.
- Pagination.

### 8.4 Message API

Test:

- Customer public replies.
- Agent public replies.
- Message retrieval.
- Author information.
- Message ordering.
- Empty and invalid messages.

### 8.5 Internal-note API

Test:

- Agent internal-note creation.
- Authorized admin access.
- Internal-note retrieval.
- Customer access rejection.
- Separation from public message responses.

### 8.6 Assignment API

Test:

- Ticket acceptance.
- Assignment.
- Reassignment.
- Assignment history.
- Unauthorized assignment attempts.

### 8.7 Attachment API

Test:

- Valid upload.
- Invalid upload.
- Oversized upload.
- Unsupported format.
- Attachment listing.
- Authorized download.
- Unauthorized download.
- Attachment deletion where supported.

### 8.8 Knowledge and FAQ API

Test:

- Public article listing.
- Article search.
- Article details.
- Unpublished article rejection for public users.
- Admin article creation and editing.
- FAQ listing.
- FAQ search.
- FAQ category filtering.
- Admin FAQ management.

---

## 9. Database Testing

Database integration tests must verify both application behavior and database-level integrity.

### Test cases

- Primary-key uniqueness.
- Foreign-key constraints.
- Unique email constraints.
- Role-permission relationships.
- Ticket ownership relationships.
- Ticket-message relationships.
- Internal-note relationships.
- Assignment history relationships.
- Attachment metadata and binary consistency.
- Knowledge article and tag relationships.
- FAQ category relationships.
- Audit-log persistence.
- Transaction rollback.
- Migration execution.

Test database migrations from a clean state and verify that the resulting schema matches the approved database design.

Where practical, also test upgrading from the previous migration revision.

---

## 10. Authentication and Authorization Security Testing

Security testing is mandatory for KnowBase.

### 10.1 Authentication tests

Verify:

- Unauthenticated users cannot access protected endpoints.
- Invalid JWT signatures are rejected.
- Expired access tokens are rejected.
- Wrong issuer or audience is rejected.
- Invalid signing algorithms are rejected.
- Refresh tokens are validated server-side.
- Rotated refresh tokens cannot be reused.
- Logout revokes the session.
- Password reset invalidates existing sessions.
- Inactive accounts cannot continue protected operations.

### 10.2 Authorization tests

Verify the following matrix:

| Operation | Customer | Agent | Admin |
|---|---|---|---|
| Create own ticket | Allow | As permitted | Allow |
| View own ticket | Allow | If authorized | Allow |
| View another customer's ticket | Deny | If authorized | Allow |
| Send public reply | Own ticket | Authorized ticket | Allow |
| Add internal note | Deny | Authorized ticket | Allow |
| View internal notes | Deny | Authorized ticket | Allow |
| Assign ticket | Deny | If permitted | Allow |
| Manage users | Deny | Deny by default | Allow |
| Manage roles | Deny | Deny | Allow |
| Manage knowledge articles | Deny | Deny by default | Allow |
| View audit logs | Deny | Deny by default | Allow |

The exact permissions must match the approved RBAC configuration.

### 10.3 Ticket ownership tests

Create at least two customers with separate tickets.

Verify that:

- Customer A can view their ticket.
- Customer A cannot view Customer B's ticket.
- Customer A cannot update Customer B's ticket.
- Customer A cannot download Customer B's attachment.
- Customer A cannot retrieve Customer B's message history.
- Changing a ticket ID in the request does not bypass authorization.

Use both valid and invalid resource identifiers.

### 10.4 Internal-note confidentiality tests

This is a critical security area.

Verify that:

- Customers cannot call internal-note endpoints.
- Customer ticket responses exclude internal notes.
- Customer conversation history excludes internal notes.
- Customer notifications do not contain internal-note content.
- Public search and exports exclude internal notes.
- Internal notes are visible only to authorized agents and administrators.

A successful test must prove that internal content is absent from customer responses, not merely hidden in the UI.

---

## 11. Attachment Security Testing

Follow the approved `file-storage-design.md` limits.

| Test | Expected result |
|---|---|
| PDF within 2 MB | Accept |
| PNG within 2 MB | Accept |
| JPG within 2 MB | Accept |
| JPEG within 2 MB | Accept |
| File above 2 MB | Reject |
| Unsupported extension | Reject |
| Incorrect MIME type | Reject |
| File signature mismatch | Reject |
| More than 3 attachments | Reject |
| Unauthorized ticket upload | Reject |
| Unauthorized attachment download | Reject |
| Missing attachment | Return appropriate not-found response |

Additional tests:

- Malicious filenames.
- Path traversal attempts.
- Double extensions.
- Empty files.
- Corrupt files.
- Incorrect content headers.
- Concurrent uploads that could exceed the attachment limit.

Test attachment-count enforcement under concurrent requests so that the limit cannot be bypassed by simultaneous uploads.

---

## 12. Frontend Unit and Component Testing

Use Vitest and React Testing Library.

### 12.1 Shared components

Test:

- Buttons.
- Inputs.
- Select controls.
- Dialogs.
- Dropdowns.
- Cards.
- Badges.
- Accordions.
- Pagination.
- Data tables.
- Toast notifications.
- Theme toggle.

### 12.2 Authentication components

Test:

- Login form validation.
- Registration form validation.
- Password reset forms.
- Loading state.
- API error display.
- Authentication state initialization.
- Logout behavior.

### 12.3 Ticket components

Test:

- Ticket cards.
- Status badges.
- Priority badges.
- Ticket filters.
- Ticket forms.
- Conversation display.
- Public reply editor.
- Internal-note editor.
- Attachment uploader.
- Attachment list.

Verify that internal-note components are not rendered in customer views.

### 12.4 Knowledge and FAQ components

Test:

- Search.
- Article cards.
- Article content rendering.
- FAQ accordion behavior.
- Category navigation.
- Empty search results.
- Loading and error states.

### 12.5 Role-aware navigation

Test that:

- Customers see customer navigation.
- Agents see agent navigation.
- Administrators see admin navigation.
- Unauthorized navigation options are not displayed.

Remember that these tests validate frontend behavior only. Backend authorization must be tested separately.

---

## 13. End-to-End Testing with Playwright

Playwright is the primary tool for validating complete user workflows in a real browser.

### 13.1 Browser coverage

Use Chromium as the primary CI browser.

Add Firefox and WebKit testing where practical and supported by the available CI resources.

Test desktop and mobile viewport configurations.

### 13.2 Test accounts

Use isolated test accounts:

- `customer_test`
- `agent_test`
- `admin_test`

These are test identities, not production credentials.

Create test accounts and seed data through a controlled test setup process.

Never commit real passwords or production account credentials.

### 13.3 Customer workflows

**Registration and login**

- Register a customer.
- Reject duplicate registration.
- Log in successfully.
- Display the customer dashboard.
- Log out successfully.

**Ticket creation**

- Open the create-ticket page.
- Enter subject and description.
- Select a category.
- Upload valid attachments.
- Submit the ticket.
- Verify ticket creation.
- Verify the ticket appears in the customer's list.

**Ticket conversation**

- Open a ticket.
- Submit a public reply.
- Verify the reply appears in the conversation.
- Verify status and activity information.

**Ticket access restrictions**

- Attempt to open another customer's ticket.
- Attempt to retrieve another customer's attachment.
- Attempt to access internal notes.
- Verify all unauthorized operations are rejected.

### 13.4 Agent workflows

- Log in as an agent.
- Open the agent dashboard.
- View the permitted ticket queue.
- Accept or assign a ticket.
- Open ticket details.
- Send a public reply.
- Add an internal note.
- Change ticket status.
- Change priority where permitted.
- View assignment history.
- Download an authorized attachment.

Verify that internal notes remain inaccessible to customers.

### 13.5 Admin workflows

- Log in as administrator.
- Open the admin dashboard.
- View users.
- Update permitted user information.
- Manage roles and permissions.
- Create a ticket category.
- Create a knowledge article.
- Publish the article.
- Verify it appears publicly.
- Create and publish an FAQ.
- Review audit logs.

### 13.6 Theme and responsive workflows

- Switch from light to dark mode.
- Verify theme persistence after reload.
- Navigate using desktop layout.
- Navigate using mobile layout.
- Verify dialogs and forms remain usable.
- Verify there is no unintended horizontal page overflow.

### 13.7 Playwright assertions

Prefer user-visible locators:

- `getByRole`
- `getByLabel`
- `getByText`
- `getByPlaceholder`
- `getByTestId` only where appropriate

Avoid fragile selectors tied to implementation-specific CSS classes.

Do not use arbitrary long sleep statements to wait for application behavior. Use Playwright's automatic waiting, explicit conditions, and appropriate network or UI assertions.

---

## 14. API Contract and Validation Testing

The generated FastAPI OpenAPI specification must be reviewed against `api-contracts.md`.

Verify:

- Endpoint paths.
- HTTP methods.
- Request schemas.
- Response schemas.
- Authentication requirements.
- Permission requirements.
- Error responses.
- Pagination conventions.
- Validation behavior.

Tests should detect accidental API changes.

Any intentional breaking API change must be reflected in the planning documentation and reviewed before implementation.

---

## 15. Rate Limiting and Abuse Testing

Test rate limits for:

- Login.
- Password reset requests.
- Refresh operations.
- Ticket creation.
- Public search.
- Attachment upload.

Verify:

- Limits are enforced.
- Appropriate `429` responses are returned.
- `Retry-After` is included where practical.
- Limits work across multiple serverless instances when a shared rate-limit store is configured.
- Legitimate users are not unnecessarily blocked.

Do not claim distributed rate limiting is tested if the test environment uses only in-memory counters.

---

## 16. Accessibility Testing

Use automated accessibility checks with axe-core and Playwright, supplemented by manual review.

Validate:

- Color contrast.
- Form labels.
- Keyboard navigation.
- Focus visibility.
- Dialog accessibility.
- Accordion accessibility.
- Heading hierarchy.
- Screen-reader announcements.
- Accessible names for interactive controls.
- Mobile touch target usability.

Target WCAG 2.2 AA.

Automated checks cannot detect every accessibility problem. Include manual keyboard and screen-reader review for important workflows.

---

## 17. Performance Testing

Performance testing should cover the most important application operations.

### Backend

Review:

- API response time.
- Database query count.
- Pagination performance.
- Ticket search performance.
- Attachment upload and download behavior.
- Database connection usage.

### Frontend

Review:

- Initial page load.
- JavaScript bundle size.
- Route transitions.
- Dashboard loading.
- Ticket-list rendering.
- Article rendering.
- Mobile performance.

### Database

Review:

- Query plans for frequently used queries.
- Index effectiveness.
- Connection pooling.
- Slow queries.
- Large conversation histories.

Performance thresholds should be established after measuring the deployed environment and expected MVP traffic.

---

## 18. Test Data Management

Use factories or fixtures to generate test data consistently.

Recommended test entities:

- Customers.
- Agents.
- Administrators.
- Ticket categories.
- Tickets.
- Public messages.
- Internal notes.
- Assignments.
- Attachments.
- Knowledge articles.
- FAQs.
- Notifications.

Requirements:

- Generate unique email addresses.
- Avoid hardcoded production credentials.
- Isolate test records.
- Clean up test data.
- Ensure tests do not depend on execution order.
- Create only the data required for each test.
- Do not use personal or production customer data in test environments.

---

## 19. CI Quality Gates

Automated validation must be executed before merging significant changes.

### Backend checks

- Dependency installation.
- Ruff linting.
- Formatting verification.
- Type checking where configured.
- Database migration validation.
- Pytest unit tests.
- Pytest integration tests.
- Security tests.

### Frontend checks

- Dependency installation.
- ESLint.
- TypeScript compilation.
- Production build.
- Vitest component tests.
- Accessibility checks where configured.

### E2E checks

- Start or connect to the test backend.
- Start or connect to the test frontend.
- Prepare isolated test data.
- Execute Playwright workflows.
- Capture failure screenshots and traces.
- Publish test results as CI artifacts where available.

### Merge requirements

A change should not be considered ready for merge until:

- Required tests pass.
- Linting passes.
- Type checking passes.
- Production build succeeds.
- Relevant migrations are validated.
- Security-sensitive changes have appropriate tests.
- The change has been reviewed according to project workflow.

Do not skip failing checks without documenting the failure and obtaining approval.

---

## 20. Suggested Test Commands

Final command names must match the actual package scripts and Python configuration created during implementation.

### Backend

```bash
# Run all backend tests
pytest apps/api/tests -v

# Run unit tests
pytest apps/api/tests/unit -v

# Run integration tests
pytest apps/api/tests/integration -v

# Run security tests
pytest apps/api/tests/security -v

# Run linting
ruff check apps/api

# Check formatting
ruff format --check apps/api
```

### Frontend

Run commands from `apps/web/`:

```bash
# Run frontend unit and component tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run linting
npm run lint

# TypeScript validation and production build
npm run build
```

### End-to-end

Run commands from the root project directory:

```bash
# Execute all Playwright tests
npx playwright test

# Run with browser UI
npx playwright test --ui

# Run a specific test group
npx playwright test tests/e2e/customer

# View the HTML report
npx playwright show-report
```

These commands are proposed conventions. Configure the corresponding scripts and paths consistently during project setup.

---

## 21. Test Coverage Targets

Use coverage as a quality indicator, not as a substitute for meaningful assertions.

Suggested initial targets:

| Area | Target |
|---|---:|
| Backend overall statement coverage | 80% |
| Critical authentication and authorization services | 90% |
| Ticket lifecycle services | 85% |
| Attachment validation services | 90% |
| Frontend overall coverage | 75% |
| Critical frontend workflows | 85% |

Coverage must include meaningful behavior and negative cases.

Do not write meaningless tests simply to increase coverage percentages.

---

## 22. Defect Severity and Handling

Classify defects using the following severity levels.

| Severity | Description | Required action |
|---|---|---|
| Critical | Data exposure, privilege escalation, authentication bypass, or major data corruption | Block release and fix immediately |
| High | Major feature failure or serious security weakness | Fix before release unless explicitly accepted |
| Medium | Significant usability or functional issue with a workaround | Fix before release where practical |
| Low | Minor visual or noncritical behavior issue | Schedule for appropriate follow-up |

Every defect should include:

- Description.
- Reproduction steps.
- Expected behavior.
- Actual behavior.
- Severity.
- Affected feature.
- Test evidence.
- Resolution status.

Security and privacy defects must never be downgraded merely to meet a release deadline.

---

## 23. Release Readiness Checklist

Before production release, verify:

### Backend

- [ ] Backend unit tests pass.
- [ ] API integration tests pass.
- [ ] Database tests pass.
- [ ] Authentication tests pass.
- [ ] Authorization tests pass.
- [ ] Ticket lifecycle tests pass.
- [ ] Attachment tests pass.
- [ ] Knowledge and FAQ tests pass.

### Frontend

- [ ] Frontend unit tests pass.
- [ ] Component tests pass.
- [ ] TypeScript compilation succeeds.
- [ ] Linting passes.
- [ ] Production build succeeds.
- [ ] Theme switching works.
- [ ] Responsive layouts work.
- [ ] Accessibility checks are reviewed.

### End-to-end

- [ ] Customer workflows pass.
- [ ] Agent workflows pass.
- [ ] Admin workflows pass.
- [ ] Ticket ownership restrictions pass.
- [ ] Internal-note confidentiality tests pass.
- [ ] Attachment authorization tests pass.
- [ ] Authentication and logout work on deployed domains.

### Security and deployment

- [ ] Production secrets are configured securely.
- [ ] Production database is separate from test databases.
- [ ] CORS configuration is reviewed.
- [ ] CSRF protection works.
- [ ] HTTPS is enabled.
- [ ] Secure cookie settings are enabled.
- [ ] Rate limiting is configured.
- [ ] Debug mode is disabled.
- [ ] Critical and high-severity defects are resolved or formally accepted.
- [ ] Database backup and recovery arrangements are reviewed.

---

## 24. AI Coding Agent Testing Rules

Every AI coding agent working on KnowBase must:

1. Read this document before adding or modifying tests.
2. Read the relevant feature documentation before implementing tests.
3. Add tests alongside new functionality.
4. Add negative tests for authorization and validation rules.
5. Use isolated test databases and test accounts.
6. Never run automated tests against production data.
7. Never commit test credentials or secrets.
8. Never delete or weaken an existing test just to make a build pass.
9. Never mock security checks in a way that bypasses the behavior being tested.
10. Run relevant tests after modifications.
11. Report exact commands and actual results.
12. Record failing or skipped tests honestly.
13. Update `progress-tracker.md` according to the approved project workflow.
14. Stop and report when a security requirement cannot be verified.

A generated test file is not proof that a feature works. The test must execute successfully.

---

## 25. Final Testing Principle

KnowBase must be validated from the perspective of every user role and every security boundary.

**A feature is complete only when its expected behavior, failure conditions, permissions, data integrity, and security requirements have been tested and verified.**

---

## 26. Approved Addition — Administrator-Managed Account Lifecycle Testing

This section adds test requirements for the approved administrator-managed account lifecycle. It supplements the existing authentication, authorization, database, API, frontend, E2E, security, and release-testing requirements above.

It does not replace or weaken any existing test requirement.

### 26.1 Account-management behavior to verify

The administrator dashboard must support:

- Creating CUSTOMER accounts.
- Creating AGENT accounts.
- Creating ADMIN accounts.
- Listing and viewing user accounts.
- Searching and filtering users.
- Updating permitted account information.
- Assigning and changing user roles.
- Activating and deactivating accounts.
- Deleting or soft-deleting accounts according to the approved retention policy.
- Restoring accounts where restoration is supported.
- Reviewing account-management audit events.

The same administrator-managed account creation workflow must support all three roles.

There must not be a separate public administrator registration process.

Public registration must create CUSTOMER accounts only. The backend must determine the public registration role rather than trusting a role supplied by the client.

The first administrator must be provisioned through the approved secure bootstrap process. Subsequent administrator accounts must be created by an authenticated administrator through the dashboard's common account-management workflow.

### 26.2 Account-management service unit tests

Add unit tests for the account-management service.

Test successful operations:

- Create a CUSTOMER account as an administrator.
- Create an AGENT account as an administrator.
- Create an ADMIN account as an administrator.
- Update permitted user fields.
- Change CUSTOMER to AGENT.
- Change AGENT to ADMIN.
- Change ADMIN to AGENT when last-active-admin protection permits it.
- Activate a previously deactivated account.
- Deactivate an eligible account.
- Soft-delete an eligible account.
- Restore an account where supported.

Test unsuccessful operations:

- Reject an unsupported role.
- Reject a missing or invalid email address.
- Reject duplicate email addresses.
- Reject invalid account data.
- Reject unauthorized role changes.
- Reject account creation when required fields are missing.
- Reject operations against nonexistent users.
- Reject prohibited changes to the last active administrator.
- Reject attempts to authenticate an inactive or deleted account.

Verify that password hashing, account status, role assignment, and other account attributes are handled consistently with the approved authentication and database designs.

### 26.3 Account-management API integration tests

Test the administrator account-management API using HTTPX and the dedicated PostgreSQL test database.

Verify:

| Scenario | Expected result |
|---|---|
| ADMIN creates CUSTOMER | Account created with CUSTOMER role |
| ADMIN creates AGENT | Account created with AGENT role |
| ADMIN creates ADMIN | Account created with ADMIN role |
| ADMIN lists users | Authorized user list returned |
| ADMIN views user details | Authorized account details returned |
| ADMIN changes a user's role | Role updated and persisted |
| ADMIN activates a user | Account becomes active |
| ADMIN deactivates a user | Account becomes inactive |
| ADMIN deletes a user | Approved deletion behavior applied |
| ADMIN restores a user | Restoration allowed where supported |
| CUSTOMER calls admin user API | Rejected |
| AGENT calls admin user API | Rejected |
| Unauthenticated caller calls admin user API | Rejected |
| Public registration submits ADMIN role | Role escalation rejected; public account remains CUSTOMER |
| Public registration submits AGENT role | Role escalation rejected; public account remains CUSTOMER |

Also verify:

- Correct HTTP status codes.
- Correct response schemas.
- Validation error responses.
- Duplicate-account handling.
- Pagination, filtering, and sorting.
- No password hashes, refresh tokens, or other sensitive account information in responses.
- No accidental disclosure of internal account-management data.
- Transaction rollback if an account-management operation fails partway through.

The tests must use the actual approved API contracts. Do not invent or silently introduce a separate public administrator-registration endpoint.

### 26.4 Role assignment and authorization security tests

Test every account-management operation against all three roles.

| Operation | CUSTOMER | AGENT | ADMIN |
|---|---|---|---|
| Create CUSTOMER through admin API | Deny | Deny | Allow |
| Create AGENT through admin API | Deny | Deny | Allow |
| Create ADMIN through admin API | Deny | Deny | Allow |
| List all users | Deny | Deny | Allow |
| View administrative user details | Deny | Deny | Allow |
| Change user roles | Deny | Deny | Allow |
| Activate/deactivate users | Deny | Deny | Allow |
| Delete/restore users | Deny | Deny | Allow |
| View account-management audit logs | Deny | Deny by default | Allow |

Verify that:

- Hiding administrative UI controls does not count as authorization.
- Direct API calls from CUSTOMER and AGENT accounts are rejected.
- Changing request payloads cannot grant administrative privileges.
- A customer cannot register as an administrator by supplying `"role": "ADMIN"`.
- An agent cannot promote their own account.
- An administrator cannot bypass backend validation by manually modifying the frontend request.
- Authorization is enforced on every protected account-management endpoint.
- A user's current role and active status are checked according to the approved session and authorization design.

### 26.5 Last-active-administrator protection tests

This is a critical account-management security requirement.

The system must never allow the last active administrator to be removed from administrative access.

Test the following cases:

1. With two active administrators, one administrator can deactivate the other if the operation leaves at least one active administrator.
2. With two active administrators, one administrator can demote the other if the operation leaves at least one active administrator.
3. With only one active administrator, that administrator cannot deactivate their own account.
4. With only one active administrator, that administrator cannot demote themselves to CUSTOMER or AGENT.
5. With only one active administrator, that administrator cannot delete or soft-delete themselves in a way that removes the final active administrator.
6. An administrator cannot deactivate or demote another administrator if doing so would leave zero active administrators.
7. A previously inactive administrator does not count as an active administrator.
8. A deleted or disabled administrator does not count as an active administrator.
9. The protection applies to direct API requests, not only dashboard interactions.

**Concurrency testing is mandatory.**

Create a test scenario with two active administrators attempting simultaneous operations that would remove the remaining administrative access.

Verify that:

- The database transaction or locking strategy prevents both operations from succeeding.
- The final database state always contains at least one active administrator.
- A losing concurrent operation receives a controlled error response.
- No partial role or status changes are committed.
- The protection remains effective under real PostgreSQL transaction behavior.

Do not validate this rule only through mocked service tests. Include database-backed integration tests.

### 26.6 Session revocation and account lifecycle tests

Account status and role changes must be tested against authentication and session behavior.

Verify:

- Deactivating a user revokes their active sessions according to the approved session design.
- Deleting or soft-deleting a user revokes their active sessions.
- A deactivated user cannot log in.
- A deactivated user cannot refresh an existing session.
- A revoked refresh token cannot be reused.
- An existing session cannot continue protected operations after account deactivation when the approved authorization/session design requires immediate enforcement.
- Role changes are reflected in subsequent authorization checks.
- A user demoted from ADMIN cannot continue using administrator permissions through stale session claims.
- A user promoted to ADMIN receives permissions only after the approved authentication and authorization refresh mechanism takes effect.
- Logout and account lifecycle revocation remain correctly distinguishable in audit records.

Tests must reflect the actual approved session strategy and must not assume that changing a JWT claim automatically invalidates an already-issued token.

### 26.7 Audit logging tests

Every administrator-managed account lifecycle operation must generate the required audit event.

Test audit events for:

- CUSTOMER account creation.
- AGENT account creation.
- ADMIN account creation.
- Account detail updates where audit logging is required.
- Role assignment.
- Role changes.
- Account activation.
- Account deactivation.
- Account deletion or soft deletion.
- Account restoration.
- Rejected last-active-administrator operations where security audit policy requires recording them.

Verify that audit records contain the appropriate actor, target account, action, timestamp, and relevant before/after values where permitted by the audit design.

Verify that:

- Audit records persist with the corresponding successful operation.
- Failed transactions do not leave misleading success records.
- Audit logs cannot be modified or deleted by ordinary users.
- Sensitive values such as passwords, password hashes, tokens, and secrets are never written to audit logs.
- CUSTOMER and AGENT accounts cannot retrieve administrator audit records.
- Audit history remains available when an account is deactivated or soft-deleted.

### 26.8 Database integrity tests for account management

Add database tests for:

- Unique user email constraints.
- Valid role references or role constraints.
- Account status consistency.
- User-to-session relationships.
- Session revocation persistence.
- Audit-log actor and target references.
- Soft-deletion fields and timestamps where implemented.
- Account restoration behavior.
- Foreign-key behavior when deleting accounts.
- Preservation of ticket history and audit history after account deactivation or soft deletion.
- Transactional protection against removing the last active administrator.

Verify that account deletion does not unintentionally destroy ticket messages, internal notes, assignments, or audit history that must be retained under the approved retention policy.

Do not assume that permanent deletion is permitted for every account. Test permanent erasure only where the approved retention and privacy policy explicitly allows it.

### 26.9 Frontend component tests

Add React Testing Library tests for the administrator user-management interface.

Test:

- User list rendering.
- User search and filtering.
- Role labels and role selection.
- Account creation form.
- CUSTOMER account creation.
- AGENT account creation.
- ADMIN account creation.
- Account editing form.
- Role-change confirmation.
- Activation and deactivation confirmation.
- Delete confirmation.
- Restore action where supported.
- Loading states.
- Empty states.
- API error messages.
- Permission-denied states.
- Last-active-administrator error handling.
- Successful operation notifications.
- Updated user data after successful mutations.

Verify that the account creation interface supports all three roles for an authorized administrator.

Verify that customer-facing registration does not expose an administrator or agent role selector.

Frontend tests must not be treated as a replacement for backend authorization tests.

### 26.10 Playwright administrator account-management workflows

Add or extend `tests/e2e/admin/user-management.spec.ts`.

Test complete workflows:

**Create accounts**

- Log in as an administrator.
- Open the user-management page.
- Create a CUSTOMER account.
- Verify that the account appears in the user list with the CUSTOMER role.
- Create an AGENT account.
- Verify that the account appears with the AGENT role.
- Create an ADMIN account.
- Verify that the account appears with the ADMIN role.

**View and search accounts**

- Search for an existing account.
- Filter users by role.
- Open a user detail view.
- Verify that displayed information matches the account.

**Change roles**

- Change a CUSTOMER to AGENT.
- Verify the updated role.
- Change an eligible AGENT to ADMIN.
- Verify that the updated role is persisted.
- Attempt a prohibited last-active-administrator role change.
- Verify that the operation is rejected and a useful message is shown.

**Account lifecycle**

- Deactivate an eligible account.
- Verify that the account is shown as inactive.
- Verify that the account cannot authenticate.
- Reactivate the account where supported.
- Verify that the account can authenticate again.
- Perform the approved deletion or soft-deletion workflow.
- Verify that retained historical records remain available to authorized administrators.

**Last active administrator**

- Prepare a test environment with exactly one active administrator.
- Attempt to deactivate that administrator.
- Verify that the UI displays the backend rejection.
- Attempt to demote that administrator.
- Verify that the operation is rejected.
- Verify that the final active administrator remains unchanged.

**Role-based restrictions**

- Log in as CUSTOMER and attempt to access the admin user-management route.
- Log in as AGENT and attempt to access the admin user-management route.
- Attempt direct API operations using CUSTOMER and AGENT sessions.
- Verify that access is rejected by the backend.

**Audit history**

- Perform account creation and role-change operations.
- Open the audit log interface.
- Verify that corresponding events appear with the correct actor and target account.

Playwright tests must use isolated test accounts and must not alter real administrator accounts.

### 26.11 Test fixture and bootstrap requirements

Test setup must provide a controlled way to create the initial administrator required by administrative workflow tests.

Requirements:

- Use test-only bootstrap credentials.
- Keep test credentials outside source control.
- Never reuse production administrator credentials.
- Create separate CUSTOMER, AGENT, and ADMIN test identities.
- Create additional administrators when testing last-active-administrator protections.
- Reset test state between independent test cases.
- Ensure concurrent administrator tests use isolated test data.
- Ensure test cleanup never removes or changes production data.

The test bootstrap mechanism must not become a publicly accessible production administrator-registration endpoint.

### 26.12 Account-management release acceptance criteria

The account-management feature must not be considered complete until:

- [ ] An administrator can create CUSTOMER accounts.
- [ ] An administrator can create AGENT accounts.
- [ ] An administrator can create ADMIN accounts.
- [ ] All three roles use the same administrator-managed account creation workflow.
- [ ] Public registration creates CUSTOMER accounts only.
- [ ] No public administrator-registration endpoint exists.
- [ ] CUSTOMER and AGENT accounts cannot access administrator account-management APIs.
- [ ] Administrators can view, search, and filter accounts.
- [ ] Administrators can change user roles.
- [ ] Administrators can activate and deactivate accounts.
- [ ] Deletion follows the approved retention policy.
- [ ] Account lifecycle changes revoke sessions as required.
- [ ] The last active administrator cannot be removed, deactivated, deleted, or demoted.
- [ ] Concurrent operations cannot remove all active administrators.
- [ ] Account-management operations generate the required audit events.
- [ ] Historical ticket and audit records are preserved according to retention requirements.
- [ ] Backend unit and integration tests pass.
- [ ] Authorization and security tests pass.
- [ ] Frontend component tests pass.
- [ ] Playwright account-management workflows pass.
- [ ] Relevant database integrity tests pass.

**Final rule:** Administrator account management is a security-sensitive feature. It must be verified at service, API, database, browser, and concurrency levels. A successful dashboard interaction alone is not sufficient evidence that account management is secure.

