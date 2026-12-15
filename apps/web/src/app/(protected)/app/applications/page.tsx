import { ApplicationsPage } from "@/features/applications/components/applications-page";
import { requireUser } from "@/features/auth/lib/server";

export default async function ApplicationsRoute() {
  await requireUser("/app/applications");
  return <ApplicationsPage />;
}
