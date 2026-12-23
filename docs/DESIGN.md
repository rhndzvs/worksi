# Worksi Design System

**Tagline:** Your career, organized.

## 1. Design Philosophy

Worksi should feel like a clean, calm, and reliable workspace for managing a job search.

The interface should prioritize clarity and usability over decoration. Users should be able to understand their application progress, find information quickly, and identify what needs their attention.

### Core Principles

- **Minimalist first:** Keep the interface clean and avoid unnecessary visual elements.
- **Clarity over decoration:** Use visual hierarchy to make important information easy to find.
- **Consistency:** Reuse the same colors, typography, spacing, and components throughout the application.
- **Functional:** Every visual element should serve a purpose.
- **Responsive:** Provide a comfortable experience on desktop, tablet, and mobile.
- **Accessible:** Maintain readable contrast, clear focus states, and keyboard-friendly interactions.

## 2. Visual Direction

- Clean white interface with light gray secondary surfaces.
- Light mode as the default.
- Subtle borders instead of heavy shadows.
- Rounded corners, used consistently.
- Minimal use of accent colors.
- No unnecessary gradients, glassmorphism, or decorative animations.
- Avoid excessive nested cards and containers.
- Use whitespace to separate content naturally.

The overall appearance should feel modern, approachable, and professional without looking overly corporate.

## 3. Typography

### Primary Typeface: DM Sans

Use **DM Sans** as the only font family throughout Worksi. It is loaded in `src/app/globals.css` with `ui-sans-serif` and system sans-serif fallbacks.

**Font weights:**

- 400: Regular, for body text.
- 500: Medium, for buttons, labels, and emphasized text.
- 600: Semibold, for headings and important information.
- 700: Bold, for strong emphasis when necessary.

Avoid introducing additional font families unless there is a clear product requirement.

### Typography Scale

| Element | Size | Weight | Typical utility |
|---|---:|---:|---|
| Page title | 24px | 600 | `text-2xl font-semibold` |
| Section heading | 18px | 600 | `text-lg font-semibold` |
| Card heading | 16px | 600 | `text-base font-semibold` |
| Body text | 14px | 400 | `text-sm` |
| Supporting text | 14px | 400 | `text-sm text-secondary` |
| Metadata | 12px | 400 | `text-xs text-secondary` |
| Button text (default) | 14px | 500 | `text-sm font-medium` |
| Input text | 14px | 400 | `text-sm` |

The document base is 14px with a comfortable line height. Page titles stay compact at 24px; avoid oversized headings.

## 4. Color Palette

Worksi uses a neutral white foundation with indigo as its primary accent color. Tokens are defined as RGB channel values in `src/app/globals.css` and consumed through Tailwind utilities in `tailwind.config.ts`.

### Primary Colors

| Token | CSS variable | Tailwind examples | Hex | Usage |
|---|---|---|---|---|
| Primary | `--color-primary` | `primary` | `#4F46E5` | Primary buttons, links, active navigation |
| Primary Hover | `--color-primary-hover` | `primary-hover` | `#4338CA` | Hover states |
| Primary Light | `--color-primary-light` | `primary-light` | `#EEF2FF` | Subtle highlighted backgrounds, active nav item |
| Primary Foreground | `--color-primary-foreground` | `primary-foreground` | `#FFFFFF` | Text on primary backgrounds |

### Neutral Colors

| Token | CSS variable | Tailwind names | Hex | Usage |
|---|---|---|---|---|
| Background | `--color-background` | `background` | `#FFFFFF` | Main application background |
| Surface | `--color-surface` | `surface` | `#FFFFFF` | Cards, dialogs, panels |
| Subtle Background | `--color-subtle-background` | `subtle` | `#F8FAFC` | Secondary surfaces and app backdrop |
| Muted Background | `--color-muted-background` | `muted` | `#F1F5F9` | Hover states and subtle emphasis |
| Border | `--color-border` | `border` | `#E2E8F0` | Default borders and dividers |
| Strong Border | `--color-strong-border` | `strong-border` | `#CBD5E1` | Stronger borders, dashed empty states |
| Primary Text | `--color-primary-text` | `foreground` | `#0F172A` | Headings and main content |
| Secondary Text | `--color-secondary-text` | `secondary` | `#475569` | Supporting information |
| Muted Text | `--color-muted-text` | `muted-foreground` | `#94A3B8` | Metadata and placeholders |

