import type { DashboardResponse } from "../types";

const METRICS = [
  {
    key: "total_applications",
    label: "Total applications",
    hint: "All recorded applications",
  },
  {
    key: "active_applications",
    label: "Active applications",
    hint: "Saved through Offer",
  },
  {
    key: "interviews",
    label: "Interviews",
    hint: "Currently in interview stage",
  },
  {
    key: "offers",
    label: "Offers",
    hint: "Currently in offer stage",
  },
  {
    key: "hired",
    label: "Hired",
    hint: "Currently marked as hired",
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
            className={`min-w-0 bg-white p-4 sm:p-5 ${
              index === METRICS.length - 1 ? "col-span-2 md:col-span-1" : ""
            }`}
            key={metric.key}
            role="group"
          >
            <dt className="text-sm font-medium leading-5 text-secondary">
              {metric.label}
            </dt>
            <dd className="m-0 mt-2 text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
              {statistics[metric.key]}
            </dd>
            <dd className="m-0 mt-1.5 text-xs leading-5 text-secondary">
              {metric.hint}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-xs leading-5 text-secondary">
        Active includes Saved, Applied, Screening, Interview, Assessment, and
        Offer applications. Hired, rejected, withdrawn, expired, and archived
        applications are excluded from active.
      </p>
    </section>
  );
}
