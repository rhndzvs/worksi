import { Info } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

/** Small info control that explains the label beside it. */
export function InfoTooltip({
  content,
  label,
}: {
  content: string;
  label: string;
}) {
  return (
    <Tooltip content={content}>
      <button
        aria-label={`About ${label.toLowerCase()}`}
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        type="button"
      >
        <Info aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
      </button>
    </Tooltip>
  );
}
