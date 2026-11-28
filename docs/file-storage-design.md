# KnowBase — File Storage Design

**Document:** `docs/file-storage-design.md`  
**Project:** KnowBase  
**Status:** Proposed storage baseline  
**Version:** 1.0

---

## 1. Purpose

This document defines how KnowBase handles ticket attachments.

It covers:

- File storage architecture.
- PostgreSQL `BYTEA` storage.
- Attachment metadata.
- Upload and download workflows.
- File validation.
- Authorization.
- File limits.
- Database transactions.
- Error handling.
- Security considerations.
- Testing requirements.
- Future migration to external object storage.

## 2. Approved Storage Decision

For the MVP, KnowBase will store uploaded ticket attachment contents directly in PostgreSQL using the `BYTEA` data type.

| Requirement | Decision |
|---|---|
| MVP storage | PostgreSQL `BYTEA` |
| Local development | Local PostgreSQL |
| Production | Neon PostgreSQL |
| Attachment metadata | PostgreSQL |
| Binary content | PostgreSQL `BYTEA` |
| Upload handling | FastAPI |
| Download handling | FastAPI |
| Frontend access | Through authenticated APIs |
| Future storage option | Cloudflare R2 or another object-storage provider |

**Important:** PostgreSQL `BYTEA` is suitable for a small MVP with controlled attachment sizes. It is not a replacement for scalable object storage. Database size, backup size, transfer costs, and Neon plan quotas must be monitored.

Do not introduce Cloudflare R2 into the initial implementation.

## 3. MVP File Restrictions

The initial application will use these limits:

| Restriction | Limit |
|---|---|
| Maximum file size | 2 MB |
| Maximum attachments per ticket | 3 |
| PDF | Allowed |
| PNG | Allowed |
| JPG | Allowed |
| JPEG | Allowed |
| Other formats | Rejected |

The backend must enforce these restrictions. Frontend validation is only for user experience.

The maximum file size must be enforced using actual bytes, not a filename or client-provided size field.

## 4. Storage Architecture

The frontend must never communicate directly with PostgreSQL.

All attachment operations must pass through FastAPI.

```mermaid id="d9x0jm"
flowchart TD
    USER[Customer or Agent]
    FRONT[React Frontend]
    API[FastAPI Attachment API]
    AUTH[Authentication and Authorization]
    VALIDATE[File Validation Service]
    STORAGE[Attachment Storage Service]
    DB[(PostgreSQL BYTEA)]

    USER --> FRONT
    FRONT --> API
    API --> AUTH
    AUTH --> VALIDATE
    VALIDATE --> STORAGE
    STORAGE --> DB
    DB --> STORAGE
    STORAGE --> API
    API --> FRONT
    FRONT --> USER
```

### 4.1 Responsibilities

**React frontend**
- Select files.
- Display filename, size, and type.
- Perform preliminary validation.
- Upload through the API.
- Display upload progress where practical.
- Display attachment metadata.
- Request authorized downloads.

**FastAPI**
- Authenticate the requester.
- Verify ticket access.
- Validate file contents.
- Enforce file limits.
- Store metadata and binary contents.
- Retrieve binary data for authorized downloads.
- Return safe download headers.

**PostgreSQL**
- Persist attachment metadata.
- Persist binary content.
- Maintain the relationship between tickets, users, and attachments.

## 5. Attachment Database Design

The initial database design uses a `ticket_attachments` table.

### 5.1 Table structure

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

### 5.2 Metadata and binary separation

The application must treat attachment metadata and binary contents as separate concerns.

Metadata includes:

- Attachment ID.
- Ticket ID.
- Original filename.
- Generated storage identifier.
- Content type.
- File size.
- Uploader.
- Creation timestamp.

Binary content is stored in the `file_data` column.

Ordinary ticket queries must not retrieve the binary column.

Use explicit queries or SQLAlchemy loading strategies to avoid loading attachment contents unnecessarily.

### 5.3 Storage identifier

Generate a UUID-based storage identifier.

Example:

```text
c2bdfc36-8d70-4a1f-aeb3-3c5a9c1b83e1
```

Do not use the original filename as a storage path or as the internal identifier.

The original filename should be retained only as display metadata.

## 6. File Upload API

Endpoint:

```http
POST /api/v1/tickets/{ticket_id}/attachments
```

Content type:

```http
Content-Type: multipart/form-data
```

Form field:

```text
file
```

The frontend must submit the selected file as multipart form data.

