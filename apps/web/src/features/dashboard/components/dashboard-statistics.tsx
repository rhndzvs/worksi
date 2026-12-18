import { Info } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { DashboardResponse } from "../types";

const METRICS = [
  {
    key: "total_applications",
    label: "Total applications",
    hint: "All applications, regardless of status.",
  },
  {
    key: "active_applications",
    label: "Active applications",
    hint: "Saved through Offer. Hired, Rejected, Withdrawn, Expired, and Archived are excluded.",
  },
  {
    key: "interviews",
    label: "Interviews",
    hint: "Applications currently in the Interview status.",
  },
  {
    key: "offers",
    label: "Offers",
    hint: "Applications currently in the Offer status.",
  },
  {
    key: "hired",
    label: "Hired",
    hint: "Applications currently in the Hired status.",
  },
] as const;

export function DashboardStatistics({
  statistics,
}: {
  statistics: DashboardResponse["statistics"];
}) {
  return (
    <section aria-label="Job search statistics">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-5">
        {METRICS.map((metric, index) => (
          <div
            aria-label={metric.label}
            className={cn(
              "min-w-0 bg-white px-4 py-4 sm:px-5",
              index === METRICS.length - 1 && "col-span-2 md:col-span-1",
            )}
            key={metric.key}
            role="group"
          >
            <dt className="flex items-center gap-1.5 text-xs font-medium leading-5 text-secondary">
              <span>{metric.label}</span>
              <Tooltip content={metric.hint}>
                <button
                  aria-label={`About ${metric.label.toLowerCase()}`}
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  type="button"
                >
                  <Info
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.8}
                  />
                </button>
              </Tooltip>
            </dt>
            <dd className="m-0 mt-2 text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground sm:text-3xl">
              {statistics[metric.key]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
