import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { User } from "@/features/auth/types";
import { ProfileMenu, getInitials } from "./profile-menu";

const user: User = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

function renderMenu(overrides: Partial<Parameters<typeof ProfileMenu>[0]> = {}) {
  const props = {
    user,
    isLoading: false,
    isLoggingOut: false,
    onSignOut: vi.fn(),
    ...overrides,
  };
  render(<ProfileMenu {...props} />);
  return props;
}

describe("ProfileMenu", () => {
  it("builds initials safely from a display name", () => {
    expect(getInitials("Alex Jobseeker")).toBe("AJ");
    expect(getInitials("  Cher  ")).toBe("C");
    expect(getInitials("Mary Jane Watson")).toBe("MW");
    expect(getInitials("   ")).toBe("?");
  });

  it("opens an accessible account menu with profile details and links", () => {
    renderMenu();
    const trigger = screen.getByRole("button", {
      name: "Account menu for Alex Jobseeker",
    });
    expect(trigger).toHaveTextContent("AJ");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu", { name: "Account menu" })).toBeVisible();
    expect(screen.getByText("Alex Jobseeker")).toBeVisible();
    expect(screen.getByText("alex@example.com")).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "Profile settings" }),
    ).toHaveAttribute("href", "/settings#profile");
    expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "Profile settings" }),
    ).toHaveFocus();
  });

  it("supports arrow-key navigation, Escape close, and focus restoration", async () => {
    renderMenu();
    const trigger = screen.getByRole("button", {
      name: "Account menu for Alex Jobseeker",
    });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const profile = screen.getByRole("menuitem", { name: "Profile settings" });
    const settings = screen.getByRole("menuitem", { name: "Settings" });
    const signOut = screen.getByRole("menuitem", { name: "Sign out" });
    expect(profile).toHaveFocus();

    fireEvent.keyDown(profile, { key: "ArrowDown" });
    expect(settings).toHaveFocus();
    fireEvent.keyDown(settings, { key: "End" });
    expect(signOut).toHaveFocus();
    fireEvent.keyDown(signOut, { key: "ArrowDown" });
    expect(profile).toHaveFocus();
    fireEvent.keyDown(profile, { key: "ArrowUp" });
    expect(signOut).toHaveFocus();
    fireEvent.keyDown(signOut, { key: "Home" });
    expect(profile).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it("supports opening upward with ArrowUp and closes on outside click or Tab", async () => {
    renderMenu();
    const trigger = screen.getByRole("button", {
      name: "Account menu for Alex Jobseeker",
    });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toHaveFocus();

    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeVisible();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  it("closes and calls onSignOut when Sign out is chosen", async () => {
    const props = renderMenu();
    fireEvent.click(
      screen.getByRole("button", { name: "Account menu for Alex Jobseeker" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

    expect(props.onSignOut).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  it("disables the trigger until a user is available", () => {
    renderMenu({ user: null, isLoading: true });
    expect(screen.getByRole("button", { name: "Account menu" })).toBeDisabled();
  });
});
