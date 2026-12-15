"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../../auth/lib/api";
import {
  APPLICATION_STATUSES,
  formatApplicationDate,
  statusLabel,
} from "../../applications/types";
import { StatusBadge } from "../../applications/components/status-badge";
import { DASHBOARD_QUERY_KEY, type DashboardResponse } from "../types";

const STATISTIC_LABELS = [
  ["total_applications", "Total applications"],
  ["active_applications", "Active applications"],
  ["interviews", "In Interview"],
  ["offers", "Offers"],
  ["hired", "Hired"],
] as const;

export function DashboardPage() {
  const query = useQuery<DashboardResponse>({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: async () => {
      const response = await apiRequest<DashboardResponse>("/dashboard");
      return response.data;
    },
    retry: false,
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-secondary">
            A clear view of your current job search.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
            href="/app/applications/new"
          >
            <Plus aria-hidden="true" size={16} />
            Add application
          </Link>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-white px-4 py-2 text-sm font-medium hover:bg-subtle"
            href="/app/applications"
          >
            View applications
          </Link>
        </div>
      </div>

      {query.isLoading && (
        <p className="py-12 text-center text-sm text-secondary" role="status">
          Loading dashboard...
        </p>
      )}
      {query.isError && (
        <p className="py-12 text-center text-sm text-error" role="alert">
          Unable to load your dashboard. Please try again.
        </p>
      )}
      {query.isSuccess && (
        <>
          <section aria-label="Job search statistics" className="mt-8">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {STATISTIC_LABELS.map(([key, label]) => (
                <div
                  className="rounded-md border border-border bg-white px-4 py-4"
                  key={key}
                  role="group"
                  aria-label={label}
                >
                  <p className="text-sm text-secondary">{label}</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight">
                    {query.data.statistics[key]}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="career-reminders-heading" className="mt-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold" id="career-reminders-heading">
                  Career reminders
                </h2>
                <p className="mt-1 text-sm text-secondary">
                  {query.data.overdue_task_count} overdue ·{" "}
                  {query.data.tasks_due_today_count} due today ·{" "}
                  {query.data.upcoming_task_count} upcoming tasks
                </p>
              </div>
              <Link className="text-sm font-medium text-primary hover:text-primary-hover" href="/app/tasks">
                View tasks
              </Link>
            </div>
            {query.data.overdue_tasks.length === 0 &&
            query.data.tasks_due_today.length === 0 &&
            query.data.upcoming_tasks.length === 0 &&
            query.data.upcoming_interviews.length === 0 &&
            query.data.upcoming_assessments.length === 0 ? (
              <p className="border-y border-border py-5 text-sm text-secondary">
                No upcoming reminders. Add tasks, interviews, or assessments to keep deadlines visible.
              </p>
            ) : (
              <ul className="divide-y divide-border border-y border-border bg-white">
                {[
                  ...query.data.overdue_tasks.map((item) => ({ kind: "Overdue task", title: item.title, date: item.due_at, href: "/app/tasks" })),
                  ...query.data.tasks_due_today.map((item) => ({ kind: "Due today", title: item.title, date: item.due_at, href: "/app/tasks" })),
                  ...query.data.upcoming_tasks.map((item) => ({ kind: "Upcoming task", title: item.title, date: item.due_at, href: "/app/tasks" })),
                  ...query.data.upcoming_interviews.map((item) => ({ kind: "Interview", title: item.title, date: item.scheduled_at, href: `/app/applications/${item.application_id}` })),
                  ...query.data.upcoming_assessments.map((item) => ({ kind: "Assessment", title: item.title, date: item.due_at, href: `/app/applications/${item.application_id}` })),
                ].map((item, index) => (
                  <li key={`${item.kind}-${item.title}-${index}`}>
                    <Link className="flex flex-wrap justify-between gap-2 px-3 py-3 hover:bg-subtle/60" href={item.href}>
                      <span><span className="block text-sm font-medium">{item.title}</span><span className="mt-1 block text-xs text-secondary">{item.kind}</span></span>
                      <time className="text-xs text-secondary">{item.date ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.date)) : "No due date"}</time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
            <div className="space-y-8">
              <section aria-labelledby="status-breakdown-heading">
                <div className="mb-3 flex items-center justify-between">
                  <h2
                    className="text-lg font-semibold"
                    id="status-breakdown-heading"
                  >
                    Applications by status
                  </h2>
                  <Link
                    className="text-sm font-medium text-primary hover:text-primary-hover"
                    href="/app/applications"
                  >
                    View all
                  </Link>
                </div>
                <div className="divide-y divide-border border-y border-border bg-white">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = query.data.status_counts[status];
                    const largestCount = Math.max(
                      1,
                      ...Object.values(query.data.status_counts),
                    );
                    const width = `${(count / largestCount) * 100}%`;
                    return (
                      <div
                        className="grid grid-cols-[minmax(88px,120px)_1fr_2rem] items-center gap-3 px-3 py-2.5"
                        aria-label={`${statusLabel(status)} status count`}
                        role="group"
                        key={status}
                      >
                        <span className="text-sm text-secondary">
                          {statusLabel(status)}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-2 overflow-hidden rounded-full bg-muted"
                        >
                          <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width }}
                          />
                        </span>
                        <span className="text-right text-sm font-medium tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section aria-labelledby="recent-applications-heading">
                <div className="mb-3 flex items-center justify-between">
                  <h2
                    className="text-lg font-semibold"
                    id="recent-applications-heading"
                  >
                    Recent applications
                  </h2>
                  <Link
                    className="text-sm font-medium text-primary hover:text-primary-hover"
                    href="/app/applications"
                  >
                    View all
                  </Link>
                </div>
                {query.data.recent_applications.length === 0 ? (
                  <div className="border-y border-border py-8 text-center">
                    <p className="text-sm text-secondary">
                      No applications to show yet.
                    </p>
                    <Link
                      className="mt-2 inline-flex text-sm font-medium text-primary hover:text-primary-hover"
                      href="/app/applications/new"
                    >
                      Add your first application
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-border border-y border-border bg-white">
                    {query.data.recent_applications.map((application) => (
                      <li key={application.id}>
                        <Link
                          className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 hover:bg-subtle/60"
                          href={`/app/applications/${application.id}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {application.job_title}
                            </span>
                            <span className="mt-1 block text-sm text-secondary">
                              {application.company.name}
                            </span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="hidden text-xs text-secondary sm:inline">
                              {application.date_applied
                                ? `Applied ${formatApplicationDate(application.date_applied)}`
                                : `Saved ${formatApplicationDate(application.date_saved)}`}
                            </span>
                            <StatusBadge status={application.status} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <section aria-labelledby="next-actions-heading">
              <div className="mb-3">
                <h2
                  className="text-lg font-semibold"
                  id="next-actions-heading"
                >
                  Next actions
                </h2>
                <p className="mt-1 text-sm text-secondary">
                  Active applications where you recorded a next step.
                </p>
              </div>
              {query.data.next_actions.length === 0 ? (
                <div className="border-y border-border py-8">
                  <p className="text-sm text-secondary">
                    No saved next actions for your active applications.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border border-y border-border bg-white">
                  {query.data.next_actions.map((application) => (
                    <li key={application.id}>
                      <Link
                        className="block px-3 py-4 hover:bg-subtle/60"
                        href={`/app/applications/${application.id}`}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="truncate text-sm font-semibold">
                            {application.job_title}
                          </span>
                          <StatusBadge status={application.status} />
                        </span>
                        <span className="mt-1 block text-sm text-secondary">
                          {application.company.name}
                        </span>
                        <span className="mt-2 block text-sm">
                          {application.next_action}
                        </span>
                        <span className="mt-2 block text-xs text-muted-foreground">
                          Last updated{" "}
                          {formatApplicationDate(application.updated_at)}
                          {application.date_applied
                            ? ` · Applied ${formatApplicationDate(application.date_applied)}`
                            : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
