import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("Worksi home page", () => {
  it("introduces Worksi and accurately describes what it helps organize", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: "A little more clarity in your job search.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Account" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Worksi is a job application and career management workspace for tracking applications, interviews, tasks, contacts, and documents in one organized place.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("One organized workspace for your job search"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/workflows are not available yet/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/project foundation in progress/i),
    ).not.toBeInTheDocument();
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
