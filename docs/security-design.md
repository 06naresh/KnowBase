# KnowBase — Security Design

## 1. Purpose

This document defines the security standards and implementation requirements for KnowBase, a customer support portal with a knowledge base and FAQ management system.

Security must be enforced at the backend and database boundaries. Frontend restrictions are supplementary and must never be treated as authorization.

The system handles:
- Customer accounts and personal information.
- Support tickets and conversations.
- Private agent notes.
- Uploaded customer attachments.
- Knowledge base articles and FAQs.
- Administrative actions and audit records.

The implementation must follow secure-by-default principles and remain compatible with the selected deployment architecture: React + TypeScript frontend and FastAPI backend deployed as separate Vercel projects, with PostgreSQL hosted locally during development and on Neon in production.

---

## 2. Security Objectives

KnowBase must satisfy these objectives:

1. **Confidentiality:** Users can access only information permitted by their role and resource ownership.
2. **Integrity:** Unauthorized users cannot modify tickets, messages, assignments, articles, or account information.
3. **Availability:** Abuse, automated requests, and oversized uploads must not unnecessarily disrupt the service.
4. **Authentication:** Every protected operation must verify the identity of the requesting user.
5. **Authorization:** Every protected operation must verify the user's role and permission for the requested resource.
6. **Accountability:** Important security-sensitive actions must be recorded in audit logs.
7. **Privacy:** Personal information and confidential support conversations must not be unnecessarily exposed.

---

## 3. Threat Model

The application must account for the following threats.

| Threat | Example | Required protection |
|---|---|---|
| Broken authentication | Stolen or guessed credentials | Secure password hashing, rate limiting, token rotation |
| Broken access control | Customer opens another customer's ticket | Resource ownership checks |
| Privilege escalation | Customer invokes an admin endpoint | Backend RBAC and permission checks |
| Information disclosure | Customer retrieves internal agent notes | Separate internal-note endpoints and authorization |
| SQL injection | Malicious search or filter input | SQLAlchemy parameterized queries |
| XSS | Malicious content in an article or ticket message | Output encoding and safe rendering |
| CSRF | Malicious site triggers cookie-authenticated actions | CSRF protection and Origin validation |
| Credential theft | Tokens exposed through browser storage or logs | HttpOnly refresh cookies and short-lived access tokens |
| Malicious uploads | Executable or disguised file uploaded as an image | File signature, MIME, extension, and size validation |
| Brute-force attacks | Repeated login attempts | Rate limiting and temporary throttling |
| Session compromise | Reused refresh token | Refresh-token rotation and reuse detection |
| Data leakage | Secrets committed to Git | Environment variables and secret management |
| Denial of service | Repeated expensive API requests | Request limits, pagination, and rate limiting |

Security controls must be implemented in the backend, frontend, deployment configuration, and database as applicable.

---

## 4. Authentication Architecture

### 4.1 Authentication method

KnowBase will use JWT-based authentication.

The authentication system will use:

- Short-lived access tokens.
- Longer-lived refresh tokens.
- Secure HttpOnly cookies for refresh tokens.
- Server-side refresh-session records.
- Refresh-token rotation.
- Token revocation and logout support.

Access tokens are used to authorize API requests. Refresh tokens are used only to obtain new access tokens.

### 4.2 Access token

Recommended initial configuration:

| Property | Requirement |
|---|---|
| Token type | JWT |
| Expiration | 10–15 minutes |
| Signing algorithm | RS256 or another explicitly approved secure algorithm |
| Signing key | Secret/private key stored outside source control |
| Identity claim | User ID (`sub`) |
| Role claim | Current role or minimal authorization context |
| Issued-at claim | `iat` |
| Expiration claim | `exp` |
| Issuer | Configured KnowBase API issuer |
| Audience | KnowBase API audience |

The backend must verify the token signature, expiration, issuer, audience, and expected algorithm.

Never accept an algorithm selected by an untrusted token header. Do not accept unsigned tokens.

Do not include passwords, refresh tokens, sensitive personal data, or private ticket content in JWT claims.

For permission-sensitive operations, the backend must verify current user status and permissions rather than blindly trusting potentially outdated role information in a token.

### 4.3 Refresh token

Refresh tokens must:

- Be generated using a cryptographically secure random generator.
- Have a configurable expiration, initially 7 days.
- Be stored in a `Secure`, `HttpOnly`, `SameSite` cookie.
- Be transmitted only over HTTPS in production.
- Be stored server-side as a hash, never as plaintext.
- Be associated with a user session and device/session identifier.
- Be rotated whenever successfully used.

Suggested cookie configuration:

| Attribute | Production setting |
|---|---|
| HttpOnly | True |
| Secure | True |
| SameSite | None when frontend and API are cross-site; otherwise prefer Lax where compatible |
| Path | `/api/v1/auth` |
| Domain | Omit unless a deliberate shared-domain configuration is required |

The actual cookie configuration must be tested against the deployed frontend and backend domains. Cross-site cookies require HTTPS and appropriate browser privacy compatibility.

### 4.4 Refresh-token rotation

When a refresh token is used:

