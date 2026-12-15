import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { DataExportPage } from "./data-export-page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/data-export",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const datasets = [
  "applications",
  "companies",
  "interviews",
  "assessments",
  "tasks",
  "contacts",
  "application_status_history",
  "application_contacts",
].map((id) => ({ id, description: `${id} records` }));

describe("data export", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/auth/me")) {
          return new Response(JSON.stringify(user), {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": "csrf-export",
            },
          });
        }
        if (url.endsWith("/exports") && init?.method === "GET") {
          return new Response(JSON.stringify({ datasets }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.endsWith("/exports") && init?.method === "POST") {
          return new Response("export data", {
            status: 200,
            headers: { "Content-Type": "application/zip" },
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:export"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("exports selected datasets through the authenticated download endpoint", async () => {
    const fetchMock = vi.mocked(fetch);
    render(
      <AuthProvider>
        <DataExportPage />
      </AuthProvider>,
    );

    expect(await screen.findByText("Applications")).toBeVisible();
    fireEvent.click(screen.getByRole("checkbox", { name: /Companies/ }));
    fireEvent.click(screen.getByRole("button", { name: "Export selected" }));

    await screen.findByRole("status");
    const request = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith("/exports") && init?.method === "POST",
    );
    const requestHeaders = new Headers(request?.[1]?.headers);
    expect(requestHeaders.get("Content-Type")).toBe("application/json");
    expect(requestHeaders.get("X-CSRF-Token")).toBe("csrf-export");
    const payload = JSON.parse(String(request?.[1]?.body)) as { datasets: string[] };
    expect(payload.datasets).toHaveLength(7);
    expect(payload.datasets).not.toContain("companies");
    await waitFor(() => {
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
    });
  });
});
