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

// Cells round their own outer corners, because clipping the panel would also
// clip the tooltips. The radius is the panel radius minus its 1px border.
const CELL_CORNERS: Partial<Record<(typeof METRICS)[number]["key"], string>> = {
  total_applications:
    "rounded-tl-[calc(var(--radius-xl)-1px)] md:rounded-bl-[calc(var(--radius-xl)-1px)]",
  active_applications:
    "rounded-tr-[calc(var(--radius-xl)-1px)] md:rounded-tr-none",
  hired:
    "col-span-2 rounded-b-[calc(var(--radius-xl)-1px)] md:col-span-1 md:rounded-bl-none md:rounded-tr-[calc(var(--radius-xl)-1px)]",
};

export function DashboardStatistics({
  statistics,
}: {
  statistics: DashboardResponse["statistics"];
}) {
  return (
    <section aria-label="Job search statistics">
      <dl className="grid grid-cols-2 gap-px rounded-xl border border-border bg-border md:grid-cols-5">
        {METRICS.map((metric) => (
          <div
            aria-label={metric.label}
            className={cn(
              "min-w-0 bg-white px-4 py-4 sm:px-5",
              CELL_CORNERS[metric.key],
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
