# KnowBase — System Architecture

**Document:** `docs/architecture.md`  
**Project:** KnowBase  
**Status:** Proposed architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the technical architecture for KnowBase, a customer support portal with an integrated knowledge base and FAQ management system.

It establishes:

- High-level application architecture.
- Frontend and backend responsibilities.
- Backend service and data-access layers.
- Authentication and role-based authorization.
- Database integration.
- File attachment storage.
- API communication.
- Deployment architecture.
- Environment and configuration management.
- Architectural boundaries and development rules.

All implementation must follow this document unless an approved architecture change is documented.

## 2. Approved Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Frontend build tool | Vite |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form |
| Validation | Zod |
| Icons | Lucide React |
| Backend | Python + FastAPI |
| ORM | SQLAlchemy 2.x |
| Database migrations | Alembic |
| Database | PostgreSQL |
| Local database administration | pgAdmin 4 |
| Production database | Neon PostgreSQL |
| Authentication | JWT |
| Authorization | Role-Based Access Control |
| Backend testing | Pytest + HTTPX |
| Frontend testing | Vitest + React Testing Library |
| End-to-end testing | Playwright |
| Frontend deployment | Vercel |
| Backend deployment | Vercel Python Functions |

Use stable, mutually compatible releases available when implementation begins. Record dependency versions in the appropriate package and lock files.

## 3. High-Level Architecture

KnowBase uses a client-server architecture.

The React frontend communicates with the FastAPI backend through versioned REST APIs. FastAPI handles authentication, authorization, business logic, file operations, and database access.

PostgreSQL is the primary persistent data store.

### 3.1 Architecture diagram

```mermaid
flowchart TD
    U[Users: Customer / Agent / Admin]

    subgraph Frontend["Frontend — React + TypeScript"]
        UI[User Interface]
        ROUTER[React Router]
        QUERY[TanStack Query]
        AUTH[Authentication State]
        FORMS[Forms and Validation]
    end

    subgraph Backend["Backend — FastAPI"]
        API[REST API v1]
        AUTHZ[Authentication and RBAC]
        SERVICES[Business Services]
        REPOS[Repositories]
        FILES[Attachment Service]
    end

    subgraph Data["Persistent Storage"]
        DB[(PostgreSQL / Neon)]
        BINARY[(BYTEA Attachment Data)]
    end

    U --> UI
    UI --> ROUTER
    UI --> QUERY
    UI --> AUTH
    UI --> FORMS
    QUERY --> API
    API --> AUTHZ
    AUTHZ --> SERVICES
    SERVICES --> REPOS
    SERVICES --> FILES
    REPOS --> DB
    FILES --> DB
    DB --> BINARY
```

### 3.2 Main architectural responsibilities

**Frontend**
- Display role-specific interfaces.
- Collect and validate user input.
- Manage navigation and application state.
- Communicate with backend APIs.
- Display ticket updates and knowledge articles.
- Provide accessible, responsive interfaces.

**Backend**
- Authenticate users.
- Enforce permissions and ownership.
- Validate business operations.
- Manage tickets, messages, assignments, and articles.
- Validate and process attachments.
- Maintain audit and status history.
- Provide consistent API responses.

**Database**
- Store user and role information.
- Store tickets and their complete history.
- Store public and internal messages separately by visibility.
- Store knowledge base content and FAQs.
- Store attachment metadata and binary data.
- Maintain relationships and data integrity.

## 4. Monorepo Structure

The repository will use a monorepo structure with separate frontend and backend applications.

