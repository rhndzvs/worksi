import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { ContactsPage, TasksPage } from "./career-pages";

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function renderTasks() {
  return render(
    <AuthProvider>
      <TasksPage />
    </AuthProvider>,
  );
}

function renderContacts() {
  return render(
    <AuthProvider>
      <ContactsPage />
    </AuthProvider>,
  );
}

function openActions(name: string) {
  fireEvent.click(
    screen.getByRole("button", { name: `More actions for ${name}` }),
  );
}

const overdueTask = {
  id: "task-2",
  application_id: null,
  title: "Call recruiter",
  description: null,
  type: "follow_up_call",
  priority: "medium",
  due_at: "2020-01-01T12:00:00Z",
  timezone: "UTC",
  status: "pending",
  completed_at: null,
  created_at: "2026-12-16T00:00:00Z",
  updated_at: "2026-12-16T00:00:00Z",
  overdue: true,
  due_today: false,
};

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/tasks",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

describe("career task management", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("creates an undated follow-up and sends it to the API", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.includes("/dashboard?timezone=")) {
        return jsonResponse({ overdue_task_count: 0, tasks_due_today_count: 0 });
      }
      if (url.includes("/tasks?")) {
        return jsonResponse({ items: [], total: 0, page: 1, page_size: 100 });
      }
      if (url.endsWith("/tasks") && init?.method === "POST") {
        return jsonResponse({
          id: "task-1",
          application_id: null,
          title: "Send a follow-up",
          description: null,
          type: "follow_up_email",
          priority: "high",
          due_at: null,
          timezone: null,
          status: "pending",
          completed_at: null,
          created_at: "2026-12-16T00:00:00Z",
          updated_at: "2026-12-16T00:00:00Z",
          overdue: false,
          due_today: false,
        }, 201);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderTasks();

    expect(await screen.findByText("No tasks yet")).toBeVisible();
    fireEvent.click(await screen.findByRole("button", { name: "Add task" }));
    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Send a follow-up" },
    });
    fireEvent.change(screen.getByLabelText("Task type"), {
      target: { value: "follow_up_email" },
    });
    fireEvent.change(screen.getByLabelText("Task priority"), {
      target: { value: "high" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() => {
      const request = fetchMock.mock.calls.find(
        ([url, init]) => String(url).endsWith("/tasks") && init?.method === "POST",
      );
      expect(request).toBeDefined();
      expect(JSON.parse(String(request?.[1]?.body))).toMatchObject({
        title: "Send a follow-up",
        type: "follow_up_email",
        priority: "high",
        due_at: null,
        timezone: null,
      });
    });
  });

  it("highlights overdue tasks and lets a user complete them", async () => {
    let taskStatus = "pending";
    const task = {
      ...overdueTask,
      status: taskStatus,
      overdue: taskStatus !== "completed",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.includes("/dashboard?timezone=")) {
        return jsonResponse({ overdue_task_count: 1, tasks_due_today_count: 0 });
      }
      if (url.includes("/tasks?")) {
        return jsonResponse({
          items: [{ ...task, status: taskStatus, overdue: taskStatus !== "completed" }],
          total: 1,
          page: 1,
          page_size: 100,
        });
      }
      if (url.endsWith("/tasks/task-2") && init?.method === "PATCH") {
        taskStatus = JSON.parse(String(init.body)).status;
        return jsonResponse({ ...task, status: taskStatus, overdue: false });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderTasks();

    expect(await screen.findByText("Overdue")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Complete" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/tasks/task-2") &&
            init?.method === "PATCH" &&
            JSON.parse(String(init.body)).status === "completed",
        ),
      ).toBe(true);
    });
  });

  it("shows task context and reopens a completed task", async () => {
    const linkedTask = {
      id: "task-linked",
      application_id: "application-1",
      title: "Send portfolio",
      description: "Include the latest case studies.",
      type: "follow_up_email",
      priority: "high",
      due_at: "2020-01-01T12:00:00Z",
      timezone: "UTC",
      status: "pending",
      completed_at: null,
      created_at: "2026-12-16T00:00:00Z",
      updated_at: "2026-12-16T00:00:00Z",
      overdue: true,
      due_today: false,
    };
    const completedTask = {
      id: "task-general",
      application_id: null,
      title: "Update resume",
      description: null,
      type: "other",
      priority: "low",
      due_at: null,
      timezone: null,
      status: "completed",
      completed_at: "2026-12-16T00:00:00Z",
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-16T00:00:00Z",
      overdue: false,
      due_today: false,
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.includes("/dashboard?timezone=")) {
        return jsonResponse({
          overdue_task_count: 1,
          tasks_due_today_count: 0,
          upcoming_task_count: 0,
        });
      }
      if (url.includes("/tasks?")) {
        return jsonResponse({
          items: [linkedTask, completedTask],
          total: 2,
          page: 1,
          page_size: 20,
        });
      }
      if (url.endsWith("/tasks/task-general") && init?.method === "PATCH") {
        return jsonResponse({
          ...completedTask,
          status: JSON.parse(String(init.body)).status,
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderTasks();

    const list = await screen.findByRole("region", { name: "Tasks" });
    expect(await within(list).findByText("Send portfolio")).toBeVisible();
    expect(within(list).queryByText("Application task")).not.toBeInTheDocument();
    expect(within(list).queryByText("General task")).not.toBeInTheDocument();
    expect(screen.queryByText("Overdue tasks")).not.toBeInTheDocument();
    expect(within(list).getByText("Follow-up email", { exact: false })).toBeVisible();
    expect(within(list).getByText("Include the latest case studies.")).toHaveClass(
      "truncate",
    );
    expect(within(list).getByText("Overdue")).toBeVisible();
    expect(within(list).getByText("High priority")).toBeVisible();
    expect(within(list).getByText("Low priority")).toBeVisible();
    expect(within(list).getByText("Completed")).toBeVisible();
    expect(
      within(list).getByRole("link", { name: "View application" }),
    ).toHaveAttribute("href", "/app/applications/application-1");

    fireEvent.click(within(list).getByRole("button", { name: "Reopen" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/tasks/task-general") &&
            init?.method === "PATCH" &&
            JSON.parse(String(init.body)).status === "pending",
        ),
      ).toBe(true);
    });
  });

  it("filters tasks and shows a filtered empty state", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.includes("/dashboard?timezone=")) {
        return jsonResponse({
          overdue_task_count: 1,
          tasks_due_today_count: 0,
          upcoming_task_count: 0,
        });
      }
      if (url.includes("/tasks?")) {
        if (url.includes("status=completed")) {
          return jsonResponse({ items: [], total: 0, page: 1, page_size: 20 });
        }
        return jsonResponse({
          items: [overdueTask],
          total: 1,
          page: 1,
          page_size: 20,
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderTasks();

    expect(await screen.findByText("Call recruiter")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Filter tasks by status"), {
      target: { value: "completed" },
    });

    expect(
      await screen.findByText("No tasks match these filters."),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Clear task status filter" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Clear all filters" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(await screen.findByText("Call recruiter")).toBeVisible();
  });

  it("keeps every status action available from the row menu", async () => {
    let status = "pending";
    const sent: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
        }
        if (url.endsWith("/tasks/task-2") && init?.method === "PATCH") {
          status = JSON.parse(String(init.body)).status;
          sent.push(status);
        } else if (!url.includes("/tasks?")) {
          throw new Error(`Unexpected request: ${url}`);
        }
        const task = { ...overdueTask, status };
        return init?.method === "PATCH"
          ? jsonResponse(task)
          : jsonResponse({ items: [task], total: 1, page: 1, page_size: 20 });
      }),
    );
    renderTasks();

    await screen.findByText("Call recruiter");
    for (const [action, badge] of [
      ["Start", "In progress"],
      ["Set pending", "Pending"],
      ["Cancel task", "Cancelled"],
    ]) {
      openActions("Call recruiter");
      fireEvent.click(screen.getByRole("menuitem", { name: action }));
      const list = screen.getByRole("region", { name: "Tasks" });
      expect(await within(list).findByText(badge)).toBeVisible();
    }
    expect(sent).toEqual(["in_progress", "pending", "cancelled"]);

    expect(screen.getByRole("button", { name: "Reopen" })).toBeVisible();
    openActions("Call recruiter");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Edit", "Delete"]);
  });

  it("asks for confirmation before deleting a task", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.includes("/dashboard?timezone=")) {
        return jsonResponse({
          overdue_task_count: 1,
          tasks_due_today_count: 0,
          upcoming_task_count: 0,
        });
      }
      if (url.includes("/tasks?")) {
        return jsonResponse({
          items: [overdueTask],
          total: 1,
          page: 1,
          page_size: 20,
        });
      }
      if (url.endsWith("/tasks/task-2") && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderTasks();

    const list = await screen.findByRole("region", { name: "Tasks" });
    await within(list).findByText("Call recruiter");
    openActions("Call recruiter");
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));

    expect(await screen.findByText("Delete this task?")).toBeVisible();
    expect(screen.getByText(/will be permanently removed/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Delete task" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/tasks/task-2") && init?.method === "DELETE",
        ),
      ).toBe(true);
    });
  });
});

