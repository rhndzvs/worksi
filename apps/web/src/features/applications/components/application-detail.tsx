"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { useAuth } from "../../auth/components/auth-provider";
import {
  APPLICATION_QUERY_KEY,
  employmentLabel,
  type Application,
  type ApplicationStatusHistory,
  workArrangementLabel,
  statusLabel,
} from "../types";
import { StatusBadge } from "./status-badge";
import { ApplicationCareerSections } from "../../career/components/application-career-sections";
import { ApplicationDocumentsSection } from "../../documents/components/application-documents-section";

function displayDate(value: string | null): string {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function displayTimestamp(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function displaySalary(amount: string | null, currency: string): string | null {
  if (amount === null) return null;
  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(Number(amount))} ${currency}`;
}

export function ApplicationDetail({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { csrfToken } = useAuth();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const applicationQuery = useQuery<Application>({
    queryKey: [...APPLICATION_QUERY_KEY, applicationId],
    queryFn: async () => {
      const response = await apiRequest<Application>(
        `/applications/${applicationId}`,
      );
      return response.data;
    },
    retry: false,
  });
  const historyQuery = useQuery<ApplicationStatusHistory[]>({
    queryKey: [...APPLICATION_QUERY_KEY, applicationId, "history"],
    queryFn: async () => {
      const response = await apiRequest<ApplicationStatusHistory[]>(
        `/applications/${applicationId}/history`,
      );
      return response.data;
    },
    retry: false,
  });
  const deleteApplication = useMutation({
    mutationFn: async () => {
      if (!csrfToken) {
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
      await apiRequest<void>(`/applications/${applicationId}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APPLICATION_QUERY_KEY });
      router.push("/app/applications");
      router.refresh();
    },
    onError: (error: Error) => {
      setDeleteError(
        error instanceof ApiError
          ? error.message
          : "Unable to delete this application. Please try again.",
      );
    },
  });

  if (applicationQuery.isLoading || historyQuery.isLoading) {
    return <p className="py-12 text-sm text-secondary" role="status">Loading application...</p>;
  }
  if (applicationQuery.isError || !applicationQuery.data) {
    return (
      <p className="py-12 text-sm text-error" role="alert">
        Unable to load this application.
      </p>
    );
  }
  const application = applicationQuery.data;

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8">
      <Link
        className="text-sm font-medium text-primary hover:text-primary-hover"
        href="/app/applications"
      >
        Back to applications
      </Link>
      <div className="mt-5 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {application.job_title}
            </h1>
            <StatusBadge status={application.status} />
          </div>
          <p className="mt-2 text-sm text-secondary">
            {application.company.website ? (
              <a
                className="hover:text-primary"
                href={application.company.website}
                rel="noreferrer"
                target="_blank"
              >
                {application.company.name}
              </a>
            ) : (
              application.company.name
            )}
            {application.job_location ? ` · ${application.job_location}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-subtle"
            href={`/app/applications/${applicationId}/edit`}
          >
            Edit
          </Link>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-error px-3 py-2 text-sm font-medium text-error hover:bg-error-background disabled:opacity-60"
            disabled={!csrfToken}
            onClick={() => {
              setDeleteError(null);
              setConfirmingDelete(true);
            }}
            type="button"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="grid gap-10 py-8 md:grid-cols-[1fr_280px]">
        <section aria-labelledby="application-details-heading">
          <h2 className="text-lg font-semibold" id="application-details-heading">
            Application details
          </h2>
          <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DetailItem
              label="Employment type"
              value={employmentLabel(application.employment_type)}
            />
            <DetailItem
              label="Work arrangement"
              value={workArrangementLabel(application.work_arrangement)}
            />
            <DetailItem label="Company location" value={application.company.location} />
            <DetailItem label="Job location" value={application.job_location} />
            <DetailItem
              label="Application date"
              value={displayDate(application.date_applied)}
            />
            <DetailItem
              label="Date saved"
              value={displayDate(application.date_saved)}
            />
            <DetailItem
              label="Salary range"
              value={[
                displaySalary(application.salary_min, application.salary_currency),
                displaySalary(application.salary_max, application.salary_currency),
              ]
                .filter(Boolean)
                .join(" – ") || "Not provided"}
            />
            <DetailItem label="Next action" value={application.next_action} />
          </dl>
          {application.job_posting_url && (
            <p className="mt-6 text-sm">
              <a
                className="font-medium text-primary hover:text-primary-hover"
                href={application.job_posting_url}
                rel="noreferrer"
                target="_blank"
              >
                View job posting
              </a>
            </p>
          )}
          {application.notes && (
            <div className="mt-8">
              <h2 className="text-base font-semibold">Notes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-secondary">
                {application.notes}
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="status-history-heading">
          <h2 className="text-lg font-semibold" id="status-history-heading">
            Status history
          </h2>
          {historyQuery.isError && (
            <p className="mt-4 text-sm text-error" role="alert">
              Unable to load status history.
            </p>
          )}
          {historyQuery.isSuccess && historyQuery.data.length === 0 && (
            <p className="mt-4 text-sm text-secondary">No status changes yet.</p>
          )}
          {historyQuery.isSuccess && historyQuery.data.length > 0 && (
            <ol className="mt-5 space-y-5 border-l border-border pl-4">
              {historyQuery.data.map((entry) => (
                <li className="relative" key={entry.id}>
                  <span
                    aria-hidden="true"
                    className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-white"
                  />
                  <p className="text-sm font-medium">
                    {entry.previous_status
                      ? `${statusLabel(entry.previous_status)} → ${statusLabel(entry.new_status)}`
                      : `Created as ${statusLabel(entry.new_status)}`}
                  </p>
                  <time
                    className="mt-1 block text-xs text-secondary"
                    dateTime={entry.changed_at}
                  >
                    {displayTimestamp(entry.changed_at)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <ApplicationCareerSections applicationId={applicationId} />
      <ApplicationDocumentsSection applicationId={applicationId} />

      {confirmingDelete && (
        <div
          aria-labelledby="delete-confirmation-title"
          aria-modal="true"
          className="fixed inset-0 z-10 flex items-center justify-center bg-foreground/30 p-6"
          role="alertdialog"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-white p-6">
            <h2 className="text-lg font-semibold" id="delete-confirmation-title">
              Delete this application?
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              This will permanently remove {application.job_title} at{" "}
              {application.company.name}, its status history, and its related
              interviews, assessments, tasks, and activities. Reusable contacts
              will remain in your contacts list.
            </p>
            {deleteError && (
              <p className="mt-4 text-sm text-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-subtle"
                disabled={deleteApplication.isPending}
                onClick={() => setConfirmingDelete(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-10 rounded-md bg-error px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                disabled={deleteApplication.isPending || !csrfToken}
                onClick={() => deleteApplication.mutate()}
                type="button"
              >
                {deleteApplication.isPending ? "Deleting..." : "Delete application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-secondary">{label}</dt>
      <dd className="mt-1 text-sm">{value || "Not provided"}</dd>
    </div>
  );
}
