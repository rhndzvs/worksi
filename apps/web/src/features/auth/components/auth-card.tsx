import type { ReactNode } from "react";
import Link from "next/link";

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
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-center px-6 py-12">
      <Link
        className="mb-8 inline-flex w-fit items-center gap-2 text-base font-semibold tracking-tight"
        href="/"
      >
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground">
          W
        </span>
        worksi
      </Link>
      <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
      <p className="mt-6 text-center text-sm text-secondary">{footer}</p>
    </main>
  );
}
