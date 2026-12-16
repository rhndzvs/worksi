import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  APPLICATION_STATUSES,
  statusLabel,
  type ApplicationStatus,
} from "../../applications/types";

const STATUS_GROUPS = [
  {
    label: "Active pipeline",
    statuses: [
      "saved",
      "applied",
      "screening",
      "interview",
      "assessment",
      "offer",
    ],
  },
  {
    label: "Hired",
    statuses: ["hired"],
  },
  {
    label: "Closed or archived",
    statuses: ["rejected", "withdrawn", "expired", "archived"],
  },
] as const satisfies readonly {
  label: string;
  statuses: readonly ApplicationStatus[];
}[];

const STATUS_BAR_CLASSES: Record<ApplicationStatus, string> = {
  saved: "bg-slate-400",
  applied: "bg-blue-500",
  screening: "bg-violet-500",
  interview: "bg-indigo-500",
  assessment: "bg-warning",
  offer: "bg-success",
  hired: "bg-emerald-600",
  rejected: "bg-error",
  withdrawn: "bg-slate-500",
  expired: "bg-slate-300",
  archived: "bg-slate-600",
};

export function StatusOverview({
  statusCounts,
  totalApplications,
}: {
  statusCounts: Record<ApplicationStatus, number>;
  totalApplications: number;
}) {
  const groups = STATUS_GROUPS.map((group) => ({
    label: group.label,
    statuses: group.statuses.filter((status) => statusCounts[status] > 0),
  })).filter((group) => group.statuses.length > 0);

  return (
    <section aria-labelledby="application-status-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            className="text-base font-semibold text-foreground"
            id="application-status-heading"
          >
            Applications by status
          </h2>
          <p className="mt-0.5 text-sm leading-5 text-secondary">
            Where your applications currently stand.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-primary hover:text-primary-hover"
          href="/app/applications"
        >
          All applications
        </Link>
      </div>

      {totalApplications === 0 ? (
        <Card className="px-4 py-6 sm:px-5">
          <p className="text-sm text-secondary">
            No applications to summarize yet.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="px-4 py-4 sm:px-5">
            <div
              aria-hidden="true"
              className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              {APPLICATION_STATUSES.filter(
                (status) => statusCounts[status] > 0,
              ).map((status) => (
                <span
                  className={cn(
                    "block h-full",
                    STATUS_BAR_CLASSES[status],
                  )}
                  key={status}
                  style={{
                    width: `${(statusCounts[status] / totalApplications) * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="divide-y divide-border border-t border-border">
            {groups.map((group) => (
              <div key={group.label}>
                <h3 className="bg-subtle px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-secondary sm:px-5">
                  {group.label}
                </h3>
                <ul className="divide-y divide-border">
                  {group.statuses.map((status) => (
                    <li
                      aria-label={`${statusLabel(status)} status count`}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
                      key={status}
                      role="group"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-sm text-secondary">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            STATUS_BAR_CLASSES[status],
                          )}
                        />
                        <span className="truncate">{statusLabel(status)}</span>
                      </span>
                      <span className="text-sm font-medium tabular-nums text-foreground">
                        {statusCounts[status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
}
