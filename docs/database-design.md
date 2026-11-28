# KnowBase — Database Design

**Document:** `docs/database-design.md`  
**Project:** KnowBase  
**Status:** Proposed database baseline  
**Version:** 1.0

---

## 1. Purpose

This document defines the relational database design for KnowBase.

The database must support:

- Customer, agent, and administrator accounts.
- Role-based permissions.
- Ticket creation and lifecycle management.
- Public replies and private internal notes.
- Ticket assignments and status history.
- Ticket attachments stored using PostgreSQL `BYTEA`.
- Knowledge base articles and categories.
- FAQs and categories.
- Notifications.
- Audit logs.

The design uses PostgreSQL, SQLAlchemy 2.x, and Alembic.

## 2. Database Technology

| Component | Technology |
|---|---|
| Database | PostgreSQL |
| Local development | Local PostgreSQL managed through pgAdmin 4 |
| Production | Neon PostgreSQL |
| ORM | SQLAlchemy 2.x |
| Migrations | Alembic |
| Binary attachment storage | PostgreSQL BYTEA |
| Database access | FastAPI backend only |

The frontend must never connect directly to PostgreSQL.

## 3. Database Design Principles

1. Use normalized relational tables where practical.
2. Use UUID primary keys for application entities.
3. Use foreign keys to enforce relationships.
4. Use database constraints for important data-integrity rules.
5. Use UTC timestamps for stored date and time values.
6. Use `TIMESTAMPTZ` for timestamp columns.
7. Use explicit status and priority values.
8. Separate public messages from internal notes.
9. Preserve important ticket history.
10. Store attachment metadata separately from binary contents.
11. Use indexes for frequently filtered and joined columns.
12. Use Alembic for schema changes.
13. Avoid storing redundant information unless there is a documented reason.

## 4. Database Schema Overview

The initial database is organized into these logical groups.

| Group | Tables |
|---|---|
| Identity and access | `roles`, `permissions`, `role_permissions`, `users`, `user_profiles` |
| Ticket management | `ticket_categories`, `tickets`, `ticket_messages`, `ticket_internal_notes`, `ticket_assignments`, `ticket_status_history` |
| Attachment management | `ticket_attachments` |
| Knowledge base | `knowledge_categories`, `knowledge_articles`, `knowledge_tags`, `article_tags` |
| FAQ management | `faq_categories`, `faqs` |
| Notifications | `notifications` |
| Auditing | `audit_logs` |

Ticket status and priority will initially be represented using validated application enums and corresponding PostgreSQL enum types or constrained string columns. The implementation must choose one consistent approach before creating migrations.

