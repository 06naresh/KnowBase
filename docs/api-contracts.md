# KnowBase — API Contracts

**Document:** `docs/api-contracts.md`  
**Project:** KnowBase  
**Status:** Proposed API baseline  
**Version:** 1.1

---

## 1. Purpose

This document defines the REST API contract between the KnowBase frontend and backend.

It specifies:

- API versioning and conventions.
- Authentication and authorization requirements.
- Endpoint groups.
- HTTP methods and expected behavior.
- Request and response formats.
- Ticket lifecycle operations.
- Public messages and internal notes.
- Attachment upload and download.
- Knowledge base and FAQ operations.
- Notifications and audit logs.
- Pagination, filtering, and sorting.
- Standard error responses.
- User creation, role assignment, account activation, deactivation, and deletion.

The frontend and backend must follow these contracts to maintain consistent integration.

## 2. API Architecture

KnowBase uses REST APIs implemented with FastAPI.

**Base path:**

```text
/api/v1
```

Example local API URL:

```text
http://localhost:8000/api/v1
```

Example production API URL:

```text
https://<backend-domain>/api/v1
```

The actual production domain must be configured through environment variables.

### 2.1 API conventions

| Concern | Convention |
|---|---|
| Protocol | HTTPS in production |
| Data format | JSON |
| API style | REST |
| Versioning | `/api/v1` |
| Authentication | JWT |
| Request validation | Pydantic |
| Response validation | Pydantic |
| Date/time | ISO 8601 with timezone |
| Database identifiers | UUID strings |
| Pagination | Page and page size |
| File upload | Multipart form data |
| File download | Binary response |

### 2.2 General rules

1. Use plural resource names where practical.
2. Use HTTP methods according to resource semantics.
3. Return appropriate HTTP status codes.
4. Validate every request on the backend.
5. Enforce authentication and authorization on protected routes.
6. Do not expose SQLAlchemy models directly.
7. Do not expose password hashes or sensitive authentication data.
8. Use consistent error responses.
9. Paginate potentially large collections.
10. Document all implemented endpoints in FastAPI OpenAPI documentation.

## 3. Authentication Requirements

Protected endpoints require an authenticated user.

The frontend should send the access token using:

```http
Authorization: Bearer <access_token>
```

The backend must:

- Verify the token signature.
- Verify token expiration.
- Resolve the authenticated user.
- Reject inactive users.
- Enforce required permissions.
- Verify resource ownership where applicable.

Token creation, refresh, storage, and revocation rules are defined in `security-design.md`.

### 3.1 Role definitions

| Role | Description |
|---|---|
| `CUSTOMER` | Creates and manages own support tickets |
| `AGENT` | Handles tickets according to support permissions |
| `ADMIN` | Manages users, tickets, content, and administrative functions |

### 3.2 Permission convention

Permission names use a resource-action format.

Examples:

```text
ticket.create
ticket.view_own
ticket.view_assigned
ticket.view_all
ticket.reply
ticket.internal_note
ticket.assign
ticket.update_status

user.manage
role.manage

knowledge.view
knowledge.manage

faq.view
faq.manage

audit.view
report.view
```

The final role-permission mapping must be implemented through the database permission tables.

## 4. Standard Response Formats

### 4.1 Successful response

Example:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80"
  },
  "message": "Operation completed successfully"
}
```

For list responses:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total_items": 0,
    "total_pages": 0
  }
}
```

The API may use a direct resource response for endpoints where an envelope adds no value, but response conventions must remain consistent within each API group.

