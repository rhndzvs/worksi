"use client";

import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type TooltipTriggerProps = {
  "aria-describedby"?: string;
};

/**
 * Lightweight accessible tooltip for short labels on compact controls.
 * The trigger keeps its own accessible name and receives `aria-describedby`
 * pointing at the tooltip content.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: string;
  children: ReactElement<TooltipTriggerProps> | ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  const tooltipId = useId();
  const trigger = isValidElement<TooltipTriggerProps>(children)
    ? cloneElement(children, {
        "aria-describedby": [children.props["aria-describedby"], tooltipId]
          .filter(Boolean)
          .join(" "),
      })
    : children;

  return (
    <span className={cn("group/tooltip relative inline-flex", className)}>
      {trigger}
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 z-30 hidden w-max max-w-64 -translate-x-1/2 whitespace-normal rounded-md bg-foreground px-2 py-1 text-left text-xs font-medium leading-4 text-white group-hover/tooltip:block group-focus-within/tooltip:block",
          side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
        )}
        id={tooltipId}
        role="tooltip"
      >
        {content}
      </span>
    </span>
  );
}
