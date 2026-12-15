

# Worksi Development Roadmap

**Product:** Worksi  
**Tagline:** Your career, organized.  
**Status:** In Development

## 1. Overview

This roadmap outlines the planned development of Worksi, an open-source job search management platform.

Worksi aims to help users organize job opportunities, track application progress, manage interviews, maintain recruiter contacts, and stay on top of their job search.

Development will follow an incremental, milestone-based approach. Each milestone should deliver a working and verifiable improvement before moving to the next.

This roadmap is a living document. Milestones and priorities may change as the project evolves.

## 2. Development Principles

The development process will follow these principles:

- **Incremental development:** Build and verify the foundation before introducing additional features.
- **Working software first:** Each milestone should leave the project in a functional state.
- **Simplicity:** Avoid unnecessary dependencies, abstractions, and infrastructure.
- **Consistency:** Follow the established product requirements, architecture, and design system.
- **Quality:** Include appropriate tests, documentation, and verification.
- **Security:** Protect user data and enforce ownership boundaries from the beginning.
- **Scope control:** Do not implement features assigned to future milestones prematurely.

## 3. Milestones

### Milestone 1: Project Foundation

**Status:** In Progress

**Objective:** Establish the repository structure and development environment.

Planned deliverables:

- [x] Establish the monorepo structure.
- [x] Set up the Next.js frontend with TypeScript.
- [x] Configure Tailwind CSS and shadcn/ui-compatible components.
- [x] Integrate DM Sans and the Worksi design tokens.
- [x] Set up the FastAPI backend.
- [x] Configure SQLAlchemy and Alembic.
- [x] Configure PostgreSQL.
- [x] Set up Docker Compose for local development.
- [x] Configure environment variables and `.env.example`.
- [x] Establish frontend and backend testing.
- [x] Configure GitHub Actions CI.
- [x] Create the initial README.
- [x] Create CONTRIBUTING.md.
- [ ] Verify that the frontend, backend, and database work together.

PostgreSQL and API connectivity have been verified through Docker Compose and
live API checks. Frontend and backend automated checks pass separately, but
browser-driven full-stack integration and the first GitHub Actions run remain
unverified.

**Completion criteria:**

- The frontend runs successfully.
- The backend runs successfully.
- PostgreSQL is accessible through the configured environment.
- Database migration tooling is configured.
- Basic automated tests pass.
- CI checks run successfully.
- Local development instructions are documented.

### Milestone 2: Authentication and User Management

**Status:** In Progress

**Objective:** Implement secure user authentication and account management.

Planned deliverables:

- [x] User registration.
- [x] User login and logout.
- [x] Secure, revocable server-side session management.
- [x] Password hashing using Argon2id.
- [x] Secure HttpOnly cookie-based authentication.
- [x] CSRF protection for cookie-authenticated mutations.
- [x] Protected application routes.
- [x] Authentication state handling on the frontend.
- [x] User-specific account access through the authenticated user identity.
- [x] Backend and frontend authentication tests.
- [ ] Verify browser-driven frontend/API authentication.

The authentication API, PostgreSQL migrations, and automated frontend and
backend tests have been verified. A browser-driven frontend/API authentication
flow remains unverified. User-owned application data isolation is verified
through the application-management API tests and PostgreSQL integration checks.

**Completion criteria:**

- Users can register and authenticate.
- Users can securely log out.
- Unauthenticated users cannot access protected resources.
- User data is isolated between accounts.
- Authentication and authorization tests pass.

### Milestone 3: Job Application Management

**Status:** Completed

**Objective:** Build the core functionality of Worksi by allowing users to manage their job applications.

Planned deliverables:

- [x] Create job applications.
- [x] View application details.
- [x] Edit existing applications.
- [x] Delete applications.
- [x] Manage company information.
- [x] Support different employment types.
- [x] Store job titles, descriptions, locations, and salary information.
- [x] Implement application status management.
- [x] Maintain application status history.
- [x] Add optional notes and relevant application information.
- [x] Implement application detail pages.

**Initial application stages:**

- Saved
- Applied
- Screening
- Interview
- Assessment
- Offer
- Hired

**Application outcomes:**

- Rejected
- Withdrawn
- Expired
- Archived

**Completion criteria:**

- Users can manage their own applications.
- Application information persists correctly.
- Status changes are recorded in history.
- Users cannot access or modify another user's applications.
- Core application management tests pass.

### Milestone 4: Dashboard and Application Views

**Status:** Completed

**Objective:** Give users a clear overview of their job search activities and application progress.

Planned deliverables:

- [x] Build the main dashboard.
- [x] Display application statistics and status breakdowns.
- [x] Show recent applications and recorded next actions.
- [x] Implement a Kanban board with accessible status changes.
- [x] Implement a table/list view and view switching.
- [x] Support application status changes from available views.
- [x] Implement search.
- [x] Implement filtering.
- [x] Implement sorting and pagination.
- [x] Add appropriate loading, empty, and error states.

**Completion criteria:**

- Users can understand their application progress at a glance.
- Applications can be viewed in both Kanban and table layouts.
- Search, filters, and sorting work correctly.
- The interface remains responsive and accessible.

