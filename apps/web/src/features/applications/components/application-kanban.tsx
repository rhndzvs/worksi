"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { useAuth } from "../../auth/components/auth-provider";
import {
  APPLICATION_QUERY_KEY,
  APPLICATION_STATUSES,
  formatApplicationDate,
  statusLabel,
  type Application,
  type ApplicationStatus,
} from "../types";
import { DASHBOARD_QUERY_KEY } from "../../dashboard/types";
import { StatusBadge, STATUS_DOT_CLASSES } from "./status-badge";

const ACTIVE_STATUSES: ApplicationStatus[] = [
  "saved",
  "applied",
  "screening",
  "interview",
  "assessment",
  "offer",
];

const CLOSED_STATUSES: ApplicationStatus[] = [
  "hired",
  "rejected",
  "withdrawn",
  "expired",
  "archived",
];

interface ApplicationKanbanProps {
  applications: Application[];
  statusCounts: Record<ApplicationStatus, number>;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}

export function ApplicationKanban({
  applications,
  statusCounts,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: ApplicationKanbanProps) {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  const statusMutation = useMutation({
    mutationFn: async ({
      applicationId,
      status,
    }: {
      applicationId: string;
      status: ApplicationStatus;
    }) => {
      if (!csrfToken) {
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
      const response = await apiRequest<Application>(
        `/applications/${applicationId}`,
        {
          method: "PATCH",
          csrfToken,
          body: { status },
        },
      );
      return response.data;
    },
    onSuccess: async (application) => {
      setFeedback({
        message: `${application.job_title} moved to ${statusLabel(application.status)}.`,
        isError: false,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: APPLICATION_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (error) => {
      setFeedback({
        message:
          error instanceof ApiError
            ? `Unable to update status: ${error.message}`
            : "Unable to update status. Please try again.",
        isError: true,
      });
    },
  });

  const canMove = Boolean(csrfToken) && !statusMutation.isPending;

  function moveApplication(applicationId: string, status: ApplicationStatus) {
    const application = applications.find((item) => item.id === applicationId);
    if (
      !canMove ||
      !application ||
      application.status === status
    ) {
      return;
    }
    setFeedback(null);
    statusMutation.mutate({ applicationId, status });
  }

  function renderColumn(status: ApplicationStatus) {
    const columnApplications = applications.filter(
      (application) => application.status === status,
    );
    const label = statusLabel(status);

    return (
      <section
        aria-label={`${label} applications`}
        className="flex w-[min(82vw,280px)] shrink-0 flex-col rounded-xl border border-border bg-subtle/70"
        key={status}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          moveApplication(event.dataTransfer.getData("text/plain"), status);
        }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
          <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                STATUS_DOT_CLASSES[status],
              )}
            />
            <span className="truncate">{label}</span>
          </h2>
          <span
            aria-label={`${statusCounts[status]} ${statusCounts[status] === 1 ? "application" : "applications"}`}
            className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-border bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-secondary"
          >
            {statusCounts[status]}
          </span>
        </div>
        <div className="flex min-h-36 flex-1 flex-col gap-2 p-2">
          {columnApplications.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              No applications
            </p>
          ) : (
            columnApplications.map((application) => {
              const location =
                application.job_location || application.company.location;
              return (
                <article
                  aria-label={`${application.job_title} application card`}
                  className={cn(
                    "rounded-lg border border-border bg-white p-3 transition-colors hover:border-strong-border",
                    statusMutation.isPending && "opacity-70",
                  )}
                  draggable={canMove}
                  key={application.id}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", application.id);
                  }}
                >
                  <Link
                    className="block break-words text-sm font-medium leading-5 text-foreground transition-colors hover:text-primary"
                    href={`/app/applications/${application.id}`}
                  >
                    {application.job_title}
                  </Link>
                  <p className="mt-1 break-words text-sm leading-5 text-secondary">
                    {application.company.name}
                    {location ? ` · ${location}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={application.status} />
                    <span className="text-xs text-secondary">
                      {application.date_applied ? (
                        <>
                          Applied{" "}
                          <time dateTime={application.date_applied}>
                            {formatApplicationDate(application.date_applied)}
                          </time>
                        </>
                      ) : (
                        <>
                          Saved{" "}
                          <time dateTime={application.date_saved}>
                            {formatApplicationDate(application.date_saved)}
                          </time>
                        </>
                      )}
                    </span>
                  </div>
                  {application.next_action && (
                    <p className="mt-3 break-words border-t border-border pt-2 text-xs leading-5 text-secondary">
                      <span className="text-muted-foreground">Next:</span>{" "}
                      {application.next_action}
                    </p>
                  )}
                  <Select
                    aria-label={`Change status for ${application.job_title}`}
                    className="mt-3"
                    disabled={!canMove}
                    onChange={(event) => {
                      const nextStatus = APPLICATION_STATUSES.find(
                        (item) => item === event.target.value,
                      );
                      if (nextStatus) {
                        moveApplication(application.id, nextStatus);
                      }
                    }}
                    value={application.status}
                  >
                    {APPLICATION_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {statusLabel(item)}
                      </option>
                    ))}
                  </Select>
                </article>
              );
            })
          )}
        </div>
      </section>
    );
  }

  const loadedCount = applications.length;
  const totalCount = Object.values(statusCounts).reduce(
    (total, count) => total + count,
    0,
  );

  return (
    <section aria-label="Applications kanban board">
      <p className="mb-4 text-xs leading-5 text-secondary">
        Use a card&apos;s status control to move it with your keyboard, or drag
        cards between columns.
      </p>
      {feedback && (
        <p
          className={cn(
            "mb-4 rounded-lg border px-3 py-2 text-sm",
            feedback.isError
              ? "border-error/20 bg-error-background text-error"
              : "border-border bg-white text-secondary",
          )}
          role={feedback.isError ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}
      {statusMutation.isPending && (
        <p className="sr-only" role="status">
          Updating application status...
        </p>
      )}

      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-secondary">
          Active pipeline
        </h2>
        <div
          aria-label="Active application columns"
          className="flex gap-3 overflow-x-auto rounded-lg pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-subtle sm:gap-4"
          role="region"
          tabIndex={0}
        >
          {ACTIVE_STATUSES.map(renderColumn)}
        </div>
      </div>

      <div className="mt-6 border-t border-border pt-5">
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-secondary">
          Closed and archived
        </h2>
        <div
          aria-label="Closed and archived application columns"
          className="flex gap-3 overflow-x-auto rounded-lg pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-subtle sm:gap-4"
          role="region"
          tabIndex={0}
        >
          {CLOSED_STATUSES.map(renderColumn)}
        </div>
      </div>

      {hasMore && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-secondary">
            Showing {loadedCount} of {totalCount} applications.
          </p>
          <Button
            disabled={isLoadingMore}
            loading={isLoadingMore}
            onClick={onLoadMore}
            type="button"
            variant="outline"
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </section>
  );
}
