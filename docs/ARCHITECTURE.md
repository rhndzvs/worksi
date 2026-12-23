# Worksi Architecture

**Product:** Worksi  
**Status:** Current implementation and planned considerations
**Version:** 1.0

## 1. Architecture Overview

Worksi will use a modular monolith architecture.

The frontend and backend will be separate applications within a single repository. They will communicate through a versioned REST API.

This approach provides clear separation of responsibilities without introducing the operational complexity of microservices.

## 2. Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React
- React Hook Form
- Zod
- TanStack Query

### Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy
- Alembic

### Database

- PostgreSQL

### Development and Infrastructure

- Git and GitHub
- Docker and Docker Compose
- GitHub Actions
- Pytest
- Vitest
- ESLint
- Prettier

Use compatible, stable dependency versions and commit the relevant lockfiles.

## 3. High-Level Architecture

```text
                    USER
                     |
                     v
             Next.js Web App
             (TypeScript)
                     |
                     | HTTPS / REST API
                     v
               FastAPI Backend
                  (Python)
                     |
          +----------+----------+
          |          |          |
          v          v          v
       Routers    Services    Schemas
          |          |
          +----------+
                     |
                     v
                 SQLAlchemy
                     |
                     v
                 PostgreSQL
```

The frontend is responsible for the user interface and client-side interaction.

The backend is responsible for business rules, validation, authentication, authorization, and data access.

PostgreSQL stores persistent application data.

## 4. Repository Structure

Worksi will use a monorepo.

```text
worksi/
├── apps/
│   ├── web/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── ui/
│   │   │   │   └── shared/
│   │   │   ├── features/
│   │   │   │   ├── applications/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── interviews/
│   │   │   │   ├── tasks/
│   │   │   │   └── settings/
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   ├── types/
│   │   │   └── styles/
│   │   └── package.json
│   │
│   └── api/
│       ├── app/
│       │   ├── api/
│       │   │   └── v1/
│       │   │       └── endpoints/
│       │   ├── core/
│       │   ├── models/
│       │   ├── schemas/
│       │   ├── services/
│       │   ├── repositories/
│       │   ├── db/
│       │   └── main.py
│       ├── migrations/
│       ├── tests/
│       └── pyproject.toml
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN.md
│   └── ROADMAP.md
│
├── infrastructure/
│   └── docker/
│
├── .github/
│   ├── workflows/
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
├── AGENTS.md
├── LICENSE
├── README.md
└── CONTRIBUTING.md
```

The structure may evolve as the application grows. Avoid creating empty folders or modules without a real implementation need.

## 5. Frontend Architecture

### 5.1 App Router

Use Next.js App Router for:

- Application routing.
- Layouts.
- Loading states.
- Error handling.
- Server and client component boundaries.

Prefer Server Components by default. Use Client Components only when interactive behavior or browser-side state requires them.

### 5.2 Feature-Based Organization

Organize application functionality by feature.

For example:

```text
features/
└── applications/
    ├── components/
    │   ├── application-card.tsx
    │   ├── application-form.tsx
    │   ├── application-table.tsx
    │   └── application-kanban.tsx
    ├── hooks/
    ├── services/
    ├── schemas/
    └── types/
```

Feature-specific components and logic should remain inside their feature.

### 5.3 Reusable Components

Shared components must be centralized rather than duplicated across pages.

Use the following responsibilities:

- `components/ui/`: Base UI primitives and reusable design-system components.
- `components/shared/`: Reusable application-wide components, such as page headers, empty states, confirmation dialogs, and loading indicators.
- `features/*/components/`: Components that belong to a specific feature.

Examples of reusable components:

- Button
- Input
- Select
- Dialog
- Dropdown
- Badge
- Card
- Data table
- Page header
- Empty state
- Loading state
- Confirmation dialog

Do not create abstractions for components that are only used once unless there is a clear reason.

When multiple features need the same behavior or interface, extract a reusable component or hook.

### 5.4 Frontend Data Management

- Use TanStack Query for server-state fetching, caching, and mutations.
- Use React Hook Form for form management.
- Use Zod for frontend validation.
- Keep local UI state close to the components that use it.
- Avoid unnecessary global state.

Frontend validation improves usability but never replaces backend validation.

## 6. Backend Architecture

Use a modular FastAPI application.

### Responsibilities

