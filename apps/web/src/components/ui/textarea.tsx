import type { ComponentProps } from "react";
import { inputClasses } from "./input";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(inputClasses, "h-auto min-h-24 resize-y py-2", className)}
      {...props}
    />
  );
}

export { Textarea };