### 4.2 Standard error response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The supplied information is invalid",
    "details": [
      {
        "field": "subject",
        "message": "Subject is required"
      }
    ]
  }
}
```

### 4.3 Error codes

| Code | Meaning |
|---|---|
| `VALIDATION_ERROR` | Request validation failed |
| `AUTHENTICATION_REQUIRED` | Authentication is missing |
| `INVALID_CREDENTIALS` | Login credentials are invalid |
| `TOKEN_EXPIRED` | Access token has expired |
| `PERMISSION_DENIED` | User lacks required permission |
| `RESOURCE_NOT_FOUND` | Requested resource does not exist or is inaccessible |
| `RESOURCE_CONFLICT` | Operation conflicts with current resource state |
| `INVALID_STATUS_TRANSITION` | Requested ticket transition is invalid |
| `FILE_TOO_LARGE` | Attachment exceeds allowed size |
| `UNSUPPORTED_FILE_TYPE` | File type is not permitted |
| `RATE_LIMITED` | Request rate limit exceeded |
| `LAST_ACTIVE_ADMIN_REQUIRED` | Operation would leave the system without an active administrator |
| `INTERNAL_SERVER_ERROR` | Unexpected server failure |

Avoid exposing internal exception messages, stack traces, database details, or secret values.

## 5. Authentication APIs

Base path:

```text
/api/v1/auth
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/register` | Public | Register a customer |
| POST | `/login` | Public | Authenticate a user |
| POST | `/refresh` | Refresh credential | Refresh access token |
| POST | `/logout` | Authenticated | End the current session |
| GET | `/me` | Authenticated | Get current user information |
| POST | `/forgot-password` | Public | Request password reset |
| POST | `/reset-password` | Valid reset token | Reset password |

### 5.1 Customer registration

`POST /auth/register`

Request:

```json
{
  "first_name": "Alex",
  "last_name": "Morgan",
  "email": "alex@example.com",
  "password": "ExamplePassword123!"
}
```

Rules:

- Registration creates a `CUSTOMER` account only.
- Role assignment must be controlled by the backend.
- Email must be unique.
- Password must meet the security policy.
- Password must be hashed before storage.
- The client must not be allowed to assign the `AGENT` or `ADMIN` role.
- Public registration must never create an administrator account.

Success: `201 Created`

Example response:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "first_name": "Alex",
    "last_name": "Morgan",
    "email": "alex@example.com",
    "role": "CUSTOMER"
  },
  "message": "Registration successful"
}
```

### 5.2 Login

`POST /auth/login`

Request:

```json
{
  "email": "alex@example.com",
  "password": "ExamplePassword123!"
}
```

Success: `200 OK`

The response must follow the token delivery strategy defined in `security-design.md`.

For a bearer-token response strategy, the conceptual response is:

```json
{
  "data": {
    "access_token": "<access-token>",
    "token_type": "bearer",
    "expires_in": 900,
    "user": {
      "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
      "email": "alex@example.com",
      "role": "CUSTOMER"
    }
  }
}
```

If refresh tokens are used, their delivery and storage must follow the security design. They must not be exposed to browser JavaScript when the approved strategy uses secure HttpOnly cookies.

### 5.3 Current user

`GET /auth/me`

Returns the authenticated user's profile and role information.

### 5.4 Logout

`POST /auth/logout`

Invalidates or revokes the applicable session or refresh credential according to the authentication design.

Success: `200 OK` or `204 No Content`.

## 6. User APIs

Base path:

```text
/api/v1/users
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/me` | Authenticated | Retrieve own profile |
| PATCH | `/me` | Authenticated | Update own profile |
| GET | `/` | Admin | List users |
| GET | `/{user_id}` | Admin or permitted user | Retrieve user |
| PATCH | `/{user_id}` | Admin | Update user |
| PATCH | `/{user_id}/status` | Admin | Activate or deactivate user |
| PATCH | `/{user_id}/role` | Admin with role permission | Change user role |

### 6.1 User listing

`GET /users`

Query parameters:

- `page`
- `page_size`
- `search`
- `role`
- `is_active`

Example:

```text
GET /api/v1/users?page=1&page_size=20&role=AGENT
```

Only authorized administrators may list users.

### 6.2 User status update

`PATCH /users/{user_id}/status`

Request:

```json
{
  "is_active": false
}
```

The backend must prevent unauthorized privilege escalation and protect critical administrative accounts according to the security policy.

### 6.3 User creation and administrator account creation

Administrators must be able to create new user accounts directly through the admin dashboard.

There must be one common administrator-controlled user creation endpoint. It must support all three approved user roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

**Endpoint:**

`POST /api/v1/admin/users`

Access: Authenticated `ADMIN` only.

Request:

```json
{
  "first_name": "Jordan",
  "last_name": "Smith",
  "email": "jordan@example.com",
  "password": "ExamplePassword123!",
  "role": "AGENT"
}
```