### 6.1 Upload workflow

```mermaid id="f3s2ad"
flowchart TD
    A[User selects file]
    B[Frontend preliminary validation]
    C[Send multipart request]
    D[Authenticate user]
    E[Verify ticket access]
    F[Check attachment count]
    G[Validate actual file size]
    H[Validate extension and MIME]
    I[Validate file signature]
    J[Generate UUID identifier]
    K[Store metadata and BYTEA]
    L[Return attachment metadata]

    A --> B
    B -->|Valid| C
    B -->|Invalid| X[Show validation error]
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K
    K --> L
```

### 6.2 Detailed upload procedure

1. Receive the multipart request.
2. Authenticate the requester.
3. Load the ticket and verify access.
4. Check whether the ticket can accept attachments under the business rules.
5. Check the current attachment count.
6. Reject the upload if the maximum count has been reached.
7. Read the file in bounded chunks or use an equivalent safe size-checking approach.
8. Reject the file if it exceeds 2 MB.
9. Extract and validate the file extension.
10. Inspect the actual content signature.
11. Compare the detected type with the allowed MIME types.
12. Generate a UUID-based internal filename.
13. Store metadata and binary data transactionally.
14. Return metadata without binary content.

### 6.3 Upload response

Success:

`201 Created`

Example:

```json
{
  "data": {
    "id": "c2bdfc36-8d70-4a1f-aeb3-3c5a9c1b83e1",
    "original_filename": "error-screenshot.png",
    "content_type": "image/png",
    "file_size": 245760,
    "created_at": "2026-11-28T10:00:00Z"
  },
  "message": "Attachment uploaded successfully"
}
```

Never return `file_data` in an upload response.

## 7. File Validation

Validation must be performed on the backend.

### 7.1 Extension validation

Allowed extensions:

```text
.pdf
.png
.jpg
.jpeg
```

Extensions must be normalized before validation.

Reject files with:

- Unsupported extensions.
- Missing extensions.
- Multiple misleading extensions where the detected format does not match.
- Path traversal sequences or unsafe filenames.

### 7.2 MIME validation

Allowed MIME types:

| Extension | Expected MIME |
|---|---|
| `.pdf` | `application/pdf` |
| `.png` | `image/png` |
| `.jpg` | `image/jpeg` |
| `.jpeg` | `image/jpeg` |

Do not rely solely on the MIME type supplied by the browser.

### 7.3 File signature validation

Inspect actual file content.

Examples:

| Format | Typical signature |
|---|---|
| PDF | `%PDF-` |
| PNG | `89 50 4E 47 0D 0A 1A 0A` |
| JPEG | `FF D8 FF` |

The implementation should use a reliable format-detection approach and appropriate format-specific checks.

A matching file signature alone does not prove a file is safe. Apply appropriate parser and rendering precautions as needed.

### 7.4 Size validation

Maximum file size:

```text
2 MB = 2,097,152 bytes
```

Reject files exceeding the limit.

Check size while reading the upload to prevent unbounded memory usage.

Do not trust `Content-Length` or client-provided file size as the only check.

### 7.5 Filename validation

- Limit the original filename length.
- Remove unsafe control characters.
- Never use the original filename as a filesystem path.
- Generate a UUID-based storage identifier.
- Use a safe download filename when returning the file.

## 8. Attachment Authorization

Attachment access must be checked independently of frontend visibility.

### 8.1 Customer

Customers may:

- Upload attachments to their own eligible tickets.
- View attachment metadata on their own tickets.
- Download attachments associated with their own tickets.

Customers must not access another customer's attachments.

### 8.2 Agent

Agents may access attachments only for tickets they are authorized to handle.

The exact access rule must align with agent queue and assignment permissions.

### 8.3 Admin

Administrators with the appropriate permissions may access attachments across tickets.

### 8.4 Authorization checks

For every upload, listing, retrieval, download, and deletion operation:

1. Authenticate the user.
2. Retrieve the ticket.
3. Verify ticket access.
4. Verify the attachment belongs to the specified ticket.
5. Verify the requested operation is permitted.
6. Perform the operation only after all checks pass.

Do not rely on attachment UUID secrecy as an authorization mechanism.

## 9. Attachment Listing

Endpoint:

```http
GET /api/v1/tickets/{ticket_id}/attachments
```

Return metadata only.

Example:

