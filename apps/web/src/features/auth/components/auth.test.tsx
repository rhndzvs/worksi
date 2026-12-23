import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

  function mockSignedInFetch(logoutResponse: () => Response | Promise<Response>) {
    const fetchMock = vi.fn<MockFetch>(async (input) => {
      if (String(input).endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-session" });
      }
      if (String(input).endsWith("/auth/logout")) {
        return logoutResponse();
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
    return {
      logoutRequests: () =>
        fetchMock.mock.calls.filter((call) =>
          String(call[0]).endsWith("/auth/logout"),
        ),
    };
  }

  async function openSignOutDialog() {
    const avatar = await screen.findByRole("button", {
      name: "Account menu for Alex Jobseeker",
    });
    fireEvent.click(avatar);
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    const dialog = screen.getByRole("alertdialog", { name: "Sign out?" });
    return { avatar, dialog };
  }

  it("asks for confirmation, then revokes the server session once", async () => {
    let finishLogout: (response: Response) => void = () => {};
    const { logoutRequests } = mockSignedInFetch(
      () =>
        new Promise<Response>((resolve) => {
          finishLogout = resolve;
        }),
    );
    expect(
      screen.getByRole("button", { name: "Account menu" }),
    ).toBeDisabled();

    const { dialog } = await openSignOutDialog();
    expect(dialog).toHaveAccessibleDescription(
      "You'll need to sign in again to access your account.",
    );
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    const confirm = within(dialog).getByRole("button", { name: "Sign out" });
    expect(confirm).toHaveClass("bg-primary");
    expect(logoutRequests()).toHaveLength(0);

    fireEvent.click(confirm);
    const pending = await within(dialog).findByRole("button", {
      name: "Signing out...",
    });
    expect(pending).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.click(pending);
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Close dialog" }));
    expect(dialog).toBeInTheDocument();

    finishLogout(new Response(null, { status: 204 }));
    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith("/login");
    });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(logoutRequests()).toHaveLength(1);
    const [, init] = logoutRequests()[0];
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("X-CSRF-Token")).toBe("csrf-session");
  });

  it.each([
    ["Cancel", () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
    [
      "the close button",
      () => fireEvent.click(screen.getByRole("button", { name: "Close dialog" })),
    ],
    [
      "the backdrop",
      () =>
        fireEvent.mouseDown(screen.getByRole("alertdialog").parentElement!),
    ],
  ])("stays signed in and refocuses the avatar after %s", async (_name, dismiss) => {
    const { logoutRequests } = mockSignedInFetch(
      () => new Response(null, { status: 204 }),
    );
    const { avatar, dialog } = await openSignOutDialog();
    dismiss();
    expect(dialog).not.toBeInTheDocument();
    expect(avatar).toHaveFocus();
    expect(logoutRequests()).toHaveLength(0);
  });

  it("closes the dialog and reports sign-out errors in the header", async () => {
    mockSignedInFetch(() =>
      jsonResponse({ detail: "Sign out is unavailable" }, 503),
    );
    const { avatar, dialog } = await openSignOutDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign out is unavailable",
    );
    expect(dialog).not.toBeInTheDocument();
    expect(avatar).toHaveFocus();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