- `api/`: API routing and endpoint definitions.
- `core/`: Application configuration, security, and shared infrastructure.
- `models/`: SQLAlchemy database models.
- `schemas/`: Pydantic request and response schemas.
- `services/`: Business logic.
- `repositories/`: Database access abstractions when they provide meaningful value.
- `db/`: Database configuration and session management.

### Request Flow

```text
HTTP Request
    |
    v
API Router
    |
    v
Authentication / Authorization
    |
    v
Pydantic Validation
    |
    v
Service Layer
    |
    v
Database Access
    |
    v
HTTP Response
```

Keep endpoints thin. Business rules should live in the service layer rather than being duplicated across route handlers.

Do not introduce repository abstractions mechanically for every model. Use them when they improve separation, testing, or query reuse.

## 7. API Design

Use a versioned REST API.

Base path:

```text
/api/v1
```

Example endpoints:

### Authentication

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

### Applications

```text
GET    /api/v1/applications
POST   /api/v1/applications
GET    /api/v1/applications/{id}
PATCH  /api/v1/applications/{id}
DELETE /api/v1/applications/{id}
GET    /api/v1/applications/{id}/history
GET    /api/v1/companies
POST   /api/v1/companies
```

### Interviews

```text
GET    /api/v1/applications/{id}/interviews
POST   /api/v1/applications/{id}/interviews
GET    /api/v1/interviews/{id}
PATCH  /api/v1/interviews/{id}
DELETE /api/v1/interviews/{id}
```

### Assessments

```text
GET    /api/v1/applications/{id}/assessments
POST   /api/v1/applications/{id}/assessments
GET    /api/v1/assessments/{id}
PATCH  /api/v1/assessments/{id}
DELETE /api/v1/assessments/{id}
```

### Tasks

```text
GET    /api/v1/tasks
POST   /api/v1/tasks
GET    /api/v1/tasks/{id}
PATCH  /api/v1/tasks/{id}
DELETE /api/v1/tasks/{id}
```

`GET /api/v1/tasks` supports filtering and includes an optional `search` query parameter that matches task title or description, mirroring the existing application and contact search filters for the global workspace search.

### Contacts and application activity

```text
GET    /api/v1/contacts
POST   /api/v1/contacts
GET    /api/v1/contacts/{id}
PATCH  /api/v1/contacts/{id}
DELETE /api/v1/contacts/{id}
GET    /api/v1/contacts/{id}/applications
GET    /api/v1/applications/{id}/contacts
POST   /api/v1/applications/{id}/contacts
POST   /api/v1/applications/{id}/contacts/create
DELETE /api/v1/applications/{id}/contacts/{contact_id}
GET    /api/v1/applications/{id}/activities
```

### Dashboard

```text
GET /api/v1/dashboard?timezone=Asia/Manila
```

Use consistent response formats, HTTP status codes, pagination, and error handling.

The authenticated dashboard endpoint returns owner-scoped status counts,
metrics, five recently updated applications, and up to five active applications
with a non-empty recorded next action. Active includes Saved through Offer;
Hired, Rejected, Withdrawn, Expired, and Archived are excluded. Interview,
Offer, and Hired metrics count applications currently in those statuses, not
separate interview or offer records.

The same response includes two owner-scoped analytics fields:

- `weekly_applications`: eight `{ week_start, count }` items, oldest first, one
  per Monday-start week including the current one. Applications are counted by
  `date_applied`; empty and future dates are ignored and empty weeks return zero.
  "Today" is the current date in the optional `timezone` query parameter, an IANA
  name sent by the browser. UTC is used when it is missing or invalid. Task due
  dates are not affected; they use the timezone stored on each task.
- `interview_conversion`: `{ submitted, reached_interview }`, counting each
  application once. An application reached an interview if its status history
  ever included Interview or it has an interview record. It was submitted if
  `date_applied` is set, its history ever included Applied, Screening,
  Interview, Assessment, Offer, or Hired, or it reached an interview.

The applications list also returns status
counts computed with the same search and filters as its paginated results, so
Kanban column totals remain accurate without loading every application.

## 8. Database Design

Use PostgreSQL as the primary relational database.

Current and planned entities:

- `users`
- `companies`
- `applications`
- `application_status_history`
- `interviews`
- `assessments`
- `tasks`
- `activities`
- `contacts`
- `application_contacts`
- `documents`
- `application_documents`

### Important Design Rules