### Semantic Colors

| Meaning | Color | Soft Background | Tailwind names |
|---|---|---|---|
| Success | `#16A34A` | `#F0FDF4` | `success`, `success-background` |
| Warning | `#D97706` | `#FFFBEB` | `warning`, `warning-background` |
| Error | `#DC2626` | `#FEF2F2` | `error`, `error-background` |
| Information | `#2563EB` | `#EFF6FF` | `info`, `info-background` |

Use semantic colors sparingly and consistently. Do not rely on color alone to communicate status.

### Application Status Colors

Application stages should have subtle, distinguishable colors. Use light backgrounds with readable foreground text for status badges.

- Saved: Neutral
- Applied: Blue
- Screening: Violet
- Interview: Indigo
- Assessment: Orange
- Offer: Green
- Hired: Emerald
- Rejected: Red
- Withdrawn: Gray
- Expired: Gray
- Archived: Slate

## 5. Spacing, Radii, and Elevation

Use a consistent 4px-based spacing scale. The core values are mapped in Tailwind through CSS variables.

| Token | Value | Tailwind |
|---|---:|---|
| 1 | 4px | `1` |
| 2 | 8px | `2` |
| 3 | 12px | `3` |
| 4 | 16px | `4` |
| 5 | 20px | `5` |
| 6 | 24px | `6` |
| 8 | 32px | `8` |
| 10 | 40px | `10` |
| 12 | 48px | `12` |

Radius tokens:

| Token | Value | Usage |
|---|---:|---|
| `--radius-sm` | 4px | Small inline elements |
| `--radius-md` | 6px | Compact controls, small buttons |
| `--radius-lg` | 8px | Buttons, inputs, navigation items, icon buttons |
| `--radius-xl` | 12px | Cards, panels, dialogs, textarea containers |

Keep elevation flat. Use borders and background contrast instead of shadows. Modal overlays use a translucent dark foreground (`bg-foreground/30`).

### Layout Guidelines

- Use consistent page padding and vertical rhythm.
- Use two page widths, always set through `PageContainer`:
  - `wide` (up to `max-w-7xl`): Dashboard, Applications, application details, Tasks, Contacts, and Documents.
  - `narrow` (up to `max-w-3xl`, 768px): Data export, Settings, New application, and Edit application.
- Every page starts at the same left edge. Both widths share one centered `max-w-7xl` frame and padding; narrow content is left-aligned inside it, never centered.
- Scrollbar space is always reserved (`scrollbar-gutter: stable` in `globals.css`) so titles do not move between short and long pages or when a dialog locks scrolling.
- Use whitespace to create separation instead of unnecessary dividers.
- Avoid overcrowding tables and application cards.
- Ensure layouts adapt naturally to smaller screens and never cause horizontal page overflow.

## 6. Component System

Reusable UI lives in three layers:

- `src/components/ui/`: base design-system primitives with no feature-specific logic.
- `src/components/shared/`: app-wide reusable components and layout pieces.
- `src/features/<feature>/components/`: feature-specific components.

`src/lib/utils.ts` provides a small `cn` class-name helper. Do not duplicate an existing primitive inside a feature; extend or compose the existing component instead.

### UI Primitives (`src/components/ui/`)

| Component | Purpose and conventions |
|---|---|
| `Button` / `buttonVariants` | Variants: `primary`, `secondary`, `outline`, `ghost`, `destructive`, `destructive-outline`, `link`. Sizes: `sm`, `md`, `lg`, `icon`. Defaults to `type="button"`, supports `loading` with `aria-busy` and a spinner, and includes a visible primary focus ring. Use `buttonVariants` for link-styled actions. |
| `Input` | 40px default height, white background, subtle border, 8px radius, primary focus ring, disabled styling, and `aria-invalid` error styling. `inputClasses` is exported for composition. |
| `Textarea` | Shares input styling with a larger resizable height. |
| `Select` | Styled native select for reliable keyboard, screen-reader, and mobile behavior. |
| `Card` | White surface, subtle border, 12px radius, and consistent header/content/footer spacing. Use it to group related information, not as decoration. |
| `Badge` | Compact status/category label with `neutral`, `primary`, `info`, `success`, `warning`, `error`, and `outline` variants. |
| `Dialog` | Accessible modal with title/description labeling, Escape and backdrop close, focus placement, focus trapping, focus restoration, body scroll lock, and `dialog`/`alertdialog` roles. Rendered in the document body so the backdrop always covers the full viewport. |
| `Tooltip` | Lightweight hover/focus tooltip for short labels on compact controls. The trigger keeps its own accessible name and receives an `aria-describedby` reference to the tooltip text. It shifts sideways to stay inside the viewport; do not place it inside an `overflow-hidden` container. |
| `Table` | Container plus semantic table primitives for future table migrations, with subtle dividers and hover rows. |

