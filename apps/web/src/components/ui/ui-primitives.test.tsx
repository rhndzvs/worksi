import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "./badge";
import { Button, buttonVariants } from "./button";
import { Dialog } from "./dialog";
import { Input } from "./input";
import { Select } from "./select";
import { Textarea } from "./textarea";

describe("UI primitives", () => {
  it("renders buttons with a safe default type and loading state", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button onClick={onClick}>Save changes</Button>,
    );
    const button = screen.getByRole("button", { name: "Save changes" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button loading onClick={onClick}>
        Save changes
      </Button>,
    );
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("exposes button style helpers for link-based actions", () => {
    expect(buttonVariants({ variant: "outline", size: "sm" })).toContain(
      "border-border",
    );
    expect(buttonVariants({ variant: "destructive" })).toContain("bg-error");
  });

  it("renders form controls and forwards attributes", () => {
    render(
      <form>
        <label htmlFor="name">Name</label>
        <Input aria-invalid="true" id="name" placeholder="Your name" />
        <label htmlFor="status">Status</label>
        <Select defaultValue="applied" id="status">
          <option value="saved">Saved</option>
          <option value="applied">Applied</option>
        </Select>
        <label htmlFor="notes">Notes</label>
        <Textarea id="notes" placeholder="Add notes" />
      </form>,
    );

    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Status")).toHaveValue("applied");
    expect(screen.getByLabelText("Notes")).toHaveAttribute(
      "placeholder",
      "Add notes",
    );
  });

  it("renders status badges and empty states", () => {
    render(
      <EmptyState
        action={<Button>Add application</Button>}
        description="Add an opportunity to get started."
        title="No applications yet"
      />,
    );
    expect(
      screen.getByRole("heading", { name: "No applications yet" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Add application" })).toBeVisible();
  });

  it("renders badges with content", () => {
    render(<Badge variant="success">Offer</Badge>);
    expect(screen.getByText("Offer")).toBeVisible();
  });

  it("reduces empty state padding only when compact", () => {
    const { container, rerender } = render(<EmptyState title="Nothing here" />);
    expect(container.firstChild).toHaveClass("py-10");
    rerender(<EmptyState compact title="Nothing here" />);
    expect(container.firstChild).toHaveClass("py-4");
    expect(container.firstChild).not.toHaveClass("py-10");
  });

  it("renders a page header with description and actions", () => {
    render(
      <PageHeader
        actions={<Button>Add task</Button>}
        description="Keep follow-ups moving."
        eyebrow="Job search"
        title="Tasks"
      />,
    );
    expect(screen.getByRole("heading", { name: "Tasks" })).toBeVisible();
    expect(screen.getByText("Keep follow-ups moving.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add task" })).toBeVisible();
  });

  it("renders dialogs outside their parent so its spacing cannot offset them", () => {
    const { container } = render(
      <div className="space-y-8">
        <p>Page content</p>
        <Dialog onClose={vi.fn()} open title="Add task" />
      </div>,
    );
    const dialog = screen.getByRole("dialog", { name: "Add task" });
    expect(container).not.toContainElement(dialog);
    expect(dialog.parentElement?.parentElement).toBe(document.body);
  });

  it("closes dialogs on Escape and via the close button", () => {
    const onClose = vi.fn();
    render(
      <Dialog
        description="This cannot be undone."
        onClose={onClose}
        open
        title="Delete item?"
      >
        Dialog body
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Delete item?" })).toHaveAttribute(
      "aria-modal",
      "true",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders confirmation dialogs with error and pending states", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const props = {
      confirmLabel: "Delete application",
      description: "This removes the application.",
      error: "Unable to delete.",
      onClose,
      onConfirm,
      open: true,
      pendingLabel: "Deleting...",
      title: "Delete this application?",
    };
    const { rerender } = render(<ConfirmDialog {...props} pending />);

    expect(
      screen.getByRole("alertdialog", { name: "Delete this application?" }),
    ).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to delete.");
    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    rerender(<ConfirmDialog {...props} error={null} pending={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Delete application" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("supports a primary confirmation that focuses Cancel first", () => {
    const props = {
      confirmLabel: "Continue",
      description: "Please confirm.",
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      open: true,
      title: "Continue?",
    };
    const { unmount } = render(<ConfirmDialog {...props} />);
    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Continue" })).toHaveClass(
      "bg-error",
    );
    unmount();

    render(<ConfirmDialog {...props} focusCancel tone="primary" />);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Continue" })).toHaveClass(
      "bg-primary",
    );
  });
});
