import { describe, expect, it } from "vitest";
import { APP_NAVIGATION, isNavigationItemActive } from "./app-navigation";

describe("app navigation helpers", () => {
  const items = APP_NAVIGATION.flatMap((group) => group.items);

  it("matches the dashboard only on its exact route", () => {
    const dashboard = items.find((item) => item.href === "/app");
    expect(dashboard).toBeDefined();
    expect(isNavigationItemActive(dashboard!, "/app")).toBe(true);
    expect(isNavigationItemActive(dashboard!, "/app/applications")).toBe(false);
  });

  it("matches section routes and their detail pages", () => {
    const applications = items.find(
      (item) => item.href === "/app/applications",
    );
    expect(applications).toBeDefined();
    expect(isNavigationItemActive(applications!, "/app/applications")).toBe(true);
    expect(
      isNavigationItemActive(applications!, "/app/applications/abc/edit"),
    ).toBe(true);
    expect(isNavigationItemActive(applications!, "/app/tasks")).toBe(false);
  });

  it("keeps account and settings links out of the sidebar navigation", () => {
    expect(items.some((item) => item.href.startsWith("/settings"))).toBe(false);
    expect(APP_NAVIGATION.map((group) => group.label)).toEqual([
      "Overview",
      "Job search",
      "Library",
    ]);
  });
});