Example request for creating another administrator:

```json
{
  "first_name": "Taylor",
  "last_name": "Morgan",
  "email": "taylor@example.com",
  "password": "ExamplePassword123!",
  "role": "ADMIN"
}
```

Example request for creating a customer:

```json
{
  "first_name": "Alex",
  "last_name": "Morgan",
  "email": "alex@example.com",
  "password": "ExamplePassword123!",
  "role": "CUSTOMER"
}
```

Success: `201 Created`

Example response:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "first_name": "Taylor",
    "last_name": "Morgan",
    "email": "taylor@example.com",
    "role": "ADMIN",
    "is_active": true,
    "created_at": "2026-11-28T10:00:00Z"
  },
  "message": "User created successfully"
}
```

Rules:

1. Only an authenticated administrator can create accounts through this endpoint.
2. An administrator can create CUSTOMER, AGENT, or ADMIN accounts.
3. Creating another administrator does not require a separate approval process.
4. Administrator creation must use this same endpoint.
5. There must not be a separate administrator registration endpoint.
6. There must not be a public endpoint that permits administrator creation.
7. The initial administrator must be created through a secure, one-time bootstrap process outside public registration.
8. Passwords must be hashed using the approved password-hashing strategy before storage.
9. Email uniqueness must be checked by the backend and enforced by the database.
10. The authenticated administrator must be recorded as the actor who created the account.
11. Every account creation operation must generate an audit record.
12. The endpoint must reject unsupported roles and unexpected privileged fields.
13. Account creation and audit logging should be handled transactionally.

Possible error responses:

| HTTP status | Condition |
|---|---|
| `401` | Administrator authentication is missing or invalid |
| `403` | Caller is not an administrator |
| `409` | Email address already exists |
| `422` | Invalid user data or unsupported role |

### 6.4 User role assignment and role changes

`PATCH /api/v1/users/{user_id}/role`

Access: Authenticated `ADMIN` only.

Request:

```json
{
  "role": "ADMIN"
}
```

Other supported role values:

```json
{
  "role": "CUSTOMER"
}
```

```json
{
  "role": "AGENT"
}
```

Success: `200 OK`

Example response:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "email": "alex@example.com",
    "role": "ADMIN",
    "updated_at": "2026-11-28T10:30:00Z"
  },
  "message": "User role updated successfully"
}
```

Rules:

- Only administrators can assign or change user roles.
- An administrator can promote an existing customer or agent to administrator.
- An administrator can change an administrator to another supported role.
- Users cannot assign or change their own roles through their profile endpoints.
- The backend must validate the requested role.
- Role changes must be recorded in audit logs.
- Existing authorization checks must use the user's current role and permissions.
- Prevent an operation that would demote or otherwise leave the system without an active administrator.
- Any relevant active sessions must be handled according to the security and session-revocation policy.

### 6.5 User account activation and deactivation

`PATCH /api/v1/users/{user_id}/status`

Access: Authenticated `ADMIN` only.

Activate an account:

```json
{
  "is_active": true
}
```

Deactivate an account:

```json
{
  "is_active": false
}
```

Success: `200 OK`

Rules:

- Only administrators can activate or deactivate user accounts.
- A deactivated account must not be able to authenticate.
- Existing active sessions must be revoked when an account is deactivated.
- A deactivated user must lose access to protected resources.
- An administrator can reactivate an eligible deactivated account.
- Every activation and deactivation must be recorded in audit logs.
- Prevent deactivation of the last active administrator.

### 6.6 User account deletion

`DELETE /api/v1/admin/users/{user_id}`

Access: Authenticated `ADMIN` only.

Purpose: Delete or deactivate a user account through the admin dashboard.

Success: `200 OK` or `204 No Content`.