### Milestone 5: Career Activity Management

**Status:** Completed

**Objective:** Help users manage the activities and follow-ups associated with their applications.

Planned deliverables:

- [x] Interview management.
- [x] Support multiple interview rounds.
- [x] Assessment management.
- [x] Activity history.
- [x] Task and follow-up management.
- [x] Due dates and reminders.
- [x] Next Action tracking.
- [x] Recruiter and contact management.
- [x] Associate contacts with applications.

**Completion criteria:**

- Users can manage interviews and assessments independently of application statuses.
- Users can create and complete follow-up tasks.
- Activities are associated with the appropriate applications.
- Upcoming actions are visible and easy to manage.

### Milestone 6: Documents and Data Management

**Status:** Completed

**Objective:** Allow users to organize application-related documents and export their information.

Planned deliverables:

- [x] Private document uploads for supported career document formats.
- [x] Organize documents by category and edit their metadata.
- [x] Associate and reuse documents across applications.
- [x] Secure authenticated download and document deletion.
- [x] Export all supported career datasets as CSV or ZIP.

Documents are stored in the separate persistent `worksi-document-data` Docker
volume, with metadata in PostgreSQL. Exports are owner-scoped and include
applications, companies, interviews, assessments, tasks, contacts, application
status history, and application-contact associations. The API and browser
flows, container-recreation persistence, migration, frontend build, and
automated tests have been verified.

**Completion criteria:**

- [x] Users can securely upload and manage their documents.
- [x] Documents remain private to their owners.
- [x] Document associations work correctly.
- [x] Users can export their application data.

### Milestone 7: Quality and Release Preparation

**Status:** In Progress

**Objective:** Prepare Worksi for a stable public release.

Planned deliverables:

- [x] Review application security.
- [x] Review authentication and authorization.
- [x] Review database ownership and access controls.
- [x] Improve test coverage.
- [x] Perform browser-driven frontend and backend integration testing locally.
- [x] Review accessibility.
- [x] Improve error handling and validation.
- [x] Review performance.
- [x] Finalize documentation.
- [x] Prepare deployment configuration.
- [x] Establish backup and recovery considerations.
- [ ] Verify GitHub Actions run history and prepare the initial release.

Security headers, browser-driven release smoke testing, migration-backed Docker startup, API container health checks,
frontend dependency installation, TypeScript checking, Ruff formatting,
backend dependency auditing, and PostgreSQL migration CI setup have been
locally implemented or verified. Browser-driven full-stack flows and the actual
GitHub Actions run history remain external verification items.

**Completion criteria:**

- Critical user flows work reliably.
- No known critical security issues remain.
- Automated tests pass.
- Production builds succeed.
- Deployment and configuration instructions are documented.

### Milestone 8: Future Enhancements

**Status:** Future

**Objective:** Expand Worksi beyond its initial core functionality.

Potential enhancements:

**AI Features**
- [ ] Job description summarization.
- [ ] Job-to-resume matching.
- [ ] Interview preparation assistance.
- [ ] Follow-up message suggestions.
- [ ] Application insights.

**Integrations**
- [ ] Browser extension.
- [ ] Email integration.
- [ ] Calendar integration.
- [ ] External job opportunity import.

**Platform Expansion**
- [ ] Native mobile application.
- [ ] Improved mobile experience.
- [ ] Additional export formats.

**Business and Hosting**
- [ ] Hosted Worksi service.
- [ ] Optional premium features.
- [ ] Subscription and payment infrastructure, if justified.

These enhancements are not commitments for the initial release. Their priority will depend on user feedback, technical feasibility, and available resources.

## 4. Explicitly Deferred Features

The following features should not be implemented during the initial milestones unless explicitly approved:

- Automated job discovery.
- Automated job applications or auto-apply.
- Employer and recruiter accounts.
- Team collaboration.
- Browser extension.
- Email and calendar synchronization.
- AI-powered functionality.
- Payment processing.
- Native mobile applications.

These are intentionally deferred to keep the initial product focused and manageable.

## 5. Milestone Completion Rules

A milestone should not be considered complete merely because its code has been written.

Before marking a milestone as completed:

1. All required deliverables should be implemented or explicitly deferred with justification.
2. Relevant automated tests should pass.
3. The application should build and run successfully.
4. Existing functionality should not be unintentionally broken.
5. Documentation should reflect the implementation.
6. Known issues and limitations should be documented.
7. The implementation should be reviewed before proceeding.

## 6. Roadmap Maintenance

Update this document as development progresses.

When updating milestone statuses, use the following labels:

- **Planned:** Not yet started.
- **In Progress:** Currently being implemented.
- **Completed:** All completion criteria have been satisfied.
- **On Hold:** Temporarily paused.
- **Deferred:** Intentionally moved to a later milestone or future release.

AI coding assistants should:

- Read this roadmap before starting a new milestone.
- Focus only on the currently assigned milestone.
- Avoid implementing future milestone features without explicit approval.
- Update this document when a milestone is genuinely completed.
- Never mark work as completed without verification.

---

**Guiding principle: Build a reliable job search management platform first. Expand its capabilities only when the foundation is ready.**