### Shared Components (`src/components/shared/`)

| Component | Purpose and conventions |
|---|---|
| `Brand` | Briefcase mark and optional wordmark. Links to a provided `href` and exposes an accessible `Worksi` label. |
| `AppShell` | Authenticated application frame: skip link, desktop sidebar, sticky top bar, mobile navigation drawer, and `#main-content` target. |
| `WorkspaceHeader` | Sticky top bar with the mobile navigation trigger, global search, notifications bell, account avatar menu, sign-out confirmation, and sign-out error feedback. |
| `GlobalSearch` | Functional search across applications, tasks, and contacts using existing list endpoints, with debounced results, Ctrl/Cmd+K focus, keyboard navigation, loading/empty/error states, and result links. |
| `NotificationsMenu` | Bell button with a session-only unread indicator and a compact panel derived from existing dashboard activity data (overdue tasks, due-today and upcoming tasks, interviews, and assessments). It does not imply persistent notification delivery or read history. |
| `ProfileMenu` | Avatar button with initials fallback and an accessible account dropdown showing the user's name, email, `Account settings`, and `Sign out`. Supports arrow-key navigation, Escape close, outside-click close, and focus restoration. |
| `app-navigation.ts` | Single source of truth for workspace navigation groups and active-route matching. |
| `PageContainer` | `<main>` wrapper for authenticated pages with responsive padding, one shared left edge, and a required `narrow` or `wide` content width. |
| `PageHeader` | Consistent page title, optional eyebrow, description, title add-on, and action area. |
| `EmptyState` | Centered, helpful empty state with an optional icon and action. Add an action only when the same one is not already visible on the screen or section. `compact` reduces the vertical padding for small dashboard sections. |
| `LoadingState` | Standard card-level loading placeholder with a spinner and polite `role="status"` announcement. |
| `ErrorState` | Standard card-level error placeholder with optional retry (`Try again`) and extra actions, announced with `role="alert"`. |
| `ActionMenu` | Three-dot "More actions" menu for secondary row actions. Rendered in the document body and kept inside the viewport, so it is never clipped. Supports arrow, Home, End, Tab, and Escape keys, closes on outside click, and returns focus to its button, including after a dialog it opened closes. Give it a label naming the row, such as `More actions for Call recruiter`. |
| `ListRows` / `ListRow` | Shared list card and row layout for Tasks, Contacts, and Documents (see List rows below). |
| `FilterChip` | Removable chip summarizing one active filter, used by the applications, tasks, and contacts pages. |
| `FilterField` | Compact label and control wrapper for list filters (`text-xs font-medium text-secondary`), used by the tasks, contacts, and documents pages. |
| `FormField` | Shared label, helper text, and error wrapper used by all feature forms. |
| `ConfirmDialog` | Confirmation dialog built on `Dialog` and `Button`, with pending and error states. `tone` is `danger` by default; use `primary` for confirmations that are not destructive. `focusCancel` places initial focus on the cancel button. |

### Buttons

Provide consistent primary, secondary, outline, ghost, and destructive styles.

- Primary: Indigo background with white text.
- Secondary: Neutral background with dark text.
- Outline: White background with a subtle border.
- Ghost: No border or background until hover.
- Destructive: Red styling for harmful actions; `destructive-outline` is available for lower-emphasis destructive actions.
- Disabled: Reduced contrast with no interactive behavior.
- Loading: Spinner plus `aria-busy` and disabled interaction.

Buttons should have clear labels, consistent sizing, and 40px default height (44px for large actions). Compact `sm` buttons are 32px.

