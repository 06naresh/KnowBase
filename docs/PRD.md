# KnowBase — Product Requirements Document (PRD)

**Project Name:** KnowBase  
**Document:** Product Requirements Document  
**Version:** 1.0  
**Status:** Approved Baseline  
**Project Type:** Full-Stack Customer Support Portal  
**Frontend:** React + TypeScript + Vite  
**Backend:** FastAPI  
**Database:** PostgreSQL (Local: pgAdmin 4 / Production: Neon)  
**Deployment:** Vercel  
**E2E Testing:** Playwright

---

# 1. Project Overview

## 1.1 Introduction

KnowBase is a web-based customer support and knowledge management platform that enables organizations to manage customer support requests through a centralized portal.

Customers can submit support tickets, attach files, communicate with support agents, and track the progress of their requests.

Support agents can manage ticket queues, assign tickets, respond to customers, update ticket statuses, and maintain support communication.

Administrators can manage users, roles, ticket categories, knowledge articles, FAQs, and platform activities through a dedicated administration portal.

The platform will also provide a public knowledge base where visitors can search for solutions before submitting support requests.

## 1.2 Problem Statement

Organizations frequently manage customer support through disconnected communication channels, emails, spreadsheets, and manual processes.

This creates several problems:

- Customers cannot easily track their support requests.
- Support agents struggle to organize and prioritize tickets.
- Ticket conversations become difficult to maintain.
- File attachments are not centrally organized.
- Frequently asked questions are repeatedly answered.
- Knowledge articles are difficult to maintain.
- Administrators lack centralized visibility into support activities.

KnowBase aims to solve these problems by providing a centralized, role-based customer support platform with an integrated knowledge management system.

## 1.3 Product Vision

To build a secure, accessible, and user-friendly customer support platform that simplifies communication between customers and support teams while reducing repetitive support requests through a centralized knowledge base.

---

# 2. Project Objectives

The primary objectives are:

1. Provide customers with a self-service support portal.
2. Allow customers to create and track support tickets.
3. Enable secure file attachments.
4. Provide support agents with centralized ticket management.
5. Implement role-based access control.
6. Provide real-time-on-refresh visibility into ticket conversations and status changes.
7. Provide administrators with user and content management capabilities.
8. Build a CMS-managed knowledge base and FAQ section.
9. Provide searchable support documentation.
10. Maintain ticket activity history and administrative audit records.
11. Deploy the application using free-tier services wherever practical.
12. Establish automated testing for critical application workflows.

---

# 3. Project Scope

## 3.1 In-Scope Features

The initial release will include:

### A. Authentication and Authorization

- Customer registration.
- User login and logout.
- JWT-based authentication.
- Access token and refresh token handling.
- Secure password hashing.
- Role-based authorization.
- Protected frontend routes.
- Backend permission enforcement.
- User profile management.
- Password recovery workflow.

### B. Customer Portal

- Customer dashboard.
- Create support tickets.
- View personal tickets.
- View individual ticket details.
- Attach files to tickets.
- Respond to agent messages.
- View conversation history.
- Track ticket status.
- View ticket priority.
- Reopen eligible resolved tickets.
- Search knowledge articles and FAQs.
- Manage profile information.

### C. Support Agent Portal

- Agent dashboard.
- View assigned tickets.
- View unassigned ticket queues.
- Search tickets.
- Filter tickets by status.
- Filter tickets by priority.
- Filter tickets by category.
- Assign tickets to agents.
- Update ticket priority.
- Update ticket status.
- Respond to customers.
- Add internal notes.
- View attachment files.
- View ticket activity history.
- Access knowledge base articles.

### D. Administrator Portal

- Administrative dashboard.
- View platform statistics.
- Manage customers.
- Create and manage agent accounts.
- Activate and deactivate accounts.
- Assign user roles.
- View all support tickets.
- Assign tickets to agents.
- Manage ticket categories.
- Manage ticket priorities and statuses where permitted.
- Manage knowledge articles.
- Manage knowledge categories and tags.
- Manage FAQs.
- View audit logs.
- Manage platform settings.

### E. Knowledge Base and CMS

- Public knowledge base homepage.
- Knowledge article listing.
- Knowledge article detail pages.
- Article search.
- Article categories.
- Article tags.
- Create articles.
- Edit articles.
- Publish and unpublish articles.
- Archive articles.
- FAQ creation and management.
- FAQ categorization.
- FAQ search.
- Related article suggestions.

