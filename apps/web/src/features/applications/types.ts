export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "internship",
  "contract",
  "freelance",
  "temporary",
  "other",
] as const;

export const WORK_ARRANGEMENTS = [
  "on_site",
  "hybrid",
  "remote",
  "not_specified",
] as const;

export const APPLICATION_STATUSES = [
  "saved",
  "applied",
  "screening",
  "interview",
  "assessment",
  "offer",
  "hired",
  "rejected",
  "withdrawn",
  "expired",
  "archived",
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type WorkArrangement = (typeof WORK_ARRANGEMENTS)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type ApplicationSortField = "created_at" | "updated_at" | "date_applied";
export type ApplicationSortOrder = "asc" | "desc";

export interface Company {
  id: string;
  name: string;
  website: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  company: Company;
  job_title: string;
  employment_type: EmploymentType;
  work_arrangement: WorkArrangement;
  job_location: string | null;
  job_posting_url: string | null;
  salary_min: string | null;
  salary_max: string | null;
  salary_currency: string;
  status: ApplicationStatus;
  date_saved: string;
  date_applied: string | null;
  next_action: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  previous_status: ApplicationStatus | null;
  new_status: ApplicationStatus;
  changed_at: string;
  changed_by_user_id: string;
}

export interface ApplicationPage {
  items: Application[];
  total: number;
  page: number;
  page_size: number;
  status_counts: Record<ApplicationStatus, number>;
}

export interface ApplicationInput {
  company_name: string;
  company_website: string | null;
  company_location: string | null;
  job_title: string;
  employment_type: EmploymentType;
  work_arrangement: WorkArrangement;
  job_location: string | null;
  job_posting_url: string | null;
  salary_min: string | null;
  salary_max: string | null;
  salary_currency: string;
  status: ApplicationStatus;
  date_applied: string | null;
  next_action: string | null;
  notes: string | null;
}

export const APPLICATION_QUERY_KEY = ["applications"] as const;

export function statusLabel(status: ApplicationStatus): string {
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function employmentLabel(type: EmploymentType): string {
  const labels: Record<EmploymentType, string> = {
    full_time: "Full-time",
    part_time: "Part-time",
    internship: "Internship",
    contract: "Contract",
    freelance: "Freelance",
    temporary: "Temporary",
    other: "Other",
  };
  return labels[type];
}

export function workArrangementLabel(arrangement: WorkArrangement): string {
  const labels: Record<WorkArrangement, string> = {
    on_site: "On-site",
    hybrid: "Hybrid",
    remote: "Remote",
    not_specified: "Not specified",
  };
  return labels[arrangement];
}

export function formatApplicationDate(value: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}
