import Link from "next/link";
import {
  CalendarClock,
  CircleAlert,
  ClipboardCheck,
  Clock,
  ListTodo,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import type {
  CareerAssessment,
  CareerInterview,
  CareerTask,
} from "../../career/types";
import type { DashboardResponse } from "../types";

type ActivityKind = "task" | "interview" | "assessment";
type ActivityGroupKey = "overdue" | "today" | "upcoming";

interface ActivityItem {
  id: string;
  href: string;
  title: string;
  kind: ActivityKind;
  detail: string;
  date: string | null;
}

interface ActivityGroup {
  key: ActivityGroupKey;
  label: string;
  icon: LucideIcon;
  iconClassName: string;
  items: ActivityItem[];
  count?: number;
  note?: string;
}

const ACTIVITY_KINDS: Record<
  ActivityKind,
  { label: string; icon: LucideIcon }
> = {
  task: { label: "Task", icon: ListTodo },
  interview: { label: "Interview", icon: MessageSquare },
  assessment: { label: "Assessment", icon: ClipboardCheck },
};

function formatRecordType(value: string): string {
  return value
    .split("_")
    .filter(Boolean)
    .map((word, index) =>
      index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
    )
    .join(" ");
}

function formatDateTime(value: string | null): string {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function taskItem(task: CareerTask): ActivityItem {
  return {
    id: task.id,
    href: "/app/tasks",
    title: task.title,
    kind: "task",
    detail: formatRecordType(task.type),
    date: task.due_at,
  };
}

function interviewItem(item: CareerInterview): ActivityItem {
  return {
    id: item.id,
    href: `/app/applications/${item.application_id}`,
    title: item.title,
    kind: "interview",
    detail: formatRecordType(item.type),
    date: item.scheduled_at,
  };
}

function assessmentItem(item: CareerAssessment): ActivityItem {
  return {
    id: item.id,
    href: `/app/applications/${item.application_id}`,
    title: item.title,
    kind: "assessment",
    detail: formatRecordType(item.type),
    date: item.due_at,
  };
}

function activityTimestamp(item: ActivityItem): number {
  if (!item.date) return Number.POSITIVE_INFINITY;
  const time = new Date(item.date).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

function ActivityRow({ item }: { item: ActivityItem }) {
  const kind = ACTIVITY_KINDS[item.kind];
  const KindIcon = kind.icon;

  return (
    <Link
      className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-subtle/70 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5"
      href={item.href}
    >
      <span className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-subtle text-secondary">
          <KindIcon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block break-words text-sm font-medium leading-5 text-foreground">
            {item.title}
          </span>
          <span className="mt-0.5 block break-words text-xs leading-5 text-secondary">
            {kind.label}
            {item.detail ? ` · ${item.detail}` : ""}
          </span>
        </span>
      </span>
      <time
        className="shrink-0 pl-9 text-xs leading-5 text-secondary sm:pl-0 sm:pt-0.5 sm:text-right"
        dateTime={item.date ?? undefined}
      >
        {formatDateTime(item.date)}
      </time>
    </Link>
  );
}

export function UpcomingActivities({ data }: { data: DashboardResponse }) {
  const overdueItems = data.overdue_tasks.map(taskItem);
  const overdueIds = new Set(overdueItems.map((item) => item.id));
  const todayItems = data.tasks_due_today
    .filter((task) => !overdueIds.has(task.id))
    .map(taskItem);
  const upcomingItems = [
    ...data.upcoming_tasks.map(taskItem),
    ...data.upcoming_interviews.map(interviewItem),
    ...data.upcoming_assessments.map(assessmentItem),
  ].sort(
    (a, b) =>
      activityTimestamp(a) - activityTimestamp(b) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  );

  const overdueCount = Math.max(
    data.overdue_task_count,
    overdueItems.length,
  );

  const groups: ActivityGroup[] = [];

  if (overdueCount > 0) {
    let note: string | undefined;
    if (overdueItems.length === 0) {
      note = `You have ${overdueCount} overdue ${
        overdueCount === 1 ? "task" : "tasks"
      }. Open tasks to review them.`;
    } else if (overdueCount > overdueItems.length) {
      note = `Showing ${overdueItems.length} of ${overdueCount} overdue tasks.`;
    }
    groups.push({
      key: "overdue",
      label: "Overdue",
      icon: CircleAlert,
      iconClassName: "text-error",
      items: overdueItems,
      count: overdueCount,
      note,
    });
  }

  if (todayItems.length > 0) {
    groups.push({
      key: "today",
      label: "Due today",
      icon: Clock,
      iconClassName: "text-primary",
      items: todayItems,
      count: todayItems.length,
      note:
        data.tasks_due_today_count > todayItems.length
          ? `Showing ${todayItems.length} of ${data.tasks_due_today_count} tasks due today.`
          : undefined,
    });
  }

  if (upcomingItems.length > 0) {
    groups.push({
      key: "upcoming",
      label: "Upcoming",
      icon: CalendarClock,
      iconClassName: "text-secondary",
      items: upcomingItems,
      note:
        data.upcoming_task_count > data.upcoming_tasks.length
          ? `Showing ${data.upcoming_tasks.length} of ${data.upcoming_task_count} upcoming tasks.`
          : undefined,
    });
  }

  return (
    <section aria-labelledby="upcoming-activities-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            className="text-base font-semibold text-foreground"
            id="upcoming-activities-heading"
          >
            Upcoming activities
          </h2>
          <p className="mt-0.5 text-sm leading-5 text-secondary">
            Overdue tasks, due-today items, and what&apos;s coming up next.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-primary hover:text-primary-hover"
          href="/app/tasks"
        >
          View tasks
        </Link>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          action={
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="/app/tasks"
            >
              Open tasks
            </Link>
          }
          description="Tasks, interviews, and assessments with deadlines will appear here."
          title="No upcoming activities"
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {groups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div key={group.key}>
                  <div className="flex items-center gap-2 bg-subtle px-4 py-2 sm:px-5">
                    <GroupIcon
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 shrink-0",
                        group.iconClassName,
                      )}
                    />
                    <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground">
                      {group.label}
                    </h3>
                    {typeof group.count === "number" && (
                      <span className="ml-auto text-xs font-medium tabular-nums text-secondary">
                        {group.count}
                      </span>
                    )}
                  </div>
                  {group.items.length > 0 && (
                    <ul className="divide-y divide-border">
                      {group.items.map((item) => (
                        <li key={`${item.kind}-${item.id}`}>
                          <ActivityRow item={item} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {group.note && (
                    <p className="border-t border-border px-4 py-2.5 text-xs leading-5 text-secondary sm:px-5">
                      {group.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </section>
  );
}
