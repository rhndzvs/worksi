"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useDismissable } from "@/hooks/use-dismissable";
import { getMenuItems, handleMenuNavigation } from "@/lib/menu-navigation";
import { cn } from "@/lib/utils";

const VIEWPORT_MARGIN = 8;
const TRIGGER_GAP = 4;

export interface ActionMenuItem {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  disabled?: boolean;
  tone?: "default" | "danger";
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  /** Accessible name, for example "More actions for Call recruiter". */
  label: string;
  /** Lets a parent return focus here after replacing the row. */
  triggerId?: string;
}

/**
 * Three-dot menu for secondary row actions. The panel is rendered in the
 * document body and kept inside the viewport, so containers never clip it.
 */
export function ActionMenu({ items, label, triggerId }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef<"first" | "last">("first");
  const menuId = useId();

  useDismissable(open, () => setOpen(false), [triggerRef, menuRef], {
    restoreFocusRef: triggerRef,
  });

  useLayoutEffect(() => {
    if (!open) return;

    function placeMenu() {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;
      const anchor = trigger.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      if (anchor.bottom < 0 || anchor.top > viewportHeight) {
        setOpen(false);
        return;
      }
      const { width, height } = menu.getBoundingClientRect();
      const maxLeft =
        document.documentElement.clientWidth - width - VIEWPORT_MARGIN;
      const below = anchor.bottom + TRIGGER_GAP;
      const fitsBelow = below + height <= viewportHeight - VIEWPORT_MARGIN;
      const top = fitsBelow ? below : anchor.top - TRIGGER_GAP - height;
      menu.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(anchor.right - width, maxLeft))}px`;
      menu.style.top = `${Math.max(VIEWPORT_MARGIN, top)}px`;
    }

    placeMenu();
    window.addEventListener("scroll", placeMenu, true);
    window.addEventListener("resize", placeMenu);
    return () => {
      window.removeEventListener("scroll", placeMenu, true);
      window.removeEventListener("resize", placeMenu);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const menuItems = getMenuItems(menuRef.current);
    const target =
      initialFocusRef.current === "last" ? menuItems.at(-1) : menuItems[0];
    target?.focus({ preventScroll: true });
  }, [open]);

  function openMenu(position: "first" | "last") {
    initialFocusRef.current = position;
    setOpen(true);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    openMenu(event.key === "ArrowUp" ? "last" : "first");
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      // Continue the tab order from the trigger, not from the end of the body.
      triggerRef.current?.focus();
      setOpen(false);
      return;
    }
    handleMenuNavigation(event, menuRef.current);
  }

  return (
    <>
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "w-8 !px-0",
        })}
        id={triggerId}
        onClick={() => (open ? setOpen(false) : openMenu("first"))}
        onKeyDown={handleTriggerKeyDown}
        ref={triggerRef}
        type="button"
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </button>
      {open &&
        createPortal(
          <div
            aria-label={label}
            className="fixed left-0 top-0 z-50 max-h-[calc(100dvh-1rem)] w-48 overflow-y-auto rounded-xl border border-border bg-white p-1.5"
            id={menuId}
            onKeyDown={handleMenuKeyDown}
            ref={menuRef}
            role="menu"
          >
            {items.map(({ disabled, icon: Icon, label: itemLabel, onSelect, tone }) => (
              <button
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50",
                  tone === "danger"
                    ? "text-error hover:bg-error-background focus-visible:bg-error-background"
                    : "text-foreground hover:bg-subtle focus-visible:bg-subtle",
                )}
                disabled={disabled}
                key={itemLabel}
                onClick={() => {
                  // Focus first so a dialog opened here returns to the trigger.
                  triggerRef.current?.focus();
                  setOpen(false);
                  onSelect();
                }}
                role="menuitem"
                tabIndex={-1}
                type="button"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {itemLabel}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
