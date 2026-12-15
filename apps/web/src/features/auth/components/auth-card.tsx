import type { ReactNode } from "react";
import { Brand } from "@/components/shared/brand";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6 sm:py-12">
      <Brand linkClassName="mb-8" />
      <section className="rounded-xl border border-border bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
      <p className="mt-6 text-center text-sm text-secondary">{footer}</p>
    </main>
  );
}
