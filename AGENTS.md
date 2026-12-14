# AGENTS.md

# Worksi Development Instructions

This file contains development guidelines for AI coding agents working on Worksi.

All agents must follow these instructions when creating, modifying, reviewing, or testing code.

## 1. Project Overview

Worksi is a simple job search app that helps users organize job applications, track career opportunities, manage interviews, and stay on top of their job search.

The project is an open-source application with a web-first development approach and potential mobile support in the future.

Before implementing features, read the relevant documentation:

- `docs/PRD.md`
- `docs/ARCHITECTURE.md`
- `docs/DESIGN.md`

Do not implement features that conflict with the documented product direction or architecture without discussing the change first.

## 2. General Development Principles

- Write clean, readable, and maintainable code.
- Prefer simple solutions over unnecessary complexity.
- Follow the existing project structure and conventions.
- Avoid duplicated code and logic.
- Use reusable components where appropriate.
- Keep business logic separate from presentation.
- Avoid premature abstractions.
- Do not introduce unnecessary dependencies.
- Do not implement features outside the requested scope.
- Do not leave incomplete placeholder implementations.
- Preserve existing working functionality unless a change explicitly requires modifying it.

## 3. Reusable Components

Reusable components are an important part of Worksi's architecture.

Before creating a new component, check whether an existing component can be reused or extended.

### Frontend Component Organization

- `components/ui/`: Base design-system components.
- `components/shared/`: Application-wide reusable components.
- `features/<feature>/components/`: Components specific to an individual feature.

### Rules

1. Do not duplicate an existing shared component.
2. Do not place feature-specific logic inside generic UI components.
3. Keep shared components independent of individual pages whenever practical.
4. Extract repeated UI patterns when reuse provides a clear benefit.
5. Keep component responsibilities focused.
6. Use consistent component naming.
7. Prefer composition over components with excessive configuration options.
8. Update existing shared components when a design improvement should apply across the application.

Do not create abstractions simply to increase the number of reusable components. Reuse should make the code easier to maintain.

## 4. Frontend Guidelines

- Use Next.js App Router.
- Use TypeScript.
- Follow the established feature-based structure.
- Prefer Server Components unless client-side interaction is required.
- Use Tailwind CSS and the established design tokens.
- Use shadcn/ui where appropriate.
- Use Lucide React for icons.
- Use React Hook Form and Zod for form handling and validation.
- Use TanStack Query for server-state management.
- Avoid unnecessary global state.
- Avoid using `any` unless there is a documented and justified reason.
- Keep components small and focused.
- Handle loading, empty, error, and success states.

Follow `docs/DESIGN.md` for all visual implementation decisions.

## 5. Backend Guidelines

- Use FastAPI and Python.
- Use Pydantic for request and response validation.
- Use SQLAlchemy for database operations.
- Use Alembic for database migrations.
- Keep API route handlers thin.
- Place business logic in service modules.
- Use consistent error handling.
- Validate all incoming data.
- Enforce authorization on user-owned resources.
- Avoid exposing internal implementation details in API responses.

Do not place business logic directly in route handlers when it belongs in a service.

## 6. Database Guidelines

- Use PostgreSQL.
- Use UUIDs for primary identifiers.
- Store timestamps in UTC.
- Use appropriate database constraints and indexes.
- Use migrations for schema changes.
- Avoid destructive migrations without a clear reason.
- Preserve important application history.
- Ensure user-owned data is properly isolated.

Never modify the production database directly through ad hoc changes.

## 7. Security Guidelines

- Never commit secrets, passwords, tokens, or credentials.
- Use environment variables for configuration.
- Hash passwords securely using Argon2id.
- Use secure authentication practices.
- Protect user-owned resources with backend authorization checks.
- Validate file uploads before accepting them.
- Avoid exposing sensitive information in logs.
- Never trust client-provided ownership information without verification.
- Do not store authentication tokens in localStorage.

Security must be considered in every feature, not added as an afterthought.

## 8. Testing and Quality Assurance

Every meaningful code change should be tested.

### Frontend

Run the relevant:

- Lint checks.
- Type checks.
- Unit tests.
- Production build.

### Backend

Run the relevant:

- Automated tests.
- Type and code-quality checks where configured.
- API validation tests.

### General Rules

- Add tests for new functionality.
- Update tests when existing behavior changes.
- Fix regressions instead of ignoring failing tests.
- Do not claim tests passed unless they were actually executed.
- Report any checks that could not be completed.

Never remove tests just to make a build or test suite pass.

## 9. Documentation

Keep documentation accurate and understandable.

When functionality or architecture changes:

- Update the relevant documentation.
- Explain new configuration requirements.
- Update setup instructions when necessary.
- Document important technical decisions.
- Remove outdated instructions when they are no longer applicable.

Do not create unnecessary documentation files for minor changes.

## 10. Making Changes

Before implementing a task:

1. Understand the requested change.
2. Inspect the existing code.
3. Read relevant documentation.
4. Identify affected files and components.
5. Check whether existing components or utilities can be reused.
6. Implement only what is necessary.

After implementation:

1. Review the modified code.
2. Run relevant tests and checks.
3. Fix any issues introduced by the change.
4. Update relevant documentation.
5. Summarize what changed in simple terms.
6. Provide exactly one recommended commit message.

Do not silently make unrelated changes.

If the task requires a significant architectural decision or conflicts with the existing documentation, explain the issue before proceeding.

## 11. Commit Message Convention

Every completed change or update must have exactly **one recommended commit message**.

Use this format:

```text
<type>: <description>
```

Examples:

```text
feat: add application management
fix: correct application status updates
refactor: extract reusable form components
style: improve dashboard spacing
docs: update project architecture
test: add application service tests
chore: configure frontend linting
```

Use the following types:

- `feat`: New functionality.
- `fix`: Bug fixes.
- `refactor`: Code restructuring without changing behavior.
- `style`: Visual or formatting changes that do not affect application logic.
- `docs`: Documentation updates.
- `test`: Test additions or modifications.
- `chore`: Maintenance and development configuration.

### Important Rules

- Provide only one commit message per completed update.
- Do not provide multiple alternatives.
- Keep the description short and specific.
- Use imperative wording where practical.
- Do not combine unrelated changes into one commit.
- Do not claim a commit was created unless it was actually committed.

## 12. Final Response Format

After completing a task, provide a concise report.

Use this structure:

### What Changed
Explain the implemented changes using simple, non-technical language where possible.

### Files Updated
List the important files created or modified.

### Verification
Report the tests, checks, and builds actually executed and their results.

### Commit Message
Provide exactly one recommended commit message in the required format.

Avoid unnecessarily complicated technical explanations. If a technical term is necessary, briefly explain what it means.

## 13. Development Scope

- Follow the current milestone and requested task.
- Do not skip milestones without approval.
- Do not introduce future features prematurely.
- Do not add AI features unless specifically requested.
- Do not add infrastructure without an actual requirement.
- Do not replace established technologies without discussing the change.
- Do not claim functionality exists when it is only a placeholder.

## 14. Guiding Principle

Build Worksi as a real, maintainable software product.

Prioritize working functionality, clean code, consistent design, security, and understandable documentation over unnecessary complexity or impressive-looking but incomplete implementations.