### F. File Management

- Upload ticket attachments.
- Validate file extensions.
- Validate MIME types.
- Validate file signatures.
- Enforce file size limits.
- Store attachment metadata in PostgreSQL.
- Store attachment contents using PostgreSQL BYTEA.
- Download authorized attachments.
- Restrict unauthorized file access.

### G. Notifications

- In-app notifications.
- Notify customers when agents respond.
- Notify customers when ticket status changes.
- Notify agents about ticket assignments.
- Notify agents about new tickets in their queues.

### H. Audit and Activity Tracking

- Record important administrative actions.
- Record ticket status changes.
- Record ticket assignment changes.
- Track important account-management actions.
- Maintain ticket activity history.

---

# 4. User Roles and Permissions

KnowBase will initially support three primary roles.

## 4.1 Customer

Customers can:

- Register and authenticate.
- View their own dashboard.
- Create support tickets.
- View their own tickets.
- Upload permitted attachments.
- Download attachments they are authorized to access.
- Reply to ticket conversations.
- View agent responses.
- Track ticket status.
- Reopen eligible resolved tickets.
- Search public knowledge articles.
- View FAQs.
- Update their profile.

Customers cannot:

- Access another customer's tickets.
- View internal agent notes.
- Assign tickets to agents.
- Change their own role.
- Access administrative functionality.
- Publish knowledge articles.

## 4.2 Support Agent

Agents can:

- Authenticate through the agent portal.
- View their assigned tickets.
- View unassigned ticket queues.
- Accept or assign tickets according to permissions.
- Respond to customers.
- Add internal notes.
- Change ticket status.
- Change ticket priority.
- View ticket attachments when authorized.
- View customer information necessary for support.
- Search the knowledge base.
- View their ticket activity.

Agents cannot:

- Manage administrator accounts.
- Change their own role.
- Access unrestricted administrative settings.
- View another agent's restricted information unless permitted.
- Publish or manage CMS content unless explicitly granted permission.

## 4.3 Administrator

Administrators can:

- Access the administration portal.
- Manage customer accounts.
- Create and manage agent accounts.
- Assign roles.
- Activate and deactivate accounts.
- View all tickets.
- Assign tickets.
- Manage ticket categories.
- Manage knowledge articles.
- Manage FAQs.
- Manage knowledge categories.
- View audit logs.
- Access administrative analytics.
- Manage permitted platform settings.

Administrative actions must be recorded in audit logs.

## 4.4 Authorization Principle

The backend must enforce permissions independently of frontend visibility.

Hiding a button or page is not sufficient authorization.

Every protected API operation must verify:

1. Authentication.
2. User role.
3. Required permission.
4. Resource ownership or assignment where applicable.
5. Resource-specific access rules.

---

# 5. Ticket Management Requirements

## 5.1 Ticket Creation

Customers must be able to create tickets containing:

- Subject.
- Description.
- Category.
- Priority.
- Optional attachments.

The system must automatically generate:

- Unique ticket identifier.
- Ticket creation timestamp.
- Initial ticket status.
- Customer relationship.
- Ticket activity record.

Initial ticket status: OPEN.

## 5.2 Ticket Statuses

The initial ticket lifecycle will support:

| Status | Description |
|---|---|
| OPEN | Newly created ticket |
| IN_PROGRESS | Agent is working on the issue |
| WAITING_FOR_CUSTOMER | Additional customer information is required |
| RESOLVED | Agent considers the issue resolved |
| CLOSED | Ticket is completed |

The backend must validate allowed status transitions.

Customers must not be permitted to make arbitrary status changes.

## 5.3 Ticket Priorities

| Priority | Description |
|---|---|
| LOW | Minor issue |
| MEDIUM | Normal support request |
| HIGH | Important issue requiring attention |
| URGENT | Critical issue requiring immediate attention |

The backend must validate priority changes based on user permissions.

## 5.4 Ticket Conversations

Each ticket must support multiple messages.

Messages must contain:

- Message identifier.
- Ticket identifier.
- Sender identifier.
- Message content.
- Creation timestamp.
- Message visibility classification.

Two message visibility types will be supported:

- PUBLIC: Visible to the customer and authorized support personnel.
- INTERNAL: Visible only to authorized support personnel.

Internal notes must never be exposed through customer-facing API responses.

