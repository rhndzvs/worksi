import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((destination: string): never => {
    throw new Error(`REDIRECT:${destination}`);
  }),
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));

import { requireUser } from "./server";
import { getSafeRedirectPath } from "./redirect";

describe("server authentication guard", () => {
  it("redirects unauthenticated users to login with a safe destination", async () => {
    await expect(requireUser("/settings")).rejects.toThrow(
      "REDIRECT:/login?next=%2Fsettings",
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/login?next=%2Fsettings");
  });

  it("rejects external and auth-loop redirect destinations", () => {
    expect(getSafeRedirectPath("https://example.com")).toBe("/app");
    expect(getSafeRedirectPath("//example.com")).toBe("/app");
    expect(getSafeRedirectPath("/login?next=/settings")).toBe("/app");
    expect(getSafeRedirectPath("/settings?tab=profile")).toBe(
      "/settings?tab=profile",
    );
  });
});