Example response:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "is_active": false,
    "deleted_at": "2026-11-28T11:00:00Z"
  },
  "message": "User account deactivated successfully"
}
```

Deletion rules:

1. Only an authenticated administrator can delete a user account.
2. The initial MVP must use soft deletion/deactivation where necessary to preserve historical records.
3. The account must no longer be able to authenticate.
4. Active sessions must be revoked.
5. The user must lose access to protected resources.
6. Existing tickets, public messages, internal notes, assignment history, and audit records must remain consistent and preserved according to the retention policy.
7. Deleting an account must not silently delete related support history.
8. The system must prevent deletion of the last active administrator.
9. Every deletion action must be recorded in audit logs.
10. Permanent deletion or personal-data erasure must follow a separately defined retention and privacy process.

Possible error responses:

| HTTP status | Condition |
|---|---|
| `401` | Authentication is missing or invalid |
| `403` | Caller is not an administrator |
| `404` | User does not exist or is inaccessible |
| `409` | Deletion would remove the last active administrator |
| `422` | Invalid deletion request |

## 7. Ticket APIs

Base path:

```text
/api/v1/tickets
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/` | Customer | Create ticket |
| GET | `/` | Role-dependent | List accessible tickets |
| GET | `/{ticket_id}` | Authorized user | Retrieve ticket |
| PATCH | `/{ticket_id}` | Authorized staff | Update ticket fields |
| PATCH | `/{ticket_id}/status` | Authorized staff | Change ticket status |
| PATCH | `/{ticket_id}/priority` | Authorized staff | Change ticket priority |
| POST | `/{ticket_id}/reopen` | Eligible customer or staff | Reopen ticket |

### 7.1 Ticket creation

`POST /tickets`

Request:

```json
{
  "subject": "Unable to access my account",
  "description": "I cannot sign in even after resetting my password.",
  "category_id": "b3f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
  "priority": "MEDIUM"
}
```

The customer identity must come from the authenticated user, not a client-supplied `customer_id`.

Success: `201 Created`

Example response:

```json
{
  "data": {
    "id": "d4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "ticket_number": 100001,
    "subject": "Unable to access my account",
    "status": "OPEN",
    "priority": "MEDIUM",
    "created_at": "2026-11-28T10:00:00Z"
  },
  "message": "Ticket created successfully"
}
```

### 7.2 Ticket listing

`GET /tickets`

Supported query parameters:

- `page`
- `page_size`
- `search`
- `status`
- `priority`
- `category_id`
- `assigned_to`
- `created_from`
- `created_to`
- `sort_by`
- `sort_order`

Example:

```text
GET /api/v1/tickets?page=1&page_size=20&status=OPEN&priority=HIGH
```

Access behavior:

- Customers receive only their own tickets.
- Agents receive tickets permitted by their queue and assignment permissions.
- Administrators may retrieve all tickets.

The backend must apply access filters before pagination.

### 7.3 Ticket details

`GET /tickets/{ticket_id}`

Returns authorized ticket details, including:

- Ticket number.
- Subject and description.
- Status and priority.
- Category.
- Customer information permitted for the caller.
- Current assignment information.
- Public conversation messages.
- Attachment metadata.
- Relevant timestamps.

Internal notes must not be included in customer responses.

Agents and administrators may receive additional fields according to their permissions.

### 7.4 Update ticket

`PATCH /tickets/{ticket_id}`

Example:

```json
{
  "category_id": "b3f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
  "priority": "HIGH"
}
```

Only permitted fields should be accepted for the caller's role.

### 7.5 Update ticket status

`PATCH /tickets/{ticket_id}/status`

Request:

```json
{
  "status": "IN_PROGRESS",
  "reason": "Agent started investigating the issue"
}
```

Rules:

- Validate status transitions.
- Verify permission.
- Record status history.
- Update ticket timestamps.
- Perform the status change and history insert in one transaction.

### 7.6 Update priority

`PATCH /tickets/{ticket_id}/priority`

Request:

```json
{
  "priority": "URGENT"
}
```

Only authorized support staff may change priority unless another explicit policy is introduced.

### 7.7 Reopen ticket

`POST /tickets/{ticket_id}/reopen`

Request:

```json
{
  "reason": "The issue is still occurring"
}
```

The backend must validate the current status and the caller's eligibility.

## 8. Ticket Message APIs

Base path:

```text
/api/v1/tickets/{ticket_id}/messages
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Authorized ticket participants | List public messages |
| POST | `/` | Customer or authorized agent | Add public reply |

### 8.1 List messages

`GET /tickets/{ticket_id}/messages`

Returns only public conversation messages.

### 8.2 Add public reply

`POST /tickets/{ticket_id}/messages`

Request:

```json
{
  "message": "Thank you. I have attached the requested information."
}
```

The sender must be derived from the authenticated user.

Success: `201 Created`.

## 9. Internal Note APIs

Base path:

```text
/api/v1/tickets/{ticket_id}/internal-notes
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Authorized agents and admins | List internal notes |
| POST | `/` | Authorized agents and admins | Create internal note |

### 9.1 Create internal note

`POST /tickets/{ticket_id}/internal-notes`

Request:

```json
{
  "note": "Customer reports that the problem started after the latest update."
}
```

Rules:

- Only users with `ticket.internal_note` permission can create notes.
- Only authorized staff can retrieve notes.
- Customer endpoints must never return these records.
- The sender is determined by the authenticated user.

This is a separate API resource from public ticket messages. Do not use a client-controlled visibility flag to decide whether a message is public or private.

## 10. Ticket Assignment APIs

Base path:

```text
/api/v1/tickets/{ticket_id}/assignments
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Authorized staff | Retrieve assignment history |
| POST | `/` | Authorized staff | Assign or reassign ticket |
| DELETE | `/current` | Authorized staff | Remove current assignment |

### 10.1 Assign ticket

`POST /tickets/{ticket_id}/assignments`

Request:

```json
{
  "assigned_to": "b3f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
  "assignment_note": "Assigned to the account support team."
}
```

The backend must:

- Verify the target user is an active agent or otherwise eligible assignee.
- Verify the caller has assignment permission.
- Close the previous active assignment if one exists.
- Create the new assignment record.
- Preserve assignment history.

### 10.2 Unassign ticket

`DELETE /tickets/{ticket_id}/assignments/current`

Closes the current assignment record. It must not delete historical assignments.

## 11. Attachment APIs

Base path:

```text
/api/v1/tickets/{ticket_id}/attachments
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/` | Authorized ticket participant | Upload attachment |
| GET | `/` | Authorized ticket participant | List attachment metadata |
| GET | `/{attachment_id}` | Authorized ticket participant | Retrieve attachment metadata |
| GET | `/{attachment_id}/download` | Authorized ticket participant | Download file |
| DELETE | `/{attachment_id}` | Authorized staff or uploader under policy | Delete attachment |

### 11.1 Upload attachment

`POST /tickets/{ticket_id}/attachments`

Content type:

```http
Content-Type: multipart/form-data
```

Form field:

```text
file=<binary file>
```

MVP restrictions:

- Maximum 2 MB per file.
- Maximum 3 files per ticket.
- PDF, PNG, JPG, and JPEG.
- Validate extension, MIME type, file signature, and file size.
- Check ticket access before accepting the upload.
- Store binary content in PostgreSQL `BYTEA`.

Success: `201 Created`.

Example response:

```json
{
  "data": {
    "id": "e4f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
    "original_filename": "screenshot.png",
    "content_type": "image/png",
    "file_size": 245760,
    "created_at": "2026-11-28T10:10:00Z"
  },
  "message": "Attachment uploaded successfully"
}
```

### 11.2 List attachments

`GET /tickets/{ticket_id}/attachments`

Returns metadata only. It must never return the binary `file_data` field.

### 11.3 Download attachment

`GET /tickets/{ticket_id}/attachments/{attachment_id}/download`

The backend must verify:

- The attachment exists.
- It belongs to the requested ticket.
- The caller can access the ticket.
- The download is permitted under the attachment policy.

Return the binary content with an appropriate `Content-Type` and safe `Content-Disposition` header.

### 11.4 Delete attachment

`DELETE /tickets/{ticket_id}/attachments/{attachment_id}`

Deletion rules must follow the retention and audit policy. A deletion must not bypass authorization or silently remove required audit history.

## 12. Ticket Category APIs

Base path:

