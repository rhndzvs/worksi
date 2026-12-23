import type { Application, ApplicationStatus } from "../applications/types";
import type {
  CareerAssessment,
  CareerInterview,
  CareerTask,
} from "../career/types";

export interface DashboardResponse {
  statistics: {
    total_applications: number;
    active_applications: number;
    interviews: number;
    offers: number;
    hired: number;
  };
  status_counts: Record<ApplicationStatus, number>;
  recent_applications: Application[];
  next_actions: Application[];
  /** Last eight Monday-start weeks, oldest first, including empty weeks. */
  weekly_applications: { week_start: string; count: number }[];
  interview_conversion: { submitted: number; reached_interview: number };
  overdue_task_count: number;
  tasks_due_today_count: number;
  upcoming_task_count: number;
  overdue_tasks: CareerTask[];
  tasks_due_today: CareerTask[];
  upcoming_tasks: CareerTask[];
  upcoming_interviews: CareerInterview[];
  upcoming_assessments: CareerAssessment[];
}

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;
