import { afterEach, describe, expect, it, vi } from "vitest";
import { dashboardPath } from "./query";

function mockTimeZone(timeZone: string | undefined) {
  const options = new Intl.DateTimeFormat().resolvedOptions();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    ...options,
    timeZone: timeZone as string,
  });
}

describe("dashboard request path", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends the browser timezone", () => {
    mockTimeZone("Asia/Manila");
    expect(dashboardPath()).toBe("/dashboard?timezone=Asia%2FManila");
  });

  it("encodes special characters in the timezone", () => {
    mockTimeZone("Etc/GMT+5");
    expect(dashboardPath()).toBe("/dashboard?timezone=Etc%2FGMT%2B5");
  });

  it("leaves the timezone out when the browser does not report one", () => {
    mockTimeZone(undefined);
    expect(dashboardPath()).toBe("/dashboard");
  });
});