```text
/api/v1/categories
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Authenticated or public as appropriate | List active categories |
| POST | `/` | Admin | Create category |
| GET | `/{category_id}` | Authorized user | Retrieve category |
| PATCH | `/{category_id}` | Admin | Update category |
| DELETE | `/{category_id}` | Admin | Deactivate or remove category |

Prefer deactivation when tickets already reference a category.

## 13. Knowledge Base APIs

Base path:

```text
/api/v1/knowledge
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/articles` | Public | List published articles |
| GET | `/articles/{slug}` | Public | Retrieve published article |
| GET | `/categories` | Public | List active categories |
| POST | `/articles` | Admin or authorized content manager | Create article |
| PATCH | `/articles/{article_id}` | Admin or authorized content manager | Update article |
| POST | `/articles/{article_id}/publish` | Authorized content manager | Publish article |
| POST | `/articles/{article_id}/archive` | Authorized content manager | Archive article |
| DELETE | `/articles/{article_id}` | Admin | Delete under retention policy |

### 13.1 List published articles

`GET /knowledge/articles`

Query parameters:

- `page`
- `page_size`
- `search`
- `category_id`
- `tag`
- `featured`

Public users must see published articles only.

### 13.2 Retrieve article

`GET /knowledge/articles/{slug}`

Returns the article content, category, tags, and public metadata.

Draft and archived articles must not be exposed through public endpoints.

### 13.3 Create article

`POST /knowledge/articles`

Request:

```json
{
  "title": "How to reset your password",
  "summary": "Instructions for resetting an account password.",
  "content": "Follow these steps to reset your password...",
  "category_id": "b3f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
  "tags": ["account", "password"],
  "status": "DRAFT"
}
```

The author must be derived from the authenticated user.

## 14. FAQ APIs

Base path:

```text
/api/v1/faqs
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Public | List published FAQs |
| GET | `/{faq_id}` | Public if published | Retrieve FAQ |
| GET | `/categories` | Public | List FAQ categories |
| POST | `/` | Admin or authorized content manager | Create FAQ |
| PATCH | `/{faq_id}` | Admin or authorized content manager | Update FAQ |
| DELETE | `/{faq_id}` | Admin | Delete or archive FAQ |

### 14.1 Public FAQ listing

`GET /faqs`

Query parameters:

- `category_id`
- `search`
- `page`
- `page_size`

Public responses must contain published FAQs only.

### 14.2 Create FAQ

`POST /faqs`

Request:

```json
{
  "question": "How can I track my support ticket?",
  "answer": "Sign in to your account and open the My Tickets section.",
  "category_id": "b3f36d5a-12d8-4a3c-9f27-8b18c43c6c80",
  "display_order": 1,
  "is_published": false
}
```

## 15. Notification APIs

Base path:

```text
/api/v1/notifications
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Authenticated | List own notifications |
| PATCH | `/{notification_id}/read` | Owner | Mark as read |
| PATCH | `/read-all` | Authenticated | Mark all own notifications as read |
| DELETE | `/{notification_id}` | Owner | Delete notification under policy |

Query parameters:

- `page`
- `page_size`
- `is_read`

The backend must always filter notifications by the authenticated user.

## 16. Administrative APIs

Base path:

```text
/api/v1/admin
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/dashboard` | Admin | Retrieve administrative summary |
| GET | `/statistics` | Admin with report permission | Retrieve support statistics |
| GET | `/users/summary` | Admin | User summary |
| GET | `/tickets/summary` | Admin | Ticket summary |
| POST | `/users` | Admin | Create a customer, agent, or administrator account |
| DELETE | `/users/{user_id}` | Admin | Delete/deactivate a user account |

Administrative APIs must use explicit permission checks and must not rely solely on the frontend admin layout.

### 16.1 Administrator-controlled user creation

The `POST /users` endpoint under this administrative API group is the common account creation endpoint for administrator-managed users.

Full request and response contracts are defined in Section 6.3.

The endpoint must support `CUSTOMER`, `AGENT`, and `ADMIN` roles.

Creating another administrator must happen through this same endpoint. A separate administrator-registration endpoint must not be implemented.

### 16.2 Administrator-controlled account deletion

The `DELETE /users/{user_id}` endpoint under this administrative API group is the account deletion operation available through the admin dashboard.

Full deletion behavior is defined in Section 6.6.

The initial MVP should use controlled soft deletion/deactivation to preserve ticket history, messages, assignment records, and audit history.

The endpoint must enforce last-active-administrator protection and revoke applicable sessions.

### 16.3 Initial administrator bootstrap

The first administrator account must be provisioned through a secure, one-time setup process.

This is an initial deployment/bootstrap operation, not a public API endpoint.

After the initial administrator has been created:

- New administrator accounts must be created by an existing administrator through the admin dashboard.
- The common `POST /api/v1/admin/users` endpoint must be used.
- No public administrator registration endpoint may exist.
- No separate administrator creation endpoint may exist.

## 17. Audit Log APIs

Base path:

```text
/api/v1/audit-logs
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Admin with `audit.view` | List audit records |
| GET | `/{audit_id}` | Admin with `audit.view` | Retrieve audit record |

