# KnowBase — Frontend Design

## 1. Purpose

This document defines the frontend architecture and user interface design standards for KnowBase, a customer support portal with a knowledge base and FAQ management system.

The frontend must provide a consistent, accessible, responsive experience for three user roles:

1. CUSTOMER
2. AGENT
3. ADMIN

The application will use React, TypeScript, and Vite. It will communicate with the FastAPI backend through versioned REST APIs.

The frontend must remain modular, maintainable, secure, and easy to extend.

---

## 2. Technology Stack

| Area | Technology | Purpose |
|---|---|---|
| Framework | React | Component-based UI |
| Language | TypeScript | Type safety |
| Build tool | Vite | Development and production builds |
| Styling | Tailwind CSS | Utility-first styling |
| UI components | shadcn/ui | Accessible reusable components |
| Routing | React Router | Client-side navigation |
| API state | TanStack Query | API requests, caching, invalidation |
| HTTP client | Axios or Fetch | Backend communication |
| Forms | React Hook Form | Form state management |
| Validation | Zod | Client-side schema validation |
| Icons | Lucide React | Consistent icon system |
| Notifications | Sonner or shadcn/ui toast | User feedback |
| Testing | Vitest + React Testing Library | Component and unit tests |
| E2E testing | Playwright | Browser workflow testing |

Use compatible stable versions when initializing the project. Pin dependency versions through the package manager lockfile.

---

## 3. Design Direction

### 3.1 Visual reference

Use the following Dribbble reference as the primary visual inspiration:

https://cdn.dribbble.com/userupload/15952323/file/original-7ee8f1567d4dc1dd25e20c392d144eb2.png?resize=1024x768&vertical=center

The reference establishes the visual direction, not a requirement to copy its exact layout.

### 3.2 Design characteristics

KnowBase should use a warm, friendly, modern support-platform design.

Visual characteristics:

- Warm off-white page backgrounds.
- Soft blush-pink sections and surfaces.
- Coral and magenta gradient accents.
- Deep burgundy headings and emphasis.
- Rounded white cards.
- Subtle soft shadows.
- Spacious layouts with clear visual hierarchy.
- Rounded buttons, inputs, and search fields.
- Minimal, consistent iconography.
- Smooth but restrained transitions.
- Clean FAQ accordions and knowledge article layouts.

The visual design must feel welcoming to customers while remaining professional and efficient for support agents and administrators.

### 3.3 Brand personality

The brand should communicate:

- Helpful.
- Approachable.
- Reliable.
- Clear.
- Modern.
- Professional.

Avoid excessive gradients, unnecessary decoration, crowded layouts, and distracting animations.

---

## 4. Color System

Use centralized design tokens instead of hardcoding colors throughout components.

Suggested initial light-theme palette:

| Token | Suggested value | Usage |
|---|---|---|
| Background | `#FFF9F7` | Main application background |
| Surface | `#FFFFFF` | Cards, panels, dialogs |
| Surface muted | `#FFF0EF` | Soft pink sections |
| Primary | `#C83F70` | Main buttons and active elements |
| Primary accent | `#EC6686` | Coral accent |
| Secondary accent | `#D94A9A` | Magenta accent |
| Heading | `#4B1832` | Main headings |
| Text | `#594A52` | Body text |
| Muted text | `#8B7B83` | Secondary labels |
| Border | `#F0E3E6` | Dividers and borders |
| Success | `#23845A` | Successful operations |
| Warning | `#B7791F` | Warnings |
| Error | `#C0394B` | Errors and destructive actions |
| Info | `#3975B8` | Informational messages |

These values are starting design tokens. They must be reviewed for accessibility and adjusted where necessary.

### 4.1 Gradient usage

Use gradients sparingly for:

- Primary call-to-action areas.
- Hero section highlights.
- Selected decorative elements.
- Small accent backgrounds.

Suggested gradient direction:

`#EC6686` → `#D94A9A`

Do not use gradients for every button, card, or navigation item.

### 4.2 Dark theme

Implement a complete dark theme with a persistent user preference.

Dark theme requirements:

