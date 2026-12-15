"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/components/auth-provider";
import { ApiError } from "@/features/auth/lib/api";
import { currentNavigationLabel } from "./app-navigation";

interface WorkspaceHeaderProps {
  onOpenNavigation?: (trigger: HTMLButtonElement) => void;
}

export function WorkspaceHeader({ onOpenNavigation }: WorkspaceHeaderProps) {
  const { user, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sectionLabel = currentNavigationLabel(pathname);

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
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-white">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          {onOpenNavigation && (
            <button
              aria-label="Open navigation"
              className="-ml-1 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
              onClick={(event) => onOpenNavigation(event.currentTarget)}
              type="button"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
          )}
          <span className="truncate text-sm font-semibold text-foreground">
            {sectionLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden max-w-48 truncate text-sm text-secondary sm:inline">
            {isLoading ? "Loading account..." : user?.name}
          </span>
          <Button
            disabled={isLoggingOut || isLoading || !user}
            loading={isLoggingOut}
            onClick={handleLogout}
            size="md"
            type="button"
            variant="outline"
          >
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </div>
      {error && (
        <div className="border-t border-error/20 bg-error-background px-4 py-2 sm:px-6 lg:px-8">
          <p aria-live="polite" className="text-sm text-error" role="alert">
            {error}
          </p>
        </div>
      )}
    </header>
  );
}