1. Validate the cookie token.
2. Hash it and locate the corresponding active session record.
3. Verify that the session has not expired or been revoked.
4. Generate a new refresh token.
5. Revoke the previous token.
6. Store the new token hash.
7. Return a new access token.
8. Set the new refresh token cookie.

If a previously rotated or revoked refresh token is reused, treat it as a possible token theft event. Revoke the associated token family or session and require the user to authenticate again.

Refresh operations must be transaction-safe to prevent concurrent requests from accidentally creating multiple valid token chains.

### 4.5 Session storage

Introduce a server-side session model or equivalent authentication-session table.

Recommended fields:

- `id`
- `user_id`
- `refresh_token_hash`
- `token_family_id`
- `created_at`
- `expires_at`
- `last_used_at`
- `revoked_at`
- `replaced_by_session_token_id` or equivalent rotation reference
- Optional device metadata, such as a sanitized user-agent summary

The refresh-token record must not store the original token.

Sessions should be revocable individually and by user.

### 4.6 Token storage in the frontend

- Keep access tokens in application memory.
- Do not persist long-lived access or refresh tokens in `localStorage`.
- Do not store refresh tokens in JavaScript-accessible storage.
- On page reload, use the refresh endpoint to obtain a new access token when a valid refresh cookie exists.
- Clear in-memory authentication state on logout and when refresh fails.
- Avoid logging tokens or including them in error reports.

### 4.7 Logout

Logout must:

1. Revoke the active refresh session on the backend.
2. Clear the refresh cookie using matching cookie attributes.
3. Clear the access token from frontend memory.
4. Clear protected cached user data.
5. Redirect the user to an appropriate public or login page.

Provide an endpoint for revoking all sessions belonging to a user when required, such as after password changes or suspected account compromise.

---

## 5. Password Security

### 5.1 Password hashing

Passwords must never be stored in plaintext or reversibly encrypted.

Use Argon2id through a maintained password-hashing library.

Recommended starting configuration:

- Memory cost: at least 19 MiB.
- Iterations: at least 2.
- Parallelism: at least 1.

These values are a baseline and should be benchmarked against the production runtime. Increase the cost when practical while maintaining acceptable login performance.

Use a unique salt generated by the password-hashing library for every password.

### 5.2 Password policy

Recommended initial policy:

- Minimum length: 12 characters.
- Maximum accepted length: at least 128 characters.
- Permit spaces and password-manager-generated passwords.
- Do not require arbitrary combinations of uppercase, lowercase, digits, and symbols.
- Reject commonly compromised or extremely weak passwords where a suitable password blocklist is available.
- Do not silently truncate passwords.

### 5.3 Password reset

Password reset must use a cryptographically random, single-use token.

Requirements:

- Generate a high-entropy token.
- Store only its hash.
- Set a short expiration, initially 15–30 minutes.
- Invalidate the token after successful use.
- Do not reveal whether an email address exists.
- Revoke existing refresh sessions after a successful password reset.
- Send reset links only through a verified configured email service.
- Do not place passwords or reset tokens in application logs.

---

## 6. Role-Based Access Control (RBAC)

KnowBase has three primary roles:

1. `CUSTOMER`
2. `AGENT`
3. `ADMIN`

The backend must enforce permissions through reusable authorization dependencies or service-layer authorization checks.

### 6.1 Customer permissions

Customers may:

- View and update their permitted profile fields.
- Create tickets.
- View tickets they own.
- Reply to their own tickets.
- Upload and download attachments belonging to their own tickets, subject to authorization.
- Reopen tickets when the ticket lifecycle permits it.
- Browse published knowledge articles and FAQs.
- View their own notifications.

Customers must never:

- View another customer's ticket.
- View internal agent notes.
- Change ticket assignment.
- Change administrative ticket fields unless explicitly permitted.
- Access admin or agent management endpoints.
- View unpublished knowledge articles or administrative audit records.

### 6.2 Agent permissions

Agents may:

- View tickets available to them according to queue and assignment rules.
- Accept, assign, and reassign tickets according to configured permissions.
- Reply publicly to customers.
- Add internal notes.
- Update permitted ticket status and priority fields.
- View authorized ticket history and attachments.
- Search permitted tickets.
- View relevant knowledge base content.

Agents must not automatically receive administrative permissions. User management, role configuration, system settings, and audit-log administration remain restricted to administrators unless a specific permission is granted.

### 6.3 Admin permissions

Administrators may:

- Manage users, roles, and permissions.
- View and manage all tickets.
- Assign and reassign agents.
- Manage ticket categories.
- Create, update, publish, unpublish, and archive knowledge articles.
- Manage FAQs.
- Review audit logs.
- View administrative reports and analytics.
- Manage permitted application settings.

Administrative actions must be audited.

### 6.4 Authorization implementation

Implement reusable backend checks, such as:

- `get_current_user`
- `require_authenticated_user`
- `require_role`
- `require_permission`
- `require_ticket_access`
- `require_ticket_owner`
- `require_attachment_access`

The names are illustrative; use a consistent dependency and service design.

Authorization must be checked at the API/service boundary for every protected operation.

Never rely exclusively on:

- Hidden navigation items.
- Disabled frontend buttons.
- Client-side role checks.
- User-supplied IDs.
- Ticket IDs being difficult to guess.