```text
KnowBase/
│
├── AGENTS.md
├── progress-tracker.md
├── README.md
├── .gitignore
├── .env.example
│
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
│
├── apps/
│   │
│   ├── web/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── layouts/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── hooks/
│   │   │   ├── types/
│   │   │   └── styles/
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── api/
│       ├── app/
│       │   ├── api/
│       │   │   └── v1/
│       │   ├── core/
│       │   ├── db/
│       │   ├── models/
│       │   ├── schemas/
│       │   ├── services/
│       │   ├── repositories/
│       │   ├── permissions/
│       │   └── main.py
│       │
│       ├── alembic/
│       ├── tests/
│       └── pyproject.toml
│
├── tests/
│   └── e2e/
│       ├── customer/
│       ├── agent/
│       ├── admin/
│       ├── auth/
│       └── playwright.config.ts
│
└── scripts/
    ├── setup-dev.ps1
    ├── seed-database.py
    └── test-all.ps1
```

### 4.1 Root directory responsibilities

| Location | Responsibility |
|---|---|
| `AGENTS.md` | Repository-wide AI agent instructions |
| `progress-tracker.md` | Implementation progress and completion status |
| `README.md` | Project introduction and setup instructions |
| `docs/` | Architecture, requirements, and technical planning |
| `apps/web/` | All frontend application code |
| `apps/api/` | All backend application code |
| `tests/e2e/` | Cross-application Playwright tests |
| `scripts/` | Development and maintenance scripts |

### 4.2 Architecture boundaries

- Frontend source code must remain inside `apps/web/`.
- Backend source code must remain inside `apps/api/`.
- Playwright end-to-end tests must remain inside `tests/e2e/`.
- Backend unit and integration tests must remain inside `apps/api/tests/`.
- Database migrations must remain inside `apps/api/alembic/`.
- Project documentation must remain in the root or directly inside `docs/`, according to the approved documentation structure.
- Frontend code must not connect directly to PostgreSQL.
- Frontend code must not contain database credentials.
- Backend code must not depend on frontend implementation details.

## 5. Frontend Architecture

The frontend is a React single-page application built with TypeScript and Vite.

It will use feature-oriented organization so that each major business capability has a clear boundary.

### 5.1 Frontend module responsibilities

| Directory | Responsibility |
|---|---|
| `app/` | Application initialization and global providers |
| `components/` | Reusable UI components |
| `features/` | Business features and their components |
| `layouts/` | Public, customer, agent, and admin layouts |
| `routes/` | Route definitions and route protection |
| `services/` | API client and backend communication |
| `hooks/` | Shared React hooks |
| `types/` | Shared TypeScript types |
| `styles/` | Global styles, themes, and design tokens |

### 5.2 Feature boundaries

The application should organize its business functionality into these feature areas:

1. Authentication and registration.
2. Customer dashboard.
3. Ticket creation and management.
4. Ticket conversations.
5. Ticket attachments.
6. Agent ticket queue.
7. Agent assignment and workflow.
8. Knowledge base.
9. FAQ management.
10. User and role management.
11. Categories and settings.
12. Notifications.
13. Analytics and reporting.
14. Audit history.

Each feature should keep its own components, hooks, types, and API-related logic where practical.

### 5.3 Role-specific layouts

The frontend will provide four main interface areas:

- Public portal: knowledge articles, FAQs, registration, and login.
- Customer portal: customer dashboard, tickets, replies, and profile.
- Agent portal: queues, ticket details, assignments, and internal notes.
- Admin portal: users, roles, categories, articles, FAQs, settings, and reports.

Layouts may share reusable components, but role-specific navigation and screens should remain clearly separated.

### 5.4 Frontend state management

Use the following division:

- TanStack Query: server data, API requests, caching, and invalidation.
- React state: temporary component-level state.
- React Context or a suitable lightweight provider: shared application state such as authentication and theme.
- React Hook Form: form state.
- Zod: client-side input validation.

The frontend must not treat its own state or hidden navigation items as a security boundary. The backend remains responsible for authorization.

## 6. Backend Architecture

The backend will use FastAPI with a layered architecture.

The objective is to separate HTTP handling, business rules, data access, and persistence.

### 6.1 Backend layers

