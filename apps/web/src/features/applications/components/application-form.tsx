"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { useAuth } from "../../auth/components/auth-provider";
import {
  APPLICATION_QUERY_KEY,
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_ARRANGEMENTS,
  employmentLabel,
  formatApplicationDate,
  statusLabel,
  workArrangementLabel,
  type Application,
  type ApplicationInput,
  type ApplicationStatus,
  type EmploymentType,
  type WorkArrangement,
} from "../types";

const optionalUrl = z
  .string()
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    "Enter a valid http or https URL.",
  );
const optionalMoney = z
  .string()
  .regex(/^\d*(\.\d{0,2})?$/, "Enter a valid amount with up to 2 decimals.");
const formSchema = z
  .object({
    company_name: z.string().trim().min(1, "Enter a company name.").max(160),
    company_website: optionalUrl,
    company_location: z.string().max(160),
    job_title: z.string().trim().min(1, "Enter a job title.").max(160),
    employment_type: z.enum(EMPLOYMENT_TYPES),
    work_arrangement: z.enum(WORK_ARRANGEMENTS),
    job_location: z.string().max(160),
    job_posting_url: optionalUrl,
    salary_min: optionalMoney,
    salary_max: optionalMoney,
    salary_currency: z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code."),
    status: z.enum(APPLICATION_STATUSES),
    date_applied: z.string(),
    next_action: z.string().max(200),
    notes: z.string(),
  })
  .refine(
    (values) =>
      !values.salary_min ||
      !values.salary_max ||
      Number(values.salary_min) <= Number(values.salary_max),
    {
      path: ["salary_max"],
      message: "Maximum salary must be at least the minimum salary.",
    },
  );

type FormValues = z.input<typeof formSchema>;

const EMPTY_VALUES: FormValues = {
  company_name: "",
  company_website: "",
  company_location: "",
  job_title: "",
  employment_type: "full_time",
  work_arrangement: "not_specified",
  job_location: "",
  job_posting_url: "",
  salary_min: "",
  salary_max: "",
  salary_currency: "USD",
  status: "saved",
  date_applied: "",
  next_action: "",
  notes: "",
};

const FORM_FIELDS = [
  "company_name",
  "company_website",
  "company_location",
  "job_title",
  "employment_type",
  "work_arrangement",
  "job_location",
  "job_posting_url",
  "salary_min",
  "salary_max",
  "salary_currency",
  "status",
  "date_applied",
  "next_action",
  "notes",
] as const;

function applicationToFormValues(application: Application): FormValues {
  return {
    company_name: application.company.name,
    company_website: application.company.website ?? "",
    company_location: application.company.location ?? "",
    job_title: application.job_title,
    employment_type: application.employment_type,
    work_arrangement: application.work_arrangement,
    job_location: application.job_location ?? "",
    job_posting_url: application.job_posting_url ?? "",
    salary_min: application.salary_min ?? "",
    salary_max: application.salary_max ?? "",
    salary_currency: application.salary_currency,
    status: application.status,
    date_applied: application.date_applied ?? "",
    next_action: application.next_action ?? "",
    notes: application.notes ?? "",
  };
}

function toApplicationInput(values: FormValues): ApplicationInput {
  return {
    company_name: values.company_name.trim(),
    company_website: values.company_website || null,
    company_location: values.company_location.trim() || null,
    job_title: values.job_title.trim(),
    employment_type: values.employment_type as EmploymentType,
    work_arrangement: values.work_arrangement as WorkArrangement,
    job_location: values.job_location.trim() || null,
    job_posting_url: values.job_posting_url || null,
    salary_min: values.salary_min || null,
    salary_max: values.salary_max || null,
    salary_currency: values.salary_currency,
    status: values.status as ApplicationStatus,
    date_applied: values.date_applied || null,
    next_action: values.next_action.trim() || null,
    notes: values.notes.trim() || null,
  };
}