## 5.5 Ticket Assignment

The system must support:

- Unassigned tickets.
- Agent assignment.
- Agent reassignment.
- Assignment history.
- Assignment timestamps.
- Assignment notifications.

Only authorized agents and administrators can perform assignment operations.

---

# 6. Knowledge Base and CMS Requirements

## 6.1 Public Knowledge Base

The public knowledge base must allow visitors to:

- Browse published articles.
- Search articles.
- Browse categories.
- View individual articles.
- Read FAQs.
- Access related articles.
- Navigate to the support ticket creation page.

## 6.2 Article Management

Administrators must be able to:

- Create articles.
- Edit existing articles.
- Save articles as drafts.
- Publish articles.
- Unpublish articles.
- Archive articles.
- Assign categories.
- Assign tags.
- Define article titles and slugs.
- Manage article content.

Article statuses:

- DRAFT
- PUBLISHED
- ARCHIVED

Only published articles should be publicly accessible.

## 6.3 FAQ Management

Administrators must be able to:

- Create FAQs.
- Edit FAQs.
- Delete or archive FAQs.
- Assign FAQ categories.
- Reorder FAQs.
- Publish and unpublish FAQs.

Public visitors must be able to search and browse published FAQs.

---

# 7. File Upload Requirements

## 7.1 Initial Storage Architecture

The initial implementation will use Neon PostgreSQL for production file storage.

Attachment contents will be stored using PostgreSQL BYTEA.

The local development environment will use PostgreSQL managed through pgAdmin 4.

Cloud object storage will not be required for the initial MVP.

The application must use a storage abstraction to allow future migration to object storage without changing ticket business logic.

## 7.2 Initial Upload Restrictions

| Restriction | Initial value |
|---|---|
| Maximum file size | 2 MB |
| Maximum files per ticket | 3 |
| Allowed extensions | PDF, PNG, JPG, JPEG |
| Storage | PostgreSQL BYTEA |
| Access | Authenticated and authorized users |

These restrictions should be configurable through backend settings.

## 7.3 Security Requirements

The application must:

- Validate file extensions.
- Validate MIME types.
- Verify file signatures.
- Reject prohibited file types.
- Sanitize filenames.
- Generate unique attachment identifiers.
- Enforce file size restrictions.
- Verify ticket access before downloading.
- Prevent direct exposure of stored file contents.
- Avoid trusting browser-supplied MIME types.

File validation must happen on the backend.

---

# 8. Frontend Requirements

## 8.1 Technology

The frontend must use:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- React Router.
- TanStack Query.
- React Hook Form.
- Zod.
- Lucide React.

## 8.2 Application Interfaces

The application must provide separate navigation experiences for:

1. Public visitors.
2. Customers.
3. Support agents.
4. Administrators.

Each authenticated role must have access only to permitted screens and functionality.

## 8.3 UI/UX Design Requirements

The visual design must follow the supplied Dribbble reference:

https://cdn.dribbble.com/userupload/15952323/file/original-7ee8f1567d4dc1dd25e20c392d144eb2.png?resize=1024x768&vertical=center

The design direction must include:

- Warm off-white backgrounds.
- Soft blush-pink sections.
- Coral and magenta gradient accents.
- Deep burgundy headings.
- Rounded white cards.
- Subtle shadows.
- Clean spacing.
- Rounded buttons and input fields.
- Minimal navigation.
- Rounded FAQ accordions.

The theme must remain consistent across all application portals.

## 8.4 Responsive Design

The frontend must support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

The interface must adapt navigation, dashboards, tables, forms and ticket conversations to smaller screens.

## 8.5 Theme Support

The application must provide:

- Light mode as the default.
- Dark mode.
- A user-accessible theme toggle.
- Consistent design tokens across both themes.
- Persistent theme preference.

## 8.6 Accessibility

The frontend must support:

- Keyboard navigation.
- Accessible form labels.
- Visible focus indicators.
- Appropriate color contrast.
- Accessible dialogs.
- Screen-reader-friendly controls.
- Semantic HTML.

---

# 9. Backend Requirements

## 9.1 Technology

The backend must use:

- Python.
- FastAPI.
- SQLAlchemy 2.x.
- Pydantic.
- Alembic.
- PostgreSQL.
- Pytest.
- HTTPX.

## 9.2 Backend Architecture

The backend must use a modular architecture separating:

- API routes.
- Request and response schemas.
- Database models.
- Business services.
- Repository/data access.
- Authentication.
- Authorization.
- File storage.
- Configuration.
- Database connection management.

Business logic must not be implemented directly inside API route handlers.

## 9.3 API Requirements

All application APIs must use a versioned REST API.

Base path:

`/api/v1/`

API responses must be consistent and provide meaningful HTTP status codes.

The backend must support:

- Request validation.
- Response validation.
- Pagination.
- Filtering.
- Sorting.
- Error handling.
- Authentication.
- Authorization.
- Database transaction management.

---

# 10. Database Requirements

## 10.1 Database Technology

PostgreSQL will be used in both environments.

Development:
- Local PostgreSQL.
- pgAdmin 4 for database administration.

Production:
- Neon PostgreSQL.

SQLAlchemy will manage database interactions.

Alembic will manage schema migrations.

## 10.2 Database Design Principles

The database must:

- Use appropriate primary keys.
- Define foreign-key relationships.
- Use unique constraints where required.
- Use indexes for frequently queried fields.
- Maintain referential integrity.
- Avoid unnecessary data duplication.
- Store timestamps consistently in UTC.
- Use appropriate deletion policies.
- Support transaction-safe operations.

## 10.3 Initial Database Entities

The initial design will include the following logical entities:

1. Users.
2. Roles.
3. Permissions.
4. Role permissions.
5. User profiles.
6. Tickets.
7. Ticket categories.
8. Ticket statuses.
9. Ticket priorities.
10. Ticket messages.
11. Ticket attachments.
12. Ticket assignments.
13. Ticket internal notes.
14. Ticket status history.
15. Knowledge categories.
16. Knowledge articles.
17. Knowledge tags.
18. Article tags.
19. FAQs.
20. FAQ categories.
21. Notifications.
22. Audit logs.

Exact columns, constraints, indexes and relationships will be defined in database-design.md.

---

# 11. Authentication and Security Requirements

## 11.1 Authentication

The system must support:

- Customer registration.
- Login.
- Logout.
- Access-token generation.
- Refresh-token rotation.
- Token expiration.
- Password hashing.
- Password recovery.

JWT authentication must use secure token handling.

For browser sessions, prefer secure HTTP-only cookies with appropriate CSRF protection.

## 11.2 Password Security

Passwords must:

- Never be stored in plaintext.
- Be hashed using Argon2id.
- Meet configurable password-strength requirements.
- Be protected against brute-force login attempts.

## 11.3 Authorization

The backend must implement RBAC.

Permissions must be checked on every protected endpoint.

## 11.4 Application Security

The application must address:

- SQL injection.
- Cross-site scripting.
- Cross-site request forgery.
- Broken access control.
- Insecure direct object references.
- Unauthorized file downloads.
- Credential exposure.
- Rate limiting.
- CORS configuration.
- Sensitive information leakage.

---

# 12. Non-Functional Requirements

## 12.1 Performance

- APIs should return responses efficiently.
- Ticket lists must support pagination.
- Database queries must use appropriate indexes.
- Large file downloads must not unnecessarily load entire files into application memory.
- Frontend routes should load efficiently.
- Knowledge base searches should remain responsive for the expected MVP dataset.

## 12.2 Reliability

- Database transactions must be handled safely.
- API failures must return appropriate error responses.
- The application must not depend on in-memory serverless state.
- Important operations must be recoverable where practical.
- Ticket messages and status changes must not be silently lost.

## 12.3 Scalability

The application should be structured to allow future additions such as:

- External object storage.
- Email notifications.
- Real-time messaging.
- Advanced search.
- SLA management.
- AI-powered article suggestions.
- Advanced analytics.

These enhancements must not be required for the initial MVP.

## 12.4 Maintainability

- Use modular frontend and backend structures.
- Follow consistent naming conventions.
- Use TypeScript types.
- Use Pydantic schemas.
- Maintain database migrations.
- Write tests for business-critical operations.
- Document important architectural decisions.

## 12.5 Compatibility

The application must support modern versions of:

- Google Chrome.
- Microsoft Edge.
- Mozilla Firefox.
- Safari.

---

# 13. Deployment Requirements

## 13.1 Hosting

The project will use separate Vercel projects.

Frontend:
- React + TypeScript + Vite.
- Deployed through Vercel.

Backend:
- FastAPI.
- Deployed through Vercel Python Functions.