- Deep charcoal or burgundy-tinted background.
- Clearly separated surface layers.
- Readable primary and secondary text.
- Accessible accent colors.
- Visible borders and focus indicators.
- Consistent status colors.
- No bright white surfaces that cause unnecessary glare.

Use semantic theme tokens so components do not need separate hardcoded color implementations.

### 4.3 Theme persistence

- Provide a light/dark mode toggle.
- Default to the light theme for first-time visitors.
- Persist the user's selected preference using a suitable browser preference mechanism.
- Apply the theme before rendering the main application where practical to prevent flashing.
- Ensure the public website and authenticated portals use the same theme system.

---

## 5. Typography and Layout

### 5.1 Typography

Use a clean, highly readable sans-serif typeface.

Suggested hierarchy:

| Element | Suggested size |
|---|---|
| Main hero heading | 36–48 px |
| Page heading | 28–32 px |
| Section heading | 20–24 px |
| Card heading | 16–18 px |
| Body text | 14–16 px |
| Secondary text | 12–14 px |

Use consistent font weights:

- 400: regular body text.
- 500: labels and supporting emphasis.
- 600: card and section headings.
- 700: main page headings.

Do not rely on color alone to establish information hierarchy.

### 5.2 Spacing

Use a consistent spacing scale based on 4 px increments.

Recommended layout principles:

- Generous whitespace around major sections.
- Consistent card padding.
- Clear separation between forms and content.
- Predictable spacing between labels and inputs.
- Avoid excessive horizontal density.

### 5.3 Border radius

Use a consistent rounded design language:

- Small controls: 8 px.
- Inputs and buttons: 10–12 px.
- Cards: 14–18 px.
- Large feature panels: 20–24 px.
- Pill-shaped badges where appropriate.

### 5.4 Shadows

Use subtle shadows to separate cards from backgrounds.

Avoid strong, dark shadows or excessive layered effects.

---

## 6. Application Layout Architecture

KnowBase must support different layouts depending on the user's role and application area.

### 6.1 Public layout

Used for:

- Home page.
- Knowledge base.
- FAQ pages.
- Article details.
- Login.
- Registration.
- Password reset.

Layout:

- Responsive top navigation.
- KnowBase branding.
- Main navigation links.
- Search access.
- Login/register actions.
- Theme toggle.
- Footer with useful links.

### 6.2 Customer layout

Used for authenticated customer features.

Layout:

- Customer navigation.
- Dashboard.
- Ticket list and ticket details.
- Ticket creation.
- Profile and account settings.
- Notifications.
- Theme toggle.
- Logout.

Navigation should be simple and understandable for non-technical customers.

### 6.3 Agent layout

Used for support operations.

Layout:

- Sidebar navigation.
- Main content workspace.
- Ticket queue.
- Assignment and filtering controls.
- Ticket detail workspace.
- Customer conversation panel.
- Separate internal notes panel.
- Notification area.
- Account menu.

Agent interfaces should prioritize productivity and information density without becoming visually crowded.

### 6.4 Admin layout

Used for administrative operations.

Layout:

- Administrative sidebar.
- Main workspace.
- User and role management.
- Ticket management.
- Categories.
- Knowledge article management.
- FAQ management.
- Audit logs.
- Analytics.
- Application settings.

Administrative actions should use clear confirmation dialogs where destructive or security-sensitive operations are involved.

---

## 7. Public Website Pages

### 7.1 Home page

The home page should introduce KnowBase and direct customers to support resources.

Suggested sections:

1. Hero section with a welcoming heading.
2. Prominent knowledge-base search bar.
3. Popular FAQ categories.
4. Featured knowledge articles.
5. Quick links for submitting a support ticket.
6. Contact/support call-to-action.
7. Footer.

The hero section should use the warm visual theme and coral/magenta accents.

### 7.2 Knowledge base listing

Features:

- Search field.
- Knowledge category navigation.
- Featured articles.
- Article list or cards.
- Pagination or controlled incremental loading.
- Empty search-result state.

Only published and publicly accessible articles may be displayed.

### 7.3 Knowledge article detail

Display:

- Article title.
- Category.
- Publication or update date where appropriate.
- Article content.
- Related articles.
- Feedback controls where implemented.
- Breadcrumb navigation.

Render article content safely. Do not trust HTML supplied by users or content editors without server-side and rendering-layer sanitization.

### 7.4 FAQ page

Features:

- FAQ category navigation.
- Search.
- Expandable accordion questions.
- Clear answer formatting.
- Responsive layout.

Accordion controls must support keyboard interaction and expose their expanded state accessibly.

### 7.5 Authentication pages

Provide:

- Login.
- Registration.
- Forgot password.
- Password reset.

Authentication pages must be visually consistent with the public website.

Forms must provide clear validation messages and accessible labels.

---

## 8. Customer Portal

### 8.1 Customer dashboard

Display:

- Welcome message.
- Create-ticket action.
- Total tickets.
- Open tickets.
- In-progress tickets.
- Resolved tickets.
- Recent ticket activity.
- Relevant knowledge-base links.

Dashboard metrics must be calculated from data returned by the backend.

### 8.2 Create ticket page

Fields:

- Subject.
- Description.
- Category.
- Priority where customer selection is permitted by business rules.
- Attachments.

Attachment UI must clearly communicate:

- Maximum 2 MB per file.
- Maximum 3 attachments per ticket.
- Accepted formats: PDF, PNG, JPG, JPEG.

The frontend may provide early validation for usability, but the backend remains authoritative.

Display upload progress where supported and clear validation errors.

### 8.3 Ticket list

Display:

- Ticket identifier.
- Subject.
- Category.
- Status.
- Priority.
- Created date.
- Last updated date.

Provide:

- Search.
- Status filters.
- Sorting.
- Pagination.

Customers must only see their own tickets.

### 8.4 Ticket details

Display:

- Ticket information.
- Current status.
- Public conversation history.
- Attachment list.
- Reply form.
- Reopen action when permitted.
- Relevant timestamps.

Never render internal notes or internal assignment details in the customer interface.

### 8.5 Customer profile

Allow customers to manage permitted profile fields and account settings.

Do not allow customers to edit protected fields such as role, account status, or administrative permissions.

---

## 9. Agent Portal

### 9.1 Agent dashboard

Display:

- Assigned tickets.
- Unassigned tickets available to the agent.
- Open tickets.
- In-progress tickets.
- Waiting-for-customer tickets.
- Resolved tickets.
- Recent activity.
- Queue filters.

Metrics and queue visibility must reflect backend authorization rules.

### 9.2 Ticket queue

Provide:

- Search.
- Status filter.
- Priority filter.
- Category filter.
- Assignment filter.
- Sorting.
- Pagination.

Use clear visual indicators for ticket priority and status.

Do not use color as the only indicator. Include readable labels or icons.

### 9.3 Ticket workspace

The workspace should prioritize the support conversation.

Suggested layout:

- Ticket summary and metadata.
- Customer information permitted to the agent.
- Public conversation thread.
- Reply editor.
- Internal notes panel.
- Assignment controls.
- Status and priority controls.
- Attachment viewer/download actions.
- Ticket activity history.

Public replies and internal notes must be visually distinct.

Internal notes should use a clear visual treatment and explicit label such as "Internal note — visible only to the support team".

The backend must enforce this separation regardless of frontend behavior.

### 9.4 Agent assignment

Provide controls for:

- Accepting an unassigned ticket.
- Assigning or reassigning tickets where permitted.
- Viewing current assignment.
- Reviewing assignment history where authorized.

Require confirmation for potentially disruptive reassignment actions where appropriate.

---

## 10. Admin Portal

### 10.1 Admin dashboard

Display:

- Total tickets.
- Open tickets.
- In-progress tickets.
- Waiting-for-customer tickets.
- Resolved tickets.
- Ticket volume trends.
- Ticket category distribution.
- Agent workload summaries.

Only use metrics supported by backend APIs.

### 10.2 User management

Provide:

- User list.
- Search and filtering.
- Role display.
- Account status.
- User details.
- Create/update/deactivate actions.
- Role management according to permissions.

