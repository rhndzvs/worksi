# Worksi Product Requirements Document

**Product:** Worksi  
**Tagline:** Your career, organized.  
**Status:** Initial product specification  
**Version:** 1.0

## 1. Product Overview

Worksi is a simple job search app that helps users organize job applications, track career opportunities, manage interviews, and stay on top of their job search.

It provides a centralized workspace where users can manage their job search journey, from saving an opportunity to receiving an offer.

Worksi will be open-source, with a free core experience and the possibility of optional paid services and features in the future.

## 2. Product Vision

Make job searching easier to organize and manage by giving people one reliable place to keep track of their opportunities, applications, interviews, and next steps.

Worksi should feel simple, useful, and approachable rather than overwhelming.

## 3. Target Users

- Students looking for internships or their first jobs.
- Fresh graduates entering the workforce.
- Professionals looking for new opportunities.
- Career shifters exploring different roles.
- Freelancers and contractors managing work opportunities.

## 4. Problems We Want to Solve

Job seekers often manage their applications across spreadsheets, browser bookmarks, emails, notes, and calendars.

This can make it difficult to:

- Remember which companies they have applied to.
- Track the current status of each application.
- Remember interview schedules and follow-ups.
- Keep job descriptions and application details organized.
- Know which applications require attention.
- Review their overall job search progress.

Worksi aims to bring these activities together in one organized workspace.

## 5. Product Goals

1. Make recording and managing job applications easy.
2. Give users a clear overview of their job search progress.
3. Help users remember important follow-ups and deadlines.
4. Keep application history and related information organized.
5. Provide a clean, responsive, and accessible experience.
6. Give users control over their information and the ability to export it.

## 6. Core Features

### 6.1 Authentication and User Accounts

Users should be able to:

- Register for an account.
- Log in and log out.
- Manage basic account information.
- Access only their own private data.

### 6.2 Dashboard

The dashboard should provide a useful overview of the user's job search.

Potential information includes:

- Total applications.
- Applications by status.
- Upcoming interviews.
- Pending follow-ups.
- Recent application activity.
- Applications requiring attention.

The dashboard should prioritize actionable information rather than displaying statistics simply for decoration.

### 6.3 Application Management

Users should be able to:

- Create, view, edit, and delete applications.
- Record company and position details.
- Add job posting URLs.
- Record employment types.
- Add salary information when available.
- Set application dates.
- Add notes.
- Assign a current application status.
- Set a next action and optional due date.

Supported employment types:

- Internship
- Full-time
- Part-time
- Contract
- Freelance
- Temporary
- Other

### 6.4 Application Status Tracking

Default application stages:

1. Saved
2. Applied
3. Screening
4. Interview
5. Assessment
6. Offer
7. Hired

Additional outcomes:

- Rejected
- Withdrawn
- Expired
- Archived

Users should eventually be able to customize their application stages.

Every status change must be recorded in the application's history.

### 6.5 Application Views

Applications should have at least two ways to be viewed:

- **Kanban:** Organize applications by status.
- **List/Table:** View application information in a compact format.

Users should be able to search, filter, and sort their applications.

### 6.6 Interviews and Assessments

Users should be able to record interviews and assessments associated with applications.

Information may include:

- Interview or assessment title.
- Type or round.
- Scheduled date and time.
- Meeting location or URL.
- Notes.
- Completion status.

An application may have multiple interview rounds and assessments.

### 6.7 Activities and Follow-ups

Users should be able to record important activities, such as:

- Application submitted.
- Recruiter contacted.
- Follow-up sent.
- Interview completed.
- Assessment completed.
- Offer received.

Users should also be able to create tasks with due dates and completion status.

### 6.8 Contacts

Users should eventually be able to save recruiters, hiring managers, and other professional contacts and associate them with applications.

### 6.9 Documents

Users should eventually be able to manage career-related documents, such as:

- Resumes.
- Cover letters.
- Portfolios.
- Certificates.
- Other supporting documents.

Documents must be private and accessible only to their owners.

### 6.10 Analytics

Provide simple and useful insights into job search progress, such as:

- Application counts by status.
- Interview conversion.
- Offer counts.
- Application activity over time.

Avoid presenting statistics without sufficient underlying data.

### 6.11 Optional AI Features

AI should enhance the product without being required for its core functionality.

Potential future features:

- Job description summarization.
- Job-to-resume matching.
- Interview preparation assistance.
- Suggested follow-up messages.
- Application insights.

AI-generated content must be clearly identified and reviewed by the user before being used.

## 7. MVP Scope and Priorities

### P0: Essential MVP

- User registration and authentication.
- Application CRUD.
- Application status management.
- Status history.
- Application details.
- Kanban view.
- List/table view.
- Search, filtering, and sorting.
- Basic dashboard.
- Responsive web interface.

### P1: Important Improvements

- Interviews and assessments.
- Activities and follow-up tasks.
- Due dates and reminders.
- Recruiter contacts.
- Document management.
- CSV export.
- Custom application stages.

### P2: Future Enhancements

- AI career assistant.
- AI job description analysis.
- AI interview preparation.
- Browser extension.
- Email and calendar integrations.
- Native mobile application.
- Advanced analytics.
- Optional paid hosted services.

## 8. Out of Scope for the Initial MVP

Do not implement these during the initial MVP:

- Automated job discovery.
- Automatic job applications.
- Employer or recruiter accounts.
- Team collaboration.
- Browser extension.
- Email synchronization.
- Calendar synchronization.
- Payment processing.
- AI-powered features.
- Native mobile applications.

These may be considered after the core product is stable.

## 9. Core User Experience Principles

- **Simplicity:** Users should be able to manage applications without unnecessary steps.
- **Clarity:** Application statuses and next actions must be easy to understand.
- **Consistency:** Similar actions and components should behave consistently.
- **Accessibility:** Interfaces should be usable with keyboards and assistive technologies.
- **Privacy:** User data must remain private and protected.
- **Responsiveness:** The application should work well on desktop, tablet, and mobile browsers.

## 10. Non-Functional Requirements

### Security

- Protect all user-owned records.
- Enforce ownership checks on the backend.
- Hash passwords securely.
- Use secure authentication practices.
- Keep secrets out of source control.
- Avoid exposing sensitive information in logs.

### Performance

- Avoid unnecessary database queries.
- Support pagination for growing lists.
- Keep the interface responsive.
- Load data only when needed.

### Reliability

- Preserve application status history.
- Validate incoming data.
- Handle errors consistently.
- Avoid silently losing user changes.

### Maintainability

- Use clear module boundaries.
- Prefer reusable components.
- Keep business logic separate from presentation.
- Write tests for important functionality.
- Maintain documentation as the project evolves.

## 11. Success Criteria

The initial MVP is successful when a user can:

1. Create an account and log in.
2. Add and manage job applications.
3. Update application statuses.
4. Review application history.
5. Switch between Kanban and table views.
6. Search and filter applications.
7. See a meaningful dashboard.
8. Use the application comfortably on desktop and mobile browsers.

The product should also pass its automated tests, build successfully, and provide documented local setup instructions.

## 12. Product Direction

Worksi should grow based on actual user needs rather than feature quantity.

The initial priority is to build a dependable job search management application. Advanced AI, integrations, mobile applications, and paid services should only be introduced when they provide meaningful value.

The core experience should remain useful even without AI or a paid subscription.