import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "./auth-provider";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";
import { WorkspaceHeader } from "./workspace-header";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/login",
  useRouter: () => navigation,
}));

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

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

function mockUnauthenticatedFetch() {
  const fetchMock = vi.fn<MockFetch>(async () =>
    jsonResponse({ detail: "Authentication required" }, 401),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function fillRegistrationForm(password = "a-very-long-password-123") {
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Alex Jobseeker" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: " Alex@Example.com " },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText("Confirm password"), {
    target: { value: password },
  });
}

describe("authentication forms", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    navigation.replace.mockReset();
    navigation.refresh.mockReset();
  });

  it("validates registration and confirmation before sending credentials", async () => {
    const fetchMock = mockUnauthenticatedFetch();
    render(
      <AuthProvider>
        <RegisterForm redirectTo="/app" />
      </AuthProvider>,
    );
    fillRegistrationForm("short");
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "different-password" },
    });
    fireEvent.submit(screen.getByLabelText("Confirm password").closest("form")!);

    expect(await screen.findByText("Use at least 12 characters.")).toBeVisible();
    expect(screen.getByText("Passwords do not match.")).toBeVisible();
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).endsWith("/auth/register"),
      ),
    ).toBe(false);
  });

  it("registers successfully and stores session state in the provider", async () => {
    const fetchMock = mockUnauthenticatedFetch();
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith("/auth/register")) {
        expect(init?.credentials).toBe("include");
        return jsonResponse(user, 201, { "X-CSRF-Token": "csrf-register" });
      }
      return jsonResponse({ detail: "Authentication required" }, 401);
    });
    render(
      <AuthProvider>
        <RegisterForm redirectTo="/settings" />
      </AuthProvider>,
    );
    fillRegistrationForm();
    fireEvent.submit(screen.getByLabelText("Confirm password").closest("form")!);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith("/settings");
    });
    const request = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/auth/register"),
    );
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({
      name: "Alex Jobseeker",
      email: "alex@example.com",
      password: "a-very-long-password-123",
    });
  });

  it("validates login and reports generic authentication failures", async () => {
    const fetchMock = mockUnauthenticatedFetch();
    fetchMock.mockImplementation(async (input) => {
      if (String(input).endsWith("/auth/login")) {
        return jsonResponse({ detail: "Invalid email or password" }, 401);
      }
      return jsonResponse({ detail: "Authentication required" }, 401);
    });
    render(
      <AuthProvider>
        <LoginForm redirectTo="/app" />
      </AuthProvider>,
    );
    const form = screen.getByLabelText("Email").closest("form")!;
    fireEvent.submit(form);

    expect(await screen.findByText("Enter a valid email address.")).toBeVisible();
    expect(screen.getByText("Enter your password.")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrong-password" },
    });
    fireEvent.submit(form);

    expect(
      await screen.findByText("Invalid email or password"),
    ).toBeVisible();
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("logs in with a server-issued CSRF token", async () => {
    const fetchMock = mockUnauthenticatedFetch();
    fetchMock.mockImplementation(async (input) => {
      if (String(input).endsWith("/auth/login")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-login" });
      }
      return jsonResponse({ detail: "Authentication required" }, 401);
    });
    render(
      <AuthProvider>
        <LoginForm redirectTo="/app" />
      </AuthProvider>,
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "a-very-long-password-123" },
    });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith("/app");
    });
    const loginRequest = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/auth/login"),
    );
    expect(loginRequest?.[1]?.credentials).toBe("include");
    expect(new Headers(loginRequest?.[1]?.headers).get("X-CSRF-Token")).toBeNull();
  });

  it("revokes the server session when signing out", async () => {
    const fetchMock = vi.fn<MockFetch>(async (input) => {
      if (String(input).endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-session" });
      }
      if (String(input).endsWith("/auth/logout")) {
        return new Response(null, { status: 204 });
      }
      if (String(input).includes("/dashboard?timezone=")) {
        return jsonResponse({ detail: "Dashboard unavailable" }, 503);
      }
      throw new Error("Unexpected request");
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <AuthProvider>
        <WorkspaceHeader />
      </AuthProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Account menu" }),
    ).toBeDisabled();
    await screen.findByRole("button", {
      name: "Account menu for Alex Jobseeker",
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Account menu for Alex Jobseeker" }),
    );
    const signOutButton = screen.getByRole("menuitem", { name: "Sign out" });
    expect(signOutButton).toBeEnabled();
    fireEvent.click(signOutButton);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith("/login");
    });
    const logoutRequest = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/auth/logout"),
    );
    expect(logoutRequest?.[1]?.method).toBe("POST");
    expect(
      new Headers(logoutRequest?.[1]?.headers).get("X-CSRF-Token"),
    ).toBe("csrf-session");
  });
});
