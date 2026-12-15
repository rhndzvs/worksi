import type { Application, ApplicationStatus } from "../applications/types";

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
}

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;