---

## 7. Resource-Level Authorization

### 7.1 Ticket ownership

Every customer ticket query must be scoped to the authenticated customer.

For example, the backend must effectively enforce:

`ticket.customer_id == authenticated_user.id`

A customer requesting a ticket they do not own must not receive its contents.

Use a consistent response policy for unauthorized and nonexistent ticket identifiers to reduce resource enumeration. For customer-facing endpoints, returning `404 Not Found` for inaccessible resources is a suitable default.

### 7.2 Agent ticket access

Agent access must follow the configured queue and assignment policy.

The backend must verify that the agent is permitted to view or modify the ticket before performing the requested operation.

### 7.3 Admin access

Administrative endpoints must require the appropriate administrative role or granular permission.

Do not assume that an authenticated user is an administrator.

### 7.4 Internal notes

Internal notes are confidential support-team information.

Requirements:

- Store internal notes separately from public ticket messages using `ticket_internal_notes`.
- Provide separate API endpoints for internal notes.
- Restrict all internal-note endpoints to authorized agents and administrators.
- Never include internal notes in customer ticket responses.
- Never include internal notes in public exports, email notifications, or customer-facing search results.
- Ensure serializers and database queries explicitly exclude internal notes from customer-facing responses.
- Test confidentiality at API and end-to-end levels.

A customer must not be able to retrieve internal notes by manipulating query parameters, requesting a different response format, or directly calling an endpoint.

---

## 8. API Security

### 8.1 HTTPS

All production frontend and backend traffic must use HTTPS.

Do not transmit credentials, access tokens, refresh cookies, or attachment contents over unencrypted HTTP.

HTTP should redirect to HTTPS where the hosting configuration supports it.

### 8.2 CORS

Because the frontend and backend are deployed separately, configure explicit allowed origins.

Production configuration must list the actual deployed frontend origin.

Development configuration may allow explicitly configured local frontend origins.

Requirements:

- Do not use wildcard origins with credentialed requests.
- Allow only required HTTP methods.
- Allow only required request headers.
- Set `allow_credentials=True` only when cookie-based refresh requests require it.
- Never treat CORS as authentication or authorization.

CORS is a browser access-control mechanism. Non-browser clients can call the API directly, so backend authentication and authorization remain mandatory.

### 8.3 CSRF protection

Cookie-authenticated refresh, logout, and other cookie-authenticated state-changing endpoints must be protected against CSRF.

Use:

- Strict Origin validation against configured trusted frontend origins.
- A CSRF token strategy, such as a signed or session-bound double-submit token.
- Appropriate SameSite cookie settings.
- Secure cookie configuration.
- POST or other appropriate non-GET methods for state-changing operations.

The frontend must send the CSRF token in a custom request header where required.

Do not assume that `SameSite` alone is sufficient in every deployment configuration.

### 8.4 Input validation

Use Pydantic request schemas for all externally supplied data.

Validate:

- Required and optional fields.
- String lengths.
- Email format.
- Enumerated status and priority values.
- Numeric ranges.
- Pagination limits.
- Sort fields and sort directions.
- UUID and identifier formats.
- Attachment metadata.
- Article and FAQ publication fields.

Reject unexpected or unsupported fields where appropriate.

Do not allow clients to directly set protected properties such as:

- `customer_id`
- `created_by`
- `assigned_by`
- `is_admin`
- `role_id`
- `created_at`
- `updated_at`
- Audit fields

These must be set or controlled by trusted backend logic.

### 8.5 SQL injection

Use SQLAlchemy ORM and parameterized SQL statements.

Never concatenate untrusted user input into SQL strings.

For dynamic sorting and filtering, map accepted client values to a predefined allowlist of database columns and operators.

### 8.6 Mass assignment

Use separate request schemas for create, update, and administrative operations.

Never pass arbitrary client JSON directly into ORM model constructors or unrestricted update operations.

Only explicitly approved fields may be modified through each endpoint.

### 8.7 XSS protection

- Escape user-generated content before rendering it as HTML.
- Prefer plain text or Markdown with a strict safe renderer.
- Sanitize any permitted rich HTML using a maintained allowlist-based sanitizer.
- Do not use React `dangerouslySetInnerHTML` for untrusted content without sanitization.
- Apply a Content Security Policy where compatible with the application.
- Ensure article content, FAQ content, ticket messages, and profile fields are handled consistently.

### 8.8 SSRF protection

KnowBase does not require arbitrary server-side URL fetching for its MVP.

Do not implement a feature that fetches arbitrary URLs supplied by customers or agents.

If URL previews or external integrations are added later:

- Restrict allowed protocols to HTTPS where possible.
- Block loopback, private, link-local, and reserved IP ranges.
- Validate DNS resolution and resolved addresses.
- Prevent redirects to disallowed destinations.
- Apply strict timeouts and response-size limits.
- Use a maintained URL validation strategy.

### 8.9 Error responses

- Do not return stack traces to clients.
- Do not expose database connection strings or secrets.
- Do not disclose password hashes or token data.
- Use consistent error response schemas.
- Log detailed diagnostic information securely on the server.

---

