import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const inputClasses = cn(
  "flex h-10 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground",
  "placeholder:text-muted-foreground transition-colors",
  "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60",
  "aria-invalid:border-error aria-invalid:focus-visible:ring-error/20",
  "file:mr-3 file:rounded-md file:border file:border-border file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground",
);

function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(inputClasses, className)}
      type={type}
      {...props}
    />
  );
}

export { Input };