Database:
- Neon PostgreSQL.

Attachments:
- Neon PostgreSQL BYTEA for the initial MVP.

## 13.2 Environment Configuration

The application must maintain separate development and production environment variables.

Sensitive configuration must never be committed to GitHub.

## 13.3 Deployment Requirements

The deployment process must include:

- Frontend build verification.
- Backend deployment verification.
- Production database connectivity.
- Database migrations.
- CORS verification.
- Authentication verification.
- File upload and download verification.
- Production smoke tests.

## 13.4 Free-Tier Objective

The project should use free-tier services wherever practical.

The initial development and demonstration environment should avoid mandatory paid infrastructure.

However, free-tier quotas, execution limits, storage limits and provider terms must be monitored.

The application must not assume unlimited free usage.

---

# 14. Testing Requirements

## 14.1 Frontend Testing

Technology: Vitest and React Testing Library.

Test:

- Components.
- Forms.
- Validation.
- Protected routes.
- Role-based UI.
- Ticket-related UI states.

## 14.2 Backend Testing

Technology: Pytest and HTTPX.

Test:

- Authentication.
- Authorization.
- Ticket creation.
- Ticket assignment.
- Ticket status transitions.
- Message creation.
- Internal note privacy.
- File validation.
- File access control.
- Knowledge article publishing.
- FAQ management.
- Database relationships.

## 14.3 End-to-End Testing

Technology: Playwright.

Critical workflows:

1. Customer registration.
2. Customer login.
3. Ticket creation.
4. File attachment upload.
5. Ticket status tracking.
6. Customer-agent communication.
7. Agent ticket assignment.
8. Agent status updates.
9. Internal notes.
10. Admin user management.
11. Admin knowledge article creation.
12. FAQ publishing.
13. Public knowledge base search.
14. Unauthorized access prevention.

## 14.4 Security Testing

Tests must verify:

- Customers cannot access other customers' tickets.
- Customers cannot access internal notes.
- Unauthorized users cannot access protected endpoints.
- Agents cannot perform restricted administrative operations.
- Invalid attachments are rejected.
- Unauthorized users cannot download attachments.
- Invalid status transitions are rejected.

---

# 15. Out of Scope for Initial MVP

The following features are not required in the first release:

- AI chatbot.
- AI-generated support responses.
- Automatic ticket classification.
- Advanced SLA automation.
- Payment processing.
- Subscription management.
- Offline ticket creation.
- Offline synchronization.
- Native Android or iOS applications.
- Video conferencing.
- Advanced customer satisfaction analytics.
- Dedicated real-time messaging infrastructure.

These features may be considered for future releases.

---

# 16. MVP Acceptance Criteria

The initial KnowBase release will be considered functionally complete when the following conditions are met.

### Authentication

- [ ] Customers can register.
- [ ] Users can log in and log out.
- [ ] JWT authentication works.
- [ ] Protected routes enforce authentication.
- [ ] Backend RBAC is verified.

### Customer Portal

- [ ] Customers can create tickets.
- [ ] Customers can view their tickets.
- [ ] Customers can communicate with agents.
- [ ] Customers can upload permitted attachments.
- [ ] Customers can track ticket statuses.

### Agent Portal

- [ ] Agents can view ticket queues.
- [ ] Agents can accept or assign tickets.
- [ ] Agents can respond to customers.
- [ ] Agents can add internal notes.
- [ ] Agents can update ticket statuses and priorities.

### Administrator Portal

- [ ] Administrators can manage users.
- [ ] Administrators can manage roles.
- [ ] Administrators can view tickets.
- [ ] Administrators can manage ticket categories.
- [ ] Administrators can view audit logs.

### Knowledge Base

- [ ] Administrators can create articles.
- [ ] Administrators can publish articles.
- [ ] Public users can browse published articles.
- [ ] Users can search knowledge articles.
- [ ] Administrators can manage FAQs.

### File Management

- [ ] Valid attachments can be uploaded.
- [ ] Invalid attachments are rejected.
- [ ] File size restrictions are enforced.
- [ ] Files are stored in PostgreSQL BYTEA.
- [ ] Unauthorized downloads are prevented.

### Testing

- [ ] Backend tests pass.
- [ ] Frontend tests pass.
- [ ] Critical Playwright scenarios pass.
- [ ] Security-related authorization tests pass.

### Deployment

