import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  label: string;
  className?: string;
}

/**
 * Standard loading placeholder for a page-level or card-level region.
 * Announces politely so screen readers know content is on the way.
 */
export function LoadingState({ label, className }: LoadingStateProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-12",
        className,
      )}
      role="status"
    >
      <Loader2
        aria-hidden="true"
        className="size-4 animate-spin text-secondary"
      />
      <p className="text-sm text-secondary">{label}</p>
    </div>
  );
}
