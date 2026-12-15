import { describe, expect, it } from "vitest";
import {
  APP_NAVIGATION,
  currentNavigationLabel,
  isNavigationItemActive,
} from "./app-navigation";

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

  it("returns a readable label for the current section", () => {
    expect(currentNavigationLabel("/app")).toBe("Dashboard");
    expect(currentNavigationLabel("/app/applications/abc")).toBe("Applications");
    expect(currentNavigationLabel("/app/data-export")).toBe("Data export");
    expect(currentNavigationLabel("/settings")).toBe("Settings");
    expect(currentNavigationLabel("/unknown")).toBe("Workspace");
  });
});
