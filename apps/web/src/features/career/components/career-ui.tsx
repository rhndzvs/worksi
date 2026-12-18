import type { ReactNode } from "react";
import {
  ArrowRightLeft,
  ClipboardCheck,
  ListTodo,
  Loader2,
  MessageSquare,
  StickyNote,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CareerAssessment, CareerTask } from "../types";

type StatusMeta = {
  label: string;
  variant: BadgeVariant;
};

export const TASK_TYPE_OPTIONS = [
  { value: "follow_up_email", label: "Follow-up email" },
  { value: "follow_up_call", label: "Follow-up call" },
  { value: "research_company", label: "Research company" },
  { value: "prepare_interview", label: "Prepare for interview" },
  { value: "prepare_assessment", label: "Prepare for assessment" },
  { value: "submit_application", label: "Submit application" },
  { value: "other", label: "Other" },
] as const;

export const TASK_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const TASK_PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
] as const;

export const INTERVIEW_TYPE_OPTIONS = [
  { value: "initial_screening", label: "Initial screening" },
  { value: "phone", label: "Phone" },
  { value: "technical", label: "Technical" },
  { value: "behavioral", label: "Behavioral" },
  { value: "panel", label: "Panel" },
  { value: "final", label: "Final" },
  { value: "other", label: "Other" },
] as const;

export const INTERVIEW_FORMAT_OPTIONS = [
  { value: "not_specified", label: "Not specified" },
  { value: "online", label: "Online" },
  { value: "phone", label: "Phone" },
  { value: "in_person", label: "In-person" },
] as const;

export const INTERVIEW_STATUS_OPTIONS = [
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rescheduled", label: "Rescheduled" },
] as const;

export const ASSESSMENT_TYPE_OPTIONS = [
  { value: "technical_test", label: "Technical test" },
  { value: "coding_challenge", label: "Coding challenge" },
  { value: "take_home", label: "Take-home" },
  { value: "personality", label: "Personality" },
  { value: "aptitude", label: "Aptitude" },
  { value: "case_study", label: "Case study" },
  { value: "other", label: "Other" },
] as const;

export const ASSESSMENT_STATUS_OPTIONS = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "submitted", label: "Submitted" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const TASK_STATUS_META: Record<string, StatusMeta> = {
  pending: { label: "Pending", variant: "neutral" },
  in_progress: { label: "In progress", variant: "info" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

const TASK_PRIORITY_META: Record<string, StatusMeta> = {
  low: { label: "Low priority", variant: "outline" },
  medium: { label: "Medium priority", variant: "neutral" },
  high: { label: "High priority", variant: "warning" },
};

const INTERVIEW_STATUS_META: Record<string, StatusMeta> = {
  scheduled: { label: "Scheduled", variant: "info" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "outline" },
  rescheduled: { label: "Rescheduled", variant: "warning" },
};

const ASSESSMENT_STATUS_META: Record<string, StatusMeta> = {
  not_started: { label: "Not started", variant: "outline" },
  in_progress: { label: "In progress", variant: "info" },
  submitted: { label: "Submitted", variant: "primary" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

export interface ActivityMeta {
  label: string;
  variant: BadgeVariant;
  icon: LucideIcon;
}

const ACTIVITY_META: Record<string, ActivityMeta> = {
  status: { label: "Status", variant: "primary", icon: ArrowRightLeft },
  interview: { label: "Interview", variant: "info", icon: MessageSquare },
  assessment: { label: "Assessment", variant: "warning", icon: ClipboardCheck },
  task: { label: "Task", variant: "neutral", icon: ListTodo },
  contact: { label: "Contact", variant: "success", icon: UserRound },
  note: { label: "Note", variant: "outline", icon: StickyNote },
};

export function formatLabel(value: string): string {
  return value
    .split("_")
    .filter(Boolean)
    .map((word, index) =>
      index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
    )
    .join(" ");
}

export function formatDateTime(
  value: string | null,
  fallback = "No date",
): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(value: string | null, fallback = "No date"): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function localDateTimeInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function readText(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

function metaFor(map: Record<string, StatusMeta>, value: string): StatusMeta {
  return map[value] ?? { label: formatLabel(value), variant: "outline" };
}

export function TaskStatusBadge({ status }: { status: string }) {
  const meta = metaFor(TASK_STATUS_META, status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function TaskPriorityBadge({ priority }: { priority: string }) {
  const meta = metaFor(TASK_PRIORITY_META, priority);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function InterviewStatusBadge({ status }: { status: string }) {
  const meta = metaFor(INTERVIEW_STATUS_META, status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function AssessmentStatusBadge({ status }: { status: string }) {
  const meta = metaFor(ASSESSMENT_STATUS_META, status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function isTaskClosed(task: CareerTask): boolean {
  return task.status === "completed" || task.status === "cancelled";
}

export function TaskDueBadge({ task }: { task: CareerTask }) {
  if (isTaskClosed(task)) return null;
  if (task.overdue) return <Badge variant="error">Overdue</Badge>;
  if (task.due_today) return <Badge variant="warning">Due today</Badge>;
  if (task.due_at) return <Badge variant="outline">Upcoming</Badge>;
  return <Badge variant="outline">No due date</Badge>;
}

function sameLocalDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function AssessmentDueBadge({
  assessment,
}: {
  assessment: CareerAssessment;
}) {
  if (
    !assessment.due_at ||
    ["submitted", "completed", "cancelled"].includes(assessment.status)
  ) {
    return null;
  }
  const due = new Date(assessment.due_at);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  if (due.getTime() < now.getTime()) {
    return <Badge variant="error">Overdue</Badge>;
  }
  if (sameLocalDay(due, now)) {
    return <Badge variant="warning">Due today</Badge>;
  }
  return <Badge variant="outline">Upcoming</Badge>;
}

export function activityMeta(type: string): ActivityMeta {
  return (
    ACTIVITY_META[type] ?? {
      label: formatLabel(type),
      variant: "outline",
      icon: StickyNote,
    }
  );
}

export function CareerInlineLoading({ label }: { label: string }) {
  return (
    <p
      className="mt-4 flex items-center gap-2 text-sm text-secondary"
      role="status"
    >
      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      {label}
    </p>
  );
}

export function CareerInlineError({
  message,
  onRetry,
  retrying = false,
}: {
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div
      className="mt-4 flex flex-col gap-2 rounded-lg border border-error/20 bg-error-background px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <p className="text-sm text-error">{message}</p>
      {onRetry && (
        <Button
          loading={retrying}
          onClick={onRetry}
          size="sm"
          type="button"
          variant="outline"
        >
          Try again
        </Button>
      )}
    </div>
  );
}

export function CareerSectionEmpty({
  className,
  description,
  icon,
  title,
}: {
  className?: string;
  description?: ReactNode;
  icon?: ReactNode;
  title: string;
}) {
  return (
    <div
      className={cn(
        "mt-4 flex flex-col items-center rounded-lg border border-dashed border-strong-border bg-subtle/40 px-4 py-6 text-center",
        className,
      )}
    >
      {icon && (
        <span className="mb-2 flex size-8 items-center justify-center rounded-lg bg-white text-secondary">
          {icon}
        </span>
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-5 text-secondary">
          {description}
        </p>
      )}
    </div>
  );
}

export function FormField({
  children,
  className,
  description,
  error,
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  description?: ReactNode;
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
