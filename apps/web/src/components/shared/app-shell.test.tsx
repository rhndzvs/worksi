import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/features/auth/components/auth-provider";
import { AppShell } from "./app-shell";

const navigationState = vi.hoisted(() => ({
  pathname: "/app/applications",
  router: {
    replace: vi.fn(),
    refresh: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
  useRouter: () => navigationState.router,
}));

describe("AppShell", () => {
  beforeEach(() => {
    navigationState.pathname = "/app/applications";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ detail: "Authentication required" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  function renderShell() {
    return render(
      <AuthProvider>
        <AppShell>
          <div>Page content</div>
        </AppShell>
      </AuthProvider>,
    );
  }

  it("renders the workspace navigation and marks the active route", () => {
    renderShell();

    const navigation = screen.getByRole("navigation", {
      name: "Workspace navigation",
    });
    expect(
      within(navigation).getByRole("link", { name: "Dashboard" }),
    ).toHaveAttribute("href", "/app");
    const applications = within(navigation).getByRole("link", {
      name: "Applications",
    });
    expect(applications).toHaveAttribute("href", "/app/applications");
    expect(applications).toHaveAttribute("aria-current", "page");
    expect(
      within(navigation).getByRole("link", { name: "Data export" }),
    ).toHaveAttribute("href", "/app/data-export");
    expect(
      within(navigation).getByRole("link", { name: "Settings" }),
    ).toHaveAttribute("href", "/settings");
  });

  it("provides a skip link targeting the main content wrapper", () => {
    renderShell();

    const skipLink = screen.getByRole("link", {
      name: "Skip to main content",
    });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    const content = document.getElementById("main-content");
    expect(content).toContainElement(screen.getByText("Page content"));
    expect(content).toHaveAttribute("tabindex", "-1");
  });

  it("opens and closes the mobile navigation with the keyboard", async () => {
    renderShell();

    const openButton = screen.getByRole("button", { name: "Open navigation" });
    fireEvent.click(openButton);

    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByRole("link", { name: "Dashboard" }),
    ).toHaveAttribute("href", "/app");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Navigation" }),
      ).not.toBeInTheDocument();
    });
    expect(openButton).toHaveFocus();
  });

  it("closes the mobile navigation from the close button", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Navigation" }),
      ).not.toBeInTheDocument();
    });
  });
});
