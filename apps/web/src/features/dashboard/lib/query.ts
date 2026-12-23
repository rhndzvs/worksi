import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "../../auth/lib/api";
import { DASHBOARD_QUERY_KEY, type DashboardResponse } from "../types";

/** The browser timezone decides which date counts as "today" in the response. */
export function dashboardPath(): string {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return timeZone
    ? `/dashboard?${new URLSearchParams({ timezone: timeZone })}`
    : "/dashboard";
}

/** Shared by every screen that reads the dashboard, because they share a cache. */
export const dashboardQueryOptions = queryOptions({
  queryKey: DASHBOARD_QUERY_KEY,
  queryFn: async () =>
    (await apiRequest<DashboardResponse>(dashboardPath())).data,
  retry: false,
});