## 9. File Upload and Download Security

The MVP stores attachment binaries in PostgreSQL `BYTEA`, as defined in `file-storage-design.md`.

Approved upload constraints:

| Requirement | Limit |
|---|---|
| Maximum file size | 2 MB |
| Maximum attachments per ticket | 3 |
| Allowed formats | PDF, PNG, JPG, JPEG |
| Storage | PostgreSQL BYTEA |
| Identifier | UUID |

### 9.1 Upload validation

Validate every uploaded file on the backend.

Required checks:

1. File extension is on the allowlist.
2. Declared MIME type is on the allowlist.
3. File signature matches the expected format.
4. Actual byte size does not exceed 2 MB.
5. The ticket exists and is accessible to the uploader.
6. The ticket attachment count does not exceed the limit.
7. The file does not violate additional security checks established by the implementation.

Never trust the browser-provided filename or MIME type.

Generate internal UUID identifiers. Preserve the original filename only as sanitized display metadata.

### 9.2 Storage and retrieval

- Store attachment metadata separately from binary data.
- Do not expose database IDs or internal storage implementation details unnecessarily.
- Require authentication and resource authorization before downloading.
- Serve files through the FastAPI backend.
- Do not expose public database or storage URLs.
- Do not use client-supplied filesystem paths.
- Set appropriate `Content-Type` and `Content-Disposition` headers.
- Prefer `Content-Disposition: attachment` for potentially active formats.
- Add `X-Content-Type-Options: nosniff` to file responses.

The backend must check access to the parent ticket before returning an attachment.

### 9.3 Future storage migration

Use a storage service abstraction so that a future migration from PostgreSQL BYTEA to object storage does not require redesigning ticket authorization.

The MVP must not depend on local filesystem persistence because Vercel serverless functions do not provide durable shared local storage.

---

## 10. Rate Limiting and Abuse Prevention

Apply rate limits to endpoints that are particularly vulnerable to abuse.

Recommended initial limits, to be tuned using actual traffic:

| Endpoint category | Suggested starting limit |
|---|---|
| Login | 5 failed attempts per account per 15 minutes, with additional IP-based throttling |
| Password reset request | 3 requests per account per hour |
| Refresh token | 10 requests per session per minute |
| Ticket creation | 5 tickets per user per hour |
| Public search | 60 requests per IP per minute |
| Attachment upload | 10 upload requests per user per hour |

These are starting values, not permanent business rules.

Requirements:

- Use shared rate-limit storage suitable for serverless deployment.
- Do not rely only on in-memory counters inside Vercel functions.
- Return `429 Too Many Requests` when a limit is exceeded.
- Include `Retry-After` where practical.
- Avoid revealing whether a username or email account exists.
- Avoid permanently locking accounts in a way that enables denial-of-service attacks against specific users.

For the MVP, select a rate-limiting implementation compatible with the deployed environment. If no shared store is configured, clearly document the reduced protection and do not claim distributed rate limiting is active.

---

## 11. Secure HTTP Headers

Configure appropriate security headers at the frontend hosting layer and/or backend response layer.

Recommended headers:

- `Strict-Transport-Security` for HTTPS production domains.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `X-Frame-Options: DENY` or an equivalent restrictive CSP `frame-ancestors` policy.
- `Content-Security-Policy` with a restrictive policy appropriate to the frontend.
- `Permissions-Policy` disabling browser features not required by the application.

Do not deploy a Content Security Policy that silently breaks required frontend assets or API communication. Test the policy before enforcement.

---

## 12. Secrets Management

Secrets must never be committed to Git.

Sensitive configuration includes:

- Database URLs and credentials.
- JWT signing keys.
- Refresh-token hashing secrets, if used.
- Email service credentials.
- Third-party API keys.
- Encryption keys.
- Production administrative credentials.

Requirements:

1. Store local development secrets in an ignored `.env` file.
2. Provide `.env.example` containing placeholders only.
3. Configure production secrets through Vercel environment variables or the relevant provider's secret-management system.
4. Use separate secrets for development, preview, and production.
5. Rotate secrets if they are exposed.
6. Restrict access to production secrets.
7. Never log secret values.
8. Avoid embedding secrets in frontend environment variables because frontend build-time variables can be exposed to users.

Any secret prefixed with `VITE_` must be treated as public.

JWT private signing keys must exist only in the backend environment.

---

## 13. Database Security

### 13.1 PostgreSQL accounts

Use a dedicated database account for the KnowBase application.

Do not use the PostgreSQL superuser for normal application operations.

Grant only the permissions required by the application.

Keep development, test, and production databases separate.

### 13.2 Connection security

- Use TLS for production database connections.
- Keep connection strings in backend environment variables.
- Use Neon connection pooling where appropriate.
- Configure SQLAlchemy connection pooling for serverless execution.
- Avoid exhausting database connections through excessive concurrent function invocations.
- Never expose database connection information to the frontend.

### 13.3 Data access

- Use transactions for multi-step operations.
- Apply database constraints and foreign keys.
- Validate ownership and permissions before reading or changing records.
- Avoid unrestricted administrative database access.
- Do not return database exception messages directly to clients.

### 13.4 Sensitive data

