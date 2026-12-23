"use client";

import {
  cloneElement,
  isValidElement,
  useId,
  useRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type TooltipTriggerProps = {
  "aria-describedby"?: string;
};

const VIEWPORT_MARGIN = 8;

/**
 * Lightweight accessible tooltip for short labels on compact controls.
 * The trigger keeps its own accessible name and receives `aria-describedby`
 * pointing at the tooltip content. It is centered on the trigger and shifts
 * sideways when needed to stay inside the viewport.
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
  const tooltipRef = useRef<HTMLSpanElement>(null);

  function keepInViewport() {
    const tooltip = tooltipRef.current;
    if (!tooltip) return;
    tooltip.style.marginLeft = "0px";
    const { left, right } = tooltip.getBoundingClientRect();
    const maxRight = document.documentElement.clientWidth - VIEWPORT_MARGIN;
    const shift = Math.max(
      VIEWPORT_MARGIN - left,
      Math.min(0, maxRight - right),
    );
    tooltip.style.marginLeft = `${shift}px`;
  }

  const trigger = isValidElement<TooltipTriggerProps>(children)
    ? cloneElement(children, {
        "aria-describedby": [children.props["aria-describedby"], tooltipId]
          .filter(Boolean)
          .join(" "),
      })
    : children;

  return (
    <span
      className={cn("group/tooltip relative inline-flex", className)}
      onFocus={keepInViewport}
      onMouseEnter={keepInViewport}
    >
      {trigger}
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 z-30 hidden w-max max-w-64 -translate-x-1/2 whitespace-normal rounded-md bg-foreground px-2 py-1 text-left text-xs font-medium leading-4 text-white group-hover/tooltip:block group-focus-within/tooltip:block",
          side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
        )}
        id={tooltipId}
        ref={tooltipRef}
        role="tooltip"
      >
        {content}
      </span>
    </span>
  );
}
