import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { STATUS_DOT_CLASSES } from "../../applications/components/status-badge";
import { statusLabel, type ApplicationStatus } from "../../applications/types";
import { InfoTooltip } from "./info-tooltip";

const ACTIVE_STAGES = [
  "saved",
  "applied",
  "screening",
  "interview",
  "assessment",
  "offer",
] as const satisfies readonly ApplicationStatus[];

const CLOSED_STATUSES = [
  "hired",
  "rejected",
  "withdrawn",
  "expired",
  "archived",
] as const satisfies readonly ApplicationStatus[];

export function PipelineChart({
  statusCounts,
}: {
  statusCounts: Record<ApplicationStatus, number>;
}) {
  const rows = [
    ...ACTIVE_STAGES.map((status) => ({
      label: statusLabel(status),
      count: statusCounts[status],
      barClassName: STATUS_DOT_CLASSES[status],
      closed: false,
    })),
    {
      label: "Closed",
      count: CLOSED_STATUSES.reduce(
        (total, status) => total + statusCounts[status],
        0,
      ),
      barClassName: STATUS_DOT_CLASSES.archived,
      closed: true,
    },
  ];
  const largest = Math.max(...rows.map((row) => row.count), 1);

  return (
    <section aria-labelledby="application-status-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          className="text-base font-semibold text-foreground"
          id="application-status-heading"
        >
          Application status
        </h2>
        <Link
          className="text-sm font-medium text-primary hover:text-primary-hover"
          href="/app/applications"
        >
          All applications
        </Link>
      </div>

      <Card className="px-4 py-4 sm:px-5">
        <ul className="space-y-3">
          {rows.map((row) => (
            <li
              className={cn(
                "grid grid-cols-[5.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm",
                row.closed && "border-t border-border pt-3",
              )}
              key={row.label}
            >
              <span className="flex items-center gap-1.5 text-secondary">
                {row.label}
                {row.closed && (
                  <InfoTooltip
                    content="Includes hired, rejected, withdrawn, expired, and archived."
                    label="Closed"
                  />
                )}
              </span>
              <span aria-hidden="true" className="h-3">
                {row.count > 0 && (
                  <span
                    className={cn(
                      "block h-full min-w-1 rounded-r",
                      row.barClassName,
                    )}
                    style={{ width: `${(row.count / largest) * 100}%` }}
                  />
                )}
              </span>
              <span className="text-right font-medium tabular-nums text-foreground">
                {row.count}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
