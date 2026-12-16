import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "../../applications/components/status-badge";
import type { Application } from "../../applications/types";

export function NextActions({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <section aria-labelledby="next-actions-heading" className="min-w-0">
      <div className="mb-3">
        <h2
          className="text-base font-semibold text-foreground"
          id="next-actions-heading"
        >
          Next actions
        </h2>
        <p className="mt-0.5 text-sm leading-5 text-secondary">
          Active applications with a recorded next step.
        </p>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          action={
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="/app/applications"
            >
              Review applications
            </Link>
          }
          description="Add a next step to an active application to keep follow-ups visible here."
          title="No next actions recorded"
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {applications.map((application) => (
              <li key={application.id}>
                <Link
                  className="block px-4 py-3.5 transition-colors hover:bg-subtle/70 sm:px-5"
                  href={`/app/applications/${application.id}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block break-words text-sm font-medium leading-5 text-foreground">
                        {application.job_title}
                      </span>
                      <span className="mt-0.5 block break-words text-xs text-secondary">
                        {application.company.name}
                      </span>
                    </span>
                    <StatusBadge status={application.status} />
                  </span>
                  <span className="mt-2.5 flex items-start gap-2 text-sm leading-5 text-foreground">
                    <ArrowRight
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                    />
                    <span className="min-w-0 break-words">
                      {application.next_action}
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