```mermaid
flowchart TD
    CLIENT[Frontend Request]
    ROUTER[API Router]
    DEP[Authentication and Permission Dependencies]
    SERVICE[Business Service]
    REPO[Repository]
    MODEL[SQLAlchemy Models]
    DB[(PostgreSQL)]

    CLIENT --> ROUTER
    ROUTER --> DEP
    DEP --> SERVICE
    SERVICE --> REPO
    REPO --> MODEL
    MODEL --> DB
```

### 6.2 API layer

Location: `apps/api/app/api/v1/`

Responsibilities:

- Define REST endpoints.
- Parse request data.
- Apply authentication and permission dependencies.
- Validate incoming and outgoing schemas.
- Call business services.
- Return consistent HTTP responses.

API routes should not contain substantial business logic or raw SQL queries.

### 6.3 Core layer

Location: `apps/api/app/core/`

Responsibilities include:

- Application configuration.
- JWT creation and verification.
- Password hashing utilities.
- Common exceptions.
- Logging configuration.
- Shared security utilities.

### 6.4 Database layer

Location: `apps/api/app/db/`

Responsibilities:

- SQLAlchemy engine configuration.
- Database session management.
- Database connection lifecycle.
- Shared database utilities.

Use SQLAlchemy 2.x patterns and ensure sessions are correctly scoped to requests or operations.

### 6.5 Models layer

Location: `apps/api/app/models/`

Responsibilities:

- Define SQLAlchemy database models.
- Declare relationships.
- Define indexes and constraints where appropriate.
- Represent persistent entities.

Models must reflect the approved database design.

### 6.6 Schemas layer

Location: `apps/api/app/schemas/`

Responsibilities:

- Define Pydantic request schemas.
- Define response schemas.
- Validate input and output data.
- Separate public response fields from internal database fields.

Never expose password hashes, private tokens, or internal-only information in API responses.

### 6.7 Services layer

Location: `apps/api/app/services/`

Responsibilities:

- Implement business rules.
- Coordinate multiple repositories.
- Enforce valid ticket operations.
- Handle assignment workflows.
- Manage ticket messages and status transitions.
- Coordinate knowledge base publishing.
- Coordinate attachment operations.
- Record audit events where required.

### 6.8 Repositories layer

Location: `apps/api/app/repositories/`

Responsibilities:

- Encapsulate database queries.
- Retrieve and persist entities.
- Implement reusable query operations.
- Avoid embedding business workflow decisions.

### 6.9 Permissions layer

Location: `apps/api/app/permissions/`

Responsibilities:

- Define permission checks.
- Enforce role-based access.
- Verify resource ownership.
- Verify access to ticket conversations and attachments.
- Restrict administrative operations.

Permission checks must be applied on the backend for every protected operation.

## 7. Request and Data Flow

A typical request follows this sequence:

1. A user performs an action in the React frontend.
2. The frontend validates the form using Zod and React Hook Form, where applicable.
3. The frontend sends an HTTP request to the FastAPI API.
4. FastAPI validates the request schema.
5. Authentication dependencies verify the JWT.
6. Permission dependencies check the user's role and resource access.
7. The API route calls the appropriate service.
8. The service executes business rules.
9. The repository accesses PostgreSQL using SQLAlchemy.
10. The service returns the result.
11. FastAPI serializes the response using a Pydantic schema.
12. TanStack Query updates or invalidates relevant frontend data.

### 7.1 Example: customer ticket creation

```mermaid
sequenceDiagram
    actor Customer
    participant Web as React Frontend
    participant API as FastAPI
    participant Auth as Authentication
    participant Service as Ticket Service
    participant Repo as Ticket Repository
    participant DB as PostgreSQL

    Customer->>Web: Submit ticket
    Web->>API: POST /api/v1/tickets
    API->>Auth: Verify JWT and customer role
    Auth-->>API: Authenticated user
    API->>Service: Create ticket
    Service->>Repo: Insert ticket
    Repo->>DB: INSERT ticket data
    DB-->>Repo: Created ticket
    Repo-->>Service: Ticket record
    Service-->>API: Ticket result
    API-->>Web: 201 Created
    Web-->>Customer: Display ticket confirmation
```

