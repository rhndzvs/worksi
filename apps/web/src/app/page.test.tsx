import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("Worksi home page", () => {
  it("introduces Worksi and makes its development status clear", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: "A little more clarity in your job search.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Account" })).toBeInTheDocument();
    expect(
      screen.getByText("The product is in development; workflows are not available yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: "Built around the things that matter.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.getByRole("link", { name: "Create account" }),
    ).toHaveAttribute("href", "/register");
  });
});
