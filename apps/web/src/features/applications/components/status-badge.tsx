import { cn } from "@/lib/utils";
import type { ApplicationStatus } from "../types";
import { statusLabel } from "../types";

const STATUS_BADGE_CLASSES: Record<ApplicationStatus, string> = {
  saved: "bg-muted text-slate-700",
  applied: "bg-info-background text-info",
  screening: "bg-violet-50 text-violet-700",
  interview: "bg-indigo-50 text-indigo-700",
  assessment: "bg-warning-background text-warning",
  offer: "bg-success-background text-success",
  hired: "bg-emerald-50 text-emerald-700",
  rejected: "bg-error-background text-error",
  withdrawn: "bg-slate-100 text-slate-600",
  expired: "bg-slate-100 text-slate-600",
  archived: "bg-slate-200 text-slate-700",
};

export const STATUS_DOT_CLASSES: Record<ApplicationStatus, string> = {
  saved: "bg-slate-400",
  applied: "bg-blue-500",
  screening: "bg-violet-500",
  interview: "bg-indigo-500",
  assessment: "bg-warning",
  offer: "bg-success",
  hired: "bg-emerald-600",
  rejected: "bg-error",
  withdrawn: "bg-slate-500",
  expired: "bg-slate-400",
  archived: "bg-slate-600",
};

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        STATUS_BADGE_CLASSES[status],
        className,
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
