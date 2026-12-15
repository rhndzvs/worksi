"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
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
import { StatusBadge } from "./status-badge";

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

  function moveApplication(applicationId: string, status: ApplicationStatus) {
    const application = applications.find((item) => item.id === applicationId);
    if (
      statusMutation.isPending ||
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
        className="flex w-[min(82vw,280px)] shrink-0 flex-col rounded-md border border-border bg-subtle/60"
        key={status}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          moveApplication(
            event.dataTransfer.getData("text/plain"),
            status,
          );
        }}
      >
        <div className="flex items-center justify-between border-b border-border px-3 py-3">
          <h2 className="text-sm font-semibold">{label}</h2>
          <span
            aria-label={`${statusCounts[status]} ${statusCounts[status] === 1 ? "application" : "applications"}`}
            className="rounded-full bg-white px-2 py-0.5 text-xs text-secondary"
          >
            {statusCounts[status]}
          </span>
        </div>
        <div className="flex min-h-36 flex-1 flex-col gap-2 p-2">
          {columnApplications.length === 0 ? (
            <p className="px-2 py-5 text-center text-xs text-muted-foreground">
              No applications
            </p>
          ) : (
            columnApplications.map((application) => {
              const location =
                application.job_location || application.company.location;
              return (
                <article
                  aria-label={`${application.job_title} application card`}
                  className="rounded-md border border-border bg-white p-3"
                  draggable={!statusMutation.isPending}
                  key={application.id}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", application.id);
                  }}
                >
                  <Link
                    className="font-medium text-foreground hover:text-primary"
                    href={`/app/applications/${application.id}`}
                  >
                    {application.job_title}
                  </Link>
                  <p className="mt-1 text-sm text-secondary">
                    {application.company.name}
                    {location ? ` · ${location}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={application.status} />
                    <span className="text-xs text-muted-foreground">
                      {application.date_applied
                        ? `Applied ${formatApplicationDate(application.date_applied)}`
                        : `Saved ${formatApplicationDate(application.date_saved)}`}
                    </span>
                  </div>
                  {application.next_action && (
                    <p className="mt-3 border-t border-border pt-2 text-xs text-secondary">
                      {application.next_action}
                    </p>
                  )}
                  <label className="mt-3 block">
                    <span className="sr-only">
                      Change status for {application.job_title}
                    </span>
                    <select
                      className="min-h-9 w-full rounded-md border border-border bg-white px-2 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                      disabled={statusMutation.isPending}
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
                    </select>
                  </label>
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
      <p className="mb-3 text-xs text-secondary">
        Use a card&apos;s status control to move it with your keyboard, or drag
        cards between columns.
      </p>
      {feedback && (
        <p
          className={`mb-3 text-sm ${feedback.isError ? "text-error" : "text-secondary"}`}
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
      <div className="flex gap-4 overflow-x-auto pb-3">
        {ACTIVE_STATUSES.map(renderColumn)}
      </div>
      <div className="mt-8 border-t border-border pt-5">
        <h2 className="mb-3 text-sm font-semibold text-secondary">
          Closed and archived
        </h2>
        <div className="flex gap-4 overflow-x-auto pb-3">
          {CLOSED_STATUSES.map(renderColumn)}
        </div>
      </div>
      {hasMore && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-secondary">
            Showing {loadedCount} of {totalCount} applications.
          </p>
          <button
            className="min-h-10 rounded-md border border-border bg-white px-4 py-2 text-sm font-medium hover:bg-subtle disabled:opacity-50"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            type="button"
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </section>
  );
}