Do not store unnecessary personal information.

Passwords must be hashed. Refresh tokens must be stored as hashes. Sensitive authentication information must not be included in audit-log payloads.

For the MVP, document what personal information is collected and why it is needed.

---

## 14. Audit Logging and Privacy

The `audit_logs` table must record important security-sensitive actions.

Examples:

- Successful and failed login events, with appropriate privacy controls.
- Password reset completion.
- User creation, deactivation, and role changes.
- Ticket creation and deletion/archive actions.
- Ticket assignment and reassignment.
- Status and priority changes.
- Internal-note creation.
- Knowledge article publication and removal.
- FAQ management.
- Administrative settings changes.
- Session revocation.

Recommended audit fields:

- `id`
- `actor_user_id` (nullable for system events)
- `action`
- `entity_type`
- `entity_id`
- `ip_address` where justified and permitted
- `user_agent` where justified and sanitized
- `metadata` containing safe, limited contextual information
- `created_at`

Audit logs must not contain:

- Passwords.
- Access tokens.
- Refresh tokens.
- Password reset tokens.
- Full attachment contents.
- Unnecessary sensitive message contents.

Restrict audit-log access to administrators or explicitly authorized users.

Use append-only behavior at the application level. Ordinary users and agents must not be able to modify or delete audit records.

Define a retention policy appropriate to the project's privacy and operational requirements.

---

## 15. Frontend Security Requirements

The React frontend must:

- Keep access tokens in memory.
- Use credentialed requests only where cookie-based authentication requires them.
- Attach CSRF tokens to protected cookie-authenticated requests.
- Avoid storing sensitive data in local storage.
- Clear protected client caches after logout or account changes.
- Prevent unauthorized navigation through route guards while retaining backend authorization.
- Render user-generated content safely.
- Avoid exposing secrets in browser bundles.
- Avoid logging sensitive request or response data.
- Show generic authentication and authorization errors.

Frontend route guards are a usability feature, not a security boundary.

Every protected backend endpoint must independently enforce authentication and authorization.

---

## 16. Deployment Security

KnowBase uses separate Vercel projects for frontend and backend.

### 16.1 Frontend deployment

- Deploy only public frontend configuration.
- Configure the production API base URL.
- Do not include backend secrets in frontend build variables.
- Configure security headers.
- Restrict allowed API origins to the deployed frontend domain.

### 16.2 Backend deployment

- Configure secrets using backend Vercel environment variables.
- Validate required environment variables during application startup.
- Use HTTPS-only cookie settings in production.
- Configure CORS with explicit production and permitted preview origins.
- Use database connection pooling suitable for serverless functions.
- Ensure application state is not dependent on process memory.
- Avoid storing uploads on the local filesystem.
- Keep production debug mode disabled.
- Do not return internal exception details.

### 16.3 Serverless limitations

Vercel functions may execute in separate, short-lived instances.

Therefore:

- Do not rely on in-memory session or rate-limit state.
- Use PostgreSQL or another shared service for persistent session records.
- Do not assume one function invocation shares memory with another.
- Keep request processing bounded.
- Do not run long-lived background workers inside ordinary request handlers.
- Use an appropriate external service if future features require asynchronous background processing.

---

## 17. Security Testing Strategy

Security tests must be included in the backend test suite and end-to-end test suite.

### 17.1 Authentication tests

- Correct credentials produce a valid session.
- Invalid credentials are rejected.
- Expired access tokens are rejected.
- Invalid or expired refresh tokens are rejected.
- Refresh-token rotation invalidates the previous token.
- Reuse of a rotated token triggers the defined session-revocation behavior.
- Logout revokes the session.
- Password reset invalidates previous sessions.

### 17.2 Authorization tests

- Unauthenticated users cannot access protected endpoints.
- Customers cannot view other customers' tickets.
- Customers cannot change ticket ownership or assignment.
- Customers cannot access internal notes.
- Agents cannot access restricted administrative functions.
- Agents cannot modify tickets outside their permitted access scope.
- Administrators can perform permitted administrative operations.
- Disabled or inactive accounts cannot continue using protected functionality.

### 17.3 Input and API security tests

- Invalid request payloads are rejected.
- Unexpected protected fields are rejected or ignored according to the schema policy.
- SQL injection test payloads do not alter query behavior.
- Malicious HTML is rendered safely.
- CSRF-protected endpoints reject invalid or missing CSRF tokens.
- Untrusted Origin headers are rejected where required.
- Disallowed CORS origins are not granted access.
- Rate limits return `429` when exceeded.

### 17.4 Attachment security tests

- Files larger than 2 MB are rejected.
- Unsupported file extensions are rejected.
- MIME/signature mismatches are rejected.
- Invalid file signatures are rejected.
- A customer cannot upload to another customer's ticket.
- A customer cannot download another customer's attachment.
- An agent can access attachments only for authorized tickets.
- Attachment count cannot exceed three per ticket.
- File responses use safe content headers.

### 17.5 Audit and privacy tests

- Administrative actions create audit records.
- Unauthorized users cannot read audit logs.
- Logs do not contain passwords or tokens.
- Customer responses never include internal notes.
- Sensitive information is not returned in unexpected API fields.

