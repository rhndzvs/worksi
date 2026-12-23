import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import type { Application, ApplicationStatus } from "../../applications/types";
import type {
  CareerAssessment,
  CareerInterview,
  CareerTask,
} from "../../career/types";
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
  hired: 1,
  rejected: 1,
  withdrawn: 0,
  expired: 0,
  archived: 0,
};

const recentApplication: Application = {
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
};

const actionApplication: Application = {
  ...recentApplication,
  id: "33f3d225-4d31-4962-8f77-8a60b625ee6d",
  company: {
    ...recentApplication.company,
    id: "d33653fb-9a10-45a1-bfa2-9c80c4d92142",
    name: "Northwind Labs",
  },
  job_title: "Product Designer",
  status: "offer",
  next_action: "Review offer details",
  updated_at: "2026-12-13T00:00:00Z",
};

const overdueTask: CareerTask = {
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
};

const dueTodayTask: CareerTask = {
  id: "task-today",
  application_id: recentApplication.id,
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
};

const upcomingTask: CareerTask = {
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
};

const upcomingInterview: CareerInterview = {
  id: "interview-1",
  application_id: recentApplication.id,
  title: "Technical interview",
  type: "technical",
  scheduled_at: "2026-12-17T10:00:00Z",
  timezone: "UTC",
  duration_minutes: 60,
  format: "online",
  meeting_url: "https://meet.example.com/technical",
  location: null,
  interviewer_name: "Jordan Lee",
  interviewer_contact: null,
  status: "scheduled",
  outcome: null,
  notes: null,
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

const upcomingAssessment: CareerAssessment = {
  id: "assessment-1",
  application_id: recentApplication.id,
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
};

const dashboard: DashboardResponse = {
  statistics: {
    total_applications: 6,
    active_applications: 4,
    interviews: 1,
    offers: 1,
    hired: 1,
  },
  status_counts: statusCounts,
  recent_applications: [recentApplication],
  next_actions: [actionApplication],
  weekly_applications: [
    { week_start: "2026-10-26", count: 0 },
    { week_start: "2026-11-02", count: 1 },
    { week_start: "2026-11-09", count: 0 },
    { week_start: "2026-11-16", count: 0 },
    { week_start: "2026-11-23", count: 2 },
    { week_start: "2026-11-30", count: 0 },
    { week_start: "2026-12-07", count: 1 },
    { week_start: "2026-12-14", count: 4 },
  ],
  interview_conversion: { submitted: 5, reached_interview: 2 },
  overdue_task_count: 2,
  tasks_due_today_count: 1,
  upcoming_task_count: 1,
  overdue_tasks: [overdueTask],
  tasks_due_today: [dueTodayTask],
  upcoming_tasks: [upcomingTask],
  upcoming_interviews: [upcomingInterview],
  upcoming_assessments: [upcomingAssessment],
};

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
  weekly_applications: [
    { week_start: "2026-10-26", count: 0 },
    { week_start: "2026-11-02", count: 0 },
    { week_start: "2026-11-09", count: 0 },
    { week_start: "2026-11-16", count: 0 },
    { week_start: "2026-11-23", count: 0 },
    { week_start: "2026-11-30", count: 0 },
    { week_start: "2026-12-07", count: 0 },
    { week_start: "2026-12-14", count: 0 },
  ],
  interview_conversion: { submitted: 0, reached_interview: 0 },
  overdue_task_count: 0,
  tasks_due_today_count: 0,
  upcoming_task_count: 0,
  overdue_tasks: [],
  tasks_due_today: [],
  upcoming_tasks: [],
  upcoming_interviews: [],
  upcoming_assessments: [],
};

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function mockDashboard(payload: DashboardResponse | null) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-dashboard" });
    }
    if (url.includes("/dashboard?timezone=")) {
      return payload
        ? jsonResponse(payload)
        : jsonResponse({ detail: "Dashboard unavailable" }, 503);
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

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows metrics, pipeline, activities, recent applications, and next actions", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    const total = await screen.findByRole("group", {
      name: "Total applications",
    });
    expect(within(total).getByText("6")).toBeVisible();
    expect(
      within(total).getByRole("button", { name: "About total applications" }),
    ).toBeVisible();
    const active = screen.getByRole("group", {
      name: "Active applications",
    });
    expect(within(active).getByText("4")).toBeVisible();
    const activeInfo = within(active).getByRole("button", {
      name: "About active applications",
    });
    const activeTooltip = document.getElementById(
      activeInfo.getAttribute("aria-describedby") ?? "",
    );
    expect(activeTooltip).toHaveTextContent(
      /Saved through Offer. Hired, Rejected, Withdrawn, Expired, and Archived are excluded./,
    );
    expect(
      within(screen.getByRole("group", { name: "Interviews" })).getByText("1"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("group", { name: "Offers" })).getByText("1"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("group", { name: "Hired" })).getByText("1"),
    ).toBeVisible();
    expect(
      screen.queryByText(/Active includes Saved, Applied, Screening/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("All recorded applications"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Overdue tasks, due-today items, and what's coming up next.",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Active applications with a recorded next step."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Most recently updated opportunities."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Where your applications currently stand."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Keep track of your applications, upcoming activities, and next steps.",
      ),
    ).not.toBeInTheDocument();

    const pipeline = screen.getByRole("region", { name: "Pipeline" });
    expect(
      within(pipeline)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Saved1",
      "Applied1",
      "Screening0",
      "Interview1",
      "Assessment0",
      "Offer1",
      "ClosedIncludes hired, rejected, withdrawn, expired, and archived.2",
    ]);
    expect(
      within(pipeline).getByRole("button", { name: "About closed" }),
    ).toHaveAccessibleDescription(
      "Includes hired, rejected, withdrawn, expired, and archived.",
    );

    const upcomingRegion = screen.getByRole("region", {
      name: "Upcoming activities",
    });
    expect(
      within(upcomingRegion).getByRole("heading", { name: "Overdue" }),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByRole("heading", { name: "Due today" }),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByRole("heading", { name: "Upcoming" }),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Follow up with recruiter"),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Complete coding sample"),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Send a thank-you note"),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Technical interview"),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Take-home assessment"),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByText("Showing 1 of 2 overdue tasks."),
    ).toBeVisible();
    expect(
      within(upcomingRegion).getByRole("link", {
        name: /Follow up with recruiter/,
      }),
    ).toHaveAttribute("href", "/app/tasks");
    expect(
      within(upcomingRegion).getByRole("link", { name: /Technical interview/ }),
    ).toHaveAttribute("href", `/app/applications/${recentApplication.id}`);
    expect(
      within(upcomingRegion).getByRole("link", {
        name: /Take-home assessment/,
      }),
    ).toHaveAttribute("href", `/app/applications/${recentApplication.id}`);

    const recentRegion = screen.getByRole("region", {
      name: "Recent applications",
    });
    expect(within(recentRegion).getByText("Software Engineer")).toBeVisible();
    expect(within(recentRegion).getByText(/Acme Systems/)).toBeVisible();
    expect(
      within(recentRegion).getByText(/Prepare for the interview/),
    ).toBeVisible();
    expect(within(recentRegion).getByText(/Updated/)).toBeVisible();
    expect(
      within(recentRegion).getByRole("link", { name: /Software Engineer/ }),
    ).toHaveAttribute("href", `/app/applications/${recentApplication.id}`);

    const nextActionsRegion = screen.getByRole("region", {
      name: "Next actions",
    });
    expect(within(nextActionsRegion).getByText("Product Designer")).toBeVisible();
    expect(
      within(nextActionsRegion).getByText("Review offer details"),
    ).toBeVisible();
    expect(
      within(nextActionsRegion).getByRole("link", { name: /Product Designer/ }),
    ).toHaveAttribute("href", `/app/applications/${actionApplication.id}`);
  });

  it("orders sections the same way for reading, keyboard, and display", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    await screen.findByRole("region", { name: "Pipeline" });
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Upcoming activities",
      "Next actions",
      "Applications over time",
      "Interview conversion",
      "Pipeline",
      "Recent applications",
    ]);
  });

  it("greets the signed-in user based on local time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0, 0));
    mockDashboard(dashboard);
    renderDashboard();

    expect(
      await screen.findByRole("heading", {
        name: "Good morning, Alex Jobseeker!",
      }),
    ).toBeVisible();
  });

  it("uses an afternoon greeting for midday local time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 14, 30, 0));
    mockDashboard(dashboard);
    renderDashboard();

    expect(
      await screen.findByRole("heading", {
        name: "Good afternoon, Alex Jobseeker!",
      }),
    ).toBeVisible();
  });

  it("links to application creation and the full applications views", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    expect(
      await screen.findByRole("link", { name: "Add application" }),
    ).toHaveAttribute("href", "/app/applications/new");
    expect(
      await screen.findByRole("group", { name: "Total applications" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "View applications" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All applications" })).toHaveAttribute(
      "href",
      "/app/applications",
    );
    expect(
      screen.getByRole("link", { name: "View all recent applications" }),
    ).toHaveAttribute("href", "/app/applications");
    expect(screen.getByRole("link", { name: "View tasks" })).toHaveAttribute(
      "href",
      "/app/tasks",
    );
  });

  it("shows a guided onboarding empty state for a new account", async () => {
    const fetchMock = mockDashboard(emptyDashboard);
    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: "No applications yet" }),
    ).toBeVisible();
    expect(
      screen.getByText(/Add your first opportunity to track its status/),
    ).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: /application/i }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Add application" }),
    ).toHaveAttribute("href", "/app/applications/new");
    expect(
      screen.queryByRole("region", { name: "Pipeline" }),
    ).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([input]) =>
        String(input).includes("/dashboard?timezone="),
      ),
    ).toHaveLength(1);
  });

  it("keeps standalone reminders visible before the first application is added", async () => {
    mockDashboard({
      ...emptyDashboard,
      upcoming_task_count: 1,
      upcoming_tasks: [upcomingTask],
    });
    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: "No applications yet" }),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Upcoming activities" }),
    ).toBeVisible();
    expect(screen.getByText("Send a thank-you note")).toBeVisible();
  });

  it("lists a task due earlier today only once under overdue", async () => {
    mockDashboard({
      ...dashboard,
      overdue_task_count: 1,
      overdue_tasks: [{ ...dueTodayTask, overdue: true }],
      tasks_due_today_count: 1,
      tasks_due_today: [dueTodayTask],
      upcoming_task_count: 0,
      upcoming_tasks: [],
      upcoming_interviews: [],
      upcoming_assessments: [],
    });
    renderDashboard();

    const upcomingRegion = await screen.findByRole("region", {
      name: "Upcoming activities",
    });
    expect(
      within(upcomingRegion).getAllByText("Complete coding sample"),
    ).toHaveLength(1);
    expect(
      within(upcomingRegion).getByRole("heading", { name: "Overdue" }),
    ).toBeVisible();
    expect(
      within(upcomingRegion).queryByRole("heading", { name: "Due today" }),
    ).not.toBeInTheDocument();
  });

  it("shows every week with its value, including weeks without applications", async () => {
    mockDashboard(dashboard);
    renderDashboard();

    const chart = await screen.findByRole("region", {
      name: "Applications over time",
    });
    expect(within(chart).getAllByRole("listitem")).toHaveLength(8);
    expect(
      within(chart).getByText("Week of Oct 26: 0 applications"),
    ).toBeInTheDocument();
    expect(
      within(chart).getByText("Week of Nov 2: 1 application"),
    ).toBeInTheDocument();
    expect(
      within(chart).getByText("This week, starting Dec 14: 4 applications"),
    ).toBeInTheDocument();
  });

  it("shows a message instead of an empty weekly chart", async () => {
    mockDashboard({
      ...dashboard,
      weekly_applications: emptyDashboard.weekly_applications,
    });
    renderDashboard();

    const chart = await screen.findByRole("region", {
      name: "Applications over time",
    });
    expect(
      within(chart).getByText(
        "No applications with an applied date in the last 8 weeks.",
      ),
    ).toBeVisible();
    expect(within(chart).queryByRole("list")).not.toBeInTheDocument();
  });

  it.each([
    [0, 0, "No submitted applications yet."],
    [1, 1, "1 of 1 application reached an interview"],
    [1, 4, "1 of 4 applications reached an interview"],
    [2, 5, "2 of 5 applications reached an interview (40%)"],
  ])(
    "describes interview conversion for %i of %i",
    async (reached_interview, submitted, text) => {
      mockDashboard({
        ...dashboard,
        interview_conversion: { submitted, reached_interview },
      });
      renderDashboard();

      const region = await screen.findByRole("region", {
        name: "Interview conversion",
      });
      expect(within(region).getByText(text)).toBeVisible();
    },
  );

  it("shows helpful empty states for sections without data", async () => {
    mockDashboard({
      ...dashboard,
      statistics: {
        total_applications: 5,
        active_applications: 4,
        interviews: 1,
        offers: 1,
        hired: 0,
      },
      status_counts: {
        ...statusCounts,
        hired: 0,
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
    });
    renderDashboard();

    expect(await screen.findByText("No upcoming activities")).toBeVisible();
    expect(screen.getByText("No next actions recorded")).toBeVisible();
    expect(screen.getByText("No recent applications")).toBeVisible();
    for (const name of [
      "Open tasks",
      "Review applications",
      "Add an application",
    ]) {
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "View tasks" })).toBeVisible();
  });

  it("shows an error state and retries on request", async () => {
    let dashboardAttempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-dashboard" });
      }
      if (url.includes("/dashboard?timezone=")) {
        dashboardAttempts += 1;
        return dashboardAttempts === 1
          ? jsonResponse({ detail: "Dashboard unavailable" }, 503)
          : jsonResponse(dashboard);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderDashboard();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Unable to load your dashboard.");
    expect(alert).toHaveTextContent(
      "Please check your connection and try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("group", { name: "Total applications" }),
    ).toBeVisible();
    expect(dashboardAttempts).toBe(2);
  });
});
