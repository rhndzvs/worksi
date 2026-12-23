import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/features/auth/components/auth-provider";
import type { DashboardResponse } from "@/features/dashboard/types";
import { buildDashboardNotifications } from "@/features/dashboard/lib/notifications";
import { NotificationsMenu } from "./notifications-menu";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/app",
  useRouter: () => navigation,
}));

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const baseDashboard: DashboardResponse = {
  statistics: {
    total_applications: 1,
    active_applications: 1,
    interviews: 0,
    offers: 0,
    hired: 0,
  },
  status_counts: {
    saved: 0,
    applied: 1,
    screening: 0,
    interview: 0,
    assessment: 0,
    offer: 0,
    hired: 0,
    rejected: 0,
    withdrawn: 0,
    expired: 0,
    archived: 0,
  },
  recent_applications: [],
  next_actions: [],
  weekly_applications: [],
  interview_conversion: { submitted: 0, reached_interview: 0 },
  overdue_task_count: 2,
  tasks_due_today_count: 1,
  upcoming_task_count: 1,
  overdue_tasks: [
    {
      id: "task-overdue",
      application_id: null,
      title: "Follow up with recruiter",
      description: null,
      type: "follow_up_email",
      priority: "high",
      due_at: "2026-12-14T09:00:00Z",
      timezone: "UTC",
      status: "pending",
      completed_at: null,
      created_at: "2026-12-12T09:00:00Z",
      updated_at: "2026-12-12T09:00:00Z",
      overdue: true,
      due_today: false,
    },
  ],
  tasks_due_today: [
    {
      id: "task-today",
      application_id: null,
      title: "Complete coding sample",
      description: null,
      type: "prepare_assessment",
      priority: "medium",
      due_at: "2026-12-16T18:00:00Z",
      timezone: "UTC",
      status: "in_progress",
      completed_at: null,
      created_at: "2026-12-13T09:00:00Z",
      updated_at: "2026-12-15T09:00:00Z",
      overdue: false,
      due_today: true,
    },
  ],
  upcoming_tasks: [
    {
      id: "task-upcoming",
      application_id: null,
      title: "Send a thank-you note",
      description: null,
      type: "follow_up_email",
      priority: "low",
      due_at: "2026-12-18T15:00:00Z",
      timezone: "UTC",
      status: "pending",
      completed_at: null,
      created_at: "2026-12-14T09:00:00Z",
      updated_at: "2026-12-14T09:00:00Z",
      overdue: false,
      due_today: false,
    },
  ],
  upcoming_interviews: [
    {
      id: "interview-1",
      application_id: "application-1",
      title: "Technical interview",
      type: "technical",
      scheduled_at: "2026-12-17T10:00:00Z",
      timezone: "UTC",
      duration_minutes: 60,
      format: "online",
      meeting_url: null,
      location: null,
      interviewer_name: null,
      interviewer_contact: null,
      status: "scheduled",
      outcome: null,
      notes: null,
      created_at: "2026-12-13T10:00:00Z",
      updated_at: "2026-12-13T10:00:00Z",
    },
  ],
  upcoming_assessments: [
    {
      id: "assessment-1",
      application_id: "application-1",
      title: "Take-home assessment",
      type: "take_home",
      description: null,
      instructions_url: null,
      due_at: "2026-12-19T23:59:00Z",
      timezone: "UTC",
      submission_url: null,
      status: "not_started",
      result: null,
      notes: null,
      created_at: "2026-12-13T11:00:00Z",
      updated_at: "2026-12-13T11:00:00Z",
    },
  ],
};

const emptyDashboard: DashboardResponse = {
  ...baseDashboard,
  statistics: {
    total_applications: 0,
    active_applications: 0,
    interviews: 0,
    offers: 0,
    hired: 0,
  },
  overdue_task_count: 0,
  tasks_due_today_count: 0,
  upcoming_task_count: 0,
  overdue_tasks: [],
  tasks_due_today: [],
  upcoming_tasks: [],
  upcoming_interviews: [],
  upcoming_assessments: [],
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function mockHeaderFetch(dashboard: DashboardResponse | null) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-session" });
    }
    if (url.includes("/dashboard?timezone=")) {
      return dashboard
        ? jsonResponse(dashboard)
        : jsonResponse({ detail: "Dashboard unavailable" }, 503);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderNotifications() {
  return render(
    <AuthProvider>
      <NotificationsMenu />
    </AuthProvider>,
  );
}

describe("NotificationsMenu", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds notifications from existing dashboard activity data", () => {
    const items = buildDashboardNotifications(baseDashboard);
    expect(items.map((item) => item.title)).toEqual([
      "Follow up with recruiter",
      "1 more overdue task",
      "Complete coding sample",
      "Technical interview",
      "Send a thank-you note",
      "Take-home assessment",
    ]);
    expect(items.find((item) => item.kind === "interview")?.href).toBe(
      "/app/applications/application-1",
    );
    expect(items.find((item) => item.kind === "task")?.href).toBe("/app/tasks");
  });

  it("shows an unread indicator when items exist and marks them seen for the session", async () => {
    mockHeaderFetch(baseDashboard);
    renderNotifications();

    const trigger = await screen.findByRole("button", {
      name: "Notifications, 6 unread",
    });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Notifications" });
    expect(dialog).toBeVisible();
    expect(within(dialog).getByText("Follow up with recruiter")).toBeVisible();
    expect(within(dialog).getByText("Technical interview")).toBeVisible();
    expect(within(dialog).getByText("Take-home assessment")).toBeVisible();
    expect(
      within(dialog).getByRole("link", { name: /Technical interview/ }),
    ).toHaveAttribute("href", "/app/applications/application-1");
    expect(
      within(dialog).getByRole("link", { name: /Follow up with recruiter/ }),
    ).toHaveAttribute("href", "/app/tasks");

    await waitFor(() => {
      expect(trigger).toHaveAccessibleName("Notifications");
    });

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Notifications" }),
      ).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAccessibleName("Notifications");
  });

  it("closes on outside click and shows an empty state when there is nothing to review", async () => {
    mockHeaderFetch(emptyDashboard);
    renderNotifications();

    const trigger = await screen.findByRole("button", {
      name: "Notifications",
    });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Notifications" });
    expect(
      await within(dialog).findByText("You're all caught up."),
    ).toBeVisible();

    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Notifications" }),
      ).not.toBeInTheDocument();
    });
  });

  it("shows loading, error, and retry states", async () => {
    const pending: { resolve?: (value: Response) => void } = {};
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-session" });
      }
      if (url.includes("/dashboard?timezone=")) {
        if (fetchMock.mock.calls.filter(([value]) =>
          String(value).includes("/dashboard?timezone="),
        ).length === 1) {
          return new Promise<Response>((resolve) => {
            pending.resolve = resolve;
          });
        }
        return jsonResponse(baseDashboard);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderNotifications();

    const trigger = await screen.findByRole("button", {
      name: "Notifications",
    });
    fireEvent.click(trigger);
    expect(
      await screen.findByText("Loading notifications..."),
    ).toBeVisible();

    pending.resolve?.(jsonResponse({ detail: "Dashboard unavailable" }, 503));
    expect(
      await screen.findByText("Unable to load notifications."),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByText("Follow up with recruiter"),
    ).toBeVisible();
  });
});
