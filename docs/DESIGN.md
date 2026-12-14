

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

- Clean white interface.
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

Use **DM Sans** as the only font family throughout Worksi.

DM Sans provides a clean, approachable, and modern appearance while remaining highly readable for a productivity-focused application.

**Font weights:**
- 400: Regular, for body text.
- 500: Medium, for buttons, labels, and emphasized text.
- 600: Semibold, for headings and important information.
- 700: Bold, for strong emphasis when necessary.

Avoid introducing additional font families unless there is a clear product requirement.

### Typography Scale

| Element | Size | Weight |
|---|---:|---:|
| Page title | 24px | 600 |
| Section heading | 18px | 600 |
| Card heading | 16px | 600 |
| Body text | 14px | 400 |
| Secondary text | 13px | 400 |
| Metadata | 12px | 400 |
| Button text | 14px | 500 |
| Input text | 14px | 400 |

Use consistent line heights and avoid unnecessarily large headings.

## 4. Color Palette

Worksi uses a neutral white foundation with indigo as its primary accent color.

### Primary Colors

| Token | Hex | Usage |
|---|---|---|
| Primary | `#4F46E5` | Primary buttons, links, active states |
| Primary Hover | `#4338CA` | Hover states |
| Primary Light | `#EEF2FF` | Subtle highlighted backgrounds |
| Primary Foreground | `#FFFFFF` | Text on primary backgrounds |

### Neutral Colors

| Token | Hex | Usage |
|---|---|---|
| Background | `#FFFFFF` | Main application background |
| Surface | `#FFFFFF` | Cards, dialogs, panels |
| Subtle Background | `#F8FAFC` | Secondary surfaces |
| Muted Background | `#F1F5F9` | Hover states and subtle emphasis |
| Border | `#E2E8F0` | Default borders |
| Strong Border | `#CBD5E1` | More prominent borders |
| Primary Text | `#0F172A` | Headings and main content |
| Secondary Text | `#475569` | Supporting information |
| Muted Text | `#94A3B8` | Metadata and placeholders |

### Semantic Colors

| Meaning | Color | Soft Background |
|---|---|---|
| Success | `#16A34A` | `#F0FDF4` |
| Warning | `#D97706` | `#FFFBEB` |
| Error | `#DC2626` | `#FEF2F2` |
| Information | `#2563EB` | `#EFF6FF` |

Use semantic colors sparingly and consistently. Do not rely on color alone to communicate status.

### Application Status Colors

Application stages should have subtle, distinguishable colors.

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

Use light backgrounds with readable foreground text for status badges.

## 5. Spacing and Layout

Use a consistent 4px-based spacing scale.

| Token | Value |
|---|---:|
| 1 | 4px |
| 2 | 8px |
| 3 | 12px |
| 4 | 16px |
| 5 | 20px |
| 6 | 24px |
| 8 | 32px |
| 10 | 40px |
| 12 | 48px |

### Layout Guidelines

- Use consistent page padding.
- Keep content widths comfortable and readable.
- Use whitespace to create separation instead of unnecessary dividers.
- Keep dashboard layouts easy to scan.
- Avoid overcrowding tables and application cards.
- Ensure layouts adapt naturally to smaller screens.

## 6. Components

### Buttons

Provide consistent primary, secondary, outline, and destructive button styles.

- Primary: Indigo background with white text.
- Secondary: Neutral background with dark text.
- Outline: White background with a subtle border.
- Destructive: Red styling for potentially harmful actions.
- Disabled: Reduced contrast with no interactive behavior.

Buttons should have clear labels and consistent sizing.

### Inputs

- White background.
- Subtle neutral border.
- Consistent border radius.
- Clear placeholder text.
- Visible focus state using the primary color.
- Clear validation and error messages.

### Cards

- White background.
- Subtle border.
- Rounded corners.
- Minimal or no shadow.
- Consistent internal padding.

Cards should group related information, not serve as decoration.

### Badges

Use badges for application statuses, categories, and small contextual labels.

- Keep them compact.
- Use subtle backgrounds.
- Maintain readable contrast.
- Avoid excessive colors.

### Tables

Tables should prioritize readability and efficient scanning.

- Clear column headings.
- Consistent row heights.
- Subtle row separators.
- Visible hover states.
- Responsive behavior for smaller screens.
- Avoid unnecessary visual decoration.

### Kanban Boards

- Clearly distinguish application stages.
- Keep cards compact but informative.
- Make status changes intuitive.
- Ensure horizontal scrolling works on smaller screens.

### Dialogs and Modals

- Use clear titles and descriptions.
- Keep forms focused.
- Provide obvious cancel and confirmation actions.
- Avoid unnecessary steps.

## 7. Icons

Use **Lucide React** for interface icons.

Guidelines:

- Use icons consistently.
- Prefer 16px to 24px sizes.
- Use consistent stroke weight.
- Avoid mixing icon libraries.
- Do not use emoji as substitutes for interface icons.

Icons should support recognition and usability, not add decoration.

## 8. Interaction and Feedback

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

- Use subtle transitions.
- Keep animations short and purposeful.
- Avoid distracting movement.
- Provide confirmation for destructive actions.
- Show clear feedback after successful operations.
- Make empty states helpful by suggesting the next action.

## 9. Responsive Design

Worksi should be designed desktop-first while remaining fully usable on smaller screens.

### Desktop
- Sidebar navigation.
- Spacious dashboard.
- Full application tables and Kanban boards.

### Tablet
- More compact navigation.
- Adjusted content spacing.
- Responsive tables and boards.

### Mobile
- Compact navigation.
- Single-column layouts where appropriate.
- Touch-friendly controls.
- Simplified tables or alternative layouts.
- Forms that fit smaller screens.

## 10. Accessibility

- Maintain sufficient color contrast.
- Use semantic HTML elements.
- Provide accessible labels for inputs.
- Support keyboard navigation.
- Make focus states visible.
- Do not rely exclusively on color to communicate information.
- Respect reduced-motion preferences.

## 11. Design Implementation Rules

- Define reusable design tokens for colors, typography, spacing, and radii.
- Use shared UI components instead of duplicating styles.
- Follow the established design system when adding new features.
- Avoid one-off styling unless there is a clear reason.
- Keep components visually consistent across the application.
- Prioritize usability over visual complexity.
- Do not introduce dark mode until the light-mode experience is complete and consistent.

## 12. Design Goal

Worksi should feel like a focused workspace where users can manage their career opportunities without unnecessary distractions.

The interface should be simple enough for a first-time job seeker and organized enough for someone managing many applications at once.

**The goal is not to make job searching look complicated. It is to make the process easier to manage.**