import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight accessible tooltip for short labels on compact controls.
 * The trigger remains responsible for its own accessible name.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: string;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  return (
    <span className={cn("group/tooltip relative inline-flex", className)}>
      {children}
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 z-30 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white group-hover/tooltip:block group-focus-within/tooltip:block",
          side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
        )}
        role="tooltip"
      >
        {content}
      </span>
    </span>
  );
}
