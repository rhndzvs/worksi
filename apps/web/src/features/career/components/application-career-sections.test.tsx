import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
          return jsonResponse({ id: "interview-1", ...submitted }, { });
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
    render(
      <AuthProvider>
        <ApplicationCareerSections applicationId="application-1" />
      </AuthProvider>,
    );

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

  it("renders the activity timeline and useful empty states", async () => {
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
            events: [{
              id: "activity-1",
              application_id: "application-1",
              type: "assessment",
              title: "Assessment submitted: Take-home",
              description: "Status changed from in progress to submitted.",
              related_entity_type: "assessment",
              related_entity_id: "assessment-1",
              event_at: "2026-12-16T15:00:00Z",
              created_at: "2026-12-16T15:00:00Z",
            }],
            page: 1,
            page_size: 50,
            total: 1,
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    render(
      <AuthProvider>
        <ApplicationCareerSections applicationId="application-1" />
      </AuthProvider>,
    );

    expect(await screen.findByText("Assessment submitted: Take-home")).toBeVisible();
    expect(screen.getByText("No interviews scheduled yet.")).toBeVisible();
    expect(screen.getByText("No assessments recorded yet.")).toBeVisible();
    expect(screen.getByText("No contacts associated yet.")).toBeVisible();
  });
});