## 8. Authentication and Authorization Integration

KnowBase will use JWT-based authentication and Role-Based Access Control.

### 8.1 Authentication flow

1. User registers or logs in.
2. Backend verifies credentials.
3. Backend issues an access token.
4. The frontend uses the token for authenticated API requests.
5. Backend verifies token signature, expiry, and user validity.
6. Backend loads or resolves the user's authorization context.
7. Protected operations continue only when authentication and permission checks succeed.

Token storage, refresh behavior, logout, and cookie security must follow the detailed rules in `security-design.md`.

### 8.2 Roles

The initial roles are:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

### 8.3 Authorization rules

**Customer**
- Can create tickets.
- Can access only their own tickets.
- Can read public ticket messages.
- Cannot access internal notes.
- Can access published public knowledge articles and FAQs.

**Agent**
- Can access tickets according to the configured queue and assignment permissions.
- Can respond to customers.
- Can create internal notes.
- Can update ticket status and priority within permitted workflows.
- Cannot perform restricted administrative operations without explicit permission.

**Admin**
- Can manage users and roles.
- Can manage all tickets and assignments.
- Can manage knowledge articles and FAQs.
- Can access administrative reports and audit logs.

The backend must enforce both role permissions and resource-level ownership/access checks.

## 9. Database Architecture

KnowBase uses PostgreSQL as its primary relational database.

### 9.1 Development database

Local development will use PostgreSQL installed on the developer's machine and managed through pgAdmin 4.

The local database is intended for:

- Development.
- Schema validation.
- Migration testing.
- Seed data.
- Automated tests.

### 9.2 Production database

Production will use Neon PostgreSQL.

The backend will connect to Neon using a secure environment variable.

Use Neon's connection pooling option where appropriate for the Vercel serverless deployment model.

### 9.3 ORM and migrations

- SQLAlchemy 2.x will manage database interactions.
- Alembic will manage schema migrations.
- Database changes must be represented by migrations.
- Schema changes must not be performed manually in production without a documented migration plan.
- Development and production database schemas must remain compatible.

### 9.4 Data ownership

PostgreSQL is the authoritative source for:

- Users and roles.
- Tickets and ticket messages.
- Ticket status and assignment history.
- Knowledge articles and FAQs.
- Attachment metadata and file contents.
- Notifications.
- Audit logs.

The detailed entities, relationships, constraints, and indexes are defined in `database-design.md`.

## 10. File Storage Architecture

For the MVP, KnowBase will store attachment binary data in PostgreSQL using the `BYTEA` data type.

### 10.1 Storage design

The attachment system will separate:

- Attachment metadata.
- Attachment binary contents.

Metadata includes the attachment identifier, original filename, content type, size, associated ticket, uploader, and creation timestamp.

Binary contents will be stored separately in a `BYTEA` column or a dedicated attachment-content table, as finalized in `database-design.md`.

### 10.2 File access flow

```mermaid
flowchart TD
    USER[Customer or Agent]
    API[FastAPI Attachment Endpoint]
    AUTH[Authentication and Authorization]
    VALIDATE[File Validation]
    DB[(PostgreSQL BYTEA)]

    USER --> API
    API --> AUTH
    AUTH --> VALIDATE
    VALIDATE --> DB
    DB --> API
    API --> USER
```

All downloads must pass through FastAPI authorization checks.

The frontend must never access PostgreSQL or construct direct database download URLs.

### 10.3 MVP limits

- Maximum file size: 2 MB.
- Maximum files per ticket: 3.
- Supported extensions: PDF, PNG, JPG, JPEG.
- Validate file extension, declared MIME type, actual file signature, and size.
- Generate UUID-based internal identifiers.
- Preserve the original filename as metadata.
- Do not trust user-supplied filenames or MIME types.

The file-storage design document will define the complete upload, download, validation, and future storage-migration approach.