### Inputs and Form Controls

- White background with a subtle neutral border.
- Consistent 8px radius and 40px height.
- Clear placeholder text and visible labels.
- Visible focus state using the primary color.
- Error state through `aria-invalid` and a supporting error message, not color alone.

### Dialogs and Modals

- Use clear titles and descriptions.
- Keep forms focused.
- Provide obvious cancel and confirmation actions.
- Support Escape, backdrop click, focus trapping, and focus restoration.
- Confirm destructive actions with `ConfirmDialog`. Signing out also uses it, with the `primary` tone.

### List Rows

Tasks, Contacts, and Documents share `ListRow`, always in this order:

1. Title, with status badges beside it only when they are relevant. Long titles wrap.
2. One short details line, separated by dots.
3. An optional supporting line, such as a one-line description or contact links.
4. One visible main action, as a small outline button.
5. An `ActionMenu` with Edit first, other secondary actions next, and Delete last in red. Delete always opens `ConfirmDialog`.

Actions sit on the right from `sm` and move below the text on mobile. Do not add more visible buttons to a row; put them in the menu.

### Feature Components

Application status badges, Kanban columns, application-specific forms, and feature sections stay inside their feature folders. They compose the primitives and shared components above instead of duplicating base styles. All feature pages use `PageContainer` and `PageHeader` for page framing, and shared `LoadingState`/`ErrorState`/`EmptyState` for non-happy paths.

`STATUS_DOT_CLASSES` in `src/features/applications/components/status-badge.tsx` is the single source of truth for application status dot/bar colors and is reused by the Kanban board and the dashboard Application status chart.

## 7. Application Shell and Navigation

The authenticated layout (`src/app/(protected)/layout.tsx`) renders `AppShell`.

### Navigation Structure

Navigation is grouped to keep the workspace scannable:

- **Overview:** Dashboard (`/app`)
- **Job search:** Applications (`/app/applications`), Tasks (`/app/tasks`), Contacts (`/app/contacts`)
- **Library:** Documents (`/app/documents`), Data export (`/app/data-export`)

Rules:

- Dashboard is active only on its exact route; other sections are active on their route and their detail/child routes.
- The active item uses `bg-primary-light text-primary`, a filled icon weight, and `aria-current="page"`.
- Inactive items use secondary text and a subtle hover background.
- Navigation includes only real, production user routes. Development-only status copy stays on the public home page and page metadata; no dev-only navigation entries are shown in the workspace.
- Account links are not duplicated in the sidebar. `Account settings` is available from the top-bar account menu on every viewport.
- The top bar replaces the former section label with a functional global search field and exposes notifications and the account menu beside it. `Sign out` lives in the account menu, which stays disabled until the session has loaded, and always opens a confirmation first.

### Global Header Controls

- **Search:** searches applications (title and company), tasks (title and description), and contacts (name, company, email, and role) through the existing list endpoints. Results are grouped by record type, shown in a compact panel, and linked to the relevant application detail, tasks page, or contacts page. Typing is debounced; loading, empty, error/retry, and keyboard states are explicit. Ctrl/Cmd+K focuses the field; the shortcut has no visible hint and is exposed through `aria-keyshortcuts`. Arrow keys move through results, and Escape or outside click closes the panel and restores focus.
- **Notifications:** derived from the existing dashboard response (overdue tasks, due-today tasks, upcoming tasks, interviews, and assessments). The bell shows a subtle dot and an accessible unread label only when items exist. Opening the panel marks items as seen for the current session only; there is no persistent read history, email delivery, or background job infrastructure. The panel includes loading, error/retry, and empty states and links to the related task list or application.
- **Account menu:** a circular avatar button with initials derived from the user's display name. The dropdown shows the avatar, display name, email, `Account settings` (`/settings`), and `Sign out` in the same neutral style. It supports ArrowUp/ArrowDown entry, roving arrow/Home/End navigation, Escape and outside-click close, and focus restoration to the avatar button. `Sign out` opens a `ConfirmDialog` ("Sign out?") with `Cancel` focused first; Cancel, Escape, the close button, and the backdrop return focus to the avatar. While signing out, the dialog shows a pending state and cannot be closed or submitted again. If it fails, the dialog closes and the error appears in the header alert banner.

### Responsive Header Rules