Protect sensitive actions with confirmation dialogs.

### 10.3 Ticket administration

Provide:

- All-ticket search and filters.
- Assignment management.
- Status and priority controls.
- Ticket history.
- Authorized conversation and internal-note visibility.

### 10.4 Knowledge base administration

Provide:

- Article list.
- Article creation and editing.
- Category management.
- Tag management.
- Draft and published states.
- Preview.
- Publish/unpublish actions.

### 10.5 FAQ administration

Provide:

- FAQ creation.
- FAQ editing.
- Category assignment.
- Ordering and visibility controls.
- Publish/unpublish actions.

### 10.6 Audit logs

Provide:

- Searchable audit records.
- Actor.
- Action.
- Entity type.
- Timestamp.
- Appropriate filters.

Audit records must be read-only from the UI.

### 10.7 Application settings

Provide only settings approved by the backend API and administrator permissions.

Do not expose signing keys, database credentials, or other infrastructure secrets in the frontend.

---

## 11. Reusable Component Architecture

Build reusable components under the shared components directory.

Suggested component groups:

### 11.1 Layout components

- `PublicLayout`
- `CustomerLayout`
- `AgentLayout`
- `AdminLayout`
- `AppSidebar`
- `TopNavigation`
- `PageHeader`
- `Footer`

### 11.2 Common UI components

- `Button`
- `Input`
- `Textarea`
- `Select`
- `Dialog`
- `DropdownMenu`
- `Card`
- `Badge`
- `Avatar`
- `Tabs`
- `Accordion`
- `Tooltip`
- `Skeleton`
- `Pagination`
- `DataTable`
- `EmptyState`
- `LoadingState`
- `ErrorState`
- `ConfirmDialog`

Prefer shadcn/ui components where appropriate rather than building replacements unnecessarily.

### 11.3 Feature components

- `TicketCard`
- `TicketStatusBadge`
- `TicketPriorityBadge`
- `TicketFilters`
- `TicketConversation`
- `PublicReplyEditor`
- `InternalNoteEditor`
- `AttachmentUploader`
- `AttachmentList`
- `KnowledgeArticleCard`
- `KnowledgeSearch`
- `FAQAccordion`
- `NotificationBell`
- `ThemeToggle`

Use consistent naming and avoid large components that combine unrelated responsibilities.

---

## 12. Frontend Folder Organization

The frontend must remain under `apps/web/`.

Suggested structure:

```text
apps/web/
├── public/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── providers.tsx
│   │   └── router.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── common/
│   │   └── feedback/
│   ├── features/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── tickets/
│   │   ├── attachments/
│   │   ├── knowledge/
│   │   ├── faqs/
│   │   ├── notifications/
│   │   ├── agent/
│   │   └── admin/
│   ├── layouts/
│   │   ├── PublicLayout.tsx
│   │   ├── CustomerLayout.tsx
│   │   ├── AgentLayout.tsx
│   │   └── AdminLayout.tsx
│   ├── routes/
│   ├── services/
│   │   ├── api/
│   │   └── auth/
│   ├── hooks/
│   ├── types/
│   ├── lib/
│   ├── config/
│   ├── styles/
│   │   ├── globals.css
│   │   └── theme.css
│   └── main.tsx
├── package.json
├── tsconfig.json
└── vite.config.ts
```

This is a starting structure. Feature-specific components should live close to their related feature when they are not genuinely shared.

Do not create a large shared-components directory containing components used by only one feature.

---

## 13. Routing Strategy

Use React Router.

Suggested route groups:

### Public routes

