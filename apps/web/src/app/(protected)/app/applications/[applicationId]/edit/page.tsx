import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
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
    <PageContainer width="default">
      <PageHeader
        actions={
          <Link
            className={buttonVariants({ size: "md", variant: "outline" })}
            href={`/app/applications/${applicationId}`}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to application
          </Link>
        }
        description="Update this opportunity or its current status."
        eyebrow="Applications"
        title="Edit application"
      />
      <div className="mt-6">
        <ApplicationForm applicationId={applicationId} />
      </div>
    </PageContainer>
  );
}
