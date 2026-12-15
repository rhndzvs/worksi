import { requireUser } from "@/features/auth/lib/server";

export default async function WorkspacePage() {
  const user = await requireUser("/app");

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12 sm:px-8">
      <p className="text-sm font-medium text-primary">Your workspace</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Welcome, {user.name}.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-secondary">
        Your account is ready. Job application tools will be introduced in a
        future milestone.
      </p>
    </main>
  );
}
