import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const CONTENT_WIDTH_CLASSES = {
  narrow: "max-w-3xl",
  wide: "max-w-none",
} as const;

interface PageContainerProps extends ComponentProps<"main"> {
  width: keyof typeof CONTENT_WIDTH_CLASSES;
}

/**
 * Shared page wrapper for authenticated screens. It owns the main landmark and
 * responsive padding. The outer frame is the same for every page, so narrow
 * and wide content start at the same left edge. `className` styles the content.
 */
function PageContainer({
  width,
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <main
      className="mx-auto w-full max-w-7xl px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8 lg:py-10"
      {...props}
    >
      <div className={cn(CONTENT_WIDTH_CLASSES[width], className)}>
        {children}
      </div>
    </main>
  );
}

export { PageContainer };
