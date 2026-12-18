"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { Loader2, LogOut, Settings, UserRound } from "lucide-react";
import type { User } from "@/features/auth/types";
import { useDismissable } from "@/hooks/use-dismissable";
import { cn } from "@/lib/utils";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

const MENU_ITEM_SELECTOR =
  'a[role="menuitem"], button[role="menuitem"]:not(:disabled)';

function menuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR));
}

interface ProfileMenuProps {
  user: User | null;
  isLoading: boolean;
  isLoggingOut: boolean;
  onSignOut: () => void;
}

export function ProfileMenu({
  user,
  isLoading,
  isLoggingOut,
  onSignOut,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<"first" | "last">("first");
  const menuId = useId();

  useDismissable(open, () => setOpen(false), [containerRef], {
    restoreFocusRef: triggerRef,
  });

  useEffect(() => {
    if (!open) return;
    const items = menuItems(menuRef.current);
    const target =
      pendingFocusRef.current === "last" ? items[items.length - 1] : items[0];
    target?.focus();
  }, [open]);

  function openMenu(position: "first" | "last" = "first") {
    pendingFocusRef.current = position;
    setOpen(true);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu("last");
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }
    const items = menuItems(menuRef.current);
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex = 0;
    if (event.key === "End") {
      nextIndex = items.length - 1;
    } else if (event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
    }
    items[nextIndex]?.focus();
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && !containerRef.current?.contains(next)) {
      setOpen(false);
    }
  }

  const initials = user ? getInitials(user.name) : null;
  const triggerLabel = user
    ? `Account menu for ${user.name}`
    : "Account menu";

  return (
    <div
      className="relative flex h-full items-center"
      onBlur={handleBlur}
      ref={containerRef}
    >
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={triggerLabel}
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          user
            ? "bg-primary-light text-primary hover:bg-primary/15"
            : "cursor-not-allowed bg-subtle text-muted-foreground",
        )}
        disabled={isLoading || !user}
        onClick={() => (open ? setOpen(false) : openMenu("first"))}
        onKeyDown={handleTriggerKeyDown}
        ref={triggerRef}
        type="button"
      >
        {initials ?? <UserRound aria-hidden="true" className="size-4" />}
      </button>

      {open && user && (
        <div
          aria-label="Account menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-1.5"
          id={menuId}
          onKeyDown={handleMenuKeyDown}
          ref={menuRef}
          role="menu"
        >
          <div className="flex items-center gap-3 px-2 py-2">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="break-all text-xs leading-5 text-secondary">
                {user.email}
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="my-1 h-px bg-border"
            role="presentation"
          />

          <div className="space-y-0.5">
            <Link
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="/settings#profile"
              onClick={() => setOpen(false)}
              role="menuitem"
              tabIndex={-1}
            >
              <UserRound
                aria-hidden="true"
                className="size-4 shrink-0 text-secondary"
                strokeWidth={1.8}
              />
              Profile settings
            </Link>
            <Link
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="/settings"
              onClick={() => setOpen(false)}
              role="menuitem"
              tabIndex={-1}
            >
              <Settings
                aria-hidden="true"
                className="size-4 shrink-0 text-secondary"
                strokeWidth={1.8}
              />
              Settings
            </Link>
            <div
              aria-hidden="true"
              className="my-1 h-px bg-border"
              role="presentation"
            />
            <button
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isLoggingOut}
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              role="menuitem"
              tabIndex={-1}
              type="button"
            >
              {isLoggingOut ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin text-secondary"
                />
              ) : (
                <LogOut
                  aria-hidden="true"
                  className="size-4 shrink-0 text-secondary"
                  strokeWidth={1.8}
                />
              )}
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