---

## 18. Security Acceptance Criteria

The security implementation is acceptable for MVP when:

- [ ] Passwords are securely hashed with Argon2id.
- [ ] JWT access tokens have short expiration periods.
- [ ] Refresh tokens use Secure, HttpOnly cookies in production.
- [ ] Refresh tokens are rotated and stored server-side as hashes.
- [ ] Logout and session revocation work correctly.
- [ ] RBAC is enforced in the backend.
- [ ] Resource-level ticket ownership checks are implemented.
- [ ] Internal notes are inaccessible to customers.
- [ ] CORS allows only configured frontend origins.
- [ ] Cookie-authenticated state-changing endpoints have CSRF protection.
- [ ] API inputs are validated through Pydantic schemas.
- [ ] SQL queries use parameterized operations.
- [ ] Mass assignment is prevented.
- [ ] User-generated content is safely rendered.
- [ ] Attachment uploads enforce all approved restrictions.
- [ ] Attachment downloads require authentication and authorization.
- [ ] Rate limiting is implemented using a deployment-compatible strategy.
- [ ] Production secrets are stored outside source control.
- [ ] Database access uses a dedicated least-privilege account.
- [ ] Security-sensitive actions are audited.
- [ ] Security tests cover authentication, authorization, uploads, and privacy.
- [ ] Production debug mode is disabled.
- [ ] HTTPS and secure production cookie settings are enabled.

---

## 19. Implementation Rules for AI Coding Agents

Any AI coding agent implementing KnowBase must follow these rules:

1. Read this document before implementing authentication, authorization, or security-related functionality.
2. Read `database-design.md` and `api-contracts.md` before changing authentication tables or endpoint contracts.
3. Read `file-storage-design.md` before implementing attachment upload or download.
4. Never implement frontend-only authorization.
5. Never expose internal notes to customers.
6. Never store plaintext passwords or refresh tokens.
7. Never persist long-lived authentication tokens in local storage.
8. Never commit secrets or real credentials.
9. Never weaken validation or authorization simply to make a test pass.
10. Add security tests for every new protected feature.
11. Keep security configuration compatible with Vercel serverless deployment.
12. Document any proposed security architecture change before implementing it.

If a feature conflicts with these security requirements, stop and request clarification rather than silently weakening the protection.

---

## 20. Final Security Principle

KnowBase must follow a zero-trust approach at the application level:

**Authenticate every protected request, authorize every protected resource operation, validate every untrusted input, and expose only the minimum information required by the requesting user.**

Security must be treated as a core architectural requirement throughout development, testing, and deployment—not as a final-stage enhancement.

---

# Approved Addition — Administrator-Managed Account Security

**Addition status:** Approved requirement  
**Scope:** Supplementary security requirements for administrator-managed user accounts  
**Compatibility:** This addition extends the existing security design. It does not remove or replace existing security controls, authentication flows, or role permissions.

## 21. Administrator-Managed Account Creation

KnowBase must allow an authenticated administrator to create additional user accounts directly through the admin dashboard.

Supported account roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

An administrator must be able to create another administrator account by selecting the `ADMIN` role in the dashboard.

### 21.1 No public administrator registration

There must not be a public administrator-registration endpoint or self-service administrator registration flow.

The following rules apply:

- Public registration is restricted to the `CUSTOMER` role.
- Public registration requests must not be allowed to select or submit `AGENT` or `ADMIN` as their role.
- The backend must assign the `CUSTOMER` role itself during public registration.
- An authenticated administrator creates all subsequent administrator accounts through the common administrator-managed user-creation operation.
- The backend must authorize the operation using the current authenticated administrator's role and permissions.
- Hiding the administrator creation option in the frontend is not sufficient protection.

The initial administrator account must be provisioned through a secure, controlled bootstrap process. This bootstrap process must not become a publicly accessible registration mechanism.

### 21.2 Administrator account creation security

When an administrator creates an account:

1. Authenticate the requesting administrator.
2. Verify the administrator's current active account status.
3. Verify the administrator has the required user-management permission.
4. Validate the new account's email and profile fields.
5. Validate the requested role against the supported roles.
6. Reject duplicate email addresses.
7. Generate or securely establish the initial credential according to the account onboarding flow.
8. Hash passwords using Argon2id before persistence.
9. Create the account using trusted backend logic.
10. Create the corresponding audit record.
11. Return only safe account information in the response.

The backend must never accept a password hash supplied by the client.

Never return password hashes, refresh tokens, session identifiers, or other authentication secrets in the account-creation response.

## 22. User Management and Role Assignment

Administrators must be able to manage accounts from the admin dashboard.

Supported operations include:

- List and search user accounts.
- View permitted account details.
- Create customer, agent, and administrator accounts.
- Change a user's role.
- Activate inactive accounts.
- Deactivate active accounts.
- Soft-delete accounts when required.
- Restore a soft-deleted account only when permitted by the retention policy.

### 22.1 Backend authorization

All account-management operations must be protected by backend authorization.

Requirements:

