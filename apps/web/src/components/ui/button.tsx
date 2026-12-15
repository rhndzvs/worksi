import type { ComponentProps } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "destructive-outline"
  | "link";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
  secondary:
    "bg-muted text-foreground hover:bg-border active:bg-strong-border",
  outline:
    "border border-border bg-white text-foreground hover:bg-subtle active:bg-muted",
  ghost: "text-secondary hover:bg-subtle hover:text-foreground active:bg-muted",
  destructive: "bg-error text-white hover:bg-error/90 active:bg-error/90",
  "destructive-outline":
    "border border-error/40 bg-white text-error hover:bg-error-background active:bg-error-background",
  link: "h-auto min-h-0 px-0 py-0 text-primary underline-offset-4 hover:text-primary-hover hover:underline",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-md px-3 text-xs",
  md: "h-10 gap-2 rounded-lg px-4 text-sm",
  lg: "h-11 gap-2 rounded-lg px-5 text-sm",
  icon: "size-10 rounded-lg",
};

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

interface ButtonProps
  extends ComponentProps<"button">,
    ButtonStyleOptions {
  loading?: boolean;
}

function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      aria-busy={loading || undefined}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      type={type}
      {...props}
    >
      {loading && (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      )}
      {children}
    </button>
  );
}

export { Button };
