import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardHeader } from "./dashboard-header";

const auth = vi.hoisted(() => ({
  user: null as { name: string } | null,
}));

vi.mock("@/features/auth/components/auth-provider", () => ({
  useAuth: () => auth,
}));

describe("DashboardHeader greeting", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    auth.user = null;
  });

  it("greets by time of day with and without a name", () => {
    const { rerender } = render(<DashboardHeader actions={null} />);
    expect(
      screen.getByRole("heading", { name: "Good morning!" }),
    ).toBeVisible();

    auth.user = { name: "Alex" };
    rerender(<DashboardHeader actions={null} />);
    expect(
      screen.getByRole("heading", { name: "Good morning, Alex!" }),
    ).toBeVisible();
  });

  it("falls back when local time is unavailable during server rendering", () => {
    expect(renderToStaticMarkup(<DashboardHeader actions={null} />)).toContain(
      ">Welcome!</h1>",
    );

    auth.user = { name: "Alex" };
    expect(renderToStaticMarkup(<DashboardHeader actions={null} />)).toContain(
      ">Hello, Alex!</h1>",
    );
  });
});