```json
{
  "data": [
    {
      "id": "c2bdfc36-8d70-4a1f-aeb3-3c5a9c1b83e1",
      "original_filename": "error-screenshot.png",
      "content_type": "image/png",
      "file_size": 245760,
      "created_at": "2026-11-28T10:00:00Z"
    }
  ]
}
```

Do not return:

- Binary content.
- Database storage details.
- Internal filesystem paths.
- Private database identifiers that are not required by the API.

## 10. Attachment Download

Endpoint:

```http
GET /api/v1/tickets/{ticket_id}/attachments/{attachment_id}/download
```

### 10.1 Download workflow

```mermaid id="d8v9ue"
sequenceDiagram
    actor User
    participant Web as React Frontend
    participant API as FastAPI
    participant Auth as Authorization
    participant DB as PostgreSQL

    User->>Web: Select download
    Web->>API: GET attachment download
    API->>Auth: Verify identity and ticket access
    Auth-->>API: Access permitted
    API->>DB: Retrieve BYTEA content
    DB-->>API: Binary content and metadata
    API-->>Web: Binary response
    Web-->>User: Save or open file
```

### 10.2 Download headers

The backend should return:

```http
Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"
X-Content-Type-Options: nosniff
```

The actual content type must be based on validated stored metadata.

Use safe header encoding for filenames.

Prefer attachment disposition for downloads. If inline previews are later introduced, they require additional content-security and rendering precautions.

### 10.3 Download behavior

- Verify ticket access before retrieving binary data.
- Verify the attachment belongs to the ticket.
- Retrieve only the requested binary content.
- Do not include binary data in logs.
- Do not return a public or permanent storage URL.
- Return an appropriate error when the resource is unavailable or inaccessible.

## 11. Attachment Deletion

Endpoint:

```http
DELETE /api/v1/tickets/{ticket_id}/attachments/{attachment_id}
```

Deletion must follow the approved business and retention policy.

Requirements:

- Verify authorization.
- Verify ticket ownership or staff access.
- Verify the attachment belongs to the ticket.
- Record important deletion actions in the audit log.
- Prevent deletion of attachments that must be retained under an applicable policy.

For the MVP, hard deletion may be used only when permitted by the retention rules. Otherwise, use a deletion marker and retain the underlying record.

## 12. Database Transaction Strategy

Metadata and binary contents must be persisted consistently.

The upload operation should use a database transaction.

Expected behavior:

- If metadata insertion fails, no attachment should remain.
- If binary persistence fails, no incomplete attachment should remain.
- If the transaction fails, roll back all changes.
- A partially stored attachment must never appear as a valid downloadable resource.

Attachment count validation must also be safe under concurrent uploads.

Use an appropriate transaction and locking or constraint strategy so two simultaneous uploads cannot exceed the ticket's maximum attachment count.

## 13. Performance Considerations

PostgreSQL `BYTEA` storage is acceptable for the controlled MVP limits, but binary data can increase database storage and transfer usage.

Requirements:

- Do not load binary columns for ordinary ticket list queries.
- Avoid returning file contents inside JSON.
- Retrieve binary data only when needed.
- Keep uploads within the defined size limit.
- Avoid loading multiple attachments into memory unnecessarily.
- Monitor database storage growth.
- Monitor backup and restore duration.
- Monitor Neon usage and plan quotas.

If attachment volume increases substantially, review the storage approach before expanding file limits.

## 14. Security Requirements

The attachment implementation must address:

### 14.1 File security

- Allowlist file extensions.
- Verify actual file signatures.
- Validate MIME types.
- Enforce file-size limits.
- Generate internal UUID identifiers.
- Prevent path traversal.
- Avoid trusting original filenames.
- Avoid exposing binary data in logs or API metadata.

### 14.2 API security

- Require authentication.
- Enforce ticket-level authorization.
- Verify attachment-to-ticket relationships.
- Apply rate limits to upload and download operations where appropriate.
- Avoid leaking whether another user's attachment exists.
- Restrict CORS to approved frontend origins.

### 14.3 Browser security

- Use safe content-disposition headers.
- Set `X-Content-Type-Options: nosniff`.
- Avoid rendering untrusted file contents directly in privileged application contexts.
- Escape filenames displayed in the interface.
- Do not construct unsafe HTML from filenames or metadata.

### 14.4 Database security

- Use parameterized ORM operations.
- Keep database credentials server-side.
- Restrict production database access.
- Do not expose attachment binary columns through general-purpose response serializers.

## 15. Error Handling

