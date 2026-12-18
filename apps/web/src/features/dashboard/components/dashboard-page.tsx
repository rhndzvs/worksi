"use client";

import Link from "next/link";
import { BriefcaseBusiness, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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

      {query.isLoading && <LoadingState label="Loading dashboard..." />}

      {query.isError && (
        <ErrorState
          onRetry={() => {
            void query.refetch();
          }}
          retrying={query.isFetching}
          title="Unable to load your dashboard."
        />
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