- [ ] Frontend is deployed on Vercel.
- [ ] Backend is deployed on Vercel.
- [ ] Production Neon database connection works.
- [ ] Production migrations are applied.
- [ ] Production authentication works.
- [ ] Production file uploads and downloads work.

---

# 17. Project Success Criteria

KnowBase will be considered a successful initial release when:

1. All three user roles can access their respective interfaces.
2. Customers can complete the full ticket submission and tracking workflow.
3. Agents can manage ticket queues and communicate with customers.
4. Administrators can manage users and knowledge content.
5. File uploads are securely validated and stored.
6. The knowledge base and FAQ system are publicly accessible.
7. Backend authorization prevents unauthorized access.
8. Critical automated tests pass.
9. The application operates successfully in the production environment.
10. The initial deployment can operate within the selected free-tier service limits.

---

# 18. Future Enhancements

Potential future improvements include:

- Email notifications.
- WebSocket-based real-time updates.
- Ticket SLA tracking.
- Customer satisfaction ratings.
- Knowledge article feedback.
- Advanced reporting.
- Full-text search improvements.
- AI-based knowledge recommendations.
- AI-powered ticket classification.
- External object storage migration.
- Multi-organization support.

These enhancements must be introduced through approved changes to the product requirements and architecture.

---

# 19. Final Product Definition

KnowBase is a multi-role customer support platform built using React, TypeScript, FastAPI and PostgreSQL.

It combines:

- Customer support ticket management.
- Agent ticket queues.
- Secure file attachments.
- Role-based access control.
- CMS-managed knowledge articles.
- FAQ management.
- Administrative functionality.
- Automated testing.
- Cloud deployment.

The initial release will prioritize security, maintainability, clear architecture, reliable ticket workflows and free-tier infrastructure.

**End of Product Requirements Document.**

---

# 20. Approved Addendum — User and Administrator Account Management

This section adds the newly approved user-management requirements to the existing PRD. It supplements the earlier requirements and does not remove or replace any existing feature.

## 20.1 Administrator Account Creation

KnowBase must allow an existing authenticated ADMIN to create additional administrator accounts directly through the admin dashboard.

Requirements:

- An ADMIN can create another ADMIN account.
- No separate approval process is required.
- Administrator creation must be available through the existing admin dashboard user-management workflow.
- Administrator creation must use the common administrator-controlled user-creation API.
- There must be no public administrator registration endpoint.
- Customers must never be able to register themselves as administrators.
- Agents must not be allowed to create administrator accounts.
- Only an authenticated ADMIN can create accounts with the ADMIN role.

The common endpoint for administrator-controlled account creation is:

`POST /api/v1/admin/users`

The endpoint must support creation of:

- CUSTOMER accounts.
- AGENT accounts.
- ADMIN accounts.

The requested role must be validated by the backend using the authenticated administrator's permissions.

## 20.2 Initial Administrator Bootstrap

The first administrator account must be created through a secure initial setup process.

Requirements:

- The first administrator must be established through a secure, one-time bootstrap process.
- Initial administrator credentials must not be hardcoded.
- The bootstrap process must not be publicly accessible as an administrator registration API.
- The bootstrap process must be disabled or securely protected after the first administrator is created.
- All subsequent administrator accounts must be created by an existing ADMIN through the admin dashboard.

## 20.3 Administrator User Management

The admin dashboard must provide a complete user-management interface.

Administrators must be able to:

- Create customer accounts.
- Create agent accounts.
- Create administrator accounts.
- View all user accounts.
- Search users.
- Filter users by role and account status.
- View individual user details.
- Edit user information.
- Assign roles to users.
- Change existing user roles.
- Activate user accounts.
- Deactivate user accounts.
- Delete user accounts.
- Reactivate eligible deactivated accounts.

These operations must be available through the admin dashboard and enforced by backend authorization.

## 20.4 Role Assignment and Changes

Administrators must be able to assign and change user roles.

Supported roles:

- CUSTOMER
- AGENT
- ADMIN

Requirements:

- Only an authenticated ADMIN can assign or change roles.
- The backend must validate all role changes.
- Customers cannot change their own roles.
- Agents cannot change their own roles.
- Agents cannot assign ADMIN roles.
- Role changes must be recorded in audit logs.
- Authorization must use the user's current valid permissions.
- Prevent accidental demotion or removal of the last active administrator.

