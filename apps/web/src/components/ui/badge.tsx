import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "outline";

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-muted text-secondary",
  primary: "bg-primary-light text-primary",
  info: "bg-info-background text-info",
  success: "bg-success-background text-success",
  warning: "bg-warning-background text-warning",
  error: "bg-error-background text-error",
  outline: "border border-border bg-white text-secondary",
};

interface BadgeProps extends ComponentProps<"span"> {
  variant?: BadgeVariant;
}

function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
