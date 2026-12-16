"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { useAuth } from "../../auth/components/auth-provider";
import {
  APPLICATION_QUERY_KEY,
  employmentLabel,
  formatApplicationDate,
  type Application,
  type ApplicationStatusHistory,
  workArrangementLabel,
  statusLabel,
} from "../types";
import { StatusBadge } from "./status-badge";
import { ApplicationCareerSections } from "../../career/components/application-career-sections";
import { ApplicationDocumentsSection } from "../../documents/components/application-documents-section";

function displayTimestamp(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function displaySalary(amount: string | null, currency: string): string | null {
  if (amount === null) return null;
  return `${new Intl.NumberFormat("en", {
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

  if (applicationQuery.isLoading) {
    return (
      <PageContainer width="default">
        <div
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-12"
          role="status"
        >
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin text-secondary"
          />
          <p className="text-sm text-secondary">Loading application...</p>
        </div>
      </PageContainer>
    );
  }
  if (applicationQuery.isError || !applicationQuery.data) {
    return (
      <PageContainer width="default">
        <div
          className="rounded-xl border border-border bg-white px-6 py-10 text-center"
          role="alert"
        >
          <h1 className="text-base font-semibold text-foreground">
            Unable to load this application.
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-secondary">
            It may have been removed, or you may not have access to it.
          </p>
          <Link
            className={buttonVariants({
              className: "mt-4",
              size: "sm",
              variant: "outline",
            })}
            href="/app/applications"
          >
            Back to applications
          </Link>
        </div>
      </PageContainer>
    );
  }
  const application = applicationQuery.data;
  const salaryRange =
    [
      displaySalary(application.salary_min, application.salary_currency),
      displaySalary(application.salary_max, application.salary_currency),
    ]
      .filter(Boolean)
      .join(" – ") || null;

  return (
    <PageContainer width="default">
      <Link
        className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        href="/app/applications"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to applications
      </Link>

      <PageHeader
        actions={
          <>
            <Link
              className={buttonVariants({ size: "md", variant: "outline" })}
              href={`/app/applications/${applicationId}/edit`}
            >
              <Pencil aria-hidden="true" className="size-4" />
              Edit
            </Link>
            <Button
              disabled={!csrfToken}
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
              type="button"
              variant="destructive-outline"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Delete
            </Button>
          </>
        }
        className="mt-4"
        description={
          <>
            {application.company.website ? (
              <a
                className="font-medium text-foreground hover:text-primary"
                href={application.company.website}
                rel="noreferrer"
                target="_blank"
              >
                {application.company.name}
              </a>
            ) : (
              <span className="font-medium text-foreground">
                {application.company.name}
              </span>
            )}
            {application.job_location ? ` · ${application.job_location}` : ""}
          </>
        }
        title={application.job_title}
        titleAddon={<StatusBadge status={application.status} />}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <Card>
          <div className="p-4 sm:p-6">
            <h2
              className="text-base font-semibold text-foreground"
              id="application-details-heading"
            >
              Application details
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem
                dateTime={application.date_applied ?? undefined}
                emptyLabel="Not applied"
                label="Date applied"
                value={
                  application.date_applied
                    ? formatApplicationDate(application.date_applied)
                    : null
                }
              />
              <DetailItem
                dateTime={application.date_saved}
                label="Date saved"
                value={formatApplicationDate(application.date_saved)}
              />
              <DetailItem
                label="Employment type"
                value={employmentLabel(application.employment_type)}
              />
              <DetailItem
                label="Work arrangement"
                value={workArrangementLabel(application.work_arrangement)}
              />
              <DetailItem
                label="Job location"
                value={application.job_location}
              />
              <DetailItem
                label="Company location"
                value={application.company.location}
              />
              <DetailItem label="Salary range" value={salaryRange} />
              <DetailItem
                className="sm:col-span-2"
                label="Next action"
                value={application.next_action}
                valueClassName={application.next_action ? "font-medium" : undefined}
              />
            </dl>

            {(application.job_posting_url || application.notes) && (
              <div className="mt-5 space-y-4 border-t border-border pt-5">
                {application.job_posting_url && (
                  <p className="text-sm">
                    <a
                      className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      href={application.job_posting_url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <ExternalLink aria-hidden="true" className="size-4" />
                      View job posting
                    </a>
                  </p>
                )}
                {application.notes && (
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Notes
                    </h3>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                      {application.notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <section
            aria-labelledby="status-history-heading"
            className="p-4 sm:p-6"
          >
            <h2
              className="text-base font-semibold text-foreground"
              id="status-history-heading"
            >
              Status history
            </h2>
            {historyQuery.isLoading && (
              <p
                className="mt-4 flex items-center gap-2 text-sm text-secondary"
                role="status"
              >
                <Loader2
                  aria-hidden="true"
                  className="size-4 animate-spin text-secondary"
                />
                Loading status history...
              </p>
            )}
            {historyQuery.isError && (
              <p className="mt-4 text-sm text-error" role="alert">
                Unable to load status history.
              </p>
            )}
            {historyQuery.isSuccess && historyQuery.data.length === 0 && (
              <p className="mt-4 text-sm text-secondary">
                No status changes yet.
              </p>
            )}
            {historyQuery.isSuccess && historyQuery.data.length > 0 && (
              <ol className="mt-4 space-y-4 border-l border-border pl-4">
                {historyQuery.data.map((entry) => (
                  <li className="relative" key={entry.id}>
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-primary bg-white"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 text-sm">
                      {entry.previous_status ? (
                        <>
                          <span className="font-medium text-foreground">
                            {statusLabel(entry.previous_status)}
                          </span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-3.5 text-muted-foreground"
                          />
                          <span className="sr-only">changed to</span>
                          <StatusBadge status={entry.new_status} />
                        </>
                      ) : (
                        <>
                          <span className="text-secondary">Created as</span>
                          <StatusBadge status={entry.new_status} />
                        </>
                      )}
                    </div>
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
        </Card>
      </div>

      <ApplicationCareerSections applicationId={applicationId} />
      <ApplicationDocumentsSection applicationId={applicationId} />

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel="Delete application"
        description={
          <>
            This will permanently remove {application.job_title} at{" "}
            {application.company.name}, its status history, and its related
            interviews, assessments, tasks, and activities. Reusable contacts
            will remain in your contacts list.
          </>
        }
        error={deleteError}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() => deleteApplication.mutate()}
        open={confirmingDelete}
        pending={deleteApplication.isPending}
        pendingLabel="Deleting..."
        title="Delete this application?"
        tone="danger"
      />
    </PageContainer>
  );
}

function DetailItem({
  className,
  dateTime,
  emptyLabel = "Not provided",
  label,
  value,
  valueClassName,
}: {
  className?: string;
  dateTime?: string;
  emptyLabel?: string;
  label: string;
  value: string | null;
  valueClassName?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-secondary">{label}</dt>
      <dd
        className={cn(
          "mt-1 break-words text-sm text-foreground",
          !value && "text-muted-foreground",
          valueClassName,
        )}
      >
        {value ? (
          dateTime ? (
            <time dateTime={dateTime}>{value}</time>
          ) : (
            value
          )
        ) : (
          emptyLabel
        )}
      </dd>
    </div>
  );
}