- `/`
- `/knowledge`
- `/knowledge/:slug`
- `/faqs`
- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`

### Customer routes

- `/customer/dashboard`
- `/customer/tickets`
- `/customer/tickets/new`
- `/customer/tickets/:ticketId`
- `/customer/profile`
- `/customer/notifications`

### Agent routes

- `/agent/dashboard`
- `/agent/queue`
- `/agent/tickets/:ticketId`
- `/agent/notifications`
- `/agent/profile`

### Admin routes

- `/admin/dashboard`
- `/admin/users`
- `/admin/roles`
- `/admin/tickets`
- `/admin/categories`
- `/admin/knowledge`
- `/admin/faqs`
- `/admin/audit-logs`
- `/admin/settings`

Routes must be protected by authentication and role-aware frontend guards.

The backend remains responsible for enforcing all access restrictions.

Redirect users to appropriate pages when they attempt to access routes unavailable to their role.

---

## 14. API Integration and State Management

### 14.1 API client

Centralize API communication.

Requirements:

- Configure the API base URL using frontend environment variables.
- Use a shared HTTP client.
- Attach access tokens to protected API requests.
- Send credentials for cookie-based refresh operations.
- Implement refresh-token handling.
- Handle `401`, `403`, `404`, `422`, `429`, and `500` responses consistently.
- Avoid exposing internal backend errors to end users.

Never include private backend secrets in frontend configuration.

### 14.2 TanStack Query

Use TanStack Query for server state.

Responsibilities:

- API data fetching.
- Query caching.
- Loading and error states.
- Pagination.
- Mutations.
- Cache invalidation.
- Refetching after successful operations.

Keep query keys consistent and feature-oriented.

### 14.3 Local UI state

Use React state or context for transient UI state, such as:

- Dialog visibility.
- Selected tabs.
- Sidebar state.
- Theme selection.
- Temporary form interaction.

Do not duplicate server state unnecessarily.

### 14.4 Authentication state

Maintain the access token in memory.

The frontend authentication provider should:

- Initialize the session using the refresh endpoint.
- Maintain authenticated user information.
- Handle token refresh.
- Handle logout.
- Clear sensitive cached data when authentication changes.
- Prevent stale user information from leaking across account switches.

Avoid storing refresh tokens in JavaScript-accessible storage.

---

## 15. Forms and Validation

Use React Hook Form with Zod.

Requirements:

- Define reusable schemas where practical.
- Validate required fields.
- Display field-specific errors.
- Prevent duplicate form submissions.
- Disable submit buttons while requests are in progress.
- Preserve form values after recoverable errors.
- Provide success and failure feedback.
- Validate file size, type, and count on the client for usability.

Backend validation is mandatory even when equivalent frontend validation exists.

---

## 16. Loading, Error, and Empty States

Every data-driven page must handle:

1. Initial loading.
2. Successful data display.
3. Empty results.
4. API errors.
5. Unauthorized access.
6. Expired authentication.
7. Network failure.

Use skeleton loaders where they improve perceived performance.

Use clear, actionable error messages.

Do not expose stack traces or backend implementation details.

Empty states should explain what the user can do next, such as creating a ticket or adjusting a filter.

---

## 17. Responsive Design

KnowBase must support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

### Desktop

- Full navigation.
- Persistent sidebars for agent/admin interfaces.
- Multi-column ticket workspace where practical.
- Wide tables and dashboards.

### Tablet

- Collapsible sidebars.
- Reduced multi-column layouts.
- Responsive forms and cards.
- Usable ticket workspace.

### Mobile

- Compact top navigation.
- Collapsible navigation menu.
- Single-column content.
- Stacked ticket details.
- Touch-friendly buttons and controls.
- Horizontally scrollable or transformed data tables.
- No unintended horizontal page overflow.

Do not simply shrink desktop layouts. Design mobile-specific navigation and content behavior.

---

## 18. Accessibility

Follow WCAG 2.2 AA as the target accessibility standard.

Requirements:

- Semantic HTML.
- Proper form labels.
- Keyboard-accessible navigation.
- Visible focus indicators.
- Accessible dialogs and menus.
- Correct heading hierarchy.
- Appropriate ARIA attributes.
- Accessible accordion controls.
- Sufficient color contrast.
- Screen-reader-friendly status messages.
- Descriptive button and link text.
- Alternative text for meaningful images.
- Reduced-motion support.

Never use color alone to indicate priority, status, errors, or success.

Test accessibility with automated tools and manual keyboard navigation.

---

## 19. Performance and User Experience

Requirements:

- Use route-level code splitting where appropriate.
- Lazy-load large pages and noncritical components.
- Avoid unnecessary component re-renders.
- Use server-side pagination for large ticket lists.
- Avoid fetching entire ticket histories unnecessarily.
- Optimize image sizes.
- Keep dependencies minimal.
- Use TanStack Query caching appropriately.
- Avoid loading large article or attachment payloads until required.

For the ticket interface, optimize for fast navigation and predictable interactions.

---

## 20. Frontend Security Requirements

The frontend must follow `security-design.md`.

Important rules:

- Never treat route guards as backend authorization.
- Never store passwords or refresh tokens in local storage.
- Keep access tokens in memory.
- Use secure cookie-based refresh flows.
- Send CSRF tokens when required.
- Safely render user-generated content.
- Do not expose internal notes to customer components.
- Do not expose backend secrets.
- Clear protected data after logout.
- Validate user input for usability while relying on backend validation for security.

---

## 21. Frontend Testing Requirements

Use Vitest and React Testing Library for:

- Reusable components.
- Forms and validation.
- Authentication state.
- Role-aware navigation.
- Loading and error states.
- Ticket list and detail components.
- Public and internal message presentation.
- Theme switching.
- Responsive behavior where testable.

Use Playwright for full browser workflows covering:

- Public knowledge and FAQ browsing.
- Customer registration and login.
- Ticket creation and attachment upload.
- Ticket replies and status tracking.
- Customer ownership restrictions.
- Agent ticket management.
- Internal notes visibility.
- Admin user and content management.
- Theme switching.
- Mobile navigation.

Refer to `testing-strategy.md` for the complete test plan.

---

## 22. Frontend Environment Configuration

Use environment variables for public frontend configuration.

Example `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Production example:

```env
VITE_API_BASE_URL=https://your-backend-domain.vercel.app/api/v1
```

These are illustrative values. Configure the actual deployment URLs during implementation.

Do not place private keys, database credentials, JWT secrets, email credentials, or other confidential values in frontend environment variables.

Remember that Vite exposes `VITE_` variables in the browser bundle.

---

## 23. Frontend Implementation Rules for AI Coding Agents

Any AI coding agent implementing the KnowBase frontend must:

1. Read this document before implementing frontend screens.
2. Read `architecture.md` to understand frontend/backend boundaries.
3. Read `api-contracts.md` before integrating API endpoints.
4. Read `security-design.md` before implementing authentication or protected interfaces.
5. Use React and TypeScript.
6. Keep all frontend source code inside `apps/web/`.
7. Follow the feature-oriented folder structure.
8. Reuse existing UI components and design tokens.
9. Maintain the approved warm visual identity.
10. Support light and dark themes.
11. Implement responsive layouts.
12. Follow accessibility requirements.
13. Handle loading, empty, error, and success states.
14. Never expose internal notes to customers.
15. Never rely on frontend role checks as a security boundary.
16. Add or update tests for new frontend functionality.
17. Avoid unrelated changes to backend code or shared documentation.
18. Do not introduce dependencies without a clear technical reason.

---

## 24. Frontend Acceptance Criteria

The frontend is acceptable for MVP when:

- [ ] Public home page is implemented.
- [ ] Public knowledge-base listing and article details work.
- [ ] Public FAQ page supports search and accordion interaction.
- [ ] Login, registration, and password reset screens are implemented.
- [ ] Customer dashboard is implemented.
- [ ] Customer ticket creation and listing work.
- [ ] Customer ticket details and replies work.
- [ ] Customer attachment upload and download work.
- [ ] Agent dashboard and ticket queue are implemented.
- [ ] Agent ticket workspace is implemented.
- [ ] Public replies and internal notes are clearly separated.
- [ ] Admin dashboard and management screens are implemented.
- [ ] Knowledge article and FAQ management screens work.
- [ ] Role-aware navigation is implemented.
- [ ] Backend authorization is respected.
- [ ] Light and dark themes work and persist.
- [ ] Responsive desktop, tablet, and mobile layouts work.
- [ ] Accessibility requirements are addressed.
- [ ] Loading, empty, error, and success states are present.
- [ ] Frontend tests pass.
- [ ] Playwright E2E workflows pass.
- [ ] Production frontend configuration contains no private secrets.