| Situation | HTTP status | Error code |
|---|---:|---|
| File too large | 413 | `FILE_TOO_LARGE` |
| Unsupported extension or format | 415 | `UNSUPPORTED_FILE_TYPE` |
| Attachment count exceeded | 409 | `ATTACHMENT_LIMIT_REACHED` |
| Ticket not accessible | 404 or 403 | `RESOURCE_NOT_FOUND` or `PERMISSION_DENIED` |
| Attachment not found | 404 | `RESOURCE_NOT_FOUND` |
| Invalid file contents | 422 | `INVALID_FILE_CONTENT` |
| Storage failure | 500 | `ATTACHMENT_STORAGE_ERROR` |
| Missing authentication | 401 | `AUTHENTICATION_REQUIRED` |

Use the standard error envelope defined in `api-contracts.md`.

Do not return database exceptions or internal stack traces to the frontend.

## 16. Future Object Storage Migration

The MVP uses PostgreSQL `BYTEA`, but the application should not tightly couple ticket services to the database storage implementation.

### 16.1 Storage abstraction

Introduce an attachment storage service with conceptual operations:

```text
AttachmentStorage
├── save(file)
├── retrieve(storage_key)
├── delete(storage_key)
└── exists(storage_key)
```

The PostgreSQL implementation will handle the MVP.

A future object-storage implementation could handle Cloudflare R2 or another compatible provider.

### 16.2 Future architecture

```mermaid id="q0wx9r"
flowchart TD
    API[FastAPI Attachment API]
    SERVICE[Attachment Service]
    INTERFACE[Storage Interface]

    POSTGRES[PostgreSQL BYTEA Adapter]
    OBJECT[Object Storage Adapter]

    DB[(Neon PostgreSQL)]
    R2[(Cloudflare R2)]

    API --> SERVICE
    SERVICE --> INTERFACE
    INTERFACE --> POSTGRES
    INTERFACE --> OBJECT
    POSTGRES --> DB
    OBJECT --> R2
```

### 16.3 Migration considerations

A future migration must consider:

- Existing attachment metadata.
- Storage keys.
- Upload and download behavior.
- Authorization.
- Data transfer and verification.
- Failure recovery.
- Rollback strategy.
- Removal of old binary data only after successful verification.

Do not introduce a storage-provider dependency until the migration is approved.

## 17. Testing Strategy

Attachment functionality must be covered by backend, frontend, and end-to-end tests.

### 17.1 Backend tests

Test:

- Valid PDF upload.
- Valid PNG upload.
- Valid JPG and JPEG uploads.
- Oversized file rejection.
- Unsupported extension rejection.
- MIME mismatch rejection.
- Invalid file signature rejection.
- Attachment count enforcement.
- Unauthorized upload rejection.
- Unauthorized download rejection.
- Cross-ticket attachment access rejection.
- Successful binary retrieval.
- Transaction rollback on storage failure.
- Concurrent upload behavior.

### 17.2 Frontend tests

Test:

- File selection.
- Display of file metadata.
- Client-side file-size validation.
- Client-side file-type validation.
- Upload loading state.
- Upload error messages.
- Download interaction.
- Empty attachment state.

### 17.3 End-to-end tests

Test complete workflows:

1. Customer signs in.
2. Customer creates a ticket.
3. Customer uploads an attachment.
4. Customer sees the attachment in ticket details.
5. Customer downloads the attachment.
6. Agent accesses an authorized ticket and attachment.
7. A different customer cannot access the attachment.
8. Unsupported and oversized files are rejected.

## 18. Implementation Acceptance Criteria

The attachment system is considered complete when:

- Files are stored in PostgreSQL `BYTEA`.
- Metadata is stored with the attachment record.
- Uploads are handled through FastAPI.
- Upload size is limited to 2 MB.
- Each ticket accepts no more than 3 attachments.
- Only PDF, PNG, JPG, and JPEG files are accepted.
- Actual file contents are validated.
- UUID-based storage identifiers are generated.
- Customers can access attachments only on their own tickets.
- Agent access follows ticket permissions.
- Download requests are authorized.
- Binary content is not included in ordinary ticket API responses.
- Upload operations are transaction-safe.
- Error responses follow the API contract.
- Automated tests cover valid, invalid, and unauthorized operations.
- The storage implementation can be replaced by an object-storage adapter in the future.

---

**Document status:** Approved-direction storage design for MVP implementation planning.

PostgreSQL `BYTEA` is the initial storage choice. External object storage is a future enhancement and must not be introduced into the MVP without approval.