function fieldA11y(id: string, error?: string, hasDescription = false) {
  const describedBy = [
    hasDescription ? `${id}-description` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

export function ApplicationForm({ applicationId }: { applicationId?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { csrfToken } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = Boolean(applicationId);
  const applicationQuery = useQuery<Application>({
    queryKey: [...APPLICATION_QUERY_KEY, applicationId],
    queryFn: async () => {
      const response = await apiRequest<Application>(
        `/applications/${applicationId}`,
      );
      return response.data;
    },
    enabled: editing,
    retry: false,
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: EMPTY_VALUES });

  useEffect(() => {
    if (applicationQuery.data) {
      reset(applicationToFormValues(applicationQuery.data));
    }
  }, [applicationQuery.data, reset]);

  const saveApplication = useMutation({
    mutationFn: async (values: FormValues) => {
      if (!csrfToken) {
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
      return apiRequest<Application>(
        editing ? `/applications/${applicationId}` : "/applications",
        {
          method: editing ? "PATCH" : "POST",
          body: toApplicationInput(values),
          csrfToken,
        },
      );
    },
    onSuccess: async ({ data }) => {
      await queryClient.invalidateQueries({ queryKey: APPLICATION_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: [...APPLICATION_QUERY_KEY, applicationId],
      });
      router.push(`/app/applications/${data.id}`);
      router.refresh();
    },
    onError: (error: Error) => {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Unable to save this application. Please try again.",
      );
    },
  });

  function submit(values: FormValues) {
    setFormError(null);
    clearErrors();
    const parsed = formSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          typeof field === "string" &&
          FORM_FIELDS.includes(field as (typeof FORM_FIELDS)[number])
        ) {
          setError(field as keyof FormValues, {
            type: "validate",
            message: issue.message,
          });
        } else {
          setFormError(issue.message);
        }
      }
      return;
    }
    saveApplication.mutate(parsed.data);
  }

  if (editing && applicationQuery.isLoading) {
    return (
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
    );
  }
  if (editing && (applicationQuery.isError || !applicationQuery.data)) {
    return (
      <div
        className="rounded-xl border border-border bg-white px-6 py-10 text-center"
        role="alert"
      >
        <h2 className="text-base font-semibold text-foreground">
          Unable to load this application.
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-secondary">
          Please check your connection and try again.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            loading={applicationQuery.isFetching}
            onClick={() => {
              void applicationQuery.refetch();
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            Try again
          </Button>
          <Link
            className={buttonVariants({ size: "sm", variant: "outline" })}
            href="/app/applications"
          >
            Back to applications
          </Link>
        </div>
      </div>
    );
  }

  const dateAppliedDescription = `${
    editing && applicationQuery.data
      ? `Saved on ${formatApplicationDate(applicationQuery.data.date_saved)}. `
      : ""
  }When you submitted this application. Leave blank if you have not applied yet.`;

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit(submit)}>
      <Card className="divide-y divide-border overflow-hidden">
        <FormSection
          description="The organization and where it is based."
          id="company-section-heading"
          title="Company"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={errors.company_name?.message}
              id="company_name"
              label="Company name"
            >
              <Input
                {...register("company_name")}
                {...fieldA11y("company_name", errors.company_name?.message)}
                autoComplete="organization"
              />
            </FormField>
            <FormField
              error={errors.company_website?.message}
              id="company_website"
              label="Company website"
            >
              <Input
                {...register("company_website")}
                {...fieldA11y(
                  "company_website",
                  errors.company_website?.message,
                )}
                placeholder="https://example.com"
                type="url"
              />
            </FormField>
            <FormField
              error={errors.company_location?.message}
              id="company_location"
              label="Company location"
            >
              <Input
                {...register("company_location")}
                {...fieldA11y(
                  "company_location",
                  errors.company_location?.message,
                )}
                placeholder="e.g. Seattle, WA"
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          description="The position and how the work is arranged."
          id="role-section-heading"
          title="Role"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={errors.job_title?.message}
              id="job_title"
              label="Job title"
            >
              <Input
                {...register("job_title")}
                {...fieldA11y("job_title", errors.job_title?.message)}
                autoComplete="organization-title"
              />
            </FormField>
            <FormField
              error={errors.employment_type?.message}
              id="employment_type"
              label="Employment type"
            >
              <Select
                {...register("employment_type")}
                {...fieldA11y(
                  "employment_type",
                  errors.employment_type?.message,
                )}
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {employmentLabel(type)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              error={errors.work_arrangement?.message}
              id="work_arrangement"
              label="Work arrangement"
            >
              <Select
                {...register("work_arrangement")}
                {...fieldA11y(
                  "work_arrangement",
                  errors.work_arrangement?.message,
                )}
              >
                {WORK_ARRANGEMENTS.map((arrangement) => (
                  <option key={arrangement} value={arrangement}>
                    {workArrangementLabel(arrangement)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              error={errors.job_location?.message}
              id="job_location"
              label="Job location"
            >
              <Input
                {...register("job_location")}
                {...fieldA11y("job_location", errors.job_location?.message)}
                placeholder="e.g. Remote or New York, NY"
              />
            </FormField>
            <FormField
              className="sm:col-span-2"
              error={errors.job_posting_url?.message}
              id="job_posting_url"
              label="Job posting URL"
            >
              <Input
                {...register("job_posting_url")}
                {...fieldA11y(
                  "job_posting_url",
                  errors.job_posting_url?.message,
                )}
                placeholder="https://example.com/job"
                type="url"
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          description="Track where this stands and what comes next."
          id="application-details-heading"
          title="Application details"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={errors.status?.message}
              id="status"
              label="Status"
            >
              <Select
                {...register("status")}
                {...fieldA11y("status", errors.status?.message)}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              description={dateAppliedDescription}
              error={errors.date_applied?.message}
              id="date_applied"
              label="Date applied"
            >
              <Input
                {...register("date_applied")}
                {...fieldA11y("date_applied", errors.date_applied?.message, true)}
                type="date"
              />
            </FormField>
            <FormField
              className="sm:col-span-2"
              error={errors.next_action?.message}
              id="next_action"
              label="Next action"
            >
              <Input
                {...register("next_action")}
                {...fieldA11y("next_action", errors.next_action?.message)}
                placeholder="e.g. Follow up with the recruiter"
              />
            </FormField>
            <FormField
              className="sm:col-span-2"
              error={errors.notes?.message}
              id="notes"
              label="Notes"
            >
              <Textarea
                {...register("notes")}
                {...fieldA11y("notes", errors.notes?.message)}
                className="min-h-28"
                rows={5}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          description="Optional. Leave blank if the role does not list a salary range."
          id="compensation-section-heading"
          title="Compensation"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              error={errors.salary_min?.message}
              id="salary_min"
              label="Minimum salary"
            >
              <Input
                {...register("salary_min")}
                {...fieldA11y("salary_min", errors.salary_min?.message)}
                inputMode="decimal"
                type="text"
              />
            </FormField>
            <FormField
              error={errors.salary_max?.message}
              id="salary_max"
              label="Maximum salary"
            >
              <Input
                {...register("salary_max")}
                {...fieldA11y("salary_max", errors.salary_max?.message)}
                inputMode="decimal"
                type="text"
              />
            </FormField>
            <FormField
              error={errors.salary_currency?.message}
              id="salary_currency"
              label="Salary currency"
            >
              <Input
                {...register("salary_currency")}
                {...fieldA11y(
                  "salary_currency",
                  errors.salary_currency?.message,
                )}
                maxLength={3}
              />
            </FormField>
          </div>
        </FormSection>
      </Card>

      {formError && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {formError}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          className={buttonVariants({
            className: "w-full sm:w-auto",
            variant: "outline",
          })}
          href={editing ? `/app/applications/${applicationId}` : "/app/applications"}
        >
          Cancel
        </Link>
        <Button
          className="w-full sm:w-auto"
          disabled={!csrfToken}
          loading={saveApplication.isPending}
          type="submit"
        >
          {saveApplication.isPending
            ? "Saving..."
            : editing
              ? "Save changes"
              : "Add application"}
        </Button>
      </div>
    </form>
  );
}

function FormSection({
  children,
  description,
  id,
  title,
}: {
  children: React.ReactNode;
  description?: string;
  id: string;
  title: string;
}) {
  return (
    <section aria-labelledby={id} className="p-4 sm:p-6">
      <div className="mb-4">
        <h2
          className="text-base font-semibold text-foreground"
          id={id}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-5 text-secondary">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function FormField({
  children,
  className,
  description,
  error,
  id,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  description?: string;
  error?: string;
  id: string;
  label: string;
}) {
  return (
    <div className={className}>
      <label
        className="mb-1.5 block text-sm font-medium text-foreground"
        htmlFor={id}
      >
        {label}
      </label>
      {children}
      {description && (
        <p
          className="mt-1.5 text-xs leading-5 text-secondary"
          id={`${id}-description`}
        >
          {description}
        </p>
      )}
      {error && (
        <p
          className="mt-1.5 text-xs font-medium text-error"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
