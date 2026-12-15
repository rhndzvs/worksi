import type { ApplicationStatus } from "../types";
import { statusLabel } from "../types";

const STATUS_CLASSES: Record<ApplicationStatus, string> = {
  saved: "bg-muted text-secondary",
  applied: "bg-info-background text-info",
  screening: "bg-primary-light text-primary",
  interview: "bg-primary-light text-primary",
  assessment: "bg-warning-background text-warning",
  offer: "bg-success-background text-success",
  hired: "bg-success-background text-success",
  rejected: "bg-error-background text-error",
  withdrawn: "bg-muted text-secondary",
  expired: "bg-muted text-secondary",
  archived: "bg-subtle text-secondary",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_CLASSES[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}
