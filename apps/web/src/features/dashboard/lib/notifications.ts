import type {
  CareerAssessment,
  CareerInterview,
  CareerTask,
} from "../../career/types";
import type { DashboardResponse } from "../types";
import { formatRecordType } from "./format";

export type NotificationKind = "task" | "interview" | "assessment";

export interface DashboardNotification {
  id: string;
  kind: NotificationKind;
  label: string;
  title: string;
  detail: string;
  date: string | null;
  href: string;
}

function activityTimestamp(value: string | null): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

function taskNotification(
  task: CareerTask,
  label: string,
): DashboardNotification {
  return {
    id: `task-${task.id}`,
    kind: "task",
    label,
    title: task.title,
    detail: formatRecordType(task.type),
    date: task.due_at,
    href: "/app/tasks",
  };
}

function interviewNotification(
  interview: CareerInterview,
): DashboardNotification {
  return {
    id: `interview-${interview.id}`,
    kind: "interview",
    label: "Interview",
    title: interview.title,
    detail: formatRecordType(interview.type),
    date: interview.scheduled_at,
    href: `/app/applications/${interview.application_id}`,
  };
}

function assessmentNotification(
  assessment: CareerAssessment,
): DashboardNotification {
  return {
    id: `assessment-${assessment.id}`,
    kind: "assessment",
    label: "Assessment",
    title: assessment.title,
    detail: formatRecordType(assessment.type),
    date: assessment.due_at,
    href: `/app/applications/${assessment.application_id}`,
  };
}

/**
 * Builds a compact activity feed from the existing dashboard preview data.
 * It reflects current deadlines and upcoming events only; persistent read
 * state and delivery are intentionally not simulated.
 */
export function buildDashboardNotifications(
  data: DashboardResponse,
): DashboardNotification[] {
  const overdueIds = new Set(data.overdue_tasks.map((task) => task.id));
  const overdue = data.overdue_tasks.map((task) =>
    taskNotification(task, "Overdue task"),
  );
  const remainingOverdue = Math.max(
    data.overdue_task_count - data.overdue_tasks.length,
    0,
  );
  if (remainingOverdue > 0) {
    overdue.push({
      id: "overdue-summary",
      kind: "task",
      label: "Overdue task",
      title:
        overdue.length === 0
          ? `${remainingOverdue} overdue ${
              remainingOverdue === 1 ? "task" : "tasks"
            }`
          : `${remainingOverdue} more overdue ${
              remainingOverdue === 1 ? "task" : "tasks"
            }`,
      detail: "",
      date: null,
      href: "/app/tasks",
    });
  }

  const dueToday = data.tasks_due_today
    .filter((task) => !overdueIds.has(task.id))
    .map((task) => taskNotification(task, "Task due today"));

  const upcoming = [
    ...data.upcoming_tasks.map((task) =>
      taskNotification(task, "Upcoming task"),
    ),
    ...data.upcoming_interviews.map(interviewNotification),
    ...data.upcoming_assessments.map(assessmentNotification),
  ].sort(
    (a, b) =>
      activityTimestamp(a.date) - activityTimestamp(b.date) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  );

  return [...overdue, ...dueToday, ...upcoming];
}