- The search field has a visible `strong-border` outline at rest and the standard primary border and ring on focus.
- The search field flexes to fill available space and keeps an accessible label; placeholder text may truncate on narrow screens.
- On mobile, dropdown panels use viewport-bounded positioning so they fit within 360px-wide screens without horizontal page overflow.
- The mobile drawer trigger remains the first control in the header below the `lg` breakpoint.

### Desktop Layout

- From the `lg` breakpoint (1024px) upward, a sticky 240px white sidebar shows the Worksi brand and grouped navigation.
- A sticky 64px top bar spans the content column; its bottom border aligns with the sidebar header.
- The page area uses the light gray `subtle` background; page content remains readable within its own width.
- A skip link is the first focusable element and targets `#main-content`.

### Tablet and Mobile Layout

- Below `lg`, the sidebar is hidden and the top bar exposes an `Open navigation` button. This keeps tablet content roomy instead of squeezing pages beside a fixed sidebar.
- The button opens a left-side navigation drawer (`w-72 max-w-[85vw]`) with a modal dialog role, `aria-modal="true"`, a `Close navigation` button, and the same grouped navigation.
- The drawer closes on Escape, backdrop click, the close button, or navigation selection. Focus moves into the drawer on open, stays trapped while open, and returns to the trigger on close.
- Body scroll is locked while the drawer is open.
- The top bar keeps the search field, notifications, and account menu usable at tablet and mobile widths.

## 8. Dashboard

The dashboard (`/app`) is the workspace overview for a signed-in user. It composes `PageContainer width="wide"`, the dashboard greeting header, `EmptyState`, `Card`, `Badge`/`StatusBadge`, and feature components in `src/features/dashboard/components/` from the single `/api/v1/dashboard` response.

- **Layout:** on desktop, the statistics panel is followed by Upcoming activities at full width, then Applications over time with Interview conversion below it (7 columns) beside Application status (5), then Recent applications at full width. Below `lg` the sections stack in that same order. The markup follows the visual order, so do not reorder sections with CSS.
- **Greeting header:** replaces the former `Dashboard` title with a time-based greeting using the user's display name and local time: Good morning (5:00–11:59), Good afternoon (12:00–17:59), Good evening (18:00–4:59). The title always ends with an exclamation mark (for example, `Good morning, Alex!`), including the fallbacks shown when the name or local time is unavailable (`Good morning!`, `Hello, Alex!`, `Welcome!`). A formatted local date sits beneath it. `Add application` is the only page action and stays on the right; the full list is reached from the sidebar and the section links. No motivational copy or welcome paragraph is added.
- **Statistics:** one compact connected white panel of five metrics (Total applications, Active applications, Interviews, Offers, Hired) with subtle separators and prominent numbers. Metric definitions live in accessible tooltips triggered from a small info control beside each label rather than permanence-heavy helper paragraphs. Active applications are Saved, Applied, Screening, Interview, Assessment, and Offer; Hired, Rejected, Withdrawn, Expired, and Archived are excluded. Interviews, Offers, and Hired count applications currently in those statuses, not separate records.
- **Section headings:** headings, actions, and status information carry the sections without repeated explanatory subtitles.
- **Upcoming activities:** reminders are grouped as Overdue, Due today, and Upcoming (tasks, interviews, and assessments merged by date). A task due earlier today appears only under Overdue. When an API count exceeds the returned preview (up to five items per list), show a note stating how many are displayed. Task rows link to Tasks; interviews and assessments link to their application.
- **Recent applications:** the most recently updated applications with status, last updated date, and next action when present.
- **Application status:** horizontal bars for the current count in each active stage (Saved through Offer) plus one `Closed` total for Hired, Rejected, Withdrawn, Expired, and Archived. Every row shows its name and value, including zero, and bars reuse `STATUS_DOT_CLASSES`. An info tooltip beside `Closed` lists the statuses it includes.
- **Interview conversion:** one sentence, "X of Y applications reached an interview". A percentage is added only when Y is at least 5; when Y is 0 a short message appears instead.
- **Applications over time:** one column per Monday-start week for the last eight weeks, counted by date applied. The current week follows the browser's timezone, which every dashboard request sends through the shared `dashboardQueryOptions`. Every column shows its value and week, and week labels wrap onto two lines on mobile. A short message replaces the chart when the range has no applications.
- **Charts:** built with HTML and CSS, without a chart library. Names and values are always visible, so meaning never depends on color or hover, and bars are hidden from assistive technology in favor of text.
- **Empty and error states:** an account with no applications gets a single guided onboarding `EmptyState` (standalone reminders stay visible). Each section without data shows its own helpful `EmptyState` or short message; Upcoming activities uses the `compact` variant. Loading and retryable error states remain explicit.

