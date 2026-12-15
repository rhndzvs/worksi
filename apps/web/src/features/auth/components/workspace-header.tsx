"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "./auth-provider";
import { ApiError } from "../lib/api";

export function WorkspaceHeader() {
  const { user, isLoading, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setError(null);
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (logoutError) {
      setError(
        logoutError instanceof ApiError
          ? logoutError.message
          : "Unable to sign out. Please try again.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4 sm:px-8">
        <Link className="text-base font-semibold tracking-tight" href="/app">
          worksi
        </Link>
        <nav
          aria-label="Account navigation"
          className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-2 sm:gap-4"
        >
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app"
          >
            Dashboard
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app/applications"
          >
            Applications
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app/tasks"
          >
            Tasks
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app/contacts"
          >
            Contacts
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app/documents"
          >
            Documents
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/app/data-export"
          >
            Data export
          </Link>
          <Link
            className="text-sm text-secondary hover:text-foreground"
            href="/settings"
          >
            Account settings
          </Link>
          <span className="hidden text-sm text-secondary sm:inline">
            {isLoading ? "Loading account..." : user?.name}
          </span>
          <button
            className="rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isLoggingOut || isLoading || !user}
            onClick={handleLogout}
            type="button"
          >
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </button>
        </nav>
      </div>
      {error && (
        <p aria-live="polite" className="mx-auto max-w-6xl px-6 pb-3 text-sm text-error sm:px-8" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}
