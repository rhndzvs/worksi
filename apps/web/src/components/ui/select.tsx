import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Native select styled to match Worksi form controls.
 * Native selects keep keyboard, screen-reader, and mobile behavior reliable.
 */
function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-border bg-white px-3 pr-8 text-sm text-foreground transition-colors",
        "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
        "disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export { Select };