- Use UUIDs for primary identifiers.
- Store timestamps in UTC.
- Store salary values using decimal types and a separate currency field.
- Associate user-owned records with their owner.
- Record application status changes in an append-only history.
- Use database migrations for schema changes.
- Define foreign keys and indexes based on actual query patterns.
- Avoid deleting reusable contacts or documents when deleting an application.

Companies can initially be user-owned records. Shared global company records can be considered later if there is a clear product need.

Application companies are owned by the authenticated user and deduplicated by
their normalized name within that account. Applications carry both the owner
and company identifiers; a composite foreign key ensures an application can
only reference a company owned by that same user. The API does not accept a
client-supplied owner ID.

Application status history is inserted in the same database transaction as
application creation and status updates. Updating an application without
changing its status does not add a history row. History is exposed read-only
through the API; deleting an application cascades to its own history records.

Interviews and assessments are separate application-owned records, so an
application can have multiple interview rounds and assessments. Tasks may be
general career tasks or linked to an application; an undated task is valid.
Composite owner foreign keys prevent a linked record from referencing another
user's application.

Contacts are reusable user-owned records. The `application_contacts`
association uses a composite primary key to prevent duplicate links and
composite owner foreign keys to ensure the contact and application belong to
the same user. Deleting an application removes its associations, but leaves
reusable contact records intact.

`activities` stores meaningful career events for application timelines. The
timeline combines these events with `application_status_history` at read time;
status history remains the authoritative source and is not copied into
`activities`. Deleting an application cascades to its interviews, assessments,
application-linked tasks, activity events, contact associations, and status
history. General tasks and reusable contacts are retained. Individual record
deletion retains its meaningful activity event while the application exists.

## 9. Authentication and Security

Security requirements:

- Hash passwords using Argon2id.
- Use secure authentication practices.
- Prefer secure HttpOnly cookies for browser authentication.
- Configure SameSite and Secure cookie attributes appropriately.
- Protect cookie-authenticated state-changing requests against CSRF.
- Validate and authorize every user-owned resource on the backend.
- Never trust a user ID supplied by the client as proof of ownership.
- Keep secrets in environment variables.
- Never commit production credentials.
- Avoid storing authentication tokens in localStorage.
- Keep private documents behind authenticated access controls.
- Do not expose sensitive user information in application logs.

Security decisions must be reviewed before production deployment.

### Session implementation

The API stores users in `users` and revocable browser sessions in
`user_sessions`. The browser receives a cryptographically random session token
in an HttpOnly cookie; only its SHA-256 digest is stored in the database.
Sessions have a configurable expiration and are revoked when the user signs
out. Password changes revoke the user's other sessions and retain the current
session.

Each session also has a random CSRF token stored with that server-side session.
The API returns it in the `X-CSRF-Token` response header and requires it, along
with an explicitly allowed `Origin`, on authenticated mutations. The frontend
keeps this token in memory only. CORS allows credentials for configured,
explicit frontend origins and exposes the CSRF response header.

Set `SESSION_COOKIE_SECURE=true` in production. The default `SameSite=Lax`
expects the frontend and API to share a site. Cross-site deployments must use
HTTPS, set `SESSION_COOKIE_SAME_SITE=none`, and configure an exact
`CORS_ORIGINS` allowlist. Authentication is verified against the API on
protected page requests; frontend route guards are not a substitute for backend
authentication and authorization.

## 10. File Storage

Document metadata lives in PostgreSQL; document bytes do not. Each document is
owned by one user, while `application_documents` is a composite-key association
that permits reuse across that user's applications. Composite owner foreign
keys prevent cross-user associations. Deleting an application removes only its
associations; deleting a document removes its associations and private file.

The current provider is private local filesystem storage behind the
`DocumentStorage` service protocol. The API resolves storage from
`DOCUMENT_STORAGE_PATH` (default `.local/documents` for a host-run API). Docker
Compose overrides this with `DOCUMENT_STORAGE_CONTAINER_PATH` (default
`/var/lib/worksi/documents`) and mounts the separate named
`worksi-document-data` volume there. This keeps uploads outside the web
application's public directory and preserves them across API container
recreation. The volume must be backed up separately from PostgreSQL; losing it
loses the document bytes even if metadata remains in the database.

Uploads accept PDF, DOCX, DOC, TXT, PNG, JPG, and JPEG. Empty files and
unrecognized content are rejected using extension and content-signature checks.
The default size limit is 10 MiB and is configurable with
`DOCUMENT_MAX_UPLOAD_SIZE_BYTES` up to 100 MiB. Original filenames are
sanitized for display, while unpredictable internal keys are generated by the
storage service and never returned to clients. Files are not served from
public static paths.

