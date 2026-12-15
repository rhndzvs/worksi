import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import type { ApplicationStatus } from "../../applications/types";
import { DashboardPage } from "./dashboard-page";
import type { DashboardResponse } from "../types";

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const statusCounts: Record<ApplicationStatus, number> = {
  saved: 1,
  applied: 1,
  screening: 0,
  interview: 1,
  assessment: 0,
  offer: 1,
  hired: 0,
  rejected: 0,
  withdrawn: 0,
  expired: 0,
  archived: 0,
};

const application = {
  id: "dbf04c91-718a-45e9-9fe5-b0a2be5d2f73",
  company: {
    id: "ab5fe119-a375-4bfc-a0ae-1e4b85da8705",
    name: "Acme Systems",
    website: null,
    location: "Seattle",
    created_at: "2026-12-15T00:00:00Z",
    updated_at: "2026-12-15T00:00:00Z",
  },
  job_title: "Software Engineer",
  employment_type: "full_time",
  work_arrangement: "hybrid",
  job_location: "Seattle",
  job_posting_url: null,
  salary_min: null,
  salary_max: null,
  salary_currency: "USD",
  status: "interview",
  date_saved: "2026-12-10",
  date_applied: "2026-12-12",
  next_action: "Prepare for the interview",
  notes: null,
  created_at: "2026-12-10T00:00:00Z",
  updated_at: "2026-12-14T00:00:00Z",
} as const;

const dashboard: DashboardResponse = {
  statistics: {
    total_applications: 4,
    active_applications: 4,
    interviews: 1,
    offers: 1,
    hired: 0,
  },
  status_counts: statusCounts,
  recent_applications: [application],
  next_actions: [application],
  overdue_task_count: 0,
  tasks_due_today_count: 0,
  upcoming_task_count: 0,
  overdue_tasks: [],
  tasks_due_today: [],
  upcoming_tasks: [],
  upcoming_interviews: [],
  upcoming_assessments: [],
};

function response(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function mockDashboard(payload: DashboardResponse | null) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return response(user, 200, { "X-CSRF-Token": "csrf-dashboard" });
    }
    if (url.endsWith("/dashboard")) {
      return payload
        ? response(payload)
        : response({ detail: "Dashboard unavailable" }, 503);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderDashboard() {
  return render(
    <AuthProvider>
      <DashboardPage />
    </AuthProvider>,
  );
}

vi.mock("next/navigation", () => ({
  usePathname: () => "/app",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
}));

describe("dashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows metrics, status counts, recent records, and saved next actions", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    const total = await screen.findByRole("group", {
      name: "Total applications",
    });
    expect(await within(total).findByText("4")).toBeVisible();
    expect(screen.getByText("Total applications")).toBeVisible();
    expect(screen.getByText("Active applications")).toBeVisible();
    expect(screen.getByText("Applications by status")).toBeVisible();
    const interviewCount = screen.getByRole("group", {
      name: "Interview status count",
    });
    expect(within(interviewCount).getByText("1")).toBeVisible();
    expect(screen.getByText("Prepare for the interview")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Software Engineer Acme Systems/ }),
    ).toHaveAttribute("href", `/app/applications/${application.id}`);
  });

  it("provides useful empty and error states", async () => {
    const emptyDashboard: DashboardResponse = {
      statistics: {
        total_applications: 0,
        active_applications: 0,
        interviews: 0,
        offers: 0,
        hired: 0,
      },
      status_counts: {
        saved: 0,
        applied: 0,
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
      overdue_task_count: 0,
      tasks_due_today_count: 0,
      upcoming_task_count: 0,
      overdue_tasks: [],
      tasks_due_today: [],
      upcoming_tasks: [],
      upcoming_interviews: [],
      upcoming_assessments: [],
    };
    mockDashboard(emptyDashboard);
    const { unmount } = renderDashboard();

    expect(await screen.findByText("No applications to show yet.")).toBeVisible();
    expect(
      screen.getByText("No saved next actions for your active applications."),
    ).toBeVisible();
    unmount();
    vi.unstubAllGlobals();

    mockDashboard(null);
    renderDashboard();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load your dashboard.",
    );
  });

  it("links to application creation and the full applications views", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    expect(await screen.findByRole("link", { name: "Add application" }))
      .toHaveAttribute("href", "/app/applications/new");
    expect(screen.getByRole("link", { name: "View applications" }))
      .toHaveAttribute("href", "/app/applications");
  });
});