describe("career contact management", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("searches contacts, shows application associations, and confirms deletion", async () => {
    const contact = {
      id: "contact-1",
      full_name: "Jamie Recruiter",
      role: "Recruiter",
      company_id: null,
      company_name: "Acme",
      email: "jamie@acme.example",
      phone: null,
      linkedin_url: null,
      profile_url: null,
      notes: null,
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-15T00:00:00Z",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.endsWith("/contacts/contact-1/applications")) {
        return jsonResponse({
          items: [
            {
              id: "application-1",
              job_title: "Backend Engineer",
              company: { name: "Acme" },
            },
          ],
          total: 1,
          page: 1,
          page_size: 20,
        });
      }
      if (url.includes("/contacts?")) {
        return jsonResponse({
          items: [contact],
          total: 1,
          page: 1,
          page_size: 20,
        });
      }
      if (url.endsWith("/contacts/contact-1") && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderContacts();

    expect(await screen.findByText("Jamie Recruiter")).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search contacts" }), {
      target: { value: "Acme" },
    });
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes(`/contacts?page=1&page_size=20&search=Acme`),
        ),
      ).toBe(true);
    });

    expect(await screen.findByText("Jamie Recruiter")).toBeVisible();
    const expandButton = screen.getByRole("button", {
      name: "Show applications",
    });
    expect(expandButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expandButton);
    expect(
      screen.getByRole("button", { name: "Hide applications" }),
    ).toHaveAttribute("aria-expanded", "true");

    expect(await screen.findByText("Backend Engineer · Acme")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Backend Engineer · Acme" }),
    ).toHaveAttribute("href", "/app/applications/application-1");

    expect(screen.getByText("Recruiter · Acme")).toBeVisible();
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "jamie@acme.example" }),
    ).toHaveAttribute("href", "mailto:jamie@acme.example");

    openActions("Jamie Recruiter");
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(await screen.findByText("Delete this contact?")).toBeVisible();
    expect(screen.getByText(/will be removed from your contacts/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Delete contact" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/contacts/contact-1") &&
            init?.method === "DELETE",
        ),
      ).toBe(true);
    });
  });
});

