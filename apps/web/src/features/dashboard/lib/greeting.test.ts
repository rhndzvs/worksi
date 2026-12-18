import { describe, expect, it } from "vitest";
import {
  formatGreetingDate,
  greetingForHour,
  greetingPeriodForHour,
  localDateValue,
} from "./greeting";

describe("dashboard greeting helpers", () => {
  it("classifies local hours into morning, afternoon, and evening", () => {
    expect(greetingPeriodForHour(5)).toBe("morning");
    expect(greetingPeriodForHour(11)).toBe("morning");
    expect(greetingPeriodForHour(12)).toBe("afternoon");
    expect(greetingPeriodForHour(17)).toBe("afternoon");
    expect(greetingPeriodForHour(18)).toBe("evening");
    expect(greetingPeriodForHour(23)).toBe("evening");
    expect(greetingPeriodForHour(0)).toBe("evening");
    expect(greetingPeriodForHour(4)).toBe("evening");
  });

  it("builds the greeting phrase for an hour", () => {
    expect(greetingForHour(6)).toBe("Good morning");
    expect(greetingForHour(13)).toBe("Good afternoon");
    expect(greetingForHour(21)).toBe("Good evening");
  });

  it("formats a calendar date and local date value", () => {
    const date = new Date(2026, 11, 18, 9, 0, 0);
    expect(formatGreetingDate(date)).toContain("2026");
    expect(formatGreetingDate(date)).toContain("18");
    expect(localDateValue(date)).toBe("2026-12-18");
  });
});
