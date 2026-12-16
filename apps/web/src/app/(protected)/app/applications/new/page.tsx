import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { ApplicationForm } from "@/features/applications/components/application-form";
import { requireUser } from "@/features/auth/lib/server";

export default async function NewApplicationPage() {
  await requireUser("/app/applications/new");

  return (
    <PageContainer width="default">
      <PageHeader
        actions={
          <Link
            className={buttonVariants({ size: "md", variant: "outline" })}
            href="/app/applications"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to applications
          </Link>
        }
        description="Save the details you want to remember about this opportunity."
        eyebrow="Applications"
        title="Add application"
      />
      <div className="mt-6">
        <ApplicationForm />
      </div>
    </PageContainer>
  );
}
