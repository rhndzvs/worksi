"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { useAuth } from "../../auth/components/auth-provider";
import {
  APPLICATION_QUERY_KEY,
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_ARRANGEMENTS,
  employmentLabel,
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

const INPUT_CLASS =
  "min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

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
        editing
          ? `/applications/${applicationId}`
          : "/applications",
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
    return <p role="status">Loading application...</p>;
  }
  if (editing && (applicationQuery.isError || !applicationQuery.data)) {
    return (
      <p className="text-sm text-error" role="alert">
        Unable to load this application.
      </p>
    );
  }

  return (
    <form className="space-y-8" noValidate onSubmit={handleSubmit(submit)}>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Company and role</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField error={errors.company_name?.message} label="Company name">
            <input {...register("company_name")} className={INPUT_CLASS} />
          </FormField>
          <FormField error={errors.job_title?.message} label="Job title">
            <input {...register("job_title")} className={INPUT_CLASS} />
          </FormField>
          <FormField
            error={errors.employment_type?.message}
            label="Employment type"
          >
            <select {...register("employment_type")} className={INPUT_CLASS}>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {employmentLabel(type)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            error={errors.work_arrangement?.message}
            label="Work arrangement"
          >
            <select {...register("work_arrangement")} className={INPUT_CLASS}>
              {WORK_ARRANGEMENTS.map((arrangement) => (
                <option key={arrangement} value={arrangement}>
                  {workArrangementLabel(arrangement)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField error={errors.company_website?.message} label="Company website">
            <input
              {...register("company_website")}
              className={INPUT_CLASS}
              placeholder="https://example.com"
              type="url"
            />
          </FormField>
          <FormField label="Company location">
            <input {...register("company_location")} className={INPUT_CLASS} />
          </FormField>
          <FormField label="Job location">
            <input {...register("job_location")} className={INPUT_CLASS} />
          </FormField>
          <FormField error={errors.job_posting_url?.message} label="Job posting URL">
            <input
              {...register("job_posting_url")}
              className={INPUT_CLASS}
              placeholder="https://example.com/job"
              type="url"
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Application details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField error={errors.status?.message} label="Status">
            <select {...register("status")} className={INPUT_CLASS}>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Date applied">
            <input
              {...register("date_applied")}
              className={INPUT_CLASS}
              type="date"
            />
          </FormField>
          <FormField error={errors.salary_min?.message} label="Minimum salary">
            <input
              {...register("salary_min")}
              className={INPUT_CLASS}
              inputMode="decimal"
              type="text"
            />
          </FormField>
          <FormField error={errors.salary_max?.message} label="Maximum salary">
            <input
              {...register("salary_max")}
              className={INPUT_CLASS}
              inputMode="decimal"
              type="text"
            />
          </FormField>
          <FormField
            error={errors.salary_currency?.message}
            label="Salary currency"
          >
            <input
              {...register("salary_currency")}
              className={INPUT_CLASS}
              maxLength={3}
            />
          </FormField>
          <FormField label="Next action">
            <input {...register("next_action")} className={INPUT_CLASS} />
          </FormField>
        </div>
        <FormField label="Notes">
          <textarea
            {...register("notes")}
            className={`${INPUT_CLASS} min-h-28`}
            rows={4}
          />
        </FormField>
      </section>

      {formError && (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-subtle"
          href={editing ? `/app/applications/${applicationId}` : "/app/applications"}
        >
          Cancel
        </Link>
        <button
          className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saveApplication.isPending || !csrfToken}
          type="submit"
        >
          {saveApplication.isPending
            ? "Saving..."
            : editing
              ? "Save changes"
              : "Add application"}
        </button>
      </div>
    </form>
  );
}

function FormField({
  children,
  error,
  label,
}: {
  children: React.ReactNode;
  error?: string;
  label: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium">
        <span className="mb-1.5 block">{label}</span>
        {children}
      </label>
      {error && (
        <span className="mt-1 block text-xs text-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
