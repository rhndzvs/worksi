import { DashboardPage } from "@/features/dashboard/components/dashboard-page";
import { requireUser } from "@/features/auth/lib/server";

export default async function WorkspacePage() {
  await requireUser("/app");
  return <DashboardPage />;
}