describe("saving before the session has loaded", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function stubSlowSession(path: string, items: unknown[], saveStatus = 201) {
    let finishSession = () => {};
    const session = new Promise<void>((resolve) => {
      finishSession = resolve;
    });
    const saved: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          await session;
          return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
        }
        if (init?.method === "POST") {
          saved.push(JSON.parse(String(init.body)));
          return saveStatus === 401
            ? jsonResponse({ detail: "Authentication required" }, 401)
            : jsonResponse({ id: "new" }, saveStatus);
        }
        if (url.includes(`${path}?`)) {
          return jsonResponse({ items, total: items.length, page: 1, page_size: 20 });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );
    return { finishSession: () => finishSession(), saved };
  }

  it("keeps task actions disabled until the session is ready", async () => {
    const { finishSession, saved } = stubSlowSession("/tasks", [overdueTask]);
    renderTasks();

    await screen.findByText("Call recruiter");
    expect(screen.getByRole("button", { name: "Complete" })).toBeDisabled();
    openActions("Call recruiter");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "Start" })).toBeDisabled();
    expect(screen.getByRole("menuitem", { name: "Cancel task" })).toBeDisabled();
    fireEvent.keyDown(document, { key: "Escape" });

    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Early task" },
    });
    const save = screen.getByRole("button", { name: "Create task" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(saved).toEqual([]);
    expect(screen.queryByText(/session has expired/)).not.toBeInTheDocument();

    finishSession();
    await waitFor(() => expect(save).toBeEnabled());
    expect(screen.getByLabelText("Task title")).toHaveValue("Early task");
    fireEvent.click(save);
    await waitFor(() => expect(saved).toMatchObject([{ title: "Early task" }]));
  });

  it("keeps contact saving disabled until the session is ready", async () => {
    const { finishSession, saved } = stubSlowSession("/contacts", []);
    renderContacts();

    await screen.findByText("No contacts yet");
    fireEvent.click(screen.getByRole("button", { name: "Add contact" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Full name"), {
      target: { value: "Early Contact" },
    });
    const save = within(dialog).getByRole("button", { name: "Add contact" });
    expect(save).toBeDisabled();

    finishSession();
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(saved).toMatchObject([{ full_name: "Early Contact" }]),
    );
  });

  it("still reports a session that really expired", async () => {
    const { finishSession } = stubSlowSession("/tasks", [], 401);
    finishSession();
    renderTasks();

    await screen.findByText("No tasks yet");
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Late task" },
    });
    const save = screen.getByRole("button", { name: "Create task" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(
      await screen.findByText("Your session has expired. Please sign in again."),
    ).toBeInTheDocument();
  });
});
