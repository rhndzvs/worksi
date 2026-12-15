import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { TasksPage } from "./career-pages";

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
      if (url.endsWith("/dashboard")) {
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

    expect(await screen.findByText("No tasks match these filters.")).toBeVisible();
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
      id: "task-2",
      application_id: null,
      title: "Call recruiter",
      description: null,
      type: "follow_up_call",
      priority: "medium",
      due_at: "2020-01-01T12:00:00Z",
      timezone: "UTC",
      status: taskStatus,
      completed_at: null,
      created_at: "2026-12-16T00:00:00Z",
      updated_at: "2026-12-16T00:00:00Z",
      overdue: taskStatus !== "completed",
      due_today: false,
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-career" });
      }
      if (url.endsWith("/dashboard")) {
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
});