Supported filters may include:

- `actor_id`
- `action`
- `entity_type`
- `entity_id`
- `created_from`
- `created_to`
- `page`
- `page_size`

Audit logs must not be editable through ordinary API endpoints.

User-management actions that must be audited include:

- User account creation.
- Administrator account creation.
- Role assignment.
- Role changes.
- Account activation.
- Account deactivation.
- Account deletion.
- Relevant session revocation.

Audit records should identify the administrator who performed the operation and the affected user account.

Passwords, access tokens, refresh tokens, and other authentication secrets must never be included in audit records.

## 18. Reporting APIs

Base path:

```text
/api/v1/reports
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/tickets` | Admin with `report.view` | Ticket statistics |
| GET | `/agents` | Admin with `report.view` | Agent workload statistics |
| GET | `/categories` | Admin with `report.view` | Category statistics |

Initial reporting metrics may include:

- Total tickets.
- Open tickets.
- In-progress tickets.
- Resolved tickets.
- Closed tickets.
- Tickets by priority.
- Tickets by category.
- Tickets by agent.
- Average resolution time.

Report calculations must use consistent date boundaries and status definitions.

## 19. Pagination, Filtering, and Sorting

List endpoints should use consistent pagination parameters.

| Parameter | Default | Description |
|---|---:|---|
| `page` | 1 | Page number |
| `page_size` | 20 | Number of records |
| `sort_by` | Resource-specific | Sorting field |
| `sort_order` | `desc` | `asc` or `desc` |

Rules:

- `page` must be at least 1.
- `page_size` must be bounded, with an initial maximum of 100.
- Only approved sort fields may be accepted.
- Filters must be validated.
- Authorization filters must be applied before pagination.
- Large collections must not be returned without pagination.

## 20. HTTP Status Codes

| Status | Usage |
|---|---|
| `200 OK` | Successful retrieval or update |
| `201 Created` | Successful resource creation |
| `202 Accepted` | Accepted asynchronous operation, if introduced |
| `204 No Content` | Successful operation with no response body |
| `400 Bad Request` | Invalid operation or malformed request |
| `401 Unauthorized` | Authentication missing or invalid |
| `403 Forbidden` | Authenticated user lacks permission |
| `404 Not Found` | Resource does not exist or must be concealed |
| `409 Conflict` | State conflict or duplicate resource |
| `413 Content Too Large` | Upload exceeds size limit |
| `415 Unsupported Media Type` | Unsupported file format |
| `422 Unprocessable Entity` | Request validation failure |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Internal Server Error` | Unexpected server error |

Use `404` for inaccessible resources where revealing their existence would create an information-disclosure risk.

## 21. Ticket Status Transition Contract

Initial statuses:

- `OPEN`
- `IN_PROGRESS`
- `WAITING_FOR_CUSTOMER`
- `RESOLVED`
- `CLOSED`

The backend must define and enforce valid transitions.

Suggested transition model:

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> IN_PROGRESS
    IN_PROGRESS --> WAITING_FOR_CUSTOMER
    WAITING_FOR_CUSTOMER --> IN_PROGRESS
    IN_PROGRESS --> RESOLVED
    WAITING_FOR_CUSTOMER --> RESOLVED
    RESOLVED --> CLOSED
    RESOLVED --> OPEN
    CLOSED --> OPEN
```

This diagram is a proposed workflow, not permission for every role to execute every transition.

Rules:

- The backend validates the current status and requested status.
- Customer reopening is allowed only under the approved reopening policy.
- Every transition creates a status-history record.
- Status changes and history updates occur within one database transaction.
- Invalid transitions return `409 Conflict` with `INVALID_STATUS_TRANSITION`.

## 22. API Security Requirements

