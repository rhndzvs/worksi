"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  ExternalLink,
  ListTodo,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiRequest } from "../../auth/lib/api";
import {
  DASHBOARD_QUERY_KEY,
  type DashboardResponse,
} from "../../dashboard/types";
import {
  CAREER_QUERY_KEY,
  type CareerContact,
  type CareerPage,
  type CareerTask,
} from "../types";
import {
  CareerInlineError,
  CareerInlineLoading,
  FormField,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
  TASK_TYPE_OPTIONS,
  TaskDueBadge,
  TaskPriorityBadge,
  TaskStatusBadge,
  formatDateTime,
  formatLabel,
  localDateTimeInput,
  readText,
} from "./career-ui";

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function PageLoading({ label }: { label: string }) {
  return (
    <div
      className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-12"
      role="status"
    >
      <Loader2
        aria-hidden="true"
        className="size-4 animate-spin text-secondary"
      />
      <p className="text-sm text-secondary">{label}</p>
    </div>
  );
}

function PageError({
  message,
  onRetry,
  retrying,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div
      className="rounded-xl border border-border bg-white px-6 py-10 text-center"
      role="alert"
    >
      <h2 className="text-base font-semibold text-foreground">{message}</h2>
      <p className="mt-1.5 text-sm leading-6 text-secondary">
        Please check your connection and try again.
      </p>
      <Button
        className="mt-4"
        loading={retrying}
        onClick={onRetry}
        size="sm"
        type="button"
        variant="outline"
      >
        Try again
      </Button>
    </div>
  );
}

function FilterField({
  children,
  htmlFor,
  label,
}: {
  children: ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <div>
      <label
        className="mb-1.5 block text-xs font-medium text-secondary"
        htmlFor={htmlFor}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
  removeLabel,
}: {
  label: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary-light py-1 pl-2.5 pr-1 text-xs font-medium text-primary">
      <span className="max-w-[220px] truncate">{label}</span>
      <button
        aria-label={removeLabel}
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-3" />
      </button>
    </span>
  );
}

function TaskMetric({
  icon: Icon,
  label,
  tone,
  value,
}: {
  icon: LucideIcon;
  label: string;
  tone: "error" | "primary" | "secondary";
  value: number | undefined;
}) {
  const toneClass = {
    error: "text-error",
    primary: "text-primary",
    secondary: "text-secondary",
  }[tone];
  return (
    <div className="flex items-start gap-3">
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-subtle",
          toneClass,
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div>
        <p className="text-lg font-semibold leading-tight tabular-nums text-foreground">
          {value ?? "—"}
        </p>
        <p className="text-xs leading-5 text-secondary">{label}</p>
      </div>
    </div>
  );
}