## 9. Applications

The applications area (`/app/applications`, `/app/applications/new`, `/app/applications/[applicationId]`, and `/app/applications/[applicationId]/edit`) uses `PageContainer` (`width="wide"` for the list and detail, `width="narrow"` for forms), `PageHeader`, `Card`, `Button`, `Input`, `Select`, `Textarea`, `Badge`/`StatusBadge`, `EmptyState`, and `ConfirmDialog`.

- **List and filters:** search, status, employment type, work arrangement, sort field, and sort direction share one filter panel that stays visible in both List and Kanban views. Active filters appear as removable shared `FilterChip` items with a shared `Clear filters` action. Results summarize the total on the server, and pagination reports the current page and total.
- **Saved and applied dates:** `date_saved` and `date_applied` are distinct values. The table shows only `Date applied`, with `Not applied` when no applied date exists; it never displays the saved date as the application date. Kanban cards and detail views use matching labels (`Saved`/`Applied`, `Date saved`/`Date applied`). The create/edit form labels the optional applied date as `Date applied` and notes the saved date when editing.
- **Table:** five columns only: Job (linked title with the company below), Status, Location, Date applied, and the edit action. Location uses the job location, then the company location, then a dash. The table lives in a focusable horizontal scroll region. Job title, company, and location wrap, and the edit action keeps an accessible label. Below 640px the table is replaced by stacked rows showing the same five pieces of information without sideways scrolling.
- **Kanban:** columns are grouped into Active pipeline and Closed and archived, each showing its status name, color dot, and count. Cards show title, company, location, status, next action, the relevant saved or applied date, and a keyboard-accessible status select in addition to drag-and-drop. Status changes announce success or error feedback and refresh application and dashboard queries.
- **Forms:** sections group Company, Role, Application details, and Compensation. Every field keeps its label, validation message, and `aria-invalid`/`aria-describedby` wiring. Primary and cancel actions are stacked on mobile and aligned to the right on larger screens.
- **Detail:** the header provides Back, Edit, and Delete actions, with deletion confirmed through `ConfirmDialog`. Details are grouped in a card alongside Status history; career record and document sections follow below. The detail page uses `PageContainer width="wide"` to match the list.

## 10. Career Management

The Tasks (`/app/tasks`) and Contacts (`/app/contacts`) pages use `PageContainer width="wide"`, `PageHeader`, shared filter fields and `FilterChip` chips, `ListRow` lists, `Dialog` forms built with shared `FormField`, and `ConfirmDialog` for deletion. The sort direction control sits beside `Sort by` as its own `Order` field. Contacts have a single search field without a surrounding panel.

- **Task rows:** the details line shows type, due date, priority as plain text, and a `View application` link when linked. Badges show the status, plus `Overdue` or `Due today` when they apply. The main action is `Complete` or `Reopen`; `Start`, `Set pending`, and `Cancel task` are in the menu. Descriptions are cut to one line and shown in full in Edit. The page has no summary counters; the Dashboard shows those.
- **Contact rows:** the details line shows role and company once, followed by email and phone links. The main action is `Show applications` / `Hide applications`, which also reveals profile links and notes.

Application detail embeds interview, assessment, task, contact, and activity sections (`src/features/career/components/application-career-sections.tsx`) that reuse the same badges, dialogs, and form fields. Deletion of career records always confirms through `ConfirmDialog`.

## 11. Document Library and Data Export

The Documents page (`/app/documents`) uses `PageContainer width="wide"`, `PageHeader`, shared `FilterField` filters, shared `Input`/`Select`/`Textarea`/`Button` controls, `ListRow` rows, `EmptyState`, `LoadingState`/`ErrorState`, and `ConfirmDialog` for deletion. Upload validation accepts PDF, DOCX, DOC, TXT, PNG, JPG, and JPEG files up to the API-provided size limit.