- Require HTTPS in production.
- Validate JWTs on protected endpoints.
- Enforce RBAC and resource ownership.
- Prevent mass assignment of privileged fields.
- Validate all incoming data.
- Apply upload restrictions.
- Rate-limit sensitive operations.
- Avoid leaking private ticket information.
- Never expose internal notes through customer APIs.
- Never return password hashes or secret values.
- Use safe response serialization.
- Restrict CORS to approved frontend origins.
- Record important security events.
- Use parameterized ORM/database operations.
- Only administrators can create accounts with privileged roles.
- Only administrators can assign or change user roles.
- Only administrators can activate, deactivate, or delete user accounts.
- Public customer registration must always assign the `CUSTOMER` role on the backend.
- No public administrator-registration endpoint may exist.
- Prevent deletion, deactivation, or demotion of the last active administrator.
- Revoke active sessions when an account is deactivated or deleted.
- Preserve required historical records when an account is deleted.

### 22.1 User-management security

All user-management operations must be authorized on the backend.

The backend must:

1. Derive the acting administrator from the authenticated session.
2. Verify that the actor is an active administrator.
3. Validate the target user and requested operation.
4. Reject unsupported role values.
5. Prevent users from changing their own privileged role through ordinary profile updates.
6. Prevent mass assignment of account status, role, password hash, or administrative fields.
7. Protect the last active administrator.
8. Revoke affected sessions when access is removed.
9. Record the operation in the audit log.
10. Preserve ticket and audit history according to the retention policy.

The frontend admin dashboard must not be treated as a security boundary.

## 23. API Documentation and Testing

FastAPI should generate OpenAPI documentation for implemented endpoints.

Development documentation may be exposed through:

```text
/docs
/openapi.json
```

Production access to interactive documentation may be restricted according to deployment policy.

Testing must include:

- Authentication success and failure.
- Customer ticket ownership.
- Agent queue and assignment access.
- Administrator permissions.
- Internal note isolation.
- Valid and invalid status transitions.
- Attachment upload validation.
- Attachment download authorization.
- Knowledge article publishing visibility.
- FAQ publishing visibility.
- Pagination and filtering.
- Standard error response behavior.
- Public registration assigning only the `CUSTOMER` role.
- Unauthorized users being prevented from creating accounts through administrative APIs.
- Administrator creation through `POST /api/v1/admin/users`.
- Creating CUSTOMER, AGENT, and ADMIN accounts through the common admin endpoint.
- Duplicate email rejection during administrator-managed user creation.
- Role assignment and role changes.
- Prevention of unauthorized self-promotion.
- User activation and deactivation.
- Session revocation after deactivation.
- Account deletion and historical record preservation.
- Last-active-administrator protection.
- Audit logging of every user-management action.
- Absence of a public administrator-registration endpoint.

Backend tests should use Pytest and HTTPX. Frontend integration should be validated through Vitest and Playwright.

## 24. API Acceptance Criteria

The API contract is ready for implementation when:

- Every required resource has a defined API group.
- Authentication requirements are documented.
- Role and permission requirements are documented.
- Ticket ownership behavior is explicit.
- Public replies and internal notes use separate endpoints.
- Ticket assignment history is supported.
- Ticket status transitions are validated.
- Attachments use authenticated upload and download endpoints.
- Knowledge articles and FAQs support public and administrative access.
- Notifications are user-scoped.
- Audit logs are protected.
- Pagination and filtering conventions are consistent.
- Error response formats are documented.
- FastAPI OpenAPI documentation reflects the implemented contract.
- API behavior can be tested independently of the frontend.
- Administrators can create CUSTOMER, AGENT, and ADMIN accounts through the admin dashboard.
- Administrator creation uses the common `POST /api/v1/admin/users` endpoint.
- No separate administrator registration endpoint exists.
- Administrators can assign and change user roles.
- Administrators can activate and deactivate accounts.
- Administrators can delete accounts through the admin dashboard.
- The backend protects the last active administrator.
- User-management actions revoke applicable sessions and generate audit records.
- Historical ticket and audit records are preserved according to the retention policy.

---

**Document status:** Proposed API contract baseline.

Endpoint details may be refined during implementation, but changes must remain consistent with the product requirements, architecture, database design, and security design.