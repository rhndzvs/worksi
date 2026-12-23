import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { ApplicationDetail } from "./application-detail";
import { ApplicationForm } from "./application-form";
import { ApplicationsPage } from "./applications-page";
import type { Application, ApplicationStatus } from "../types";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/applications",
  useRouter: () => navigation,
}));

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const application: Application = {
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
  job_location: "Remote",
  job_posting_url: "https://jobs.example.com/engineer",
  salary_min: "80000.00",
  salary_max: "120000.00",
  salary_currency: "USD",
  status: "saved",
  date_saved: "2026-12-15",
  date_applied: null,
  next_action: "Review posting",
  notes: "Interesting role",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const history = [
  {
    id: "f0951c09-59f6-483c-a075-40cf474bed03",
    previous_status: null,
    new_status: "saved",
    changed_at: "2026-12-15T00:00:00Z",
    changed_by_user_id: user.id,
  },
];

type MockFetch = (...args: Parameters<typeof fetch>) => Promise<Response>;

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

function applicationList(items: Application[] = [application]) {
  const status_counts: Record<ApplicationStatus, number> = {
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
  };
  for (const item of items) status_counts[item.status] += 1;
  return {
    items,
    total: items.length,
    page: 1,
    page_size: 100,
    status_counts,
  };
}

function mockApi(
  handler: (
    url: string,
    init?: RequestInit,
  ) => Response | Promise<Response>,
) {
  const fetchMock = vi.fn<MockFetch>(async (input, init) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-application" });
    }
    return handler(url, init);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderWithAuth(children: React.ReactNode) {
  return render(<AuthProvider>{children}</AuthProvider>);
}

describe("application management", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    navigation.push.mockReset();
    navigation.refresh.mockReset();
    navigation.replace.mockReset();
  });

  it("searches and filters the application list and renders an empty state", async () => {
    const fetchMock = mockApi((url) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList([]));
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    expect(await screen.findByText("No applications yet")).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search applications" }), {
      target: { value: "acme" },
    });
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "applied" },
    });
    fireEvent.change(screen.getByLabelText("Filter by work arrangement"), {
      target: { value: "remote" },
    });

    await waitFor(() => {
      const request = fetchMock.mock.calls
        .map((call) => String(call[0]))
        .find(
          (url) =>
            url.includes("search=acme") &&
            url.includes("status=applied") &&
            url.includes("work_arrangement=remote"),
        );
      expect(request).toBeDefined();
    });
    expect(
      await screen.findByText("No applications match these filters."),
    ).toBeVisible();
  });

  it("renders the structured table and changes sorting", async () => {
    const fetchMock = mockApi((url) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList());
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    const results = await screen.findByRole("region", {
      name: "Application results",
    });
    expect(within(results).getByRole("link", { name: "Software Engineer" }))
      .toHaveAttribute("href", `/app/applications/${application.id}`);
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["Job", "Status", "Location", "Date applied", "Actions"]);
    const [jobCell, statusCell, locationCell, dateCell, actionCell] =
      within(results).getAllByRole("cell");
    expect(within(jobCell).getByText("Acme Systems")).toBeVisible();
    expect(statusCell).toHaveTextContent("Saved");
    expect(locationCell).toHaveTextContent("Remote");
    expect(dateCell).toHaveTextContent("Not applied");
    expect(
      within(actionCell).getByRole("link", { name: "Edit Software Engineer" }),
    ).toHaveAttribute("href", `/app/applications/${application.id}/edit`);
    expect(within(results).queryByText("Hybrid")).not.toBeInTheDocument();
    expect(
      within(results).queryByText("Review posting"),
    ).not.toBeInTheDocument();

    // CSS shows either the table or this stacked list, depending on width.
    const stacked = screen.getByRole("list", { name: "Application results" });
    expect(within(stacked).getByRole("link", { name: "Software Engineer" }))
      .toHaveAttribute("href", `/app/applications/${application.id}`);
    for (const text of ["Acme Systems", "Saved", "Remote", "Not applied"]) {
      expect(within(stacked).getByText(text)).toBeVisible();
    }
    expect(
      within(stacked).getByRole("link", { name: "Edit Software Engineer" }),
    ).toHaveAttribute("href", `/app/applications/${application.id}/edit`);

    fireEvent.click(screen.getByRole("button", { name: "Sort ascending" }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes("sort_order=asc"),
        ),
      ).toBe(true);
    });
  });

  it("paginates through the table results", async () => {
    const secondApplication: Application = {
      ...application,
      id: "50df4099-1a0e-4e16-b9f0-54153a39fba9",
      job_title: "Product Designer",
    };
    const fetchMock = mockApi((url) => {
      if (url.includes("/applications?")) {
        const secondPage = url.includes("page=2");
        return jsonResponse({
          ...applicationList([secondPage ? secondApplication : application]),
          total: 21,
          page: secondPage ? 2 : 1,
          page_size: 20,
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    expect(await screen.findByText("Page 1 of 2")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      (await screen.findAllByRole("link", { name: "Product Designer" }))[0],
    ).toBeVisible();
    expect(screen.getByText("Page 2 of 2")).toBeVisible();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("page=2")),
    ).toBe(true);
  });

  it("preserves search and status filters when switching views", async () => {
    const fetchMock = mockApi((url) => {
      if (url.includes("/applications?")) return jsonResponse(applicationList([]));
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    await screen.findByText("No applications yet");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search applications" }), {
      target: { value: "Acme" },
    });
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "applied" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));

    expect(screen.getByRole("searchbox", { name: "Search applications" }))
      .toHaveValue("Acme");
    expect(screen.getByLabelText("Filter by status")).toHaveValue("applied");
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url]) =>
            String(url).includes("search=Acme") &&
            String(url).includes("status=applied"),
        ),
      ).toBe(true);
    });
    const listRequestCount = fetchMock.mock.calls.filter(([url]) => {
      const requestUrl = String(url);
      return (
        requestUrl.includes("search=Acme") &&
        requestUrl.includes("status=applied") &&
        requestUrl.includes("page_size=20")
      );
    }).length;
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(await screen.findByText("No applications match these filters."))
      .toBeVisible();
    expect(
      fetchMock.mock.calls.filter(([url]) => {
        const requestUrl = String(url);
        return (
          requestUrl.includes("search=Acme") &&
          requestUrl.includes("status=applied") &&
          requestUrl.includes("page_size=20")
        );
      }),
    ).toHaveLength(listRequestCount);
  });

  it("moves a Kanban card with the accessible status control", async () => {
    let currentApplication = application;
    const fetchMock = mockApi((url, init) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList([currentApplication]));
      }
      if (
        url.endsWith(`/applications/${application.id}`) &&
        init?.method === "PATCH"
      ) {
        currentApplication = { ...application, status: "applied" };
        return jsonResponse(currentApplication);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));

    const savedColumn = await screen.findByRole("region", {
      name: "Saved applications",
    });
    expect(savedColumn).toBeVisible();
    expect(within(savedColumn).getByLabelText("1 application")).toBeVisible();
    const statusControl = await screen.findByLabelText(
      "Change status for Software Engineer",
    );
    fireEvent.change(statusControl, { target: { value: "applied" } });

    expect(
      await screen.findByText("Software Engineer moved to Applied."),
    ).toBeVisible();
    await waitFor(() => {
      expect(
        screen.getByLabelText("Change status for Software Engineer"),
      ).toHaveValue("applied");
    });
    const updateRequest = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith(`/applications/${application.id}`) &&
        init?.method === "PATCH",
    );
    expect(JSON.parse(String(updateRequest?.[1]?.body))).toEqual({
      status: "applied",
    });
    expect(
      new Headers(updateRequest?.[1]?.headers).get("X-CSRF-Token"),
    ).toBe("csrf-application");
  });

  it("moves a Kanban card between columns with drag and drop", async () => {
    let currentApplication = application;
    const fetchMock = mockApi((url, init) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList([currentApplication]));
      }
      if (
        url.endsWith(`/applications/${application.id}`) &&
        init?.method === "PATCH"
      ) {
        currentApplication = { ...application, status: "interview" };
        return jsonResponse(currentApplication);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));

    const card = await screen.findByRole("article", {
      name: "Software Engineer application card",
    });
    const interviewColumn = screen.getByRole("region", {
      name: "Interview applications",
    });
    const dataTransfer = {
      effectAllowed: "",
      getData: () => application.id,
      setData: vi.fn(),
    };
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.drop(interviewColumn, { dataTransfer });

    expect(
      await screen.findByText("Software Engineer moved to Interview."),
    ).toBeVisible();
    expect(
      new Headers(
        fetchMock.mock.calls.find(
          ([url, init]) =>
            String(url).endsWith(`/applications/${application.id}`) &&
            init?.method === "PATCH",
        )?.[1]?.headers,
      ).get("X-CSRF-Token"),
    ).toBe("csrf-application");
  });

  it("keeps a Kanban card in its original status when the update fails", async () => {
    mockApi((url, init) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList());
      }
      if (
        url.endsWith(`/applications/${application.id}`) &&
        init?.method === "PATCH"
      ) {
        return jsonResponse({ detail: "Please retry" }, 503);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));

    const statusControl = await screen.findByLabelText(
      "Change status for Software Engineer",
    );
    fireEvent.change(statusControl, { target: { value: "applied" } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to update status: Please retry",
    );
    expect(
      screen.getByLabelText("Change status for Software Engineer"),
    ).toHaveValue("saved");
  });

  it("creates an application after validating required fields", async () => {
    const fetchMock = mockApi((url, init) => {
      if (url.includes("/applications") && init?.method === "POST") {
        return jsonResponse(application, 201);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationForm />);

    const addButton = await screen.findByRole("button", {
      name: "Add application",
    });
    await waitFor(() => expect(addButton).toBeEnabled());
    fireEvent.click(addButton);
    expect(await screen.findByText("Enter a company name.")).toBeVisible();
    expect(screen.getByText("Enter a job title.")).toBeVisible();
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "POST"),
    ).toBe(false);

    fireEvent.change(screen.getByLabelText("Company name"), {
      target: { value: "Acme Systems" },
    });
    fireEvent.change(screen.getByLabelText("Job title"), {
      target: { value: "Software Engineer" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add application" }));

    await waitFor(() => {
      expect(navigation.push).toHaveBeenCalledWith(
        `/app/applications/${application.id}`,
      );
    });
    const createRequest = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).includes("/applications") && init?.method === "POST",
    );
    expect(
      new Headers(createRequest?.[1]?.headers).get("X-CSRF-Token"),
    ).toBe("csrf-application");
    expect(JSON.parse(String(createRequest?.[1]?.body))).toMatchObject({
      company_name: "Acme Systems",
      job_title: "Software Engineer",
      status: "saved",
    });
  });

  it("loads an application for editing and records a status update", async () => {
    const updated = { ...application, status: "applied" };
    const fetchMock = mockApi((url, init) => {
      if (
        url.endsWith(`/applications/${application.id}`) &&
        init?.method === "GET"
      ) {
        return jsonResponse(application);
      }
      if (url.endsWith(`/applications/${application.id}`) && init?.method === "PATCH") {
        return jsonResponse(updated);
      }
      if (url.includes("/applications?")) return jsonResponse(applicationList());
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationForm applicationId={application.id} />);

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).endsWith(`/applications/${application.id}`),
        ),
      ).toBe(true);
    });
    const statusSelect = await screen.findByLabelText("Status");
    fireEvent.change(statusSelect, { target: { value: "applied" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(navigation.push).toHaveBeenCalledWith(
        `/app/applications/${application.id}`,
      );
    });
    const updateRequest = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith(`/applications/${application.id}`) &&
        init?.method === "PATCH",
    );
    expect(JSON.parse(String(updateRequest?.[1]?.body))).toMatchObject({
      status: "applied",
    });
  });

  it("shows application details and requires confirmation before deletion", async () => {
    const fetchMock = mockApi((url, init) => {
      if (url.endsWith(`/applications/${application.id}/history`)) {
        return jsonResponse(history);
      }
      if (url.endsWith(`/applications/${application.id}`) && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      if (url.endsWith(`/applications/${application.id}`)) {
        return jsonResponse(application);
      }
      if (url.includes("/applications?")) return jsonResponse(applicationList([]));
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationDetail applicationId={application.id} />);

    expect(await screen.findByRole("heading", { name: "Software Engineer" })).toBeVisible();
    const statusHistory = screen.getByRole("region", { name: "Status history" });
    expect(within(statusHistory).getByText("Created as")).toBeVisible();
    expect(within(statusHistory).getByText("Saved")).toBeVisible();
    expect(screen.getByText("Date applied")).toBeVisible();
    expect(screen.getByText("Not applied")).toBeVisible();
    expect(screen.getByText("Date saved")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("alertdialog")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE"),
    ).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete application" }));
    await waitFor(() => {
      expect(navigation.push).toHaveBeenCalledWith("/app/applications");
    });
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE"),
    ).toBe(true);
  });

  it("makes active filters apparent and clears them together", async () => {
    mockApi((url) => {
      if (url.includes("/applications?")) return jsonResponse(applicationList([]));
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    await screen.findByText("No applications yet");
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "applied" },
    });
    fireEvent.change(screen.getByLabelText("Filter by work arrangement"), {
      target: { value: "remote" },
    });

    expect(await screen.findByText("Status: Applied")).toBeVisible();
    expect(screen.getByText("Work arrangement: Remote")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(screen.getByLabelText("Filter by status")).toHaveValue("");
    expect(screen.getByLabelText("Filter by work arrangement")).toHaveValue("");
    expect(await screen.findByText("No applications yet")).toBeVisible();
  });

  it("shows the applied date in the table without the saved date", async () => {
    const appliedApplication: Application = {
      ...application,
      date_saved: "2026-12-10",
      date_applied: "2026-12-12",
      status: "applied",
    };
    mockApi((url) => {
      if (url.includes("/applications?")) {
        return jsonResponse(applicationList([appliedApplication]));
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderWithAuth(<ApplicationsPage />);

    const results = await screen.findByRole("region", {
      name: "Application results",
    });
    expect(within(results).getByText("Dec 12, 2026")).toBeVisible();
    expect(screen.queryByText("Dec 10, 2026")).not.toBeInTheDocument();
    expect(screen.queryByText("Not applied")).not.toBeInTheDocument();
  });

  it("reports failed application list requests and exposes its loading state", async () => {
    let resolveList: ((response: Response) => void) | undefined;
    mockApi(
      (url) =>
        new Promise<Response>((resolve) => {
          if (url.includes("/applications?")) resolveList = resolve;
          else resolve(jsonResponse({ detail: "Not found" }, 404));
        }),
    );
    renderWithAuth(<ApplicationsPage />);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Loading applications...",
    );
    await waitFor(() => expect(resolveList).toBeDefined());
    resolveList?.(jsonResponse({ detail: "Unavailable" }, 503));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load applications.",
    );
  });

  it("keeps Kanban moves disabled until the session is ready", async () => {
    let finishSession = () => {};
    const session = new Promise<void>((resolve) => {
      finishSession = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn<MockFetch>(async (input) => {
        if (String(input).endsWith("/auth/me")) {
          await session;
          return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-slow" });
        }
        return jsonResponse(applicationList());
      }),
    );
    renderWithAuth(<ApplicationsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));

    const status = await screen.findByLabelText(
      "Change status for Software Engineer",
    );
    const card = screen.getByRole("article", {
      name: "Software Engineer application card",
    });
    expect(status).toBeDisabled();
    expect(card).toHaveAttribute("draggable", "false");

    finishSession();
    await waitFor(() => expect(status).toBeEnabled());
    expect(card).toHaveAttribute("draggable", "true");
  });
});
