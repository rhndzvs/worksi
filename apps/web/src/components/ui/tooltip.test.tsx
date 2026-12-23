import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Tooltip } from "./tooltip";

function renderTooltip(left: number, right: number) {
  render(
    <Tooltip content="Helpful hint">
      <button type="button">About</button>
    </Tooltip>,
  );
  const tooltip = screen.getByText("Helpful hint");
  vi.spyOn(tooltip, "getBoundingClientRect").mockReturnValue({
    left,
    right,
  } as DOMRect);
  return { tooltip, trigger: screen.getByRole("button", { name: "About" }) };
}

describe("Tooltip", () => {
  beforeEach(() => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      360,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("describes its trigger and stays centered when it fits", () => {
    const { tooltip, trigger } = renderTooltip(50, 300);
    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
    fireEvent.mouseEnter(trigger);
    expect(tooltip.style.marginLeft).toBe("0px");
  });

  it("shifts right on hover when it would cross the left edge", () => {
    const { tooltip, trigger } = renderTooltip(-30, 226);
    fireEvent.mouseEnter(trigger);
    expect(tooltip.style.marginLeft).toBe("38px");
  });

  it("shifts left on keyboard focus when it would cross the right edge", () => {
    const { tooltip, trigger } = renderTooltip(180, 436);
    fireEvent.focus(trigger);
    expect(tooltip.style.marginLeft).toBe("-84px");
  });
});
