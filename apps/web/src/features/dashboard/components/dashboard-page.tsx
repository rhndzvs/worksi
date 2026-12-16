"use client";

import Link from "next/link";
import { BriefcaseBusiness, Loader2, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { apiRequest } from "../../auth/lib/api";
import { DASHBOARD_QUERY_KEY, type DashboardResponse } from "../types";
import { DashboardStatistics } from "./dashboard-statistics";
import { NextActions } from "./next-actions";
import { RecentApplications } from "./recent-applications";
import { StatusOverview } from "./status-overview";
import { UpcomingActivities } from "./upcoming-activities";

export function DashboardPage() {
  const query = useQuery<DashboardResponse>({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: async () => {
      const response = await apiRequest<DashboardResponse>("/dashboard");
      return response.data;
    },
    retry: false,
  });

  const data = query.data;
  const hasActivities = data
    ? data.overdue_task_count > 0 ||
      data.tasks_due_today_count > 0 ||
      data.upcoming_task_count > 0 ||
      data.overdue_tasks.length > 0 ||
      data.tasks_due_today.length > 0 ||
      data.upcoming_tasks.length > 0 ||
      data.upcoming_interviews.length > 0 ||
      data.upcoming_assessments.length > 0
    : false;
  const isNewAccount = data?.statistics.total_applications === 0;

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="wide">
      <PageHeader
        actions={
          <>
            <Link
              className={buttonVariants({ size: "md" })}
              href="/app/applications/new"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add application
            </Link>
            <Link
              className={buttonVariants({ variant: "outline", size: "md" })}
              href="/app/applications"
            >
              View applications
            </Link>
          </>
        }
        description="Keep track of your applications, upcoming activities, and next steps."
        title="Dashboard"
      />

      {query.isLoading && (
        <div
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-12"
          role="status"
        >
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin text-secondary"
          />
          <p className="text-sm text-secondary">Loading dashboard...</p>
        </div>
      )}

      {query.isError && (
        <div
          className="rounded-xl border border-border bg-white px-6 py-10 text-center"
          role="alert"
        >
          <h2 className="text-base font-semibold text-foreground">
            Unable to load your dashboard.
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-secondary">
            Please check your connection and try again.
          </p>
          <Button
            className="mt-4"
            loading={query.isFetching}
            onClick={() => query.refetch()}
            size="sm"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      )}

      {query.isSuccess && data && (
        isNewAccount ? (
          <div
            className={
              hasActivities ? "grid gap-6 lg:grid-cols-12 lg:gap-8" : undefined
            }
          >
            <EmptyState
              action={
                <Link
                  className={buttonVariants({ size: "md" })}
                  href="/app/applications/new"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add your first application
                </Link>
              }
              className={hasActivities ? "lg:col-span-5" : undefined}
              description="Add your first opportunity to track its status, next steps, and deadlines in one place."
              icon={
                <BriefcaseBusiness aria-hidden="true" className="size-4" />
              }
              title="No applications yet"
            />
            {hasActivities && (
              <div className="min-w-0 lg:col-span-7">
                <UpcomingActivities data={data} />
              </div>
            )}
          </div>
        ) : (
          <>
            <DashboardStatistics statistics={data.statistics} />
            <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
              <div className="min-w-0 lg:col-span-7">
                <UpcomingActivities data={data} />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <NextActions applications={data.next_actions} />
              </div>
              <div className="min-w-0 lg:col-span-7">
                <RecentApplications applications={data.recent_applications} />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <StatusOverview
                  statusCounts={data.status_counts}
                  totalApplications={data.statistics.total_applications}
                />
              </div>
            </div>
          </>
        )
      )}
    </PageContainer>
  );
}
