import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const WIDTH_CLASSES = {
  narrow: "max-w-3xl",
  default: "max-w-5xl",
  wide: "max-w-7xl",
} as const;

interface PageContainerProps extends ComponentProps<"main"> {
  width?: keyof typeof WIDTH_CLASSES;
}

/**
 * Shared page wrapper for authenticated screens. It owns the main landmark,
 * responsive horizontal padding, and vertical rhythm for a route.
 */
function PageContainer({
  width = "default",
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <main
      className={cn(
        "mx-auto w-full px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8 lg:py-10",
        WIDTH_CLASSES[width],
        className,
      )}
      {...props}
    >
      {children}
    </main>
  );
}

export { PageContainer };
