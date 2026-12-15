import { ProfileSettings } from "@/features/auth/components/profile-settings";
import { requireUser } from "@/features/auth/lib/server";

export default async function SettingsPage() {
  const user = await requireUser("/settings");

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10 sm:px-8">
      <p className="text-sm font-medium text-primary">Account</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Account settings
      </h1>
      <p className="mt-2 text-sm leading-6 text-secondary">
        Manage your profile and keep your sign-in details up to date.
      </p>
      <div className="mt-8">
        <ProfileSettings user={user} />
      </div>
    </main>
  );
}
