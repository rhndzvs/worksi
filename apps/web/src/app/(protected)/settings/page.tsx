import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { ProfileSettings } from "@/features/auth/components/profile-settings";
import { requireUser } from "@/features/auth/lib/server";

export default async function SettingsPage() {
  const user = await requireUser("/settings");

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="narrow">
      <PageHeader
        description="Manage your profile and keep your sign-in details up to date."
        eyebrow="Account"
        title="Account settings"
      />
      <ProfileSettings user={user} />
    </PageContainer>
  );
}
