"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bell, Loader2 } from "lucide-react";
import { apiRequest } from "@/features/auth/lib/api";
import { useAuth } from "@/features/auth/components/auth-provider";
import {
  DASHBOARD_QUERY_KEY,
  type DashboardResponse,
} from "@/features/dashboard/types";
import { formatActivityDateTime } from "@/features/dashboard/lib/format";
import { buildDashboardNotifications } from "@/features/dashboard/lib/notifications";
import { useDismissable } from "@/hooks/use-dismissable";

export function NotificationsMenu() {
  const { user, isLoading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [seenSignature, setSeenSignature] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const query = useQuery<DashboardResponse>({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: async () => (await apiRequest<DashboardResponse>("/dashboard")).data,
    retry: false,
    enabled: Boolean(user) && !authLoading,
  });
  const loading = authLoading || query.isLoading;

  const notifications = query.data
    ? buildDashboardNotifications(query.data)
    : [];
  const signature = notifications.map((item) => item.id).join("|");
  const hasUnread =
    notifications.length > 0 && seenSignature !== signature && !open;

  function closePanel() {
    if (signature) setSeenSignature(signature);
    setOpen(false);
  }

  useDismissable(open, closePanel, [containerRef], {
    restoreFocusRef: triggerRef,
  });

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
  }, [open]);

  const triggerLabel = hasUnread
    ? `Notifications, ${notifications.length} unread`
    : "Notifications";

  return (
    <div className="relative flex h-full items-center" ref={containerRef}>
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        className="relative inline-flex size-10 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => (open ? closePanel() : setOpen(true))}
        ref={triggerRef}
        type="button"
      >
        <Bell aria-hidden="true" className="size-5" strokeWidth={1.8} />
        {hasUnread && (
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-white"
          />
        )}
      </button>

      {open && (
        <div
          aria-label="Notifications"
          className="fixed right-4 top-[4.5rem] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-white focus:outline-none sm:absolute sm:right-0 sm:top-full sm:mt-2"
          id={panelId}
          ref={panelRef}
          role="dialog"
          tabIndex={-1}
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">
              Notifications
            </h2>
            {notifications.length > 0 && (
              <span className="text-xs font-medium tabular-nums text-secondary">
                {notifications.length}
              </span>
            )}
          </div>

          <div className="max-h-[min(26rem,calc(100vh-9rem))] overflow-y-auto">
            {loading && (
              <div
                className="flex items-center gap-2 px-4 py-6 text-sm text-secondary"
                role="status"
              >
                <Loader2
                  aria-hidden="true"
                  className="size-4 animate-spin text-secondary"
                />
                Loading notifications...
              </div>
            )}

            {query.isError && (
              <div className="px-4 py-4" role="alert">
                <p className="text-sm text-error">
                  Unable to load notifications.
                </p>
                <button
                  className="mt-2 text-sm font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  onClick={() => {
                    void query.refetch();
                  }}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && query.isSuccess && notifications.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-secondary">
                You&apos;re all caught up.
              </p>
            )}

            {query.isSuccess && notifications.length > 0 && (
              <ul className="divide-y divide-border">
                {notifications.map((item) => (
                  <li key={item.id}>
                    <Link
                      className="block px-4 py-3 transition-colors hover:bg-subtle/70 focus-visible:bg-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                      href={item.href}
                      onClick={closePanel}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0 break-words text-sm font-medium leading-5 text-foreground">
                          {item.title}
                        </span>
                        {item.date && (
                          <time
                            className="shrink-0 whitespace-nowrap text-xs leading-5 text-secondary"
                            dateTime={item.date}
                          >
                            {formatActivityDateTime(item.date)}
                          </time>
                        )}
                      </span>
                      <span className="mt-0.5 block break-words text-xs leading-5 text-secondary">
                        {item.label}
                        {item.detail ? ` · ${item.detail}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="border-t border-border px-4 py-2 text-xs leading-5 text-secondary">
            From your tasks and upcoming events.
          </p>
        </div>
      )}
    </div>
  );
}
