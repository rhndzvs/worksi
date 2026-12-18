import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ListChecks,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const principles = [
  {
    icon: BriefcaseBusiness,
    title: "Keep opportunities together",
    description:
      "A home for the roles and companies you are exploring, without another scattered spreadsheet.",
  },
  {
    icon: CalendarDays,
    title: "Make room for what is next",
    description:
      "Keep interviews, follow-ups, and important dates in a clearer view.",
  },
  {
    icon: ListChecks,
    title: "Move at your own pace",
    description:
      "A simpler way to see where things stand and decide what deserves your attention.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-8">
        <a
          aria-label="Worksi home"
          className="flex items-center gap-3 rounded-sm"
          href="#home"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BriefcaseBusiness aria-hidden="true" size={19} strokeWidth={2} />
          </span>
          <span className="text-base font-semibold tracking-tight">worksi</span>
        </a>
        <nav aria-label="Account" className="flex items-center gap-2 sm:gap-4">
          <Link
            className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-medium text-secondary transition-colors hover:text-foreground"
            href="/login"
          >
            Sign in
          </Link>
          <Link className={buttonVariants({ size: "md" })} href="/register">
            Create account
          </Link>
        </nav>
      </header>

      <section
        aria-labelledby="hero-title"
        className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-24 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-16"
        id="home"
      >
        <div>
          <p className="mb-5 text-sm font-medium text-primary">
            Your career, organized.
          </p>
          <h1
            className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl"
            id="hero-title"
          >
            A little more clarity in your job search.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-secondary sm:text-lg">
            Worksi is a job application and career management workspace for
            tracking applications, interviews, tasks, contacts, and documents in
            one organized place.
          </p>
          <a
            className={`${buttonVariants({ size: "lg" })} mt-8`}
            href="#why-worksi"
          >
            Get to know Worksi
            <ArrowUpRight aria-hidden="true" size={16} />
          </a>
          <p className="mt-4 text-xs text-muted-foreground">
            Organize your job search from first saved role to next step.
          </p>
        </div>

        <aside
          aria-label="Worksi product direction"
          className="rounded-xl border border-border bg-surface p-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-light text-primary">
              <ListChecks aria-hidden="true" size={20} strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-sm font-semibold">A more organized search</p>
              <p className="mt-1 text-xs text-muted-foreground">
                What Worksi brings together
              </p>
            </div>
          </div>
          <div className="my-6 h-px bg-border" />
          <p className="text-sm leading-6 text-secondary">
            Job searching can mean keeping track of many moving parts. Worksi
            brings applications, interviews, tasks, contacts, and documents
            together so it is easier to see what needs attention.
          </p>
          <div className="mt-6 flex items-center gap-2 rounded-lg bg-subtle px-4 py-3 text-xs text-secondary">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-primary"
            />
            One organized workspace for your job search
          </div>
        </aside>
      </section>

      <section
        aria-labelledby="why-worksi-title"
        className="border-t border-border bg-subtle"
        id="why-worksi"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-primary">A clearer process</p>
            <h2
              className="mt-3 text-2xl font-semibold tracking-tight"
              id="why-worksi-title"
            >
              Built around the things that matter.
            </h2>
            <p className="mt-3 text-sm leading-6 text-secondary">
              Worksi is not a job board. It is a focused workspace for managing
              your own job search.
            </p>
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {principles.map(({ icon: Icon, title, description }) => (
              <article className="max-w-sm" key={title}>
                <Icon
                  aria-hidden="true"
                  className="text-primary"
                  size={20}
                  strokeWidth={1.8}
                />
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-secondary">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>Worksi · Your career, organized.</span>
        <span>An open-source job search workspace.</span>
      </footer>
    </main>
  );
}
