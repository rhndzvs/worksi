"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiRequest } from "../../auth/lib/api";
import { DASHBOARD_QUERY_KEY } from "../../dashboard/types";
import {
  CAREER_QUERY_KEY,
  type CareerActivity,
  type CareerAssessment,
  type CareerContact,
  type CareerInterview,
  type CareerPage,
  type CareerTask,
} from "../types";

const INTERVIEW_TYPES = [
  "initial_screening", "phone", "technical", "behavioral", "panel", "final", "other",
];
const ASSESSMENT_TYPES = [
  "technical_test", "coding_challenge", "take_home", "personality", "aptitude", "case_study", "other",
];

function localDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function readForm(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return new FormData(event.currentTarget);
}

function text(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

function timestamp(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "No deadline";
}

export function ApplicationCareerSections({ applicationId }: { applicationId: string }) {
  const { csrfToken } = useAuth();
  const client = useQueryClient();
  const [interviewForm, setInterviewForm] = useState<CareerInterview | "new" | null>(null);
  const [assessmentForm, setAssessmentForm] = useState<CareerAssessment | "new" | null>(null);
  const [taskForm, setTaskForm] = useState(false);
  const [contactForm, setContactForm] = useState(false);
  const [selectedContact, setSelectedContact] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const base = `/applications/${applicationId}`;

  const interviews = useQuery<CareerPage<CareerInterview>>({
    queryKey: [...CAREER_QUERY_KEY, "application-interviews", applicationId],
    queryFn: async () => (await apiRequest<CareerPage<CareerInterview>>(`${base}/interviews`)).data,
    retry: false,
  });
  const assessments = useQuery<CareerPage<CareerAssessment>>({
    queryKey: [...CAREER_QUERY_KEY, "application-assessments", applicationId],
    queryFn: async () => (await apiRequest<CareerPage<CareerAssessment>>(`${base}/assessments`)).data,
    retry: false,
  });
  const tasks = useQuery<CareerPage<CareerTask>>({
    queryKey: [...CAREER_QUERY_KEY, "application-tasks", applicationId],
    queryFn: async () => (await apiRequest<CareerPage<CareerTask>>(`/tasks?application_id=${applicationId}&page_size=100`)).data,
    retry: false,
  });
  const contacts = useQuery<{ contact: CareerContact; associated_at: string }[]>({
    queryKey: [...CAREER_QUERY_KEY, "application-contacts", applicationId],
    queryFn: async () =>
      (await apiRequest<{ contact: CareerContact; associated_at: string }[]>(
        `${base}/contacts`,
      )).data,
    retry: false,
  });
  const allContacts = useQuery<CareerPage<CareerContact>>({
    queryKey: [...CAREER_QUERY_KEY, "contacts", contactSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ page: "1", page_size: "100" });
      if (contactSearch.trim()) params.set("search", contactSearch.trim());
      return (await apiRequest<CareerPage<CareerContact>>(`/contacts?${params}`)).data;
    },
    retry: false,
  });
  const activity = useQuery<{ events: CareerActivity[]; total: number }>({
    queryKey: [...CAREER_QUERY_KEY, "application-activities", applicationId],
    queryFn: async () =>
      (
        await apiRequest<{ events: CareerActivity[]; total: number }>(
          `${base}/activities`,
        )
      ).data,
    retry: false,
  });

  const save = useMutation({
    mutationFn: async ({ path, method, payload }: { path: string; method: "POST" | "PATCH"; payload: Record<string, unknown> }) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest(path, { method, body: payload, csrfToken });
    },
    onSuccess: async () => {
      setInterviewForm(null);
      setAssessmentForm(null);
      setTaskForm(false);
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(reason instanceof ApiError ? reason.message : "Unable to save this record."),
  });
  const remove = useMutation({
    mutationFn: async (path: string) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<void>(path, { method: "DELETE", csrfToken });
    },
    onSuccess: async () => {
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(reason instanceof ApiError ? reason.message : "Unable to delete this record."),
  });
  const associate = useMutation({
    mutationFn: async (contactId: string) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest(`${base}/contacts`, { method: "POST", body: { contact_id: contactId }, csrfToken });
    },
    onSuccess: async () => {
      setSelectedContact("");
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(reason instanceof ApiError ? reason.message : "Unable to associate this contact."),
  });
  const createAndAssociateContact = useMutation({
    mutationFn: async (payload: Record<string, string | null>) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerContact>(`${base}/contacts/create`, {
        method: "POST",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setContactForm(false);
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) => setError(reason instanceof ApiError ? reason.message : "Unable to create and associate this contact."),
  });

  const interviewItems = interviews.data?.items ?? [];
  const assessmentItems = assessments.data?.items ?? [];
  const taskItems = tasks.data?.items ?? [];
  const linkedContacts = contacts.data ?? [];
  const associatedIds = new Set(linkedContacts.map((item) => item.contact.id));
  const availableContacts = (allContacts.data?.items ?? []).filter((item) => !associatedIds.has(item.id));

  function submitInterview(event: React.FormEvent<HTMLFormElement>, existing: CareerInterview | null) {
    const data = readForm(event);
    const date = text(data, "scheduled_at");
    const payload = {
      title: text(data, "title"),
      type: text(data, "type"),
      scheduled_at: date ? new Date(date).toISOString() : null,
      timezone: date ? Intl.DateTimeFormat().resolvedOptions().timeZone : null,
      duration_minutes: Number(text(data, "duration_minutes")),
      format: text(data, "format"),
      meeting_url: text(data, "meeting_url") || null,
      location: text(data, "location") || null,
      interviewer_name: text(data, "interviewer_name") || null,
      interviewer_contact: text(data, "interviewer_contact") || null,
      status: text(data, "status") || "scheduled",
      outcome: text(data, "outcome") || null,
      notes: text(data, "notes") || null,
    };
    save.mutate({ path: existing ? `/interviews/${existing.id}` : `${base}/interviews`, method: existing ? "PATCH" : "POST", payload });
  }
  function submitAssessment(event: React.FormEvent<HTMLFormElement>, existing: CareerAssessment | null) {
    const data = readForm(event);
    const due = text(data, "due_at");
    const payload = {
      title: text(data, "title"), type: text(data, "type"),
      description: text(data, "description") || null,
      instructions_url: text(data, "instructions_url") || null,
      due_at: due ? new Date(due).toISOString() : null,
      timezone: due ? Intl.DateTimeFormat().resolvedOptions().timeZone : null,
      submission_url: text(data, "submission_url") || null,
      status: text(data, "status") || "not_started",
      result: text(data, "result") || null,
      notes: text(data, "notes") || null,
    };
    save.mutate({ path: existing ? `/assessments/${existing.id}` : `${base}/assessments`, method: existing ? "PATCH" : "POST", payload });
  }
  function sectionForm(title: string, close: () => void, children: React.ReactNode) {
    return <form className="mt-4 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      save.mutate({ path: "/tasks", method: "POST", payload: {
        application_id: applicationId, title: text(data, "title"), type: text(data, "type"),
        priority: text(data, "priority"), description: text(data, "description") || null,
        due_at: text(data, "due_at") ? new Date(text(data, "due_at")).toISOString() : null,
        timezone: text(data, "due_at") ? Intl.DateTimeFormat().resolvedOptions().timeZone : null,
      } });
    }}>
      <h3 className="font-medium sm:col-span-2">{title}</h3>
      {children}
      <div className="flex justify-end gap-2 sm:col-span-2"><button className="min-h-10 rounded border border-border px-3 text-sm" onClick={close} type="button">Cancel</button><button className="min-h-10 rounded bg-primary px-4 text-sm text-white" disabled={save.isPending} type="submit">Save</button></div>
    </form>;
  }
  const inputClass = "mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm";

  return (
    <div className="mt-10 space-y-10 border-t border-border pt-8">
      {error && <p className="text-sm text-error" role="alert">{error}</p>}
      <section aria-labelledby="interviews-heading">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold" id="interviews-heading">Interviews</h2><button className="text-sm font-medium text-primary" onClick={() => setInterviewForm("new")} type="button">Add interview</button></div>
        {interviews.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading interviews...</p>}
        {interviews.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load interviews.</p>}
        {interviews.isSuccess && interviewItems.length === 0 && <p className="mt-3 text-sm text-secondary">No interviews scheduled yet.</p>}
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {interviewItems.map((item) => <li className="py-4" key={item.id}>
            {interviewForm && typeof interviewForm !== "string" && interviewForm.id === item.id ? (
              <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => submitInterview(event, item)}>
                <label className="text-sm">Title<input className={inputClass} defaultValue={item.title} name="title" required /></label>
                <label className="text-sm">Type<select className={inputClass} defaultValue={item.type} name="type">{INTERVIEW_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select></label>
                <label className="text-sm">Date and time<input className={inputClass} defaultValue={localDateTime(item.scheduled_at)} name="scheduled_at" required type="datetime-local" /></label>
                <label className="text-sm">Duration in minutes<input className={inputClass} defaultValue={item.duration_minutes} min="1" name="duration_minutes" required type="number" /></label>
                <label className="text-sm">Format<select className={inputClass} defaultValue={item.format} name="format"><option value="online">Online</option><option value="phone">Phone</option><option value="in_person">In-person</option><option value="not_specified">Not specified</option></select></label>
                <label className="text-sm">Status<select className={inputClass} defaultValue={item.status} name="status"><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="rescheduled">Rescheduled</option></select></label>
                <label className="text-sm">Meeting URL<input className={inputClass} defaultValue={item.meeting_url ?? ""} name="meeting_url" type="url" /></label>
                <label className="text-sm">Location<input className={inputClass} defaultValue={item.location ?? ""} name="location" /></label>
                <label className="text-sm">Interviewer<input className={inputClass} defaultValue={item.interviewer_name ?? ""} name="interviewer_name" /></label>
                <label className="text-sm">Interviewer contact<input className={inputClass} defaultValue={item.interviewer_contact ?? ""} name="interviewer_contact" /></label>
                <label className="text-sm">Outcome<input className={inputClass} defaultValue={item.outcome ?? ""} name="outcome" /></label>
                <label className="text-sm">Notes<textarea className={inputClass} defaultValue={item.notes ?? ""} name="notes" /></label>
                <div className="flex gap-2 sm:col-span-2"><button className="text-sm text-secondary" onClick={() => setInterviewForm(null)} type="button">Cancel</button><button className="text-sm font-medium text-primary" type="submit">Save changes</button></div>
              </form>
            ) : <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{item.title}</p><p className="mt-1 text-sm text-secondary">{timestamp(item.scheduled_at)} · {item.status.replaceAll("_", " ")}</p>{item.outcome && <p className="mt-1 text-sm">{item.outcome}</p>}</div><div className="flex gap-3"><button className="text-sm text-primary" onClick={() => setInterviewForm(item)} type="button">Edit</button><button className="text-sm text-error" onClick={() => { if (window.confirm(`Delete "${item.title}"?`)) remove.mutate(`/interviews/${item.id}`); }} type="button">Delete</button></div></div>}
          </li>)}
        </ul>
        {interviewForm === "new" && <form className="mt-4 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2" onSubmit={(event) => submitInterview(event, null)}>
          <label className="text-sm">Title<input className={inputClass} name="title" required /></label><label className="text-sm">Interview type<select className={inputClass} name="type">{INTERVIEW_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select></label>
          <label className="text-sm">Date and time<input className={inputClass} name="scheduled_at" required type="datetime-local" /></label><label className="text-sm">Duration in minutes<input className={inputClass} defaultValue="30" min="1" name="duration_minutes" required type="number" /></label>
          <label className="text-sm">Format<select className={inputClass} name="format"><option value="not_specified">Not specified</option><option value="online">Online</option><option value="phone">Phone</option><option value="in_person">In-person</option></select></label><label className="text-sm">Meeting URL<input className={inputClass} name="meeting_url" type="url" /></label>
          <label className="text-sm">Interviewer<input className={inputClass} name="interviewer_name" /></label><label className="text-sm">Interviewer contact<input className={inputClass} name="interviewer_contact" /></label><label className="text-sm sm:col-span-2">Notes<textarea className={inputClass} name="notes" /></label>
          <div className="flex gap-2 sm:col-span-2"><button className="text-sm text-secondary" onClick={() => setInterviewForm(null)} type="button">Cancel</button><button className="text-sm font-medium text-primary" type="submit">Schedule interview</button></div>
        </form>}
      </section>

      <section aria-labelledby="assessments-heading">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold" id="assessments-heading">Assessments</h2><button className="text-sm font-medium text-primary" onClick={() => setAssessmentForm("new")} type="button">Add assessment</button></div>
        {assessments.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading assessments...</p>}
        {assessments.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load assessments.</p>}
        {assessments.isSuccess && assessmentItems.length === 0 && <p className="mt-3 text-sm text-secondary">No assessments recorded yet.</p>}
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {assessmentItems.map((item) => <li className="py-4" key={item.id}>
            {assessmentForm && typeof assessmentForm !== "string" && assessmentForm.id === item.id ? (
              <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => submitAssessment(event, item)}>
                <label className="text-sm">Title<input className={inputClass} defaultValue={item.title} name="title" required /></label><label className="text-sm">Type<select className={inputClass} defaultValue={item.type} name="type">{ASSESSMENT_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select></label>
                <label className="text-sm">Deadline (optional)<input className={inputClass} defaultValue={localDateTime(item.due_at)} name="due_at" type="datetime-local" /></label><label className="text-sm">Status<select className={inputClass} defaultValue={item.status} name="status"><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="submitted">Submitted</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
                <label className="text-sm">Instructions URL<input className={inputClass} defaultValue={item.instructions_url ?? ""} name="instructions_url" type="url" /></label><label className="text-sm">Submission URL<input className={inputClass} defaultValue={item.submission_url ?? ""} name="submission_url" type="url" /></label>
                <label className="text-sm">Result<input className={inputClass} defaultValue={item.result ?? ""} name="result" /></label><label className="text-sm">Description<textarea className={inputClass} defaultValue={item.description ?? ""} name="description" /></label><label className="text-sm sm:col-span-2">Notes<textarea className={inputClass} defaultValue={item.notes ?? ""} name="notes" /></label>
                <div className="flex gap-2 sm:col-span-2"><button className="text-sm text-secondary" onClick={() => setAssessmentForm(null)} type="button">Cancel</button><button className="text-sm font-medium text-primary" type="submit">Save changes</button></div>
              </form>
            ) : <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{item.title}</p><p className="mt-1 text-sm text-secondary">{item.status.replaceAll("_", " ")} · {timestamp(item.due_at)}</p>{item.result && <p className="mt-1 text-sm">{item.result}</p>}</div><div className="flex gap-3"><button className="text-sm text-primary" onClick={() => setAssessmentForm(item)} type="button">Edit</button><button className="text-sm text-error" onClick={() => { if (window.confirm(`Delete "${item.title}"?`)) remove.mutate(`/assessments/${item.id}`); }} type="button">Delete</button></div></div>}
          </li>)}
        </ul>
        {assessmentForm === "new" && <form className="mt-4 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2" onSubmit={(event) => submitAssessment(event, null)}>
          <label className="text-sm">Title<input className={inputClass} name="title" required /></label><label className="text-sm">Type<select className={inputClass} name="type">{ASSESSMENT_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select></label><label className="text-sm">Deadline (optional)<input className={inputClass} name="due_at" type="datetime-local" /></label><label className="text-sm">Instructions URL<input className={inputClass} name="instructions_url" type="url" /></label><label className="text-sm sm:col-span-2">Description<textarea className={inputClass} name="description" /></label><label className="text-sm sm:col-span-2">Notes<textarea className={inputClass} name="notes" /></label>
          <div className="flex gap-2 sm:col-span-2"><button className="text-sm text-secondary" onClick={() => setAssessmentForm(null)} type="button">Cancel</button><button className="text-sm font-medium text-primary" type="submit">Add assessment</button></div>
        </form>}
      </section>

      <section aria-labelledby="application-tasks-heading">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold" id="application-tasks-heading">Tasks</h2><button className="text-sm font-medium text-primary" onClick={() => setTaskForm(true)} type="button">Add task</button></div>
        {tasks.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading tasks...</p>}
        {tasks.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load tasks.</p>}
        {tasks.isSuccess && taskItems.length === 0 && <p className="mt-3 text-sm text-secondary">No application tasks yet.</p>}
        <ul className="divide-y divide-border">
          {taskItems.map((task) => (
            <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={task.id}>
              <span>
                <span className="block text-sm font-medium">{task.title}</span>
                <span className={`mt-1 block text-xs ${task.overdue ? "font-semibold text-error" : "text-secondary"}`}>
                  {task.overdue ? "Overdue · " : ""}{task.status} · {timestamp(task.due_at)}
                </span>
              </span>
              <button
                className="text-sm text-primary"
                onClick={() => save.mutate({
                  path: `/tasks/${task.id}`,
                  method: "PATCH",
                  payload: { status: task.status === "completed" ? "pending" : "completed" },
                })}
                type="button"
              >
                {task.status === "completed" ? "Reopen" : "Complete"}
              </button>
            </li>
          ))}
        </ul>
        {taskForm && sectionForm("New application task", () => setTaskForm(false), <>
          <label className="text-sm">Title<input className={inputClass} name="title" required /></label><label className="text-sm">Type<select className={inputClass} name="type"><option value="follow_up_email">Follow-up email</option><option value="follow_up_call">Follow-up call</option><option value="research_company">Research company</option><option value="prepare_interview">Prepare for interview</option><option value="prepare_assessment">Prepare for assessment</option><option value="submit_application">Submit application</option><option value="other">Other</option></select></label><label className="text-sm">Priority<select className={inputClass} name="priority"><option value="medium">Medium</option><option value="low">Low</option><option value="high">High</option></select></label><label className="text-sm">Due date (optional)<input className={inputClass} name="due_at" type="datetime-local" /></label><label className="text-sm sm:col-span-2">Description<textarea className={inputClass} name="description" /></label>
        </>)}
      </section>

      <section aria-labelledby="application-contacts-heading">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold" id="application-contacts-heading">Contacts</h2><button className="text-sm font-medium text-primary" onClick={() => setContactForm(!contactForm)} type="button">Add contact</button></div>
        {contacts.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading contacts...</p>}
        {contacts.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load contacts.</p>}
        {contacts.isSuccess && linkedContacts.length === 0 && <p className="mt-3 text-sm text-secondary">No contacts associated yet.</p>}
        <ul className="divide-y divide-border">
          {linkedContacts.map(({ contact }) => (
            <li className="flex items-center justify-between gap-3 py-3" key={contact.id}>
              <span>
                <span className="block text-sm font-medium">{contact.full_name}</span>
                <span className="text-xs text-secondary">
                  {[contact.role, contact.company_name, contact.email].filter(Boolean).join(" · ")}
                </span>
              </span>
              <button
                className="text-sm text-error"
                onClick={() => {
                  if (!window.confirm(`Remove ${contact.full_name} from this application?`)) return;
                  if (!csrfToken) {
                    setError("Your session has expired. Please sign in again.");
                    return;
                  }
                  void apiRequest(`${base}/contacts/${contact.id}`, {
                    method: "DELETE",
                    csrfToken,
                  })
                    .then(() => Promise.all([
                      client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
                      client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
                    ]))
                    .catch((reason: unknown) =>
                      setError(reason instanceof ApiError ? reason.message : "Unable to remove contact."),
                    );
                }}
                type="button"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        {contactForm && <div className="mt-3 grid gap-3 rounded-md border border-border bg-white p-4 sm:grid-cols-2"><label className="text-sm sm:col-span-2">Search existing contacts<input className={inputClass} onChange={(event) => setContactSearch(event.target.value)} placeholder="Name, company, or email" value={contactSearch} /></label><label className="text-sm sm:col-span-2">Existing contact<select className={inputClass} onChange={(event) => setSelectedContact(event.target.value)} value={selectedContact}><option value="">Select a contact</option>{availableContacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.full_name}{contact.company_name ? ` · ${contact.company_name}` : ""}</option>)}</select></label><button className="min-h-10 rounded border border-border px-3 text-sm" disabled={!selectedContact || associate.isPending} onClick={() => associate.mutate(selectedContact)} type="button">Associate existing contact</button><button className="text-left text-sm text-primary" onClick={() => setContactForm(false)} type="button">Cancel</button><form className="grid gap-3 border-t border-border pt-4 sm:col-span-2 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const read = (key: string) => text(data, key) || null; createAndAssociateContact.mutate({ full_name: read("full_name") ?? "", role: read("role"), company_name: read("company_name"), email: read("email"), phone: read("phone"), linkedin_url: read("linkedin_url"), profile_url: null, notes: null }); }}><p className="text-sm font-medium sm:col-span-2">Or create a contact and associate it</p><label className="text-sm">Full name<input className={inputClass} name="full_name" required /></label><label className="text-sm">Email<input className={inputClass} name="email" type="email" /></label><label className="text-sm">Role<input className={inputClass} name="role" /></label><label className="text-sm">Company<input className={inputClass} name="company_name" /></label><label className="text-sm">Phone<input className={inputClass} name="phone" /></label><label className="text-sm">LinkedIn URL<input className={inputClass} name="linkedin_url" type="url" /></label><button className="min-h-10 rounded bg-primary px-3 text-sm text-white sm:col-span-2" disabled={createAndAssociateContact.isPending} type="submit">Create and associate</button></form></div>}
      </section>

      <section aria-labelledby="application-activity-heading">
        <h2 className="text-lg font-semibold" id="application-activity-heading">Activity</h2>
        {activity.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading activity...</p>}
        {activity.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load activity.</p>}
        {activity.isSuccess && activity.data.events.length === 0 && <p className="mt-3 text-sm text-secondary">No activity recorded yet.</p>}
        <ol className="mt-3 space-y-4 border-l border-border pl-4">{activity.data?.events.map((event) => {
          const sectionId = event.type === "interview"
            ? "#interviews-heading"
            : event.type === "assessment"
              ? "#assessments-heading"
              : event.type === "task"
                ? "#application-tasks-heading"
                : event.type === "contact"
                  ? "#application-contacts-heading"
                  : null;
          return <li className="relative" key={event.id}><span aria-hidden="true" className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-white" /><p className="text-sm font-medium">{event.title}</p><span className="mt-1 inline-block rounded bg-subtle px-2 py-0.5 text-xs capitalize text-secondary">{event.type.replaceAll("_", " ")}</span>{event.description && <p className="mt-1 text-sm text-secondary">{event.description}</p>}{sectionId && <a className="ml-2 text-xs font-medium text-primary hover:underline" href={sectionId}>View related record</a>}<time className="mt-1 block text-xs text-secondary" dateTime={event.event_at}>{timestamp(event.event_at)}</time></li>;
        })}</ol>
      </section>
    </div>
  );
}
