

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

The frontend and backend checks pass locally. Docker is unavailable in the
current environment, so PostgreSQL startup and full-stack database connectivity
remain unverified. The GitHub Actions workflow is configured but awaits its
first run on a push or pull request.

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
- [ ] Verify PostgreSQL migrations and end-to-end frontend/API authentication.

The account flows and automated checks pass with SQLite-backed API tests and
offline Alembic SQL generation. The PostgreSQL migration and live frontend/API
integration still need verification; Docker Engine is unavailable in the
current environment. Job-application ownership checks are deferred until those
user-owned resources are introduced in a later milestone.

**Completion criteria:**

- Users can register and authenticate.
- Users can securely log out.
- Unauthenticated users cannot access protected resources.
- User data is isolated between accounts.
- Authentication and authorization tests pass.

### Milestone 3: Job Application Management

**Status:** Planned

**Objective:** Build the core functionality of Worksi by allowing users to manage their job applications.

Planned deliverables:

- [ ] Create job applications.
- [ ] View application details.
- [ ] Edit existing applications.
- [ ] Delete applications.
- [ ] Manage company information.
- [ ] Support different employment types.
- [ ] Store job titles, descriptions, locations, and salary information.
- [ ] Implement application status management.
- [ ] Maintain application status history.
- [ ] Add optional notes and relevant application information.
- [ ] Implement application detail pages.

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

**Status:** Planned

**Objective:** Give users a clear overview of their job search activities and application progress.

Planned deliverables:

- [ ] Build the main dashboard.
- [ ] Display application statistics.
- [ ] Show recent application activity.
- [ ] Highlight upcoming tasks and next actions.
- [ ] Implement a Kanban board.
- [ ] Implement a table/list view.
- [ ] Support application status changes from available views.
- [ ] Implement search.
- [ ] Implement filtering.
- [ ] Implement sorting.
- [ ] Add appropriate loading, empty, and error states.

**Completion criteria:**

- Users can understand their application progress at a glance.
- Applications can be viewed in both Kanban and table layouts.
- Search, filters, and sorting work correctly.
- The interface remains responsive and accessible.

### Milestone 5: Career Activity Management

**Status:** Planned

**Objective:** Help users manage the activities and follow-ups associated with their applications.

Planned deliverables:

- [ ] Interview management.
- [ ] Support multiple interview rounds.
- [ ] Assessment management.
- [ ] Activity history.
- [ ] Task and follow-up management.
- [ ] Due dates and reminders.
- [ ] Next Action tracking.
- [ ] Recruiter and contact management.
- [ ] Associate contacts with applications.

**Completion criteria:**

- Users can manage interviews and assessments independently of application statuses.
- Users can create and complete follow-up tasks.
- Activities are associated with the appropriate applications.
- Upcoming actions are visible and easy to manage.

### Milestone 6: Documents and Data Management

**Status:** Planned

**Objective:** Allow users to organize application-related documents and export their information.

Planned deliverables:

- [ ] Private document uploads.
- [ ] Resume and cover letter management.
- [ ] Associate documents with applications.
- [ ] Document metadata management.
- [ ] Secure document access.
- [ ] Document deletion.
- [ ] CSV export for application records.

**Completion criteria:**

- Users can securely upload and manage their documents.
- Documents remain private to their owners.
- Document associations work correctly.
- Users can export their application data.

### Milestone 7: Quality and Release Preparation

**Status:** Planned

**Objective:** Prepare Worksi for a stable public release.

Planned deliverables:

- [ ] Review application security.
- [ ] Review authentication and authorization.
- [ ] Review database ownership and access controls.
- [ ] Improve test coverage.
- [ ] Perform frontend and backend integration testing.
- [ ] Review accessibility.
- [ ] Improve error handling and validation.
- [ ] Review performance.
- [ ] Finalize documentation.
- [ ] Prepare deployment configuration.
- [ ] Establish backup and recovery considerations.
- [ ] Prepare the initial release.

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