Every document read, mutation, association, and download is authenticated and
scoped to the current user. Downloads resolve only validated internal keys and
use attachment disposition, `nosniff`, and private/no-store caching. No
permanent public document URLs are issued. The storage protocol allows an
object-storage provider to be added later without changing document business
logic; an external provider is not required for local development.

### Data export

The export API queries only the authenticated user's records and returns one
UTF-8 CSV for a single selection or a ZIP with one CSV per selected dataset.
Dates and timestamps use ISO 8601; empty values remain empty. CSV fields are
escaped with the standard CSV writer, and values that could be interpreted as
spreadsheet formulas are prefixed safely. Results are streamed from the ORM in
batches of 500 records to temporary files, which are removed after the
download.

The supported CSV datasets and columns are:

- `applications.csv`: application ID, company ID/name, job title, employment
  type, work arrangement, job location/posting URL, salary range/currency,
  status, saved/applied dates, next action, notes, and created/updated times.
- `companies.csv`: company ID, name, website, location, and created/updated
  times.
- `interviews.csv`: interview ID, application ID, title/type, scheduled time,
  timezone, duration, format, meeting URL/location, interviewer details,
  status/outcome/notes, and created/updated times.
- `assessments.csv`: assessment ID, application ID, title/type, description,
  instructions URL, due time/timezone, submission URL, status/result/notes,
  and created/updated times.
- `tasks.csv`: task ID, optional application ID, title/description, type,
  priority, due time/timezone, status, completion time, and created/updated
  times.
- `contacts.csv`: contact ID, name/role, optional company ID/name, email,
  phone, profile links, notes, and created/updated times.
- `application_status_history.csv`: history ID, application ID, previous and
  new statuses, change time, and changing user ID.
- `application_contacts.csv`: application ID, contact ID, and association
  time.

Uploaded file bytes are intentionally excluded from structured data exports.

## 11. Testing Strategy

### Frontend

Use Vitest and appropriate React testing utilities.

Test:

- Shared UI components.
- Form validation.
- Important user interactions.
- Feature-level behavior.

### Backend

Use Pytest.

Test:

- API endpoints.
- Authentication and authorization.
- Business logic.
- Database operations.
- User data isolation.

### Integration

Verify that the frontend can communicate with the backend and that the backend can access PostgreSQL.

Critical user workflows should have integration or end-to-end coverage as the project matures.

### End-to-End

Use Playwright. The suite starts its own API and web server on separate ports
and uses the `worksi_e2e` database and `.local/e2e-documents` storage, both
recreated on every run by `apps/api/scripts/e2e_server.py`. It must never read
or write development data.

## 12. Development Environment

Use Docker Compose for local PostgreSQL development.

Provide:

- `.env.example`
- Docker Compose configuration.
- Database migration instructions.
- Frontend setup instructions.
- Backend setup instructions.
- Clear local development commands.

Never commit `.env` files containing actual secrets.

## 13. CI/CD

Use GitHub Actions to run automated checks on pull requests and pushes.

Initial checks:

- Frontend linting.
- Frontend TypeScript checking.
- Frontend tests.
- Frontend dependency audit.
- Frontend production build.
- Backend dependency audit.
- Backend tests.
- Backend code-quality checks.
- PostgreSQL-backed Alembic upgrade validation.

Do not merge changes that fail required checks.

## 14. Future Architecture Considerations

The architecture should allow future expansion without introducing unnecessary infrastructure today.

Potential future additions:

- Flutter mobile application consuming the same REST API.
- Optional AI service for career-related assistance.
- Background jobs for reminders and scheduled tasks.
- Redis for caching or background-job infrastructure when justified.
- S3-compatible document storage.
- Email and calendar integrations.

Do not introduce Redis, microservices, vector databases, or payment infrastructure until an actual requirement justifies them.

## 15. Architectural Principles

1. Prefer simplicity over premature abstraction.
2. Use a modular monolith.
3. Keep frontend and backend responsibilities separate.
4. Organize frontend code by feature.
5. Reuse shared components instead of duplicating UI.
6. Keep business logic out of route handlers and presentation components.
7. Validate data on the backend.
8. Protect user data at every layer.
9. Write tests for critical functionality.
10. Update documentation when architectural decisions change.

Architecture should evolve with the actual needs of Worksi, not hypothetical future complexity.