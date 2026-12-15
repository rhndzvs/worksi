import { ApplicationForm } from "@/features/applications/components/application-form";
import { requireUser } from "@/features/auth/lib/server";

export default async function NewApplicationPage() {
  await requireUser("/app/applications/new");

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8">
      <p className="text-sm font-medium text-primary">Applications</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Add application
      </h1>
      <p className="mt-2 text-sm leading-6 text-secondary">
        Save the details you want to remember about this opportunity.
      </p>
      <div className="mt-8">
        <ApplicationForm />
      </div>
    </main>
  );
}
