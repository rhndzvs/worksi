import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { ActionMenu } from "./action-menu";

function renderMenu() {
  const onEdit = vi.fn();
  const view = render(
    <div>
      <ActionMenu
        items={[
          { label: "Edit", icon: Pencil, onSelect: onEdit },
          { label: "Delete", icon: Trash2, onSelect: vi.fn(), tone: "danger" },
        ]}
        label="More actions for Call recruiter"
      />
      <p>Outside</p>
    </div>,
  );
  const trigger = screen.getByRole("button", {
    name: "More actions for Call recruiter",
  });
  return { onEdit, trigger, ...view };
}

describe("ActionMenu", () => {
  it("opens outside its container so it cannot be clipped", () => {
    const { container, trigger } = renderMenu();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(container).not.toContainElement(screen.getByRole("menu"));
  });

  it("supports arrow, Home, End, and Escape keys", () => {
    const { trigger } = renderMenu();
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    const remove = screen.getByRole("menuitem", { name: "Delete" });
    expect(remove).toHaveFocus();
    fireEvent.keyDown(remove, { key: "ArrowDown" });
    expect(edit).toHaveFocus();
    fireEvent.keyDown(edit, { key: "End" });
    expect(remove).toHaveFocus();
    fireEvent.keyDown(remove, { key: "Home" });
    expect(edit).toHaveFocus();
    fireEvent.keyDown(edit, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on outside click and on Tab", () => {
    const { trigger } = renderMenu();
    fireEvent.click(trigger);
    // jsdom has no PointerEvent, so dispatch the event by name.
    fireEvent(
      screen.getByText("Outside"),
      new Event("pointerdown", { bubbles: true }),
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Edit" }), {
      key: "Tab",
    });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("runs the selected action once and closes", () => {
    const { onEdit, trigger } = renderMenu();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("returns focus to the menu button after a dialog it opened closes", async () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <ActionMenu
            items={[
              { label: "Edit", icon: Pencil, onSelect: () => setOpen(true) },
            ]}
            label="More actions"
          />
          <Dialog onClose={() => setOpen(false)} open={open} title="Edit task" />
        </>
      );
    }
    render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus(),
    );
  });
});
