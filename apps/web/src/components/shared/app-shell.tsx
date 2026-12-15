"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { cn } from "@/lib/utils";
import {
  APP_NAVIGATION,
  isNavigationItemActive,
} from "./app-navigation";
import { WorkspaceHeader } from "./workspace-header";

function SidebarNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label="Workspace navigation"
      className="flex-1 overflow-y-auto px-3 py-4"
    >
      {APP_NAVIGATION.map((group) => (
        <div className="mb-5 last:mb-0" key={group.label}>
          <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isNavigationItemActive(item, pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      active
                        ? "bg-primary-light text-primary"
                        : "text-secondary hover:bg-subtle hover:text-foreground",
                    )}
                    href={item.href}
                    onClick={onNavigate}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-4 shrink-0"
                      strokeWidth={active ? 2 : 1.8}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      (openTriggerRef.current ?? previousFocus)?.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-subtle">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary focus:ring-2 focus:ring-primary"
        href="#main-content"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-white lg:flex">
          <div className="flex h-16 items-center border-b border-border px-5">
            <Brand href="/app" />
          </div>
          <SidebarNavigation pathname={pathname} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <WorkspaceHeader
            onOpenNavigation={(trigger) => {
              openTriggerRef.current = trigger;
              setMobileOpen(true);
            }}
          />
          <div className="flex-1 focus:outline-none" id="main-content" tabIndex={-1}>
            {children}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div
          aria-label="Navigation"
          aria-modal="true"
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-foreground/30"
            onClick={() => setMobileOpen(false)}
          />
          <div
            className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-white focus:outline-none"
            ref={panelRef}
            tabIndex={-1}
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Brand href="/app" onClick={() => setMobileOpen(false)} />
              <button
                aria-label="Close navigation"
                className="inline-flex size-10 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => setMobileOpen(false)}
                ref={closeButtonRef}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <SidebarNavigation
              onNavigate={() => setMobileOpen(false)}
              pathname={pathname}
            />
          </div>
        </div>
      )}
    </div>
  );
}
