import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { ApplicationCareerSections } from "./application-career-sections";

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

function jsonResponse(body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/applications/application-1",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

function renderSections() {
  return render(
    <AuthProvider>
      <ApplicationCareerSections applicationId="application-1" />
    </AuthProvider>,
  );
}

describe("application career sections", () => {
  it("schedules an interview with the default scheduled status", async () => {
    let submitted: Record<string, unknown> | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          return jsonResponse(user, { "X-CSRF-Token": "csrf-interview" });
        }
        if (url.endsWith("/applications/application-1/interviews") && init?.method === "POST") {
          submitted = JSON.parse(String(init.body)) as Record<string, unknown>;
          return jsonResponse({ id: "interview-1", ...submitted });
        }
        if (url.endsWith("/applications/application-1/interviews")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.endsWith("/applications/application-1/assessments")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.includes("/tasks?application_id=application-1")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.endsWith("/applications/application-1/contacts")) return jsonResponse([]);
        if (url.endsWith("/contacts?page=1&page_size=100")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 100 });
        }
        if (url.endsWith("/applications/application-1/activities")) {
          return jsonResponse({ events: [], page: 1, page_size: 50, total: 0 });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );
    renderSections();

    expect(await screen.findByText("No interviews scheduled yet.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Add interview" }));
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Technical interview" },
    });
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2027-01-15T10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Schedule interview" }));

    await waitFor(() => {
      expect(submitted).toMatchObject({
        title: "Technical interview",
        status: "scheduled",
        duration_minutes: 30,
      });
    });
  });

  it("renders the activity timeline, deduplicates entries, and links to records", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          return jsonResponse(user, { "X-CSRF-Token": "csrf-activity" });
        }
        if (url.endsWith("/applications/application-1/interviews")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.endsWith("/applications/application-1/assessments")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.includes("/tasks?application_id=application-1")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        if (url.endsWith("/applications/application-1/contacts")) {
          return jsonResponse([]);
        }
        if (url.endsWith("/contacts?page=1&page_size=100")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 100 });
        }
        if (url.endsWith("/applications/application-1/activities")) {
          return jsonResponse({
            events: [
              {
                id: "activity-1",
                application_id: "application-1",
                type: "assessment",
                title: "Assessment submitted: Take-home",
                description: "Status changed from in progress to submitted.",
                related_entity_type: "assessment",
                related_entity_id: "assessment-1",
                event_at: "2026-12-16T15:00:00Z",
                created_at: "2026-12-16T15:00:00Z",
              },
              {
                id: "activity-duplicate",
                application_id: "application-1",
                type: "assessment",
                title: "Assessment submitted: Take-home",
                description: "Status changed from in progress to submitted.",
                related_entity_type: "assessment",
                related_entity_id: "assessment-1",
                event_at: "2026-12-16T15:00:00Z",
                created_at: "2026-12-16T15:00:00Z",
              },
              {
                id: "activity-2",
                application_id: "application-1",
                type: "status",
                title: "Status changed to interview",
                description: "Changed from applied to interview",
                related_entity_type: "status_history",
                related_entity_id: "history-1",
                event_at: "2026-12-15T15:00:00Z",
                created_at: "2026-12-15T15:00:00Z",
              },
            ],
            page: 1,
            page_size: 50,
            total: 3,
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderSections();

    expect(await screen.findByText("Assessment submitted: Take-home")).toBeVisible();
    expect(screen.getByText("Status changed to interview")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "View assessment" }),
    ).toHaveAttribute("href", "#assessment-assessment-1");
    expect(
      screen.getByRole("link", { name: "View history" }),
    ).toHaveAttribute("href", "#status-history-heading");
    expect(screen.getByText("No interviews scheduled yet.")).toBeVisible();
    expect(screen.getByText("No assessments recorded yet.")).toBeVisible();
    expect(screen.getByText("No contacts associated yet.")).toBeVisible();
  });

  it("distinguishes assessment deadlines and completes or reopens application tasks", async () => {
    const baseAssessment = {
      application_id: "application-1",
      description: null,
      instructions_url: null,
      timezone: null,
      submission_url: null,
      result: null,
      notes: null,
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-15T00:00:00Z",
    };
    const assessments = [
      {
        ...baseAssessment,
        id: "assessment-overdue",
        title: "Take-home exercise",
        type: "take_home",
        due_at: "2020-01-01T12:00:00Z",
        status: "in_progress",
      },
      {
        ...baseAssessment,
        id: "assessment-completed",
        title: "Coding challenge",
        type: "coding_challenge",
        due_at: "2020-01-01T12:00:00Z",
        status: "completed",
      },
      {
        ...baseAssessment,
        id: "assessment-upcoming",
        title: "Product sense",
        type: "case_study",
        due_at: "2099-01-01T12:00:00Z",
        status: "not_started",
      },
    ];
    const baseTask = {
      application_id: "application-1",
      description: null,
      timezone: "UTC",
      completed_at: null,
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-15T00:00:00Z",
    };
    const tasks = [
      {
        ...baseTask,
        id: "task-overdue",
        title: "Call recruiter",
        type: "follow_up_call",
        priority: "medium",
        due_at: "2020-01-01T12:00:00Z",
        status: "pending",
        overdue: true,
        due_today: false,
      },
      {
        ...baseTask,
        id: "task-today",
        title: "Send thank-you note",
        type: "follow_up_email",
        priority: "medium",
        due_at: "2026-12-17T12:00:00Z",
        status: "pending",
        overdue: false,
        due_today: true,
      },
      {
        ...baseTask,
        id: "task-upcoming",
        title: "Prepare questions",
        type: "prepare_interview",
        priority: "high",
        due_at: "2099-01-01T12:00:00Z",
        status: "pending",
        overdue: false,
        due_today: false,
      },
      {
        ...baseTask,
        id: "task-done",
        title: "Update portfolio",
        type: "other",
        priority: "low",
        due_at: null,
        status: "completed",
        overdue: false,
        due_today: false,
      },
    ];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, { "X-CSRF-Token": "csrf-tasks" });
      }
      if (url.endsWith("/applications/application-1/interviews")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
      }
      if (url.endsWith("/applications/application-1/assessments")) {
        return jsonResponse({ items: assessments, total: 3, page: 1, page_size: 20 });
      }
      if (url.includes("/tasks?application_id=application-1")) {
        return jsonResponse({ items: tasks, total: 4, page: 1, page_size: 100 });
      }
      if (url.endsWith("/applications/application-1/contacts")) {
        return jsonResponse([]);
      }
      if (url.endsWith("/contacts?page=1&page_size=100")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 100 });
      }
      if (url.endsWith("/applications/application-1/activities")) {
        return jsonResponse({ events: [], page: 1, page_size: 50, total: 0 });
      }
      if (
        (url.endsWith("/tasks/task-overdue") ||
          url.endsWith("/tasks/task-done")) &&
        init?.method === "PATCH"
      ) {
        return jsonResponse({ id: "updated-task", status: "pending" });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderSections();

    const assessmentsRegion = await screen.findByRole("region", {
      name: "Assessments",
    });
    expect(await within(assessmentsRegion).findByText("Take-home exercise")).toBeVisible();
    expect(within(assessmentsRegion).getByText("Overdue")).toBeVisible();
    expect(within(assessmentsRegion).getByText("Upcoming")).toBeVisible();
    expect(within(assessmentsRegion).getByText("Completed")).toBeVisible();
    expect(within(assessmentsRegion).getByText("In progress")).toBeVisible();

    const tasksRegion = screen.getByRole("region", { name: "Tasks" });
    expect(within(tasksRegion).getByText("Overdue")).toBeVisible();
    expect(within(tasksRegion).getByText("Due today")).toBeVisible();
    expect(within(tasksRegion).getByText("Upcoming")).toBeVisible();
    expect(within(tasksRegion).getByText("Completed")).toBeVisible();
    expect(within(tasksRegion).getAllByText("Application task")).toHaveLength(4);

    const overdueRow = within(tasksRegion).getByText("Call recruiter").closest("li");
    expect(overdueRow).not.toBeNull();
    fireEvent.click(
      within(overdueRow as HTMLElement).getByRole("button", { name: "Complete" }),
    );
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/tasks/task-overdue") &&
            init?.method === "PATCH" &&
            JSON.parse(String(init.body)).status === "completed",
        ),
      ).toBe(true);
    });

    const completedRow = within(tasksRegion).getByText("Update portfolio").closest("li");
    expect(completedRow).not.toBeNull();
    fireEvent.click(
      within(completedRow as HTMLElement).getByRole("button", { name: "Reopen" }),
    );
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/tasks/task-done") &&
            init?.method === "PATCH" &&
            JSON.parse(String(init.body)).status === "pending",
        ),
      ).toBe(true);
    });
  });

  it("associates an existing contact with the application", async () => {
    const contact = {
      id: "contact-1",
      full_name: "Jordan Hiring",
      role: "Recruiter",
      company_id: null,
      company_name: "Acme",
      email: "jordan@acme.example",
      phone: null,
      linkedin_url: null,
      profile_url: null,
      notes: null,
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-15T00:00:00Z",
    };
    let associated = false;
    let submitted: Record<string, unknown> | null = null;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, { "X-CSRF-Token": "csrf-contact" });
      }
      if (url.endsWith("/applications/application-1/interviews")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
      }
      if (url.endsWith("/applications/application-1/assessments")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
      }
      if (url.includes("/tasks?application_id=application-1")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
      }
      if (
        url.endsWith("/applications/application-1/contacts") &&
        init?.method === "POST"
      ) {
        submitted = JSON.parse(String(init.body)) as Record<string, unknown>;
        associated = true;
        return jsonResponse({ contact, associated_at: "2026-12-17T00:00:00Z" });
      }
      if (url.endsWith("/applications/application-1/contacts")) {
        return jsonResponse(
          associated
            ? [{ contact, associated_at: "2026-12-17T00:00:00Z" }]
            : [],
        );
      }
      if (url.endsWith("/contacts?page=1&page_size=100")) {
        return jsonResponse({ items: [contact], total: 1, page: 1, page_size: 100 });
      }
      if (url.endsWith("/applications/application-1/activities")) {
        return jsonResponse({ events: [], page: 1, page_size: 50, total: 0 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderSections();

    expect(await screen.findByText("No contacts associated yet.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Add contact" }));
    expect(
      await screen.findByRole("option", { name: "Jordan Hiring · Acme" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Existing contact"), {
      target: { value: "contact-1" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Associate existing contact" }),
    );

    await waitFor(() => {
      expect(submitted).toEqual({ contact_id: "contact-1" });
    });
    expect(await screen.findByText("Jordan Hiring")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /jordan@acme\.example/ }),
    ).toHaveAttribute("href", "mailto:jordan@acme.example");
  });

  it("keeps every save action disabled until the session is ready", async () => {
    let finishSession = () => {};
    const session = new Promise<void>((resolve) => {
      finishSession = resolve;
    });
    const page = { total: 0, page: 1, page_size: 20 };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          await session;
          return jsonResponse(user, { "X-CSRF-Token": "csrf-slow" });
        }
        if (url.endsWith("/activities")) {
          return jsonResponse({ ...page, events: [] });
        }
        if (url.endsWith("/application-1/contacts")) return jsonResponse([]);
        if (url.includes("/tasks?")) {
          return jsonResponse({
            ...page,
            items: [
              {
                id: "task-1",
                application_id: "application-1",
                title: "Send portfolio",
                description: null,
                type: "other",
                priority: "medium",
                due_at: null,
                timezone: null,
                status: "pending",
                completed_at: null,
                created_at: "2026-12-16T00:00:00Z",
                updated_at: "2026-12-16T00:00:00Z",
                overdue: false,
                due_today: false,
              },
            ],
            total: 1,
          });
        }
        if (url.includes("/contacts?")) {
          return jsonResponse({
            ...page,
            items: [{ id: "contact-1", full_name: "Jamie", company_name: null }],
            total: 1,
          });
        }
        return jsonResponse({ ...page, items: [] });
      }),
    );
    renderSections();

    const complete = await screen.findByRole("button", { name: "Complete" });
    expect(complete).toBeDisabled();
    for (const [open, save] of [
      ["Add interview", "Schedule interview"],
      ["Add assessment", "Add assessment"],
      ["Add task", "Save"],
    ]) {
      fireEvent.click(screen.getByRole("button", { name: open }));
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByRole("button", { name: save })).toBeDisabled();
      fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    }

    fireEvent.click(screen.getByRole("button", { name: "Add contact" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByRole("option", { name: "Jamie" });
    fireEvent.change(within(dialog).getByLabelText("Existing contact"), {
      target: { value: "contact-1" },
    });
    const contactActions = [
      within(dialog).getByRole("button", { name: "Associate existing contact" }),
      within(dialog).getByRole("button", { name: "Create and associate" }),
    ];
    for (const action of contactActions) expect(action).toBeDisabled();

    finishSession();
    await waitFor(() => expect(complete).toBeEnabled());
    for (const action of contactActions) expect(action).toBeEnabled();
  });
});