function TaskFormDialog({
  onClose,
  onSubmit,
  pending,
  task,
}: {
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => void;
  pending: boolean;
  task?: CareerTask;
}) {
  return (
    <Dialog
      description={
        task
          ? "Update the details for this task."
          : "Record a follow-up or next step. Tasks can stay general or be linked to an application."
      }
      onClose={onClose}
      open
      title={task ? "Edit task" : "Add task"}
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const dueValue = readText(data, "due_at");
          onSubmit({
            title: readText(data, "title"),
            description: readText(data, "description") || null,
            type: String(data.get("type")),
            priority: String(data.get("priority")),
            due_at: dueValue ? new Date(dueValue).toISOString() : null,
            timezone: dueValue
              ? Intl.DateTimeFormat().resolvedOptions().timeZone
              : null,
            ...(task ? {} : { status: "pending" }),
          });
        }}
      >
        <FormField className="sm:col-span-2" id="task-title" label="Task title">
          <Input
            defaultValue={task?.title}
            id="task-title"
            maxLength={200}
            name="title"
            required
          />
        </FormField>
        <FormField id="task-type" label="Task type">
          <Select
            defaultValue={task?.type ?? "other"}
            id="task-type"
            name="type"
          >
            {TASK_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="task-priority" label="Task priority">
          <Select
            defaultValue={task?.priority ?? "medium"}
            id="task-priority"
            name="priority"
          >
            {TASK_PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          className="sm:col-span-2"
          description="Leave blank for a task without a deadline."
          id="task-due-at"
          label="Due date and time (optional)"
        >
          <Input
            defaultValue={localDateTimeInput(task?.due_at ?? null)}
            id="task-due-at"
            name="due_at"
            type="datetime-local"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          id="task-description"
          label="Description (optional)"
        >
          <Textarea
            defaultValue={task?.description ?? ""}
            id="task-description"
            name="description"
            rows={4}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button loading={pending} type="submit">
            {pending ? "Saving..." : task ? "Save task" : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function TasksPage() {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [taskType, setTaskType] = useState("");
  const [due, setDue] = useState<"" | "overdue" | "upcoming">("");
  const [sortBy, setSortBy] = useState<"due_at" | "created_at">("due_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [taskForm, setTaskForm] = useState<CareerTask | "new" | null>(null);
  const [deleting, setDeleting] = useState<CareerTask | null>(null);
  const [error, setError] = useState<string | null>(null);
  const params = new URLSearchParams({
    page: String(page),
    page_size: "20",
    sort_by: sortBy,
    sort_order: sortOrder,
  });
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  if (taskType) params.set("type", taskType);
  if (due) params.set("due", due);
  const query = useQuery<CareerPage<CareerTask>>({
    queryKey: [
      ...CAREER_QUERY_KEY,
      "tasks",
      status,
      priority,
      taskType,
      due,
      sortBy,
      sortOrder,
      page,
    ],
    queryFn: async () =>
      (await apiRequest<CareerPage<CareerTask>>(`/tasks?${params}`)).data,
    retry: false,
  });
  const reminders = useQuery<DashboardResponse>({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: async () => (await apiRequest<DashboardResponse>("/dashboard")).data,
    retry: false,
  });
  const save = useMutation({
    mutationFn: async ({
      task,
      payload,
    }: {
      task?: CareerTask;
      payload: Record<string, unknown>;
    }) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<CareerTask>(task ? `/tasks/${task.id}` : "/tasks", {
        method: task ? "PATCH" : "POST",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setTaskForm(null);
      setError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(message(reason, "Unable to save this task.")),
  });
  const updateStatus = useMutation({
    mutationFn: async ({ task, next }: { task: CareerTask; next: string }) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<CareerTask>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: { status: next },
        csrfToken,
      });
    },
    onSuccess: async () => {
      setError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setError(message(reason, "Unable to update this task.")),
  });
  const remove = useMutation({
    mutationFn: async (task: CareerTask) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<void>(`/tasks/${task.id}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      setDeleting(null);
      setError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setError(message(reason, "Unable to delete this task.")),
  });
  const tasks = query.data?.items ?? [];
  const hasFilters = Boolean(status || priority || taskType || due);
  const total = query.data?.total ?? 0;
  const pageCount = query.data
    ? Math.ceil(query.data.total / query.data.page_size)
    : 0;
  const sortOrderLabel =
    sortBy === "due_at"
      ? sortOrder === "asc"
        ? "Earliest first"
        : "Latest first"
      : sortOrder === "asc"
        ? "Oldest first"
        : "Newest first";

  function clearFilters() {
    setStatus("");
    setPriority("");
    setTaskType("");
    setDue("");
    setPage(1);
  }

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="wide">
      <PageHeader
        actions={
          <Button
            onClick={() => {
              setError(null);
              setTaskForm("new");
            }}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add task
          </Button>
        }
        description="Keep follow-ups and career activities moving, whether they belong to an application or stand on their own."
        title="Tasks"
      />

      <Card className="grid gap-5 p-4 sm:grid-cols-3 sm:p-5">
        <TaskMetric
          icon={CircleAlert}
          label="Overdue tasks"
          tone="error"
          value={reminders.data?.overdue_task_count}
        />
        <TaskMetric
          icon={Clock}
          label="Due today"
          tone="primary"
          value={reminders.data?.tasks_due_today_count}
        />
        <TaskMetric
          icon={CalendarClock}
          label="Due in the next 7 days"
          tone="secondary"
          value={reminders.data?.upcoming_task_count}
        />
      </Card>
      {reminders.isError && (
        <p className="text-sm text-error" role="alert">
          Unable to load reminder counts.
        </p>
      )}

      <section
        aria-label="Task filters"
        className="rounded-xl border border-border bg-white p-4 sm:p-5"
      >
        <div className="grid gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <FilterField htmlFor="task-filter-status" label="Status">
            <Select
              aria-label="Filter tasks by status"
              id="task-filter-status"
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              value={status}
            >
              <option value="">All statuses</option>
              {TASK_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField htmlFor="task-filter-priority" label="Priority">
            <Select
              aria-label="Filter tasks by priority"
              id="task-filter-priority"
              onChange={(event) => {
                setPage(1);
                setPriority(event.target.value);
              }}
              value={priority}
            >
              <option value="">All priorities</option>
              {TASK_PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField htmlFor="task-filter-type" label="Type">
            <Select
              aria-label="Filter tasks by type"
              id="task-filter-type"
              onChange={(event) => {
                setPage(1);
                setTaskType(event.target.value);
              }}
              value={taskType}
            >
              <option value="">All task types</option>
              {TASK_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField htmlFor="task-filter-due" label="Due">
            <Select
              aria-label="Filter tasks by due date"
              id="task-filter-due"
              onChange={(event) => {
                setPage(1);
                setDue(event.target.value as "" | "overdue" | "upcoming");
              }}
              value={due}
            >
              <option value="">All due dates</option>
              <option value="overdue">Overdue only</option>
              <option value="upcoming">Due in the next 7 days</option>
            </Select>
          </FilterField>
          <div>
            <FilterField htmlFor="task-filter-sort" label="Sort by">
              <Select
                aria-label="Sort tasks by"
                id="task-filter-sort"
                onChange={(event) => {
                  setPage(1);
                  setSortBy(event.target.value as "due_at" | "created_at");
                }}
                value={sortBy}
              >
                <option value="due_at">Due date</option>
                <option value="created_at">Creation date</option>
              </Select>
            </FilterField>
            <Button
              aria-label={`Sort ${sortOrder === "asc" ? "descending" : "ascending"}`}
              className="mt-2 w-full"
              onClick={() => {
                setPage(1);
                setSortOrder((current) =>
                  current === "asc" ? "desc" : "asc",
                );
              }}
              type="button"
              variant="outline"
            >
              {sortOrder === "asc" ? (
                <ArrowUp aria-hidden="true" className="size-4" />
              ) : (
                <ArrowDown aria-hidden="true" className="size-4" />
              )}
              <span className="truncate">{sortOrderLabel}</span>
            </Button>
          </div>
        </div>

        {hasFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="text-xs font-medium text-secondary">
              Active filters
            </span>
            {status && (
              <FilterChip
                label={`Status: ${formatLabel(status)}`}
                onRemove={() => {
                  setPage(1);
                  setStatus("");
                }}
                removeLabel="Clear task status filter"
              />
            )}
            {priority && (
              <FilterChip
                label={`Priority: ${formatLabel(priority)}`}
                onRemove={() => {
                  setPage(1);
                  setPriority("");
                }}
                removeLabel="Clear task priority filter"
              />
            )}
            {taskType && (
              <FilterChip
                label={`Type: ${
                  TASK_TYPE_OPTIONS.find((option) => option.value === taskType)
                    ?.label ?? formatLabel(taskType)
                }`}
                onRemove={() => {
                  setPage(1);
                  setTaskType("");
                }}
                removeLabel="Clear task type filter"
              />
            )}
            {due && (
              <FilterChip
                label={
                  due === "overdue"
                    ? "Due: Overdue"
                    : "Due: Next 7 days"
                }
                onRemove={() => {
                  setPage(1);
                  setDue("");
                }}
                removeLabel="Clear task due date filter"
              />
            )}
            <button
              className="ml-auto rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {error && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary">
          {query.isSuccess
            ? `${total} ${total === 1 ? "task" : "tasks"}${
                hasFilters ? " matching your filters" : ""
              }`
            : "Filter and sort your follow-ups."}
        </p>
        <p className="text-xs text-secondary">
          Tasks can be general or linked to an application.
        </p>
      </div>

      <section aria-label="Tasks" aria-live="polite">
        {query.isLoading && <PageLoading label="Loading tasks..." />}
        {query.isError && (
          <PageError
            message="Unable to load tasks."
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isFetching}
          />
        )}
        {query.isSuccess && tasks.length === 0 && (
          <EmptyState
            action={
              hasFilters ? (
                <Button
                  onClick={clearFilters}
                  type="button"
                  variant="outline"
                >
                  Clear all filters
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setError(null);
                    setTaskForm("new");
                  }}
                  type="button"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add your first task
                </Button>
              )
            }
            description={
              hasFilters
                ? "Try changing or clearing your filters to see more tasks."
                : "Create a follow-up, preparation task, or next step to keep your job search moving."
            }
            icon={
              hasFilters ? (
                <SearchX aria-hidden="true" className="size-4" />
              ) : (
                <ListTodo aria-hidden="true" className="size-4" />
              )
            }
            title={
              hasFilters ? "No tasks match these filters." : "No tasks yet"
            }
          />
        )}
        {tasks.length > 0 && (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {tasks.map((task) => {
                const closed =
                  task.status === "completed" ||
                  task.status === "cancelled";
                return (
                  <li
                    className={cn(
                      "px-4 py-4 sm:px-5",
                      task.status === "completed" && "bg-subtle/50",
                    )}
                    key={task.id}
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            className={cn(
                              "break-words text-sm font-semibold text-foreground",
                              task.status === "completed" &&
                                "text-secondary line-through decoration-border",
                            )}
                          >
                            {task.title}
                          </h2>
                          <TaskStatusBadge status={task.status} />
                          <TaskDueBadge task={task} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
                          <span>
                            {TASK_TYPE_OPTIONS.find(
                              (option) => option.value === task.type,
                            )?.label ?? formatLabel(task.type)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={task.due_at ?? undefined}>
                            {formatDateTime(task.due_at, "No due date")}
                          </time>
                          <span aria-hidden="true">·</span>
                          <Badge variant="outline">
                            {task.application_id
                              ? "Application task"
                              : "General task"}
                          </Badge>
                          {task.application_id && (
                            <Link
                              className="rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                              href={`/app/applications/${task.application_id}`}
                            >
                              View application
                            </Link>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <TaskPriorityBadge priority={task.priority} />
                        </div>
                        {task.description && (
                          <p className="mt-2 max-w-3xl whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                            {task.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          onClick={() => {
                            setError(null);
                            setTaskForm(task);
                          }}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          Edit
                        </Button>
                        <Button
                          onClick={() =>
                            updateStatus.mutate({
                              task,
                              next: closed ? "pending" : "completed",
                            })
                          }
                          size="sm"
                          type="button"
                          variant={closed ? "outline" : "primary"}
                        >
                          {closed ? (
                            <>
                              <RotateCcw
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              Reopen
                            </>
                          ) : (
                            <>
                              <Check
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              Complete
                            </>
                          )}
                        </Button>
                        {(task.status === "pending" ||
                          task.status === "in_progress") && (
                          <Button
                            onClick={() =>
                              updateStatus.mutate({
                                task,
                                next:
                                  task.status === "pending"
                                    ? "in_progress"
                                    : "pending",
                              })
                            }
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            {task.status === "pending"
                              ? "Start"
                              : "Set pending"}
                          </Button>
                        )}
                        {!closed && (
                          <Button
                            onClick={() =>
                              updateStatus.mutate({
                                task,
                                next: "cancelled",
                              })
                            }
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            Cancel task
                          </Button>
                        )}
                        <Button
                          onClick={() => {
                            setError(null);
                            setDeleting(task);
                          }}
                          size="sm"
                          type="button"
                          variant="destructive-outline"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {query.data && query.data.total > query.data.page_size && (
        <nav
          aria-label="Task pages"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-secondary">
            Page {query.data.page} of {pageCount}
          </p>
          <div className="flex items-center gap-2">
            <Button
              disabled={query.data.page <= 1}
              onClick={() => setPage((current) => current - 1)}
              type="button"
              variant="outline"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Previous
            </Button>
            <Button
              disabled={query.data.page >= pageCount}
              onClick={() => setPage((current) => current + 1)}
              type="button"
              variant="outline"
            >
              Next
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </nav>
      )}

      {taskForm && (
        <TaskFormDialog
          onClose={() => setTaskForm(null)}
          onSubmit={(payload) =>
            save.mutate({
              payload,
              task: taskForm === "new" ? undefined : taskForm,
            })
          }
          pending={save.isPending}
          task={taskForm === "new" ? undefined : taskForm}
        />
      )}

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel="Delete task"
        description={
          deleting
            ? `“${deleting.title}” will be permanently removed.`
            : "This task will be permanently removed."
        }
        error={error}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
        open={Boolean(deleting)}
        pending={remove.isPending}
        pendingLabel="Deleting..."
        title="Delete this task?"
      />
    </PageContainer>
  );
}

function ContactFormDialog({
  contact,
  onClose,
  onSubmit,
  pending,
}: {
  contact?: CareerContact;
  onClose: () => void;
  onSubmit: (payload: Record<string, string | null>) => void;
  pending: boolean;
}) {
  return (
    <Dialog
      description={
        contact
          ? "Update this reusable contact record."
          : "Save a recruiter, hiring manager, or other professional contact. Contacts can be reused across applications."
      }
      onClose={onClose}
      open
      title={contact ? "Edit contact" : "Add contact"}
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const read = (key: string) => readText(data, key) || null;
          onSubmit({
            full_name: read("full_name") ?? "",
            role: read("role"),
            company_name: read("company_name"),
            email: read("email"),
            phone: read("phone"),
            linkedin_url: read("linkedin_url"),
            profile_url: read("profile_url"),
            notes: read("notes"),
          });
        }}
      >
        <FormField
          className="sm:col-span-2"
          id="contact-full-name"
          label="Full name"
        >
          <Input
            autoComplete="name"
            defaultValue={contact?.full_name}
            id="contact-full-name"
            maxLength={160}
            name="full_name"
            required
          />
        </FormField>
        <FormField id="contact-role" label="Role">
          <Input
            defaultValue={contact?.role ?? ""}
            id="contact-role"
            maxLength={160}
            name="role"
          />
        </FormField>
        <FormField id="contact-company" label="Company">
          <Input
            defaultValue={contact?.company_name ?? ""}
            id="contact-company"
            maxLength={160}
            name="company_name"
          />
        </FormField>
        <FormField id="contact-email" label="Email">
          <Input
            autoComplete="email"
            defaultValue={contact?.email ?? ""}
            id="contact-email"
            name="email"
            type="email"
          />
        </FormField>
        <FormField id="contact-phone" label="Phone">
          <Input
            autoComplete="tel"
            defaultValue={contact?.phone ?? ""}
            id="contact-phone"
            maxLength={40}
            name="phone"
            type="tel"
          />
        </FormField>
        <FormField id="contact-linkedin" label="LinkedIn URL">
          <Input
            defaultValue={contact?.linkedin_url ?? ""}
            id="contact-linkedin"
            name="linkedin_url"
            placeholder="https://linkedin.com/in/..."
            type="url"
          />
        </FormField>
        <FormField id="contact-profile" label="Other profile URL">
          <Input
            defaultValue={contact?.profile_url ?? ""}
            id="contact-profile"
            name="profile_url"
            placeholder="https://example.com/profile"
            type="url"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          id="contact-notes"
          label="Notes"
        >
          <Textarea
            defaultValue={contact?.notes ?? ""}
            id="contact-notes"
            name="notes"
            rows={4}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button loading={pending} type="submit">
            {pending ? "Saving..." : contact ? "Save contact" : "Add contact"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function ContactsPage() {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [contactPage, setContactPage] = useState(1);
  const [contactForm, setContactForm] = useState<CareerContact | "new" | null>(
    null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CareerContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const contactsQuery = useQuery<CareerPage<CareerContact>>({
    queryKey: [...CAREER_QUERY_KEY, "contacts", search, contactPage],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(contactPage),
        page_size: "20",
      });
      if (search.trim()) params.set("search", search.trim());
      return (await apiRequest<CareerPage<CareerContact>>(`/contacts?${params}`))
        .data;
    },
    retry: false,
  });
  const applicationsQuery = useQuery<{
    items: { id: string; job_title: string; company: { name: string } }[];
  }>({
    queryKey: [...CAREER_QUERY_KEY, "contact-applications", selectedId],
    queryFn: async () =>
      (
        await apiRequest<{
          items: {
            id: string;
            job_title: string;
            company: { name: string };
          }[];
        }>(`/contacts/${selectedId}/applications`)
      ).data,
    enabled: Boolean(selectedId),
    retry: false,
  });
  const save = useMutation({
    mutationFn: async ({
      contact,
      payload,
    }: {
      contact?: CareerContact;
      payload: Record<string, string | null>;
    }) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<CareerContact>(
        contact ? `/contacts/${contact.id}` : "/contacts",
        {
          method: contact ? "PATCH" : "POST",
          body: payload,
          csrfToken,
        },
      );
    },
    onSuccess: async () => {
      setContactForm(null);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY });
    },
    onError: (reason) =>
      setError(message(reason, "Unable to save this contact.")),
  });
  const remove = useMutation({
    mutationFn: async (contact: CareerContact) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<void>(`/contacts/${contact.id}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      setDeleting(null);
      setSelectedId(null);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY });
    },
    onError: (reason) =>
      setError(message(reason, "Unable to delete this contact.")),
  });
  const contacts = contactsQuery.data?.items ?? [];
  const selectedApplications = useMemo(
    () => applicationsQuery.data?.items ?? [],
    [applicationsQuery.data],
  );
  const hasSearch = Boolean(search.trim());
  const total = contactsQuery.data?.total ?? 0;
  const pageCount = contactsQuery.data
    ? Math.ceil(contactsQuery.data.total / contactsQuery.data.page_size)
    : 0;

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="wide">
      <PageHeader
        actions={
          <Button
            onClick={() => {
              setError(null);
              setContactForm("new");
            }}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add contact
          </Button>
        }
        description="Keep recruiter and hiring team details together. Contacts are reusable across applications."
        title="Contacts"
      />

      <section
        aria-label="Contact search"
        className="rounded-xl border border-border bg-white p-4 sm:p-5"
      >
        <label
          className="mb-1.5 block text-xs font-medium text-secondary"
          htmlFor="contact-search"
        >
          Search contacts
        </label>
        <div className="relative max-w-xl">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search contacts"
            className="pl-9"
            id="contact-search"
            onChange={(event) => {
              setContactPage(1);
              setSearch(event.target.value);
            }}
            placeholder="Name, company, role, or email"
            type="search"
            value={search}
          />
        </div>
      </section>

      {error && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary">
          {contactsQuery.isSuccess
            ? `${total} ${total === 1 ? "contact" : "contacts"}${
                hasSearch ? " matching your search" : ""
              }`
            : "Search your saved contacts."}
        </p>
        <p className="text-xs text-secondary">
          Expand a contact to review its application associations.
        </p>
      </div>

      <section aria-label="Contacts" aria-live="polite">
        {contactsQuery.isLoading && <PageLoading label="Loading contacts..." />}
        {contactsQuery.isError && (
          <PageError
            message="Unable to load contacts."
            onRetry={() => {
              void contactsQuery.refetch();
            }}
            retrying={contactsQuery.isFetching}
          />
        )}
        {contactsQuery.isSuccess && contacts.length === 0 && (
          <EmptyState
            action={
              hasSearch ? (
                <Button
                  onClick={() => {
                    setSearch("");
                    setContactPage(1);
                  }}
                  type="button"
                  variant="outline"
                >
                  Clear search
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setError(null);
                    setContactForm("new");
                  }}
                  type="button"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add your first contact
                </Button>
              )
            }
            description={
              hasSearch
                ? "Try a different name, company, role, or email."
                : "Add recruiters, hiring managers, and other people you meet during your search."
            }
            icon={
              hasSearch ? (
                <SearchX aria-hidden="true" className="size-4" />
              ) : (
                <Users aria-hidden="true" className="size-4" />
              )
            }
            title={
              hasSearch
                ? "No contacts match your search."
                : "No contacts yet"
            }
          />
        )}
        {contacts.length > 0 && (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {contacts.map((contact) => {
                const expanded = selectedId === contact.id;
                return (
                  <li className="px-4 py-4 sm:px-5" key={contact.id}>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words text-sm font-semibold text-foreground">
                            {contact.full_name}
                          </h2>
                          {contact.company_name && (
                            <Badge variant="outline">
                              {contact.company_name}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-secondary">
                          {[contact.role, contact.company_name]
                            .filter(Boolean)
                            .join(" · ") || "No role or company recorded"}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                          {contact.email && (
                            <a
                              className="inline-flex max-w-full items-center gap-1.5 rounded text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                              href={`mailto:${contact.email}`}
                            >
                              <Mail
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                              />
                              <span className="break-all">{contact.email}</span>
                            </a>
                          )}
                          {contact.phone && (
                            <a
                              className="inline-flex items-center gap-1.5 rounded text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                              href={`tel:${contact.phone}`}
                            >
                              <Phone
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                              />
                              {contact.phone}
                            </a>
                          )}
                          {!contact.email && !contact.phone && (
                            <span className="text-xs text-muted-foreground">
                              No email or phone recorded.
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          aria-expanded={expanded}
                          onClick={() =>
                            setSelectedId(expanded ? null : contact.id)
                          }
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {expanded ? "Hide applications" : "Applications"}
                        </Button>
                        <Button
                          onClick={() => {
                            setError(null);
                            setContactForm(contact);
                          }}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          Edit
                        </Button>
                        <Button
                          onClick={() => {
                            setError(null);
                            setDeleting(contact);
                          }}
                          size="sm"
                          type="button"
                          variant="destructive-outline"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-4 rounded-lg border border-border bg-subtle/40 p-4">
                        {(contact.linkedin_url || contact.profile_url) && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            {contact.linkedin_url && (
                              <a
                                className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                href={contact.linkedin_url}
                                rel="noreferrer"
                                target="_blank"
                              >
                                <ExternalLink
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                                LinkedIn profile
                              </a>
                            )}
                            {contact.profile_url && (
                              <a
                                className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                href={contact.profile_url}
                                rel="noreferrer"
                                target="_blank"
                              >
                                <ExternalLink
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                                Other profile
                              </a>
                            )}
                          </div>
                        )}
                        {contact.notes && (
                          <div
                            className={
                              contact.linkedin_url || contact.profile_url
                                ? "mt-3"
                                : undefined
                            }
                          >
                            <h3 className="text-xs font-semibold text-secondary">
                              Notes
                            </h3>
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                              {contact.notes}
                            </p>
                          </div>
                        )}
                        <div className="mt-3">
                          <h3 className="text-xs font-semibold text-secondary">
                            Associated applications
                          </h3>
                          {applicationsQuery.isLoading && (
                            <CareerInlineLoading label="Loading applications..." />
                          )}
                          {applicationsQuery.isError && (
                            <CareerInlineError
                              message="Unable to load associated applications."
                              onRetry={() => {
                                void applicationsQuery.refetch();
                              }}
                              retrying={applicationsQuery.isFetching}
                            />
                          )}
                          {applicationsQuery.isSuccess &&
                            selectedApplications.length === 0 && (
                              <p className="mt-2 text-sm text-secondary">
                                This contact is not associated with an
                                application.
                              </p>
                            )}
                          {selectedApplications.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {selectedApplications.map((application) => (
                                <li key={application.id}>
                                  <Link
                                    className="inline-flex max-w-full items-center gap-1.5 rounded text-sm font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                    href={`/app/applications/${application.id}`}
                                  >
                                    <span className="break-words">
                                      {application.job_title} ·{" "}
                                      {application.company.name}
                                    </span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {contactsQuery.data &&
        contactsQuery.data.total > contactsQuery.data.page_size && (
          <nav
            aria-label="Contact pages"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-secondary">
              Page {contactsQuery.data.page} of {pageCount}
            </p>
            <div className="flex items-center gap-2">
              <Button
                disabled={contactsQuery.data.page <= 1}
                onClick={() => setContactPage((current) => current - 1)}
                type="button"
                variant="outline"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                Previous
              </Button>
              <Button
                disabled={contactsQuery.data.page >= pageCount}
                onClick={() => setContactPage((current) => current + 1)}
                type="button"
                variant="outline"
              >
                Next
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </nav>
        )}

      {contactForm && (
        <ContactFormDialog
          contact={contactForm === "new" ? undefined : contactForm}
          onClose={() => setContactForm(null)}
          onSubmit={(payload) =>
            save.mutate({
              contact: contactForm === "new" ? undefined : contactForm,
              payload,
            })
          }
          pending={save.isPending}
        />
      )}

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel="Delete contact"
        description={
          deleting
            ? `“${deleting.full_name}” will be removed from your contacts. Existing application associations will be removed, but applications will remain.`
            : "This contact will be removed from your contacts."
        }
        error={error}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
        open={Boolean(deleting)}
        pending={remove.isPending}
        pendingLabel="Deleting..."
        title="Delete this contact?"
      />
    </PageContainer>
  );
}
