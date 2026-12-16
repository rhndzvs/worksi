import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "../../applications/components/status-badge";
import {
  formatApplicationDate,
  type Application,
} from "../../applications/types";

export function RecentApplications({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <section aria-labelledby="recent-applications-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            className="text-base font-semibold text-foreground"
            id="recent-applications-heading"
          >
            Recent applications
          </h2>
          <p className="mt-0.5 text-sm leading-5 text-secondary">
            Most recently updated opportunities.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-primary hover:text-primary-hover"
          href="/app/applications"
        >
          View all<span className="sr-only"> recent applications</span>
        </Link>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          action={
            <Link
              className={buttonVariants({ size: "sm" })}
              href="/app/applications/new"
            >
              Add an application
            </Link>
          }
          description="Applications you add or update will appear here."
          title="No recent applications"
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {applications.map((application) => (
              <li key={application.id}>
                <Link
                  className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-subtle/70 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5"
                  href={`/app/applications/${application.id}`}
                >
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-medium leading-5 text-foreground">
                      {application.job_title}
                    </span>
                    <span className="mt-0.5 block break-words text-sm leading-5 text-secondary">
                      {application.company.name}
                      {application.job_location
                        ? ` · ${application.job_location}`
                        : ""}
                    </span>
                    {application.next_action && (
                      <span className="mt-1 block break-words text-xs leading-5 text-secondary">
                        <span className="text-muted-foreground">Next:</span>{" "}
                        {application.next_action}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                    <StatusBadge status={application.status} />
                    <span className="whitespace-nowrap text-xs text-secondary">
                      Updated{" "}
                      <time dateTime={application.updated_at}>
                        {formatApplicationDate(application.updated_at)}
                      </time>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