- Only an active administrator with the appropriate permission may perform account-management operations.
- Customers must never access user-management operations.
- Agents must not receive administrator account-management permissions by default.
- An agent or customer must not be able to change their own role through profile updates.
- An administrator must not be able to grant themselves additional privileges through an ordinary profile update.
- The backend must explicitly allowlist fields that each account-management operation can change.
- Role changes must be validated against the existing `roles` table.
- Client-supplied account IDs must not bypass authorization checks.

### 22.2 Role changes and privilege escalation

Role changes are security-sensitive operations.

When an administrator changes a user's role:

1. Verify the requesting administrator's current permissions.
2. Retrieve and lock the target account as required by the transaction strategy.
3. Validate the requested new role.
4. Check last-active-administrator protection.
5. Apply the role change.
6. Revoke affected authentication sessions where required.
7. Record the old and new role in the audit log.
8. Commit the account update and audit record together.

The backend must use the current database role and account status for authorization-sensitive operations. Do not trust stale role claims in an access token after a role change.

## 23. Account Activation, Deactivation, and Deletion

### 23.1 Deactivation

An administrator may deactivate a user account.

Deactivation must:

- Set `users.is_active` to `false`.
- Prevent new authentication.
- Prevent further protected API access.
- Revoke all active refresh sessions belonging to the user.
- Preserve historical tickets, messages, notes, assignments, and audit records.
- Record the operation in the audit log.

An inactive user must not continue using an existing refresh token to obtain new access tokens.

The backend must also verify the current account status when processing protected requests. A previously issued access token must not provide continued access after account deactivation.

### 23.2 Activation

An administrator may reactivate an account where permitted.

Activation must:

- Verify the target account has not been soft-deleted.
- Set `users.is_active` to `true`.
- Preserve the account's existing role unless a separate authorized role change is performed.
- Record the activation in the audit log.

Reactivation must not automatically restore previously revoked sessions. The user must authenticate again.

### 23.3 Soft deletion

For the MVP, account deletion must use controlled soft deletion when historical records or business references must be preserved.

Requirements:

- Mark the account as inactive.
- Record the deletion timestamp using `deleted_at`.
- Record the responsible administrator using `deleted_by` where available.
- Prevent authentication and protected access.
- Revoke all active refresh sessions.
- Preserve historical ticket and audit relationships.
- Exclude soft-deleted accounts from normal active-user listings.
- Ensure ordinary user creation cannot silently restore a deleted account.

Permanent deletion or anonymization must follow the documented data-retention and privacy policy. It must not be used as a shortcut that breaks historical records or auditability.

### 23.4 Session revocation

The existing authentication architecture requires server-side refresh-session records.

Account deactivation, soft deletion, and security-sensitive role changes must revoke applicable sessions through the server-side session store.

The session implementation must provide a reliable way to revoke all sessions belonging to a particular user.

A session revocation operation must be persistent and shared across Vercel serverless instances. In-memory session tracking is not sufficient.

## 24. Last Active Administrator Protection

KnowBase must never allow ordinary account-management operations to leave the system without at least one active administrator.

The backend must reject an operation that would:

- Deactivate the last active administrator.
- Soft-delete the last active administrator.
- Change the last active administrator's role away from `ADMIN`.
- Otherwise leave the application without an active administrator capable of managing the system.

### 24.1 Transaction-safe enforcement

This protection must be implemented in backend service logic using a concurrency-safe transaction.

The implementation must:

1. Begin a database transaction.
2. Acquire the necessary database locks using a consistent locking strategy.
3. Retrieve the current active administrator set or count.
4. Determine whether the requested operation affects an active administrator.
5. Evaluate the resulting active administrator count.
6. Reject the operation if the resulting count would be zero.
7. Apply the change only if at least one active administrator remains.
8. Insert the audit record within the same transaction.
9. Commit the transaction.

A simple administrator count performed outside a transaction is not sufficient. Concurrent administrator requests could otherwise both pass a check and remove the final active administrators.

The implementation must test concurrent requests that attempt to deactivate, soft-delete, or demote the final active administrators.

### 24.2 Safe error handling

If the operation is rejected because it would remove the last active administrator:

- Return a clear and safe validation or conflict response.
- Do not partially update the account.
- Do not revoke sessions for an operation that was rejected.
- Do not create an audit record claiming the rejected change succeeded.
- Optionally record a separate security event for attempted administrative actions if the audit policy requires it.

## 25. Audit Requirements for Account Management

Use the existing `audit_logs` table for account-management auditing. Do not introduce a separate account audit table for the MVP.

Every successful account-management operation must create an audit record.

### 25.1 Required account audit events

| Event | Description |
|---|---|
| `USER_CREATED` | A new customer or agent account was created |
| `ADMIN_CREATED` | A new administrator account was created |
| `USER_ROLE_CHANGED` | A user's role was changed |
| `USER_ACTIVATED` | An inactive account was activated |
| `USER_DEACTIVATED` | An active account was deactivated |
| `USER_SOFT_DELETED` | An account was soft-deleted |
| `USER_RESTORED` | A soft-deleted account was restored, if restoration is supported |
| `USER_SESSIONS_REVOKED` | Sessions were revoked as part of an account-security operation |

### 25.2 Audit metadata

Where applicable, record:

