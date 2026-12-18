import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title: string;
  description?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  actions?: ReactNode;
  headingAs?: "h1" | "h2";
  className?: string;
}

/**
 * Standard error placeholder for a page-level or card-level region.
 * Renders an optional retry control plus any additional actions.
 */
export function ErrorState({
  title,
  description = "Please check your connection and try again.",
  onRetry,
  retrying = false,
  actions,
  headingAs: Heading = "h2",
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-white px-6 py-10 text-center",
        className,
      )}
      role="alert"
    >
      <Heading className="text-base font-semibold text-foreground">
        {title}
      </Heading>
      <p className="mt-1.5 text-sm leading-6 text-secondary">{description}</p>
      {(onRetry || actions) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button
              loading={retrying}
              onClick={onRetry}
              size="sm"
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
