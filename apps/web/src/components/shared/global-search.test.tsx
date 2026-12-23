import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Application } from "@/features/applications/types";
import type { CareerContact, CareerTask } from "@/features/career/types";
import { GlobalSearch } from "./global-search";

const application: Application = {
  id: "application-1",
  company: {
    id: "company-1",
    name: "Acme Systems",
    website: null,
    location: "Seattle",
    created_at: "2026-12-15T00:00:00Z",
    updated_at: "2026-12-15T00:00:00Z",
  },
  job_title: "Software Engineer",
  employment_type: "full_time",
  work_arrangement: "remote",
  job_location: "Seattle",
  job_posting_url: null,
  salary_min: null,
  salary_max: null,
  salary_currency: "USD",
  status: "applied",
  date_saved: "2026-12-10",
  date_applied: "2026-12-12",
  next_action: null,
  notes: null,
  created_at: "2026-12-10T00:00:00Z",
  updated_at: "2026-12-14T00:00:00Z",
};

const task: CareerTask = {
  id: "task-1",
  application_id: null,
  title: "Acme follow-up",
  description: null,
  type: "follow_up_email",
  priority: "medium",
  due_at: null,
  timezone: null,
  status: "pending",
  completed_at: null,
  created_at: "2026-12-14T09:00:00Z",
  updated_at: "2026-12-14T09:00:00Z",
  overdue: false,
  due_today: false,
};

const contact: CareerContact = {
  id: "contact-1",
  full_name: "Morgan Acme",
  role: "Recruiter",
  company_id: null,
  company_name: "Acme Systems",
  email: "morgan@acme.example",
  phone: null,
  linkedin_url: null,
  profile_url: null,
  notes: null,
  created_at: "2026-12-14T09:00:00Z",
  updated_at: "2026-12-14T09:00:00Z",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

interface SearchPayloads {
  applications?: Application[];
  tasks?: CareerTask[];
  contacts?: CareerContact[];
  fail?: boolean;
}

function mockSearchFetch({
  applications = [],
  tasks = [],
  contacts = [],
  fail = false,
}: SearchPayloads = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (fail) return jsonResponse({ detail: "Search unavailable" }, 503);
    if (url.pathname === "/api/v1/applications") {
      return jsonResponse({
        items: applications,
        total: applications.length,
        page: 1,
        page_size: 5,
        status_counts: {},
      });
    }
    if (url.pathname === "/api/v1/tasks") {
      return jsonResponse({
        items: tasks,
        total: tasks.length,
        page: 1,
        page_size: 5,
      });
    }
    if (url.pathname === "/api/v1/contacts") {
      return jsonResponse({
        items: contacts,
        total: contacts.length,
        page: 1,
        page_size: 5,
      });
    }
    throw new Error(`Unexpected request: ${url.toString()}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderSearch() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <GlobalSearch />
    </QueryClientProvider>,
  );
}

describe("GlobalSearch", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("focuses the search input with Ctrl+K and searches applications, tasks, and contacts", async () => {
    const fetchMock = mockSearchFetch({
      applications: [application],
      tasks: [task],
      contacts: [contact],
    });
    renderSearch();

    const input = screen.getByRole("searchbox", {
      name: "Search applications, tasks, contacts",
    });
    expect(input).toHaveAttribute(
      "placeholder",
      "Search applications, tasks, contacts...",
    );
    expect(input).toHaveAttribute("aria-keyshortcuts", "Control+K Meta+K");
    expect(screen.queryByText("Ctrl K")).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: "acme" } });

    const panel = await screen.findByRole("region", {
      name: "Search results",
    });
    expect(await within(panel).findByText("Software Engineer")).toBeVisible();
    expect(within(panel).getByText("Acme follow-up")).toBeVisible();
    expect(within(panel).getByText("Morgan Acme")).toBeVisible();
    expect(within(panel).getByRole("link", { name: /Software Engineer/ })).toHaveAttribute(
      "href",
      "/app/applications/application-1",
    );
    expect(within(panel).getByRole("link", { name: /Acme follow-up/ })).toHaveAttribute(
      "href",
      "/app/tasks",
    );
    expect(within(panel).getByRole("link", { name: /Morgan Acme/ })).toHaveAttribute(
      "href",
      "/app/contacts",
    );

    const requestedUrls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(
      requestedUrls.some(
        (url) =>
          url.includes("/api/v1/applications?search=acme") &&
          url.includes("page_size=5"),
      ),
    ).toBe(true);
    expect(
      requestedUrls.some(
        (url) =>
          url.includes("/api/v1/tasks?search=acme") &&
          url.includes("page_size=5"),
      ),
    ).toBe(true);
    expect(
      requestedUrls.some(
        (url) =>
          url.includes("/api/v1/contacts?search=acme") &&
          url.includes("page_size=5"),
      ),
    ).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Search results" }),
      ).not.toBeInTheDocument();
    });
    expect(input).toHaveFocus();
  });

  it("supports arrow-key navigation through results and closes on outside click", async () => {
    mockSearchFetch({ applications: [application], tasks: [task] });
    renderSearch();

    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "acme" } });

    const panel = await screen.findByRole("region", {
      name: "Search results",
    });
    const firstLink = await within(panel).findByRole("link", {
      name: /Software Engineer/,
    });
    const secondLink = within(panel).getByRole("link", {
      name: /Acme follow-up/,
    });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(firstLink).toHaveFocus();
    fireEvent.keyDown(firstLink, { key: "ArrowDown" });
    expect(secondLink).toHaveFocus();
    fireEvent.keyDown(secondLink, { key: "Home" });
    expect(firstLink).toHaveFocus();
    fireEvent.keyDown(firstLink, { key: "End" });
    expect(secondLink).toHaveFocus();

    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Search results" }),
      ).not.toBeInTheDocument();
    });
  });

  it("shows an empty state when nothing matches", async () => {
    mockSearchFetch();
    renderSearch();

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "nothing-matches" },
    });

    const panel = await screen.findByRole("region", {
      name: "Search results",
    });
    expect(
      await within(panel).findByText("No results for “nothing-matches”."),
    ).toBeVisible();
    expect(within(panel).getByText("0 results found.")).toBeInTheDocument();
  });

  it("shows an error state and retries", async () => {
    let attempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      attempts += 1;
      const url = new URL(String(input));
      if (attempts <= 3) {
        return jsonResponse({ detail: "Search unavailable" }, 503);
      }
      if (url.pathname === "/api/v1/applications") {
        return jsonResponse({
          items: [application],
          total: 1,
          page: 1,
          page_size: 5,
          status_counts: {},
        });
      }
      return jsonResponse({ items: [], total: 0, page: 1, page_size: 5 });
    });
    vi.stubGlobal("fetch", fetchMock);
    renderSearch();

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "acme" },
    });

    expect(
      await screen.findByText("Unable to search right now."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Software Engineer")).toBeVisible();
  });
});