## 20.5 Account Activation and Deactivation

Administrators must be able to activate and deactivate accounts through the admin dashboard.

Requirements:

- Deactivated users must not be able to authenticate.
- Existing active sessions must be revoked when an account is deactivated.
- Deactivated users must lose access to protected application resources.
- Administrators must be able to reactivate eligible accounts.
- Activation and deactivation must be recorded in audit logs.
- Prevent accidental deactivation of the last active administrator.

## 20.6 Account Deletion

Administrators must be able to initiate account deletion directly from the admin dashboard.

Requirements:

- The dashboard must provide an account deletion action.
- Only an authenticated ADMIN can perform this action.
- The backend must verify the administrator's permission before processing deletion.
- The operation must revoke active sessions.
- Deleted or deactivated accounts must not be able to authenticate.
- Existing ticket records, public messages, internal notes, assignment history, and audit records must be preserved according to the data-retention policy.
- Prevent deletion of the last active administrator.
- Record account deletion actions in audit logs.

For the initial implementation, use a controlled soft-deletion or deactivation approach where necessary to preserve historical support records. Permanent deletion or personal-data erasure must follow a separately defined retention and privacy process.

## 20.7 Administrative Audit Requirements

The following actions must be recorded in `audit_logs`:

- Customer account creation.
- Agent account creation.
- Administrator account creation.
- User detail updates.
- Role assignment.
- Role changes.
- Account activation.
- Account deactivation.
- Account reactivation.
- Account deletion.
- Administrator creation by another administrator.

Audit records should identify the administrator who performed the action, the affected user, the action type, and the timestamp.

Passwords, access tokens, refresh tokens, and other authentication secrets must never be included in audit records.

## 20.8 Administrative API Requirements

The following API operations must support the approved user-management functionality.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/v1/admin/users` | Create a CUSTOMER, AGENT, or ADMIN account | ADMIN |
| GET | `/api/v1/admin/users` | List, search, and filter users | ADMIN |
| GET | `/api/v1/admin/users/{user_id}` | View user details | ADMIN |
| PATCH | `/api/v1/admin/users/{user_id}` | Update user details | ADMIN |
| PATCH | `/api/v1/admin/users/{user_id}/role` | Assign or change a user's role | ADMIN |
| PATCH | `/api/v1/admin/users/{user_id}/status` | Activate or deactivate a user | ADMIN |
| DELETE | `/api/v1/admin/users/{user_id}` | Delete or deactivate a user account according to retention policy | ADMIN |

The public customer registration endpoint remains separate:

`POST /api/v1/auth/register`

It must always create a CUSTOMER account and must never accept a client-selected ADMIN or AGENT role.

There must be no separate administrator registration endpoint.

## 20.9 Last Administrator Protection

The application must protect the availability of administrative access.

Requirements:

- Do not allow the last active administrator account to be deleted.
- Do not allow the last active administrator account to be deactivated.
- Do not allow the last active administrator to be demoted to another role.
- Check the number of active administrators during the operation.
- Perform the check safely to avoid concurrent administrative operations removing all active administrators.
- Return a clear API error when an operation is rejected because it would remove the last active administrator.

## 20.10 Additional Acceptance Criteria

The following acceptance criteria supplement Section 16.

### Administrator Account Management

- [ ] The initial administrator can be created through a secure bootstrap process.
- [ ] An existing administrator can create another administrator through the admin dashboard.
- [ ] An existing administrator can create customer accounts.
- [ ] An existing administrator can create agent accounts.
- [ ] No public administrator registration endpoint exists.
- [ ] Public registration always creates a CUSTOMER account.
- [ ] Administrators can view and search all user accounts.
- [ ] Administrators can edit user details.
- [ ] Administrators can assign and change user roles.
- [ ] Administrators can activate accounts.
- [ ] Administrators can deactivate accounts.
- [ ] Administrators can reactivate eligible accounts.
- [ ] Administrators can delete accounts through the dashboard.
- [ ] Account deletion preserves required historical support records.
- [ ] Account deactivation and deletion revoke active sessions.
- [ ] The last active administrator cannot be deleted, deactivated, or demoted.
- [ ] All administrator user-management actions are recorded in audit logs.
- [ ] Backend authorization prevents customers and agents from performing administrator-only operations.
- [ ] User-management operations are covered by backend, frontend, security, and end-to-end tests.

**End of Approved Addendum.**