- Acting administrator's user ID.
- Affected user's user ID.
- Previous role.
- New role.
- Previous activation state.
- New activation state.
- Account lifecycle operation.
- Administrator-provided reason.
- Request IP address where available and permitted.
- Timestamp.

Audit records must not contain:

- Plaintext passwords.
- Password hashes.
- Access tokens.
- Refresh tokens.
- Session secrets.
- Password reset tokens.
- Unnecessary personal information.

The account change and its corresponding audit record should be committed in the same database transaction. A failed account-management transaction must not leave behind an audit record falsely reporting a successful change.

Audit logs must remain append-only through normal application behavior.

## 26. Administrator Authentication and Authorization Freshness

Administrator privileges must be checked using current server-side account information.

Requirements:

- Check that the administrator account is active and not soft-deleted.
- Verify the current administrator role and relevant permissions.
- Do not rely exclusively on a role claim embedded in an access token.
- Ensure role changes take effect promptly.
- Ensure deactivated administrators cannot continue using previously issued refresh tokens.
- Ensure soft-deleted administrators cannot authenticate.
- Ensure session revocation applies across all deployed backend instances.

For especially sensitive operations, such as creating another administrator, changing roles, or deactivating an administrator, the implementation may require recent authentication or password re-verification. If adopted, this requirement must be implemented consistently in the API and frontend.

## 27. Additional Security Tests for Account Management

The following tests supplement the existing security testing strategy.

### 27.1 Administrator account creation tests

- An authenticated administrator can create a customer account.
- An authenticated administrator can create an agent account.
- An authenticated administrator can create another administrator account.
- An unauthenticated request cannot create an administrator.
- A customer cannot create an administrator.
- An agent cannot create an administrator.
- Public registration cannot assign the `ADMIN` role.
- Public registration cannot assign the `AGENT` role.
- A duplicate email address is rejected.
- Invalid roles are rejected.
- Password hashes are never returned in API responses.
- Account creation generates the correct audit record.

### 27.2 Role-management tests

- An administrator can change a permitted user's role.
- A customer cannot change their own role.
- An agent cannot change another user's role.
- A customer cannot invoke role-management endpoints.
- An administrator cannot bypass role validation using a manipulated request.
- Role changes are recorded with the previous and new role.
- Relevant sessions are revoked when required.
- Authorization reflects the updated role rather than stale token claims.

### 27.3 Account lifecycle tests

- An administrator can deactivate an account.
- An administrator can activate an eligible inactive account.
- A deactivated user cannot log in.
- A deactivated user cannot refresh an old session.
- A deactivated user cannot access protected endpoints using a previously issued access token after the backend's account-status enforcement takes effect.
- Soft-deleted accounts cannot authenticate.
- Soft-deleted accounts are excluded from normal active-user listings.
- Soft deletion preserves historical ticket and audit references.
- Account restoration, if supported, follows the retention policy and is audited.
- Account lifecycle operations revoke applicable sessions.

### 27.4 Last-administrator tests

- The last active administrator cannot be deactivated.
- The last active administrator cannot be soft-deleted.
- The last active administrator cannot be demoted.
- An administrator can deactivate another administrator if at least one active administrator remains.
- An administrator can demote another administrator if at least one active administrator remains.
- Concurrent operations cannot leave the system without an active administrator.
- Rejected operations do not partially modify accounts.
- Rejected operations do not revoke sessions as though the operation succeeded.

### 27.5 Audit tests

- Administrator account creation creates an audit record.
- Administrator creation creates an audit record.
- Role changes record the previous and new role.
- Activation and deactivation create audit records.
- Soft deletion creates an audit record.
- Session revocation is audited where required.
- Audit records identify both the acting administrator and affected account.
- Audit records contain no passwords, password hashes, or authentication tokens.
- Ordinary users and agents cannot read or modify administrative audit records.

## 28. Additional Security Acceptance Criteria

The account-management security implementation is acceptable when:

- [ ] Only an authenticated administrator can create administrator accounts.
- [ ] Administrator account creation is available through the admin dashboard.
- [ ] No public administrator-registration mechanism exists.
- [ ] Public registration is restricted to customer accounts.
- [ ] All role assignments are validated by backend logic.
- [ ] Administrators can manage user roles through protected backend operations.
- [ ] Administrators can activate and deactivate accounts.
- [ ] Account deactivation prevents further authentication and protected access.
- [ ] Soft deletion preserves required historical records.
- [ ] Account lifecycle changes revoke applicable refresh sessions.
- [ ] Authorization checks use current account status and permissions.
- [ ] Every successful account-management action is audited.
- [ ] Audit records identify the actor and target account.
- [ ] Audit records do not contain passwords or authentication tokens.
- [ ] The last active administrator cannot be deactivated, deleted, or demoted.
- [ ] Last-administrator protection is concurrency-safe.
- [ ] Account-management endpoints reject unauthorized and malformed requests.
- [ ] Security tests cover administrator creation, role changes, account lifecycle, session revocation, and audit logging.

---

**Addition status:** Approved administrator-managed account security requirements.

This addition supplements the original security design. It must be implemented consistently with `PRD.md`, `architecture.md`, `database-design.md`, and `api-contracts.md`.