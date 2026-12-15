import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import {
  RegisterFooter,
  RegisterForm,
} from "@/features/auth/components/register-form";
import { getSafeRedirectPath } from "@/features/auth/lib/redirect";
import { getServerUser } from "@/features/auth/lib/server";

interface RegisterPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const [user, params] = await Promise.all([getServerUser(), searchParams]);
  const redirectTo = getSafeRedirectPath(params.next);
  if (user) {
    redirect(redirectTo);
  }

  return (
    <AuthCard
      description="Create an account to start organizing your career."
      footer={<RegisterFooter />}
      title="Create your account"
    >
      <RegisterForm redirectTo={redirectTo} />
    </AuthCard>
  );
}
