import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageContainer } from "./page-container";

describe("PageContainer", () => {
  it("uses the same outer frame for both widths and limits only narrow content", () => {
    const { rerender } = render(
      <PageContainer className="space-y-6" width="wide">
        <p>Content</p>
      </PageContainer>,
    );
    const wideFrame = screen.getByRole("main").className;
    expect(screen.getByText("Content").parentElement).not.toHaveClass("max-w-3xl");

    rerender(
      <PageContainer className="space-y-6" width="narrow">
        <p>Content</p>
      </PageContainer>,
    );
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main").className).toBe(wideFrame);
    const content = screen.getByText("Content").parentElement;
    expect(content).toHaveClass("max-w-3xl", "space-y-6");
    expect(content).not.toHaveClass("mx-auto");
  });
});
