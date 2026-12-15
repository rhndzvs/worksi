"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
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

const TASK_TYPES = [
  ["follow_up_email", "Follow-up email"],
  ["follow_up_call", "Follow-up call"],
  ["research_company", "Research company"],
  ["prepare_interview", "Prepare for interview"],
  ["prepare_assessment", "Prepare for assessment"],
  ["submit_application", "Submit application"],
  ["other", "Other"],
];

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function dateLabel(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "No due date";
}

function localDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function TaskForm({
  task,
  pending,
  onCancel,
  onSubmit,
}: {
  task?: CareerTask;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (payload: Record<string, unknown>) => void;
}) {
  return (
    <form
      className="mt-4 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const dueValue = String(data.get("due_at") ?? "");
        onSubmit({
          title: String(data.get("title") ?? "").trim(),
          description: String(data.get("description") ?? "").trim() || null,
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
      <label className="text-sm font-medium sm:col-span-2">
        Task title
        <input
          className="mt-1 min-h-10 w-full rounded-md border border-border px-3 text-sm"
          defaultValue={task?.title}
          maxLength={200}
          name="title"
          required
        />
      </label>
      <label className="text-sm font-medium">
        Type
        <select
          aria-label="Task type"
          className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm"
          defaultValue={task?.type ?? "other"}
          name="type"
        >
          {TASK_TYPES.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        Priority
        <select
          aria-label="Task priority"
          className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm"
          defaultValue={task?.priority ?? "medium"}
          name="priority"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label className="text-sm font-medium">
        Due date and time (optional)
        <input
          className="mt-1 min-h-10 w-full rounded-md border border-border px-3 text-sm"
          defaultValue={localDateTime(task?.due_at ?? null)}
          name="due_at"
          type="datetime-local"
        />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Description (optional)
        <textarea
          className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm"
          defaultValue={task?.description ?? ""}
          name="description"
        />
      </label>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button
          className="min-h-10 rounded-md border border-border px-3 text-sm"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? "Saving..." : task ? "Save task" : "Create task"}
        </button>
      </div>
    </form>
  );
}

export function TasksPage() {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [taskType, setTaskType] = useState("");
  const [sortBy, setSortBy] = useState<"due_at" | "created_at">("due_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CareerTask | null>(null);
  const [creating, setCreating] = useState(false);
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
  const query = useQuery<CareerPage<CareerTask>>({
    queryKey: [...CAREER_QUERY_KEY, "tasks", status, priority, taskType, sortBy, sortOrder, page],
    queryFn: async () => (await apiRequest<CareerPage<CareerTask>>(`/tasks?${params}`)).data,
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
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerTask>(task ? `/tasks/${task.id}` : "/tasks", {
        method: task ? "PATCH" : "POST",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setCreating(false);
      setEditing(null);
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
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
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
    onError: (reason) => setError(message(reason, "Unable to update this task.")),
  });
  const remove = useMutation({
    mutationFn: async (task: CareerTask) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<void>(`/tasks/${task.id}`, { method: "DELETE", csrfToken });
    },
    onSuccess: async () => {
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(message(reason, "Unable to delete this task.")),
  });
  const tasks = query.data?.items ?? [];

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="mt-2 text-sm text-secondary">Keep follow-ups and career activities moving.</p>
        </div>
        <button
          className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-white"
          onClick={() => { setEditing(null); setCreating(true); }}
          type="button"
        >
          Add task
        </button>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <p className="rounded-md border border-border bg-white p-4 text-sm">
          <span className="font-semibold">{reminders.data?.overdue_task_count ?? "—"}</span> overdue tasks
        </p>
        <p className="rounded-md border border-border bg-white p-4 text-sm">
          <span className="font-semibold">{reminders.data?.tasks_due_today_count ?? "—"}</span> due today
        </p>
      </div>
      {reminders.isError && <p className="mt-2 text-sm text-error" role="alert">Unable to load reminder counts.</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-medium text-secondary">Status
          <select aria-label="Filter tasks by status" className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground" onChange={(event) => { setPage(1); setStatus(event.target.value); }} value={status}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="text-xs font-medium text-secondary">Priority
          <select aria-label="Filter tasks by priority" className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground" onChange={(event) => { setPage(1); setPriority(event.target.value); }} value={priority}>
            <option value="">All priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </label>
        <label className="text-xs font-medium text-secondary">Type
          <select aria-label="Filter tasks by type" className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground" onChange={(event) => { setPage(1); setTaskType(event.target.value); }} value={taskType}>
            <option value="">All task types</option>
            {TASK_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-secondary">Sort by
          <select aria-label="Sort tasks by" className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground" onChange={(event) => { setPage(1); setSortBy(event.target.value as "due_at" | "created_at"); }} value={sortBy}>
            <option value="due_at">Due date</option><option value="created_at">Creation date</option>
          </select>
        </label>
        <button className="self-end min-h-10 rounded-md border border-border bg-white px-3 text-sm" onClick={() => { setPage(1); setSortOrder((current) => current === "asc" ? "desc" : "asc"); }} type="button">
          {sortOrder === "asc" ? "Oldest first" : "Newest first"}
        </button>
      </div>
      {error && <p className="mt-4 text-sm text-error" role="alert">{error}</p>}
      {creating && <TaskForm pending={save.isPending} onCancel={() => setCreating(false)} onSubmit={(payload) => save.mutate({ payload })} />}
      {query.isLoading && <p className="py-10 text-sm text-secondary" role="status">Loading tasks...</p>}
      {query.isError && <p className="py-10 text-sm text-error" role="alert">Unable to load tasks. Please try again.</p>}
      {query.isSuccess && tasks.length === 0 && <p className="mt-6 border-y border-border py-10 text-center text-sm text-secondary">No tasks match these filters.</p>}
      {tasks.length > 0 && (
        <ul className="mt-6 divide-y divide-border border-y border-border bg-white">
          {tasks.map((task) => (
            <li className="px-4 py-4" key={task.id}>
              {editing?.id === task.id ? (
                <TaskForm task={task} pending={save.isPending} onCancel={() => setEditing(null)} onSubmit={(payload) => save.mutate({ task, payload })} />
              ) : (
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-medium">{task.title}</p>
                    <p className="mt-1 text-sm text-secondary">{task.priority} priority · {dateLabel(task.due_at)}</p>
                    {task.overdue && <span className="mt-2 inline-block text-xs font-semibold text-error">Overdue</span>}
                    {!task.overdue && task.due_today && <span className="mt-2 inline-block text-xs font-semibold text-primary">Due today</span>}
                    {task.application_id && <Link className="ml-3 text-xs text-primary hover:underline" href={`/app/applications/${task.application_id}`}>View application</Link>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="min-h-9 rounded border border-border px-3 text-sm" onClick={() => { setCreating(false); setEditing(task); }} type="button">Edit</button>
                    <button className="min-h-9 rounded border border-border px-3 text-sm" onClick={() => updateStatus.mutate({ task, next: task.status === "completed" || task.status === "cancelled" ? "pending" : "completed" })} type="button">
                      {task.status === "completed" || task.status === "cancelled" ? "Reopen" : "Complete"}
                    </button>
                    {(task.status === "pending" || task.status === "in_progress") && (
                      <button className="min-h-9 rounded border border-border px-3 text-sm" onClick={() => updateStatus.mutate({ task, next: task.status === "pending" ? "in_progress" : "pending" })} type="button">
                        {task.status === "pending" ? "Start" : "Set pending"}
                      </button>
                    )}
                    {task.status !== "completed" && task.status !== "cancelled" && (
                      <button className="min-h-9 rounded border border-border px-3 text-sm text-secondary" onClick={() => updateStatus.mutate({ task, next: "cancelled" })} type="button">Cancel task</button>
                    )}
                    <button className="min-h-9 rounded border border-error px-3 text-sm text-error" onClick={() => setDeleting(task)} type="button">Delete</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {query.data && query.data.total > query.data.page_size && (
        <nav aria-label="Task pages" className="mt-5 flex items-center justify-between">
          <p className="text-sm text-secondary">Page {query.data.page} of {Math.ceil(query.data.total / query.data.page_size)}</p>
          <div className="flex gap-2">
            <button className="min-h-10 rounded-md border border-border px-3 text-sm disabled:opacity-50" disabled={query.data.page <= 1} onClick={() => setPage((current) => current - 1)} type="button">Previous</button>
            <button className="min-h-10 rounded-md border border-border px-3 text-sm disabled:opacity-50" disabled={query.data.page * query.data.page_size >= query.data.total} onClick={() => setPage((current) => current + 1)} type="button">Next</button>
          </div>
        </nav>
      )}
      {deleting && (
        <div aria-label="Confirm task deletion" aria-modal="true" className="fixed inset-0 z-10 flex items-center justify-center bg-foreground/30 p-6" role="alertdialog">
          <div className="w-full max-w-sm rounded-lg border border-border bg-white p-6">
            <h2 className="font-semibold">Delete this task?</h2>
            <p className="mt-2 text-sm text-secondary">“{deleting.title}” will be permanently removed.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="min-h-10 rounded border border-border px-3 text-sm" onClick={() => setDeleting(null)} type="button">Cancel</button>
              <button className="min-h-10 rounded bg-error px-3 text-sm font-medium text-white" disabled={remove.isPending} onClick={() => remove.mutate(deleting)} type="button">Delete task</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ContactForm({
  contact,
  pending,
  onCancel,
  onSubmit,
}: {
  contact?: CareerContact;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (payload: Record<string, string | null>) => void;
}) {
  return (
    <form
      className="mt-4 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const read = (key: string) => String(data.get(key) ?? "").trim() || null;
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
      <label className="text-sm font-medium">Full name
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.full_name} name="full_name" required />
      </label>
      <label className="text-sm font-medium">Role
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.role ?? ""} name="role" />
      </label>
      <label className="text-sm font-medium">Company
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.company_name ?? ""} name="company_name" />
      </label>
      <label className="text-sm font-medium">Email
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.email ?? ""} name="email" type="email" />
      </label>
      <label className="text-sm font-medium">Phone
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.phone ?? ""} name="phone" />
      </label>
      <label className="text-sm font-medium">LinkedIn URL
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.linkedin_url ?? ""} name="linkedin_url" type="url" />
      </label>
      <label className="text-sm font-medium">Other profile URL
        <input className="mt-1 min-h-10 w-full rounded-md border border-border px-3" defaultValue={contact?.profile_url ?? ""} name="profile_url" type="url" />
      </label>
      <label className="text-sm font-medium sm:col-span-2">Notes
        <textarea className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" defaultValue={contact?.notes ?? ""} name="notes" />
      </label>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button className="min-h-10 rounded-md border border-border px-3 text-sm" onClick={onCancel} type="button">Cancel</button>
        <button className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white disabled:opacity-60" disabled={pending} type="submit">{pending ? "Saving..." : contact ? "Save contact" : "Add contact"}</button>
      </div>
    </form>
  );
}

export function ContactsPage() {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [contactPage, setContactPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CareerContact | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CareerContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const contactsQuery = useQuery<CareerPage<CareerContact>>({
    queryKey: [...CAREER_QUERY_KEY, "contacts", search, contactPage],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(contactPage), page_size: "20" });
      if (search.trim()) params.set("search", search.trim());
      return (await apiRequest<CareerPage<CareerContact>>(`/contacts?${params}`)).data;
    },
    retry: false,
  });
  const applicationsQuery = useQuery<{ items: { id: string; job_title: string; company: { name: string } }[] }>({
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
    mutationFn: async ({ contact, payload }: { contact?: CareerContact; payload: Record<string, string | null> }) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerContact>(contact ? `/contacts/${contact.id}` : "/contacts", {
        method: contact ? "PATCH" : "POST",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setCreating(false);
      setEditing(null);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY });
    },
    onError: (reason) => setError(message(reason, "Unable to save this contact.")),
  });
  const remove = useMutation({
    mutationFn: async (contact: CareerContact) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<void>(`/contacts/${contact.id}`, { method: "DELETE", csrfToken });
    },
    onSuccess: async () => {
      setDeleting(null);
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: CAREER_QUERY_KEY });
    },
    onError: (reason) => setError(message(reason, "Unable to delete this contact.")),
  });
  const contacts = contactsQuery.data?.items ?? [];
  const selectedApplications = useMemo(() => applicationsQuery.data?.items ?? [], [applicationsQuery.data]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl font-semibold tracking-tight">Contacts</h1><p className="mt-2 text-sm text-secondary">Keep recruiter and hiring team details together.</p></div>
        <button className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-white" onClick={() => { setEditing(null); setCreating(true); }} type="button">Add contact</button>
      </div>
      <label className="mt-6 block max-w-md text-sm font-medium">Search contacts
        <input className="mt-1 min-h-11 w-full rounded-md border border-border bg-white px-3" onChange={(event) => { setContactPage(1); setSearch(event.target.value); }} placeholder="Name, company, or email" type="search" value={search} />
      </label>
      {error && <p className="mt-4 text-sm text-error" role="alert">{error}</p>}
      {creating && <ContactForm pending={save.isPending} onCancel={() => setCreating(false)} onSubmit={(payload) => save.mutate({ payload })} />}
      {contactsQuery.isLoading && <p className="py-10 text-sm text-secondary" role="status">Loading contacts...</p>}
      {contactsQuery.isError && <p className="py-10 text-sm text-error" role="alert">Unable to load contacts. Please try again.</p>}
      {contactsQuery.isSuccess && contacts.length === 0 && <p className="mt-6 border-y border-border py-10 text-center text-sm text-secondary">No contacts found.</p>}
      {contacts.length > 0 && (
        <ul className="mt-6 divide-y divide-border border-y border-border bg-white">
          {contacts.map((contact) => (
            <li className="px-4 py-4" key={contact.id}>
              {editing?.id === contact.id ? (
                <ContactForm contact={contact} pending={save.isPending} onCancel={() => setEditing(null)} onSubmit={(payload) => save.mutate({ contact, payload })} />
              ) : (
                <>
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div><p className="font-medium">{contact.full_name}</p><p className="mt-1 text-sm text-secondary">{[contact.role, contact.company_name, contact.email].filter(Boolean).join(" · ") || "No additional details"}</p></div>
                    <div className="flex flex-wrap gap-2">
                      <button className="min-h-9 rounded border border-border px-3 text-sm" onClick={() => setSelectedId(selectedId === contact.id ? null : contact.id)} type="button">{selectedId === contact.id ? "Hide applications" : "Applications"}</button>
                      <button className="min-h-9 rounded border border-border px-3 text-sm" onClick={() => { setCreating(false); setEditing(contact); }} type="button">Edit</button>
                      <button className="min-h-9 rounded border border-error px-3 text-sm text-error" onClick={() => setDeleting(contact)} type="button">Delete</button>
                    </div>
                  </div>
                  {selectedId === contact.id && (
                    <div className="mt-3 border-l-2 border-border pl-3">
                      <dl className="grid gap-2 text-sm sm:grid-cols-2">
                        {contact.phone && <div><dt className="text-xs text-secondary">Phone</dt><dd>{contact.phone}</dd></div>}
                        {contact.linkedin_url && <div><dt className="text-xs text-secondary">LinkedIn</dt><dd><a className="text-primary hover:underline" href={contact.linkedin_url} rel="noreferrer" target="_blank">View profile</a></dd></div>}
                        {contact.profile_url && <div><dt className="text-xs text-secondary">Other profile</dt><dd><a className="text-primary hover:underline" href={contact.profile_url} rel="noreferrer" target="_blank">View profile</a></dd></div>}
                        {contact.notes && <div className="sm:col-span-2"><dt className="text-xs text-secondary">Notes</dt><dd className="whitespace-pre-wrap">{contact.notes}</dd></div>}
                      </dl>
                      <h3 className="mt-3 text-xs font-semibold text-secondary">Associated applications</h3>
                      {applicationsQuery.isLoading && <p className="text-sm text-secondary">Loading applications...</p>}
                      {applicationsQuery.isError && <p className="text-sm text-error" role="alert">Unable to load associated applications.</p>}
                      {applicationsQuery.isSuccess && selectedApplications.length === 0 && <p className="text-sm text-secondary">This contact is not associated with an application.</p>}
                      {selectedApplications.map((application) => <Link className="block py-1 text-sm text-primary hover:underline" href={`/app/applications/${application.id}`} key={application.id}>{application.job_title} · {application.company.name}</Link>)}
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {contactsQuery.data && contactsQuery.data.total > contactsQuery.data.page_size && (
        <nav aria-label="Contact pages" className="mt-5 flex items-center justify-between">
          <p className="text-sm text-secondary">Page {contactsQuery.data.page} of {Math.ceil(contactsQuery.data.total / contactsQuery.data.page_size)}</p>
          <div className="flex gap-2">
            <button className="min-h-10 rounded-md border border-border px-3 text-sm disabled:opacity-50" disabled={contactsQuery.data.page <= 1} onClick={() => setContactPage((current) => current - 1)} type="button">Previous</button>
            <button className="min-h-10 rounded-md border border-border px-3 text-sm disabled:opacity-50" disabled={contactsQuery.data.page * contactsQuery.data.page_size >= contactsQuery.data.total} onClick={() => setContactPage((current) => current + 1)} type="button">Next</button>
          </div>
        </nav>
      )}
      {deleting && (
        <div aria-label="Confirm contact deletion" aria-modal="true" className="fixed inset-0 z-10 flex items-center justify-center bg-foreground/30 p-6" role="alertdialog">
          <div className="w-full max-w-sm rounded-lg border border-border bg-white p-6"><h2 className="font-semibold">Delete this contact?</h2><p className="mt-2 text-sm text-secondary">Associations will be removed, but applications will remain.</p><div className="mt-5 flex justify-end gap-2"><button className="min-h-10 rounded border border-border px-3 text-sm" onClick={() => setDeleting(null)} type="button">Cancel</button><button className="min-h-10 rounded bg-error px-3 text-sm font-medium text-white" disabled={remove.isPending} onClick={() => remove.mutate(deleting)} type="button">Delete contact</button></div></div>
        </div>
      )}
    </main>
  );
}