## 5. Entity Relationship Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigned_to
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : included_in
    USERS ||--o| USER_PROFILES : has

    USERS ||--o{ TICKETS : creates
    TICKET_CATEGORIES ||--o{ TICKETS : categorizes

    TICKETS ||--o{ TICKET_MESSAGES : contains
    USERS ||--o{ TICKET_MESSAGES : writes

    TICKETS ||--o{ TICKET_INTERNAL_NOTES : contains
    USERS ||--o{ TICKET_INTERNAL_NOTES : writes

    TICKETS ||--o{ TICKET_ATTACHMENTS : has
    USERS ||--o{ TICKET_ATTACHMENTS : uploads

    TICKETS ||--o{ TICKET_ASSIGNMENTS : assignment_history
    USERS ||--o{ TICKET_ASSIGNMENTS : assigned_user

    TICKETS ||--o{ TICKET_STATUS_HISTORY : status_history
    USERS ||--o{ TICKET_STATUS_HISTORY : changes

    KNOWLEDGE_CATEGORIES ||--o{ KNOWLEDGE_ARTICLES : contains
    USERS ||--o{ KNOWLEDGE_ARTICLES : authors

    KNOWLEDGE_ARTICLES ||--o{ ARTICLE_TAGS : tagged
    KNOWLEDGE_TAGS ||--o{ ARTICLE_TAGS : applied

    FAQ_CATEGORIES ||--o{ FAQS : contains

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : performs
```

## 6. Identity and Access Tables

### 6.1 `roles`

Stores application roles.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(50) | Unique, not null |
| `description` | TEXT | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Initial records:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

### 6.2 `permissions`

Stores individual application permissions.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(100) | Unique, not null |
| `description` | TEXT | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |

Example permissions:

- `ticket.create`
- `ticket.view_own`
- `ticket.view_assigned`
- `ticket.view_all`
- `ticket.reply`
- `ticket.internal_note`
- `ticket.assign`
- `ticket.update_status`
- `user.manage`
- `role.manage`
- `knowledge.manage`
- `faq.manage`
- `audit.view`
- `report.view`

### 6.3 `role_permissions`

Maps permissions to roles.

| Column | Type | Constraints |
|---|---|---|
| `role_id` | UUID | PK, FK to `roles.id` |
| `permission_id` | UUID | PK, FK to `permissions.id` |
| `created_at` | TIMESTAMPTZ | Not null |

Composite primary key:

`(role_id, permission_id)`

### 6.4 `users`

Stores account and authentication information.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `role_id` | UUID | FK to `roles.id`, not null |
| `email` | VARCHAR(255) | Unique, not null |
| `password_hash` | VARCHAR(255) | Not null |
| `first_name` | VARCHAR(100) | Not null |
| `last_name` | VARCHAR(100) | Nullable |
| `is_active` | BOOLEAN | Not null, default true |
| `is_verified` | BOOLEAN | Not null, default false |
| `last_login_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Rules:

- Store password hashes only, never plaintext passwords.
- Normalize email addresses before uniqueness checks.
- Inactive users cannot authenticate.
- Public registration must not allow users to self-assign `AGENT` or `ADMIN`.
- Administrative account creation must be protected.

### 6.5 `user_profiles`

Stores optional profile information.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | Unique FK to `users.id` |
| `phone` | VARCHAR(30) | Nullable |
| `avatar_url` | TEXT | Nullable |
| `timezone` | VARCHAR(100) | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

A profile belongs to one user.

## 7. Ticket Management Tables

### 7.1 `ticket_categories`

Stores configurable ticket categories.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(100) | Unique, not null |
| `description` | TEXT | Nullable |
| `is_active` | BOOLEAN | Not null, default true |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Examples include:

- Technical Support
- Billing
- Account Access
- General Inquiry
- Bug Report

### 7.2 `tickets`

Stores the main ticket record.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_number` | BIGINT | Unique, not null, generated |
| `customer_id` | UUID | FK to `users.id`, not null |
| `category_id` | UUID | FK to `ticket_categories.id`, nullable |
| `subject` | VARCHAR(255) | Not null |
| `description` | TEXT | Not null |
| `status` | VARCHAR(40) | Not null |
| `priority` | VARCHAR(20) | Not null |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |
| `resolved_at` | TIMESTAMPTZ | Nullable |
| `closed_at` | TIMESTAMPTZ | Nullable |

Initial statuses:

- `OPEN`
- `IN_PROGRESS`
- `WAITING_FOR_CUSTOMER`
- `RESOLVED`
- `CLOSED`

Initial priorities:

- `LOW`
- `MEDIUM`
- `HIGH`
- `URGENT`

Rules:

- Every ticket must have one customer.
- Customers can access only their own tickets.
- Agents can access tickets according to their permissions and assignment rules.
- Admins can access all tickets.
- Ticket status transitions must be validated by the service layer.
- Ticket numbers must be unique and generated safely.
- Closing and resolving operations must preserve their timestamps.

The UUID is the internal identifier. The human-readable ticket number is used in the customer and agent interfaces.

### 7.3 `ticket_messages`

Stores customer-visible ticket conversations.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_id` | UUID | FK to `tickets.id`, not null |
| `sender_id` | UUID | FK to `users.id`, not null |
| `message` | TEXT | Not null |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Rules:

- Contains only public conversation messages.
- Customers can view messages on their own tickets.
- Authorized agents can view messages for accessible tickets.
- Message editing or deletion must preserve any required audit history.
- Empty messages are rejected.

### 7.4 `ticket_internal_notes`

Stores private notes visible only to authorized support staff.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_id` | UUID | FK to `tickets.id`, not null |
| `author_id` | UUID | FK to `users.id`, not null |
| `note` | TEXT | Not null |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Critical security rules:

- Customers must never retrieve internal notes.
- Customer-facing ticket response schemas must not include internal notes.
- Internal notes require explicit permission.
- Backend authorization must protect both listing and individual note retrieval.
- Internal notes must not be accidentally included in public message queries.

### 7.5 `ticket_assignments`

Maintains assignment history.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_id` | UUID | FK to `tickets.id`, not null |
| `assigned_to` | UUID | FK to `users.id`, nullable |
| `assigned_by` | UUID | FK to `users.id`, not null |
| `assigned_at` | TIMESTAMPTZ | Not null |
| `unassigned_at` | TIMESTAMPTZ | Nullable |
| `assignment_note` | TEXT | Nullable |

Rules:

- Preserve previous assignment records.
- Only one active assignment should exist for a ticket at a time.
- Assignment and reassignment must be authorized.
- Unassignment should close the active assignment record instead of deleting it.

Use a partial unique index or an equivalent transaction-safe constraint to enforce one active assignment per ticket.

### 7.6 `ticket_status_history`

Records ticket status changes.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_id` | UUID | FK to `tickets.id`, not null |
| `old_status` | VARCHAR(40) | Nullable |
| `new_status` | VARCHAR(40) | Not null |
| `changed_by` | UUID | FK to `users.id`, not null |
| `change_reason` | TEXT | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |

Rules:

- Record the initial status when the ticket is created.
- Record every valid status transition.
- Do not silently overwrite history.
- Status updates and history inserts must occur in the same transaction.

## 8. Attachment Tables

### 8.1 `ticket_attachments`

Stores attachment metadata and binary content.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `ticket_id` | UUID | FK to `tickets.id`, not null |
| `uploaded_by` | UUID | FK to `users.id`, not null |
| `original_filename` | VARCHAR(255) | Not null |
| `stored_filename` | VARCHAR(255) | Unique, not null |
| `content_type` | VARCHAR(100) | Not null |
| `file_size` | BIGINT | Not null |
| `file_data` | BYTEA | Not null |
| `created_at` | TIMESTAMPTZ | Not null |

Rules:

- File contents are stored in PostgreSQL using `BYTEA`.
- Metadata and binary data are associated with the same attachment record.
- The API must not return `file_data` in ordinary ticket responses.
- Download operations must retrieve the binary content only after authorization.
- Validate file signatures, size, extension, and MIME type.
- Generate UUID-based stored filenames.
- Do not trust original filenames as storage paths.

MVP upload restrictions:

- Maximum 2 MB per file.
- Maximum 3 attachments per ticket.
- PDF, PNG, JPG, and JPEG only.

A future migration to external object storage should be possible through the storage abstraction defined in `file-storage-design.md`.

## 9. Knowledge Base Tables

### 9.1 `knowledge_categories`

Stores knowledge base categories.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(150) | Unique, not null |
| `slug` | VARCHAR(180) | Unique, not null |
| `description` | TEXT | Nullable |
| `is_active` | BOOLEAN | Not null, default true |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

### 9.2 `knowledge_articles`

Stores knowledge base content.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `category_id` | UUID | FK to `knowledge_categories.id`, nullable |
| `author_id` | UUID | FK to `users.id`, not null |
| `title` | VARCHAR(255) | Not null |
| `slug` | VARCHAR(280) | Unique, not null |
| `summary` | TEXT | Nullable |
| `content` | TEXT | Not null |
| `status` | VARCHAR(30) | Not null |
| `is_featured` | BOOLEAN | Not null, default false |
| `view_count` | BIGINT | Not null, default 0 |
| `published_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Suggested statuses:

- `DRAFT`
- `PUBLISHED`
- `ARCHIVED`

Rules:

- Public users can access published articles only.
- Draft articles are restricted to authorized staff.
- Article slugs must be unique.
- Publishing and archiving must be authorized.
- Article content must be safely rendered by the frontend.

### 9.3 `knowledge_tags`

Stores reusable article tags.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(100) | Unique, not null |
| `slug` | VARCHAR(120) | Unique, not null |
| `created_at` | TIMESTAMPTZ | Not null |

### 9.4 `article_tags`

Many-to-many mapping between articles and tags.

| Column | Type | Constraints |
|---|---|---|
| `article_id` | UUID | PK, FK to `knowledge_articles.id` |
| `tag_id` | UUID | PK, FK to `knowledge_tags.id` |

Composite primary key:

`(article_id, tag_id)`

## 10. FAQ Tables

### 10.1 `faq_categories`

Stores FAQ categories.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR(150) | Unique, not null |
| `slug` | VARCHAR(180) | Unique, not null |
| `description` | TEXT | Nullable |
| `is_active` | BOOLEAN | Not null, default true |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

### 10.2 `faqs`

Stores individual FAQ questions and answers.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `category_id` | UUID | FK to `faq_categories.id`, nullable |
| `question` | VARCHAR(500) | Not null |
| `answer` | TEXT | Not null |
| `display_order` | INTEGER | Not null, default 0 |
| `is_published` | BOOLEAN | Not null, default false |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Rules:

- Public users can view published FAQs only.
- FAQ creation and publishing require appropriate permissions.
- Display order determines presentation order within a category.

## 11. Notifications Table

### 11.1 `notifications`

Stores user-facing notifications.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK to `users.id`, not null |
| `title` | VARCHAR(255) | Not null |
| `message` | TEXT | Not null |
| `notification_type` | VARCHAR(50) | Not null |
| `related_ticket_id` | UUID | FK to `tickets.id`, nullable |
| `is_read` | BOOLEAN | Not null, default false |
| `created_at` | TIMESTAMPTZ | Not null |
| `read_at` | TIMESTAMPTZ | Nullable |

Rules:

- Users can view only their own notifications.
- Reading a notification must update its read state.
- Notifications must not expose internal ticket information to customers.

## 12. Audit Logs Table

### 12.1 `audit_logs`

Records security-relevant and administrative actions.

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `actor_id` | UUID | FK to `users.id`, nullable |
| `action` | VARCHAR(120) | Not null |
| `entity_type` | VARCHAR(100) | Not null |
| `entity_id` | UUID | Nullable |
| `details` | JSONB | Nullable |
| `ip_address` | INET | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |

Rules:

- Audit records should be append-only through application behavior.
- Normal users must not edit or delete audit records.
- Access must be restricted to authorized administrators.
- Avoid storing passwords, access tokens, or unnecessary sensitive information in audit details.
- The application should record relevant administrative and security events.

## 13. Important Relationships and Constraints

### 13.1 User relationships

- One role can be assigned to many users.
- One user has one primary role in the MVP.
- One user can have one profile.
- One user can create many tickets.
- One user can write many ticket messages and internal notes.

### 13.2 Ticket relationships

- One ticket belongs to one customer.
- One ticket can have many public messages.
- One ticket can have many internal notes.
- One ticket can have many attachments.
- One ticket can have multiple historical assignment records.
- One ticket can have many status-history records.
- One ticket belongs to zero or one category.

### 13.3 Knowledge relationships

- One category can contain many articles.
- One article can have many tags.
- One tag can be applied to many articles.
- One FAQ category can contain many FAQs.

### 13.4 Integrity rules

- Required foreign keys must not be nullable.
- Unique values must be enforced by database constraints.
- Deletion behavior must be explicitly defined for each relationship.
- Historical records should not be deleted as a side effect of deleting a user.
- Prefer account deactivation or soft deletion for entities with important history.
- Use transactions for multi-table business operations.

## 14. Indexing Strategy

Indexes should support common application queries.

| Table | Column(s) | Purpose |
|---|---|---|
| `users` | `email` | Login and account lookup |
| `users` | `role_id` | User filtering by role |
| `tickets` | `ticket_number` | Ticket lookup |
| `tickets` | `customer_id`, `created_at` | Customer ticket dashboard |
| `tickets` | `status`, `priority` | Agent queue filtering |
| `tickets` | `category_id` | Category filtering |
| `ticket_messages` | `ticket_id`, `created_at` | Conversation retrieval |
| `ticket_internal_notes` | `ticket_id`, `created_at` | Internal note retrieval |
| `ticket_attachments` | `ticket_id` | Attachment listing |
| `ticket_assignments` | `ticket_id` | Assignment history |
| `ticket_assignments` | `assigned_to` | Agent assignment lookup |
| `ticket_status_history` | `ticket_id`, `created_at` | Status history |
| `knowledge_articles` | `slug` | Article lookup |
| `knowledge_articles` | `status`, `published_at` | Public article retrieval |
| `knowledge_articles` | `category_id` | Category filtering |
| `faqs` | `category_id`, `display_order` | FAQ category listing |
| `notifications` | `user_id`, `is_read`, `created_at` | Notification dashboard |
| `audit_logs` | `actor_id`, `created_at` | Audit filtering |

Additional indexes should be added only when supported by query patterns or performance measurements.

For text search, PostgreSQL full-text search can be considered for knowledge articles and FAQs. It is not required to complicate the initial schema unnecessarily.

## 15. SQLAlchemy Implementation Rules

The backend must use SQLAlchemy 2.x conventions.

Requirements:

1. Use a shared declarative base.
2. Use UUID-compatible primary key definitions.
3. Define relationships explicitly.
4. Use typed ORM mappings where practical.
5. Avoid mixing API schemas with database models.
6. Use transactions for multi-step writes.
7. Use eager loading when it prevents avoidable N+1 queries.
8. Do not return ORM entities directly from API endpoints.
9. Use Pydantic response schemas.
10. Keep database sessions properly scoped.

Suggested model modules:

```text
apps/api/app/models/
├── __init__.py
├── base.py
├── user.py
├── role.py
├── permission.py
├── ticket.py
├── ticket_message.py
├── ticket_internal_note.py
├── ticket_assignment.py
├── ticket_status_history.py
├── ticket_attachment.py
├── knowledge.py
├── faq.py
├── notification.py
└── audit_log.py
```

This is an organizational proposal. Models may be grouped differently when that improves maintainability, but each entity must remain clearly identifiable.

## 16. Alembic Migration Strategy

Alembic will manage schema evolution.

### 16.1 Migration rules

- Every schema change must have a migration.
- Migrations must be committed with the corresponding application changes.
- Migrations must be reviewed before execution.
- Never edit an already-applied production migration to change its historical behavior.
- Test migrations against a development database.
- Test migration upgrades from the previous schema.
- Define downgrade behavior where safely possible.
- Seed required lookup data through a controlled seed process or migration, depending on its purpose.

### 16.2 Initial migration sequence

A suggested dependency-aware order:

1. Roles and permissions.
2. Users and profiles.
3. Ticket categories.
4. Tickets.
5. Ticket messages and internal notes.
6. Assignments and status history.
7. Ticket attachments.
8. Knowledge categories and articles.
9. Knowledge tags and article mappings.
10. FAQ categories and FAQs.
11. Notifications.
12. Audit logs.
13. Supporting indexes and constraints not already created with their tables.

The actual migration sequence must follow foreign-key dependencies.

## 17. Database Environment Strategy

### 17.1 Local development

Use a dedicated local PostgreSQL database for normal development.

Recommended logical separation:

- Development database.
- Automated test database.

Tests must not accidentally run destructive operations against the development database.

### 17.2 Production

Use Neon PostgreSQL.

Requirements:

- Use a production-specific connection string.
- Use secure connection settings.
- Use pooled connections where appropriate for serverless execution.
- Never commit connection strings.
- Run migrations through a controlled deployment process.
- Maintain backups and understand the selected Neon plan's retention and recovery capabilities.

### 17.3 Environment separation

The following must be kept separate:

- Local development configuration.
- Automated testing configuration.
- Production configuration.

Database credentials must never be shared in source control.

## 18. Seed Data

The initial database setup should include controlled seed data.

Required initial records:

- `CUSTOMER`, `AGENT`, and `ADMIN` roles.
- Defined permission records.
- Role-permission mappings.
- Default ticket categories.
- Any required initial FAQ and knowledge categories.

Administrative user creation must use a secure process. Do not seed a production admin with a publicly known password.

Seed operations must be safe to run more than once without duplicating records.

## 19. Data Lifecycle and Deletion Policy

Important ticket and audit history must remain consistent.

Recommended behavior:

- Deactivate users rather than deleting accounts with historical activity.
- Preserve ticket status history.
- Preserve assignment history.
- Preserve audit logs.
- Define attachment deletion and retention behavior explicitly.
- Prevent deletion of categories that are still referenced unless a safe reassignment or archival operation is performed.
- Archive published content rather than destroying important historical records when appropriate.

Any personal-data deletion or retention requirement must be addressed through a documented policy and implemented with appropriate safeguards.

## 20. Performance and Scalability Considerations

The MVP should prioritize correctness and maintainability.

- Paginate ticket lists.
- Paginate audit logs and notifications.
- Avoid loading attachment binary data with ordinary ticket queries.
- Retrieve attachment contents only for authorized download operations.
- Add indexes based on actual query patterns.
- Use connection pooling appropriate for Neon and Vercel.
- Keep database transactions short.
- Avoid unnecessary large JSON payloads.
- Monitor slow queries before introducing more complex optimization.

PostgreSQL is sufficient for the expected initial MVP workload. Additional infrastructure should be introduced only when actual requirements justify it.

## 21. Database Acceptance Criteria

The database design is ready for implementation when:

- All required entities are represented.
- Foreign-key relationships are defined.
- Unique and not-null constraints are defined.
- Ticket status and priority values are validated.
- Customer ownership is enforceable.
- Public messages and internal notes are separated.
- Assignment history is preserved.
- Status history is preserved.
- Attachment metadata and BYTEA content are supported.
- Knowledge articles and FAQs support publishing.
- Notifications are associated with users.
- Audit logs support administrative traceability.
- Important query paths have appropriate indexes.
- SQLAlchemy models can represent the design.
- Alembic can create and upgrade the schema.
- Local and production database configurations are separated.

---

**Document status:** Proposed database baseline.

The exact schema must be reviewed before the first Alembic migration is generated. Any structural changes must remain consistent with `PRD.md`, `architecture.md`, `api-contracts.md`, and `file-storage-design.md`.

---

# Approved Addition — Administrator-Managed User and Account Lifecycle

**Addition status:** Approved requirement  
**Scope:** Supplementary database requirements for administrator-managed accounts  
**Compatibility:** This addition extends the existing database design. It does not remove or replace any existing tables, features, relationships, or constraints.

## 22. Administrator-Managed Account Requirements

KnowBase must allow an authenticated administrator to manage user accounts directly through the admin dashboard.

The database design must support these operations:

- Create customer accounts.
- Create agent accounts.
- Create additional administrator accounts.
- View and search existing user accounts.
- Change a user's assigned role.
- Activate and deactivate accounts.
- Soft-delete accounts when required.
- Preserve historical references to users who are deactivated or soft-deleted.
- Record account-management actions in the audit log.

The existing `roles` table and `users.role_id` relationship already provide the foundation for assigning one primary role to each user.

The existing `is_active` column must be used for account activation state. Do not introduce a second, conflicting active-status field.

### 22.1 Account creation rules

The administrator-managed account creation process must:

1. Create the user record with a valid role reference.
2. Normalize and validate the email address.
3. Enforce the existing unique email constraint.
4. Store only a securely generated password hash.
5. Set the account's initial activation and verification values according to the authentication and onboarding policy.
6. Record the administrator who created the account in the audit log.
7. Create any required profile record using the existing `user_profiles` relationship.

An administrator must be able to create another administrator account by selecting the `ADMIN` role through the admin dashboard.

There must not be a separate public administrator-registration mechanism.

Public registration remains restricted to the `CUSTOMER` role. The backend must never trust a role supplied by a public registration request.

### 22.2 Additive account lifecycle columns

The following columns are proposed as additions to the existing `users` table. They supplement the original table definition.

| Column | Type | Constraints / Purpose |
|---|---|---|
| `deleted_at` | TIMESTAMPTZ | Nullable; timestamp when the account was soft-deleted |
| `deleted_by` | UUID | Nullable FK to `users.id`; administrator responsible for the soft deletion |
| `deactivation_reason` | TEXT | Nullable; reason for account deactivation when recorded |

Rules:

- `is_active` remains the authoritative activation flag.
- `deleted_at IS NOT NULL` indicates that the account has been soft-deleted.
- A soft-deleted account must not authenticate.
- A soft-deleted account must not be treated as an ordinary active user in user-management listings.
- `deleted_by` must reference the administrator who performed the operation when that actor is available.
- The self-referencing `deleted_by` foreign key must use a deletion policy that does not cascade-delete user records.
- Account restoration, if permitted by the retention policy, must be an explicit audited operation.
- Soft deletion must not remove tickets, messages, internal notes, assignments, notifications, or audit history associated with the account.

A soft-deleted account must remain distinguishable from an account that is merely inactive.

### 22.3 Account state interpretation

The application must interpret account state consistently.

| Account condition | `is_active` | `deleted_at` | Authentication |
|---|---:|---|---|
| Active account | `true` | `NULL` | Allowed, subject to other authentication checks |
| Deactivated account | `false` | `NULL` | Denied |
| Soft-deleted account | `false` | Not `NULL` | Denied |

The backend must reject authentication for both deactivated and soft-deleted accounts.

The database migration must not silently reactivate existing accounts when adding the new lifecycle columns.

## 23. Account-Management Audit Requirements

The existing `audit_logs` table must be used for account-management auditing. A separate account-audit table is not required for the MVP.

The existing fields provide the required actor and target references:

- `actor_id`: administrator who performed the operation.
- `entity_type`: use `USER` for user-account operations.
- `entity_id`: UUID of the affected user.
- `action`: identifies the operation.
- `details`: JSONB containing relevant before-and-after values and operation metadata.
- `ip_address`: request IP address when available.
- `created_at`: timestamp of the operation.

### 23.1 Required audited actions

The application must record at least the following actions:

| Action | Description |
|---|---|
| `USER_CREATED` | A new user account was created |
| `ADMIN_CREATED` | A new administrator account was created |
| `USER_ROLE_CHANGED` | A user's role was changed |
| `USER_ACTIVATED` | A previously inactive account was activated |
| `USER_DEACTIVATED` | An active account was deactivated |
| `USER_SOFT_DELETED` | An account was soft-deleted |
| `USER_RESTORED` | A soft-deleted account was restored, if restoration is supported |

### 23.2 Audit details

Where applicable, the `details` JSONB value should record:

- Affected user ID.
- Previous role ID or role name.
- New role ID or role name.
- Previous activation state.
- New activation state.
- Account lifecycle operation.
- Reason supplied by the administrator.
- Relevant operation metadata.

Do not store:

- Plaintext passwords.
- Password hashes.
- Access tokens.
- Refresh tokens.
- Session secrets.
- Unnecessary personal information.

Audit records must be inserted as part of the same database transaction as the corresponding account-management operation whenever practical. If the transaction fails, the account change and its audit record must not become inconsistent.

Audit records must remain append-only through application behavior. Normal account-management operations must not modify or delete historical audit records.

## 24. Administrator Role and Last-Administrator Protection

The existing `roles` and `users` tables must support administrator protection rules.

The application must prevent an administrator operation from leaving KnowBase without at least one active administrator.

The following operations must be rejected if they would affect the last active administrator:

- Deactivating the last active administrator.
- Soft-deleting the last active administrator.
- Changing the last active administrator's role away from `ADMIN`.
- Any equivalent operation that makes the final active administrator unable to administer the system.

### 24.1 Transaction-safe enforcement

This rule must be enforced by backend business logic using a transaction-safe approach.

The service must:

1. Begin a database transaction.
2. Lock the relevant administrator records or use an equivalent concurrency-safe locking strategy.
3. Determine the number of active, non-deleted administrator accounts.
4. Evaluate the requested operation.
5. Reject the operation if it would leave zero active administrators.
6. Apply the account change only when the invariant remains satisfied.
7. Insert the corresponding audit record in the same transaction.
8. Commit the transaction.

A simple count performed outside the transaction is insufficient because two concurrent administrator requests could otherwise both pass the check and remove the final active administrators.

The database and service implementation must use a consistent locking strategy for administrator lifecycle operations.

## 25. User Session and Account Revocation Considerations

Deactivating or soft-deleting an account must prevent continued access, including through previously issued authentication credentials.

The account-management implementation must support revoking active sessions or refresh credentials for the affected user.

The existing schema does not define a dedicated session table. Therefore, the authentication implementation must explicitly decide how server-side session or refresh-token revocation is persisted.

If the selected authentication design uses database-backed sessions or refresh tokens, introduce a dedicated table through an Alembic migration.

A possible table design is:

### 25.1 `user_sessions` — conditional addition

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK to `users.id`, not null |
| `token_hash` | VARCHAR(255) | Not null; store a hash, never a raw refresh token |
| `created_at` | TIMESTAMPTZ | Not null |
| `expires_at` | TIMESTAMPTZ | Not null |
| `revoked_at` | TIMESTAMPTZ | Nullable |
| `last_used_at` | TIMESTAMPTZ | Nullable |

Rules:

- Store only hashed refresh-token or session secrets.
- Never store raw authentication tokens.
- Revoke all applicable sessions when an account is deactivated, soft-deleted, or has its security-sensitive role changed.
- Reject revoked and expired sessions.
- Ensure session validation also checks that the associated user remains active and is not soft-deleted.
- Index `user_id`, `expires_at`, and any token-hash lookup required by the authentication implementation.
- If the selected authentication design uses a different secure revocation mechanism, that mechanism must provide equivalent behavior. Do not introduce an unnecessary session table if the final architecture does not require one.

## 26. User-Management Indexing Additions

The following indexes supplement the existing indexing strategy.

| Table | Column(s) | Purpose |
|---|---|---|
| `users` | `role_id`, `is_active` | Administrator user filtering |
| `users` | `deleted_at` | Excluding or filtering soft-deleted accounts |
| `users` | `role_id`, `is_active`, `deleted_at` | Active administrator and role-based account queries |
| `audit_logs` | `entity_type`, `entity_id`, `created_at` | Retrieving account-specific audit history |
| `user_sessions` | `user_id`, `expires_at` | Session lookup and expiry management, if the table is implemented |

The existing unique email index must continue to prevent duplicate email addresses. The team must define whether soft-deleted accounts retain their email reservation or whether an approved privacy/retention process permits email reuse. Do not silently weaken the existing uniqueness constraint.

## 27. Account-Management Migration Requirements

The administrator account-management additions must be introduced through reviewed Alembic migrations.

The migration must:

1. Add the account lifecycle columns to `users`.
2. Preserve all existing user records and values.
3. Preserve existing role assignments.
4. Preserve ticket and historical foreign-key relationships.
5. Add required indexes.
6. Add the session table only if the final authentication design requires it.
7. Avoid destructive changes to existing tables.
8. Include safe downgrade behavior where possible.

Existing users must retain their current `is_active` values. New nullable lifecycle columns must default to `NULL` for existing accounts.

Do not create a public administrator account as part of a general migration or seed operation.

The first administrator must be provisioned through a secure, controlled bootstrap process. After initial provisioning, additional administrators must be created by an authenticated administrator through the admin dashboard and the common administrator-managed account-creation operation.

## 28. Additional Account-Management Acceptance Criteria

The database and backend implementation for this addition are ready when:

- An administrator can create customer, agent, and administrator accounts.
- Public registration cannot create administrator or agent accounts.
- Every user has one valid primary role.
- Administrators can change a user's role.
- Administrators can activate and deactivate accounts.
- Soft-deleted accounts cannot authenticate.
- Deactivated and soft-deleted accounts retain historical ticket references.
- Account-management operations generate audit records.
- Audit records identify the actor and affected account.
- Audit records do not contain passwords or authentication tokens.
- Existing sessions or refresh credentials are revoked when required by account lifecycle operations.
- The last active administrator cannot be deactivated, deleted, or demoted.
- Concurrent administrator operations cannot bypass last-administrator protection.
- Migrations preserve all existing records and relationships.
- Existing ticket, knowledge base, FAQ, attachment, notification, and audit functionality remains unchanged.

---

**Addition status:** Approved administrator-managed account lifecycle requirements.

This addition supplements the original database baseline. It must be implemented consistently with `PRD.md`, `architecture.md`, `api-contracts.md`, and `security-design.md`.