import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { ApplicationDetail } from "./application-detail";
import { ApplicationForm } from "./application-form";
import { ApplicationsPage } from "./applications-page";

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

function applicationList(items = [application]) {
  return { items, total: items.length, page: 1, page_size: 100 };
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

    await waitFor(() => {
      const request = fetchMock.mock.calls
        .map((call) => String(call[0]))
        .find((url) => url.includes("search=acme") && url.includes("status=applied"));
      expect(request).toBeDefined();
    });
    expect(
      await screen.findByText("No applications match these filters."),
    ).toBeVisible();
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
    expect(screen.getByText("Created as Saved")).toBeVisible();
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
});
