"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { ApiError } from "@/features/auth/lib/api";
import { ConfirmDialog } from "./confirm-dialog";
import { GlobalSearch } from "./global-search";
import { NotificationsMenu } from "./notifications-menu";
import { ProfileMenu } from "./profile-menu";

interface WorkspaceHeaderProps {
  onOpenNavigation?: (trigger: HTMLButtonElement) => void;
}

export function WorkspaceHeader({ onOpenNavigation }: WorkspaceHeaderProps) {
  const { user, isLoading, logout } = useAuth();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function closeSignOutDialog() {
    if (!isLoggingOut) setConfirmingSignOut(false);
  }

  async function handleLogout() {
    if (isLoggingOut) return;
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
      // Errors are reported in the header banner, so the dialog always closes.
      setConfirmingSignOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 bg-white">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex h-full min-w-0 flex-1 items-center gap-2">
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
          <GlobalSearch />
        </div>

        <div className="flex h-full shrink-0 items-center gap-1 sm:gap-2">
          <NotificationsMenu />
          <ProfileMenu
            isLoading={isLoading}
            onSignOut={() => setConfirmingSignOut(true)}
            user={user}
          />
        </div>
      </div>
      {error && (
        <div className="border-b border-error/20 bg-error-background px-4 py-2 sm:px-6 lg:px-8">
          <p aria-live="polite" className="text-sm text-error" role="alert">
            {error}
          </p>
        </div>
      )}
      <ConfirmDialog
        confirmLabel="Sign out"
        description="You'll need to sign in again to access your account."
        focusCancel
        onClose={closeSignOutDialog}
        onConfirm={() => {
          void handleLogout();
        }}
        open={confirmingSignOut}
        pending={isLoggingOut}
        pendingLabel="Signing out..."
        title="Sign out?"
        tone="primary"
      />
    </header>
  );
}
