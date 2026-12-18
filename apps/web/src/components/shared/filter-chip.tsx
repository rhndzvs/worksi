import { X } from "lucide-react";

interface FilterChipProps {
  label: string;
  onRemove: () => void;
  removeLabel: string;
}

/**
 * Removable chip summarizing one active filter.
 */
export function FilterChip({ label, onRemove, removeLabel }: FilterChipProps) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary-light py-1 pl-2.5 pr-1 text-xs font-medium text-primary">
      <span className="max-w-[220px] truncate">{label}</span>
      <button
        aria-label={removeLabel}
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-3" />
      </button>
    </span>
  );
}
