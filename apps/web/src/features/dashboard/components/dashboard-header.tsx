"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { useAuth } from "@/features/auth/components/auth-provider";
import { formatGreetingDate, greetingForHour } from "../lib/greeting";

const MINUTE_MS = 60_000;

function subscribeToTime(onStoreChange: () => void) {
  const timer = window.setInterval(onStoreChange, MINUTE_MS);
  return () => window.clearInterval(timer);
}

function getTimeSnapshot() {
  return Math.floor(Date.now() / MINUTE_MS);
}

function getServerTimeSnapshot() {
  return null;
}

function useLocalTime(): Date | null {
  const minute = useSyncExternalStore(
    subscribeToTime,
    getTimeSnapshot,
    getServerTimeSnapshot,
  );
  return minute === null ? null : new Date(minute * MINUTE_MS);
}

export function DashboardHeader({ actions }: { actions: ReactNode }) {
  const { user } = useAuth();
  const now = useLocalTime();
  const name = user?.name.trim();

  let title = "Welcome!";
  if (now) {
    const greeting = greetingForHour(now.getHours());
    title = name ? `${greeting}, ${name}!` : `${greeting}!`;
  } else if (name) {
    title = `Hello, ${name}!`;
  }

  return (
    <PageHeader
      actions={actions}
      description={now ? formatGreetingDate(now) : undefined}
      title={title}
    />
  );
}
