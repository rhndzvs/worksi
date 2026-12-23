import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  /** Reduces the vertical padding for small sections. */
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-strong-border bg-white px-6 text-center",
        compact ? "py-4" : "py-10",
        className,
      )}
    >
      {icon && (
        <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-subtle text-secondary">
          {icon}
        </span>
      )}
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-6 text-secondary">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
