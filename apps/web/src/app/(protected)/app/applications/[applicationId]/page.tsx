import { ApplicationDetail } from "@/features/applications/components/application-detail";
import { requireUser } from "@/features/auth/lib/server";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  await requireUser(`/app/applications/${applicationId}`);

  return <ApplicationDetail applicationId={applicationId} />;
}