---

## 25. Final Design Principle

KnowBase must combine the warmth and approachability of a customer-friendly knowledge platform with the clarity and efficiency of a professional support workspace.

**Every screen should be easy to understand, every interaction should provide clear feedback, and every role should see only the information and actions appropriate to its responsibilities.**

---

## 26. Administrator-Managed Account Management — Approved Addition

This section adds the approved administrator account-management requirements to the existing frontend design. It supplements the existing Admin Portal and User Management requirements without replacing them.

### 26.1 Administrator access to user management

The admin dashboard must provide an accessible User Management area.

Only authenticated users with the `ADMIN` role may access the user-management interface and its account-management actions.

The frontend must support the following administrator operations:

- View the user directory.
- Search for users.
- Filter users by role and account status.
- View individual user details.
- Create new CUSTOMER accounts.
- Create new AGENT accounts.
- Create new ADMIN accounts.
- Change a user's role.
- Activate or deactivate an account.
- Delete an account through the approved account lifecycle workflow.
- Review relevant account-management audit records where the audit-log interface permits it.

The frontend must not provide these management capabilities to CUSTOMER or AGENT users.

### 26.2 Create user interface

Provide an administrator-only account creation form accessible from the User Management page.

The form must support the creation of all three approved roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

The role must be selected by the administrator as part of the same account creation workflow.

Creating another administrator must use this existing administrator-managed account creation workflow. Do not create a separate public administrator registration page or a separate administrator registration flow.

The account creation form should:

- Collect the account information required by the API contract.
- Provide a role selector.
- Validate required fields.
- Display field-specific validation errors.
- Prevent duplicate submissions.
- Show a loading state while the request is processing.
- Display a clear success or failure notification.
- Refresh the user list after successful creation.
- Avoid displaying passwords or sensitive authentication data in the user directory.

The frontend must follow the backend's account-creation and credential-handling contract. It must not invent a separate password or invitation workflow.

### 26.3 User directory and account details

The user directory should present a clear, searchable, paginated list.

Suggested columns:

| Column | Description |
|---|---|
| Name | User's display name |
| Email | User's account email |
| Role | CUSTOMER, AGENT, or ADMIN |
| Account status | Active, inactive, or deleted where applicable |
| Created date | Account creation date |
| Last updated | Most recent account update |
| Actions | View and permitted management actions |

Provide:

- Search by name or email.
- Role filters.
- Account-status filters.
- Pagination.
- Sorting where supported by the API.
- A clear empty state when no accounts match the selected filters.

The account details view should display only information returned by authorized backend APIs.

### 26.4 Change user role

Administrators must be able to change an existing user's role through the account details or user-management interface.

Supported roles:

- `CUSTOMER`
- `AGENT`
- `ADMIN`

Before submitting a role change:

- Display the current role.
- Display the proposed role.
- Explain that changing a role changes the user's permissions.
- Require explicit confirmation.

After the backend confirms the change:

- Refresh the user record and relevant user lists.
- Update role-aware navigation and cached authorization state where necessary.
- Display a success notification.

If the backend rejects the operation, display the returned safe error message and retain the last confirmed server state.

The frontend must not assume that a role change succeeded before receiving a successful API response.

### 26.5 Activate, deactivate, and delete accounts

The User Management interface must provide the account lifecycle actions supported by the backend.

The interface must distinguish clearly between:

- Active account.
- Deactivated account.
- Deleted or soft-deleted account, where supported.

For deactivation:

- Require confirmation.
- Explain that the account will no longer be able to authenticate or access protected features.
- Show the resulting account status after successful completion.

For deletion:

- Use a destructive-action confirmation dialog.
- Clearly communicate whether the operation is a soft deletion or a permanent deletion.
- Follow the backend's retention and deletion policy.
- Do not imply that a record has been permanently erased when the backend only deactivates or soft-deletes it.

If restoration or reactivation is supported by the API, provide the corresponding action for eligible accounts.

Account lifecycle actions must be performed through the approved admin API. The frontend must not directly modify database records.