- **Document rows:** the details line shows category, size, upload date, and application count. The file name and description share one supporting line, and `Show details` in the menu reveals both in full. The main action is `Download`. Edit replaces the row with an inline form, keeps line breaks in the description, and returns focus to the menu button when it closes.
- **Upload dialog:** `Upload document` opens the shared `Dialog`. `FileDropZone` wraps a native file input, so dropping, clicking, tapping, Enter, and Space all work. It shows the selected file name and size with `Change file`. File problems appear under the drop zone as soon as a file is chosen. If an upload fails, the error appears in the dialog and all entered values stay. The dialog cannot be closed while uploading.

The Data export page (`/app/data-export`) uses `PageContainer width="narrow"`, `PageHeader`, a card wrapping a semantic `fieldset` of dataset checkboxes (two columns from `sm`, one on mobile, read row by row), and primary/outline export actions with pending and disabled states. Feedback uses `role="alert"` error banners and `role="status"` notices.

The application detail document section lets users associate an existing document or upload a new one through the same upload dialog, which links the file to that application, and confirms unlinking through `ConfirmDialog`.

Account settings (`/settings`) uses `PageContainer width="narrow"` and `PageHeader`, with profile and password cards sharing the `AuthField` input styling.

## 12. Icons

Use **Lucide React** for interface icons.

Guidelines:

- Use icons consistently.
- Prefer 16px to 20px in controls and navigation, up to 24px when larger emphasis is needed.
- Use consistent stroke weight.
- Avoid mixing icon libraries.
- Do not use emoji as substitutes for interface icons.
- Mark decorative icons `aria-hidden="true"`.

Icons should support recognition and usability, not add decoration.

## 13. Interaction and Feedback

Every interactive element should provide clear feedback.

### States to Support

- Default
- Hover
- Focus
- Active
- Disabled
- Loading
- Success
- Error
- Empty

### Guidelines

- Use subtle color transitions; avoid distracting movement.
- Provide confirmation for destructive actions.
- Show clear feedback after successful operations.
- Disable saving, status changes, and other write actions until the session has loaded (`disabled={!csrfToken}`). Show "Your session has expired" only when the server rejects a signed-in request.
- Make empty states helpful by suggesting the next action.
- Use `role="status"` for loading/success updates and `role="alert"` for errors where appropriate.

## 14. Responsive Design

Worksi should be designed desktop-first while remaining fully usable on smaller screens.

### Desktop

- Sidebar navigation.
- Spacious content area.
- Full application tables and Kanban boards.

### Tablet

- Compact top bar with drawer navigation below `lg`, keeping full content width available.
- Content spacing adjusts at `sm`/`lg`; responsive tables and boards remain scrollable within their containers.

### Mobile

- Drawer navigation triggered from the top bar.
- Single-column layouts where appropriate.
- Touch-friendly controls (40px primary actions and navigation items; 32px compact controls only where appropriate).
- Simplified tables or alternative layouts.
- Forms that fit smaller screens without horizontal page overflow.

## 15. Accessibility

- Maintain sufficient color contrast.
- Use semantic HTML elements and landmarks (`header`, `nav`, `main`).
- Provide accessible labels for inputs and icon-only controls.
- Support keyboard navigation, including Escape for dialogs and drawers.
- Make focus states visible with a primary focus ring.
- Trap focus inside modal surfaces and restore focus on close.
- Do not rely exclusively on color to communicate information.
- Respect `prefers-reduced-motion`.
- Provide a skip link to the main content area.

## 16. Design Implementation Rules

- Define reusable design tokens for colors, typography, spacing, and radii.
- Use shared UI components instead of duplicating styles.
- Follow the established design system when adding new features.
- Avoid one-off styling unless there is a clear reason.
- Keep components visually consistent across the application.
- Prioritize usability over visual complexity.
- Do not introduce unnecessary dependencies.
- Do not introduce dark mode until the light-mode experience is complete and consistent.

## 17. Design Goal

Worksi should feel like a focused workspace where users can manage their career opportunities without unnecessary distractions.

The interface should be simple enough for a first-time job seeker and organized enough for someone managing many applications at once.

**The goal is not to make job searching look complicated. It is to make the process easier to manage.**