### 10.4 Future storage migration

The application should use an attachment storage abstraction rather than coupling ticket services directly to PostgreSQL binary operations.

This will allow a future migration to object storage such as Cloudflare R2 without redesigning ticket management.

## 11. API Architecture

The backend will expose versioned REST APIs.

Base path:

```text
/api/v1
```

Initial API groups:

| API group | Responsibility |
|---|---|
| `/auth` | Registration, login, logout, token operations |
| `/users` | User profile and user management |
| `/tickets` | Ticket creation and management |
| `/ticket-messages` | Public replies and internal notes |
| `/assignments` | Ticket assignment operations |
| `/attachments` | Upload and download |
| `/categories` | Ticket categories |
| `/knowledge` | Knowledge articles |
| `/faqs` | FAQ management and public retrieval |
| `/notifications` | User notifications |
| `/admin` | Administrative operations |
| `/reports` | Reporting and analytics |
| `/audit-logs` | Administrative audit history |

Exact endpoint paths, request schemas, response schemas, status codes, and error formats will be defined in `api-contracts.md`.

### 11.1 API design rules

- Use HTTP methods according to resource semantics.
- Return appropriate HTTP status codes.
- Validate all request data.
- Use pagination for potentially large collections.
- Use consistent error response structures.
- Enforce authorization on every protected endpoint.
- Avoid exposing internal database structures directly.
- Version public API routes.

## 12. Deployment Architecture

KnowBase will deploy its frontend and backend as separate Vercel projects.

### 12.1 Deployment diagram

```mermaid
flowchart TD
    USER[Browser]
    FRONT[Vercel Frontend Project]
    BACK[Vercel Backend Project]
    NEON[(Neon PostgreSQL)]

    USER --> FRONT
    FRONT -->|HTTPS REST API| BACK
    BACK -->|Secure database connection| NEON
```

### 12.2 Frontend deployment

- Vercel project root: `apps/web/`.
- Build using Vite.
- Configure the production API base URL using a frontend environment variable.
- Configure SPA route fallback behavior so direct navigation to application routes works correctly.

### 12.3 Backend deployment

- Vercel project root: `apps/api/`.
- Expose the FastAPI application through the supported Python deployment entry point.
- Configure Python dependencies and runtime settings.
- Configure production environment variables.
- Configure CORS to allow the deployed frontend origin.

The final deployment configuration must be validated against Vercel's current Python runtime and function constraints before release.

### 12.4 Serverless considerations

Vercel functions are not persistent application servers.

Therefore:

- Do not rely on local disk for persistent attachment storage.
- Do not rely on in-memory state across requests.
- Do not assume background processes remain alive after a request.
- Keep request processing within platform execution limits.
- Use database pooling and carefully scoped sessions.
- Avoid long-running synchronous operations.
- Do not use local filesystem paths as durable user data storage.

Neon PostgreSQL will provide persistent data storage.

Free-tier services have quotas and platform restrictions. The architecture must remain compatible with those restrictions, but no unlimited free production hosting is assumed.

## 13. Environment Configuration

Separate local development, testing, and production configuration.

### 13.1 Configuration categories

| Configuration | Local development | Production |
|---|---|---|
| Database | Local PostgreSQL | Neon PostgreSQL |
| API URL | Local FastAPI URL | Deployed Vercel API URL |
| Frontend URL | Local Vite URL | Deployed Vercel frontend |
| JWT secret | Local secret | Production secret |
| CORS origins | Local frontend origin | Production frontend origin |
| Debug mode | Enabled when appropriate | Disabled |
| Logging | Development logging | Production logging |

### 13.2 Configuration rules

- Store secrets in environment variables.
- Keep `.env` files out of Git.
- Commit `.env.example` with placeholder values only.
- Never hardcode database credentials.
- Never expose backend secrets through frontend environment variables.
- Use separate secrets for local and production environments.
- Validate required configuration at application startup.

The exact variable names and responsibilities will be specified in the deployment and security documentation.

