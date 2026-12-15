import { ApplicationForm } from "@/features/applications/components/application-form";
import { requireUser } from "@/features/auth/lib/server";

export default async function EditApplicationPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  await requireUser(`/app/applications/${applicationId}/edit`);

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8">
      <p className="text-sm font-medium text-primary">Applications</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Edit application
      </h1>
      <p className="mt-2 text-sm leading-6 text-secondary">
        Update this opportunity or its current status.
      </p>
      <div className="mt-8">
        <ApplicationForm applicationId={applicationId} />
      </div>
    </main>
  );
}
