"use client";

import Link from "next/link";
import { BriefcaseBusiness, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageContainer } from "@/components/shared/page-container";
import { dashboardQueryOptions } from "../lib/query";
import { DashboardHeader } from "./dashboard-header";
import { DashboardStatistics } from "./dashboard-statistics";
import { InterviewConversion } from "./interview-conversion";
import { NextActions } from "./next-actions";
import { PipelineChart } from "./pipeline-chart";
import { RecentApplications } from "./recent-applications";
import { UpcomingActivities } from "./upcoming-activities";
import { WeeklyApplicationsChart } from "./weekly-applications-chart";

export function DashboardPage() {
  const query = useQuery(dashboardQueryOptions);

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
      <DashboardHeader
        actions={
          <Link
            className={buttonVariants({ size: "md" })}
            href="/app/applications/new"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add application
          </Link>
        }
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
              <div className="min-w-0 space-y-6 lg:col-span-7">
                <WeeklyApplicationsChart weeks={data.weekly_applications} />
                <InterviewConversion conversion={data.interview_conversion} />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <PipelineChart statusCounts={data.status_counts} />
              </div>
              <div className="min-w-0 lg:col-span-12">
                <RecentApplications applications={data.recent_applications} />
              </div>
            </div>
          </>
        )
      )}
    </PageContainer>
  );
}