## 14. Cross-Cutting Architectural Concerns

The following concerns apply across all modules.

### 14.1 Error handling

- Use consistent backend error responses.
- Avoid exposing stack traces to end users.
- Log unexpected server errors.
- Display actionable messages in the frontend.
- Handle network failures and expired sessions.

### 14.2 Logging and auditing

Application logs should support troubleshooting.

Audit records should capture important business and administrative actions, including:

- User and role changes.
- Ticket assignment changes.
- Ticket status transitions.
- Administrative content changes.
- Other security-relevant actions.

Audit history must not be treated as ordinary editable application content.

### 14.3 Data integrity

- Use foreign keys.
- Apply appropriate uniqueness constraints.
- Validate important business invariants in backend services.
- Use database transactions for multi-step operations.
- Avoid partial writes when an operation must succeed or fail as a unit.

### 14.4 Pagination and performance

- Paginate ticket lists and administrative collections.
- Add indexes for frequently queried columns.
- Avoid unnecessary repeated database queries.
- Retrieve only the data needed for each screen.
- Use TanStack Query caching and invalidation carefully.

### 14.5 Accessibility and responsive design

The frontend must support:

- Keyboard navigation.
- Accessible form labels.
- Visible focus states.
- Appropriate contrast.
- Responsive layouts.
- Meaningful loading, empty, and error states.

Detailed visual rules are defined in `frontend-design.md`.

## 15. Architectural Rules

All implementation work must follow these rules.

1. Frontend and backend remain separate applications.
2. React communicates with FastAPI through documented APIs.
3. Frontend code must never connect directly to PostgreSQL.
4. Business rules belong in backend services.
5. Database queries belong in repositories or dedicated data-access functions.
6. API routes should remain thin.
7. Authentication and authorization must be enforced on the backend.
8. Customer ownership must be verified for every customer-specific resource.
9. Internal notes must never appear in customer-facing API responses.
10. Database schema changes must use Alembic migrations.
11. Attachment downloads must be authorized by the backend.
12. Secrets must never be committed to source control.
13. Production and local configurations must remain separate.
14. API contracts must be documented and tested.
15. Tests must be maintained at the appropriate application boundary.
16. New infrastructure must not be introduced without an approved requirement.
17. Do not introduce offline synchronization or offline-first infrastructure; KnowBase is an online customer support portal.
18. Keep the attachment storage interface independent of its initial PostgreSQL BYTEA implementation.

## 16. Future Extensibility

The architecture should allow future enhancements without requiring a complete redesign.

Potential extensions include:

- Object storage for attachments.
- Email notifications.
- Real-time ticket updates.
- Advanced ticket search.
- Knowledge article feedback and analytics.
- AI-assisted ticket categorization.
- AI-powered knowledge base search.
- SLA management.
- Additional support roles and permissions.
- External customer identity providers.

These are future capabilities, not MVP implementation requirements.

New integrations must preserve existing authentication, authorization, data ownership, and audit requirements.

## 17. Architecture Acceptance Criteria

The architecture is considered implemented correctly when:

- Frontend and backend are independently deployable.
- The frontend communicates with the backend through versioned APIs.
- The backend follows the defined layered architecture.
- Local development uses PostgreSQL through pgAdmin 4.
- Production uses Neon PostgreSQL.
- SQLAlchemy and Alembic manage persistence and migrations.
- JWT authentication and backend RBAC are enforced.
- Customer, agent, and admin access boundaries are validated.
- Internal notes are inaccessible to customers.
- Attachment data is stored in PostgreSQL BYTEA for the MVP.
- Attachment access passes through authorized backend endpoints.
- The frontend and backend can be deployed as separate Vercel projects.
- Environment-specific configuration is maintained securely.
- The architecture supports the approved testing strategy.

---

**Document status:** Architecture baseline for implementation planning.

Any material change to the approved stack, deployment model, data-storage strategy, or application boundaries must be documented and approved before implementation.