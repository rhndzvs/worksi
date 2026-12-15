import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import {
  LoginFooter,
  LoginForm,
} from "@/features/auth/components/login-form";
import { getSafeRedirectPath } from "@/features/auth/lib/redirect";
import { getServerUser } from "@/features/auth/lib/server";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [user, params] = await Promise.all([getServerUser(), searchParams]);
  const redirectTo = getSafeRedirectPath(params.next);
  if (user) {
    redirect(redirectTo);
  }

  return (
    <AuthCard
      description="Sign in to continue to your Worksi workspace."
      footer={<LoginFooter />}
      title="Welcome back"
    >
      <LoginForm redirectTo={redirectTo} />
    </AuthCard>
  );
}