### 26.6 Protect the last active administrator

The frontend should prevent obviously unsafe account-management actions where the relevant information is available.

For example, it should warn or disable an action when an administrator attempts to:

- Demote their own account when that would remove the final active administrator.
- Deactivate the final active administrator.
- Delete the final active administrator.

However, frontend checks are only usability safeguards. The backend must make the authoritative decision and reject any operation that would leave the system without an active administrator.

If the backend rejects an operation because it would remove the last active administrator, show a clear message explaining why the action cannot be completed.

Do not display a misleading success notification or update the UI as though the action succeeded.

### 26.7 Session and authentication changes

Account-management operations can affect existing sessions.

After a successful deactivation, deletion, or security-sensitive role change:

- Refresh the affected account information.
- Invalidate relevant cached user data.
- Do not retain stale permissions in the current UI.
- If the currently authenticated account loses access, respond to the backend's authorization/session result and redirect to the appropriate login or access-denied screen.
- Clear sensitive cached information when authentication becomes invalid.

The backend remains responsible for revoking sessions and enforcing the account's current permissions.

The frontend must never attempt to implement session revocation by simply hiding navigation elements.

### 26.8 Audit-log visibility

Where the existing audit-log interface exposes account-management events, administrators should be able to review them.

Relevant events include:

- User account created.
- Administrator account created.
- User role changed.
- Account activated.
- Account deactivated.
- Account deleted or soft-deleted.
- Account restored or reactivated, where supported.

Display the actor, action, affected account, timestamp, and other safe metadata returned by the API.

Audit records must remain read-only in the frontend. The UI must not provide controls to edit or remove audit history.

### 26.9 Error handling and confirmation behavior

Account-management screens must handle:

- Validation errors.
- Duplicate email or account conflicts.
- Unauthorized requests.
- Forbidden requests.
- Missing accounts.
- Invalid role transitions.
- Last-active-administrator protection.
- Network failures.
- Expired sessions.
- Backend service errors.

For security-sensitive actions, confirmation dialogs must clearly identify the affected account and the operation being performed.

Do not use vague confirmation text such as "Are you sure?" without explaining the action.

Use clear success and failure feedback. Only update the displayed account state after the backend confirms the operation.

### 26.10 Authorization boundary

The frontend must follow these rules:

1. Only ADMIN users should see administrator account-management navigation and controls.
2. CUSTOMER and AGENT users must not be shown administrator account-management actions.
3. The account creation role selector is available only in the administrator-managed account creation interface.
4. Public registration must not expose an ADMIN role option.
5. Users must not be able to change their own role through customer profile settings.
6. Frontend route guards and hidden controls are not security boundaries.
7. All account-management operations must use the authorized backend APIs.
8. The backend must independently enforce administrator authorization for every operation.
9. Never trust a role value supplied by an ordinary user or a modified frontend request.

### 26.11 Additional frontend acceptance criteria

Add the following items to the existing frontend acceptance criteria:

- [ ] Admin can view a searchable and filterable user directory.
- [ ] Admin can create CUSTOMER accounts from the admin dashboard.
- [ ] Admin can create AGENT accounts from the admin dashboard.
- [ ] Admin can create ADMIN accounts from the same account creation workflow.
- [ ] No public administrator registration option or separate public administrator registration flow exists.
- [ ] Admin can view individual account details.
- [ ] Admin can change user roles through the admin dashboard.
- [ ] Admin can activate and deactivate accounts.
- [ ] Admin can perform the approved account deletion workflow.
- [ ] Account lifecycle status is displayed accurately.
- [ ] Security-sensitive account actions require explicit confirmation.
- [ ] Last-active-administrator rejection is handled clearly.
- [ ] Account-management operations display appropriate loading, success, and error states.
- [ ] Account-management events are visible in audit logs where supported.
- [ ] CUSTOMER and AGENT users cannot access administrator account-management screens or actions.
- [ ] Backend authorization is enforced regardless of frontend route guards or UI visibility.
- [ ] Account-management UI behavior is covered by component tests and Playwright workflows.

