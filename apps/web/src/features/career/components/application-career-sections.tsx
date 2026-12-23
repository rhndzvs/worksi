"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  ExternalLink,
  ListTodo,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import {
  ASSESSMENT_STATUS_OPTIONS,
  ASSESSMENT_TYPE_OPTIONS,
  AssessmentDueBadge,
  AssessmentStatusBadge,
  CareerInlineError,
  CareerInlineLoading,
  CareerSectionEmpty,
  FormField,
  INTERVIEW_FORMAT_OPTIONS,
  INTERVIEW_STATUS_OPTIONS,
  INTERVIEW_TYPE_OPTIONS,
  InterviewStatusBadge,
  TASK_PRIORITY_OPTIONS,
  TASK_TYPE_OPTIONS,
  TaskDueBadge,
  TaskStatusBadge,
  activityMeta,
  formatDateTime,
  formatLabel,
  localDateTimeInput,
  readText,
} from "./career-ui";

type DeleteTarget =
  | { kind: "interview"; id: string; label: string }
  | { kind: "assessment"; id: string; label: string }
  | { kind: "contact"; id: string; label: string };

function CareerSectionHeader({
  action,
  count,
  description,
  id,
  title,
}: {
  action?: ReactNode;
  count?: number;
  description?: ReactNode;
  id: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-foreground" id={id}>
            {title}
          </h2>
          {typeof count === "number" && (
            <Badge variant="neutral">{count}</Badge>
          )}
        </div>
        {description && (
          <p className="mt-1 text-sm leading-5 text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
}

function InterviewDialog({
  disabled,
  existing,
  onClose,
  onSubmit,
  pending,
}: {
  disabled: boolean;
  existing?: CareerInterview;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending: boolean;
}) {
  return (
    <Dialog
      description={
        existing
          ? "Update the interview round, schedule, and outcome."
          : "Record an interview round with its date, format, and meeting details."
      }
      onClose={onClose}
      open
      size="lg"
      title={existing ? "Edit interview" : "Add interview"}
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <FormField
          className="sm:col-span-2"
          id="interview-title"
          label="Title"
        >
          <Input
            defaultValue={existing?.title}
            id="interview-title"
            maxLength={160}
            name="title"
            required
          />
        </FormField>
        <FormField id="interview-type" label="Interview type">
          <Select
            defaultValue={existing?.type ?? "initial_screening"}
            id="interview-type"
            name="type"
          >
            {INTERVIEW_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="interview-format" label="Format">
          <Select
            defaultValue={existing?.format ?? "not_specified"}
            id="interview-format"
            name="format"
          >
            {INTERVIEW_FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="interview-scheduled-at" label="Date and time">
          <Input
            defaultValue={localDateTimeInput(existing?.scheduled_at ?? null)}
            id="interview-scheduled-at"
            name="scheduled_at"
            required
            type="datetime-local"
          />
        </FormField>
        <FormField id="interview-duration" label="Duration in minutes">
          <Input
            defaultValue={existing?.duration_minutes ?? 30}
            id="interview-duration"
            max={1440}
            min={1}
            name="duration_minutes"
            required
            type="number"
          />
        </FormField>
        <FormField id="interview-status" label="Status">
          <Select
            defaultValue={existing?.status ?? "scheduled"}
            id="interview-status"
            name="status"
          >
            {INTERVIEW_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="interview-location" label="Location">
          <Input
            defaultValue={existing?.location ?? ""}
            id="interview-location"
            maxLength={240}
            name="location"
            placeholder="e.g. 5th floor, Room B"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          description="Add a video call or meeting link when the interview is online."
          id="interview-meeting-url"
          label="Meeting URL"
        >
          <Input
            defaultValue={existing?.meeting_url ?? ""}
            id="interview-meeting-url"
            name="meeting_url"
            placeholder="https://meet.example.com/..."
            type="url"
          />
        </FormField>
        <FormField id="interview-interviewer" label="Interviewer">
          <Input
            defaultValue={existing?.interviewer_name ?? ""}
            id="interview-interviewer"
            maxLength={160}
            name="interviewer_name"
          />
        </FormField>
        <FormField id="interview-interviewer-contact" label="Interviewer contact">
          <Input
            defaultValue={existing?.interviewer_contact ?? ""}
            id="interview-interviewer-contact"
            maxLength={254}
            name="interviewer_contact"
            placeholder="Email or phone"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          description="Record the result after the interview takes place."
          id="interview-outcome"
          label="Outcome"
        >
          <Input
            defaultValue={existing?.outcome ?? ""}
            id="interview-outcome"
            maxLength={500}
            name="outcome"
          />
        </FormField>
        <FormField className="sm:col-span-2" id="interview-notes" label="Notes">
          <Textarea
            defaultValue={existing?.notes ?? ""}
            id="interview-notes"
            name="notes"
            rows={4}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button disabled={disabled} loading={pending} type="submit">
            {pending
              ? "Saving..."
              : existing
                ? "Save changes"
                : "Schedule interview"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function AssessmentDialog({
  disabled,
  existing,
  onClose,
  onSubmit,
  pending,
}: {
  disabled: boolean;
  existing?: CareerAssessment;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending: boolean;
}) {
  return (
    <Dialog
      description={
        existing
          ? "Update the assessment deadline, progress, and result."
          : "Record a test or exercise with its deadline, instructions, and submission details."
      }
      onClose={onClose}
      open
      size="lg"
      title={existing ? "Edit assessment" : "Add assessment"}
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <FormField
          className="sm:col-span-2"
          id="assessment-title"
          label="Title"
        >
          <Input
            defaultValue={existing?.title}
            id="assessment-title"
            maxLength={160}
            name="title"
            required
          />
        </FormField>
        <FormField id="assessment-type" label="Assessment type">
          <Select
            defaultValue={existing?.type ?? "technical_test"}
            id="assessment-type"
            name="type"
          >
            {ASSESSMENT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="assessment-status" label="Status">
          <Select
            defaultValue={existing?.status ?? "not_started"}
            id="assessment-status"
            name="status"
          >
            {ASSESSMENT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          className="sm:col-span-2"
          description="Leave blank if the assessment has no deadline."
          id="assessment-due-at"
          label="Deadline (optional)"
        >
          <Input
            defaultValue={localDateTimeInput(existing?.due_at ?? null)}
            id="assessment-due-at"
            name="due_at"
            type="datetime-local"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          id="assessment-description"
          label="Description"
        >
          <Textarea
            defaultValue={existing?.description ?? ""}
            id="assessment-description"
            name="description"
            rows={3}
          />
        </FormField>
        <FormField
          id="assessment-instructions-url"
          label="Instructions URL"
        >
          <Input
            defaultValue={existing?.instructions_url ?? ""}
            id="assessment-instructions-url"
            name="instructions_url"
            placeholder="https://example.com/instructions"
            type="url"
          />
        </FormField>
        <FormField id="assessment-submission-url" label="Submission URL">
          <Input
            defaultValue={existing?.submission_url ?? ""}
            id="assessment-submission-url"
            name="submission_url"
            placeholder="https://example.com/submit"
            type="url"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          id="assessment-result"
          label="Result"
        >
          <Input
            defaultValue={existing?.result ?? ""}
            id="assessment-result"
            maxLength={500}
            name="result"
            placeholder="e.g. Passed, 85%, or reviewer feedback"
          />
        </FormField>
        <FormField className="sm:col-span-2" id="assessment-notes" label="Notes">
          <Textarea
            defaultValue={existing?.notes ?? ""}
            id="assessment-notes"
            name="notes"
            rows={4}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button disabled={disabled} loading={pending} type="submit">
            {pending
              ? "Saving..."
              : existing
                ? "Save changes"
                : "Add assessment"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ApplicationTaskDialog({
  disabled,
  onClose,
  onSubmit,
  pending,
}: {
  disabled: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending: boolean;
}) {
  return (
    <Dialog
      description="Record a follow-up or preparation step for this application."
      onClose={onClose}
      open
      title="Add task"
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <FormField
          className="sm:col-span-2"
          id="application-task-title"
          label="Task title"
        >
          <Input
            id="application-task-title"
            maxLength={200}
            name="title"
            required
          />
        </FormField>
        <FormField id="application-task-type" label="Type">
          <Select
            defaultValue="follow_up_email"
            id="application-task-type"
            name="type"
          >
            {TASK_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="application-task-priority" label="Priority">
          <Select
            defaultValue="medium"
            id="application-task-priority"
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
          id="application-task-due-at"
          label="Due date and time (optional)"
        >
          <Input
            id="application-task-due-at"
            name="due_at"
            type="datetime-local"
          />
        </FormField>
        <FormField
          className="sm:col-span-2"
          id="application-task-description"
          label="Description"
        >
          <Textarea
            id="application-task-description"
            name="description"
            rows={3}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button disabled={disabled} loading={pending} type="submit">
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ContactAssociationDialog({
  associatePending,
  availableContacts,
  contactSearch,
  createPending,
  disabled,
  onAssociate,
  onClose,
  onContactSearch,
  onCreate,
  onSelectContact,
  selectedContact,
  contactsLoading,
  contactsError,
}: {
  associatePending: boolean;
  availableContacts: CareerContact[];
  contactSearch: string;
  createPending: boolean;
  disabled: boolean;
  onAssociate: () => void;
  onClose: () => void;
  onContactSearch: (value: string) => void;
  onCreate: (payload: Record<string, string | null>) => void;
  onSelectContact: (value: string) => void;
  selectedContact: string;
  contactsLoading: boolean;
  contactsError: boolean;
}) {
  return (
    <Dialog
      description="Associate a saved contact with this application or create a new reusable contact."
      onClose={onClose}
      open
      size="lg"
      title="Add contact"
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Associate an existing contact
            </h3>
            <p className="mt-0.5 text-xs leading-5 text-secondary">
              Contacts stay reusable and can be linked to multiple applications.
            </p>
          </div>
          <FormField
            id="application-contact-search"
            label="Search existing contacts"
          >
            <Input
              id="application-contact-search"
              onChange={(event) => onContactSearch(event.target.value)}
              placeholder="Name, company, role, or email"
              type="search"
              value={contactSearch}
            />
          </FormField>
          <FormField id="application-contact-existing" label="Existing contact">
            <Select
              id="application-contact-existing"
              onChange={(event) => onSelectContact(event.target.value)}
              value={selectedContact}
            >
              <option value="">Select a contact</option>
              {availableContacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.full_name}
                  {contact.company_name ? ` · ${contact.company_name}` : ""}
                </option>
              ))}
            </Select>
          </FormField>
          {contactsLoading && (
            <p className="text-xs text-secondary" role="status">
              Loading contacts...
            </p>
          )}
          {contactsError && (
            <p className="text-xs text-error" role="alert">
              Unable to load contacts.
            </p>
          )}
          {!contactsLoading &&
            !contactsError &&
            availableContacts.length === 0 && (
              <p className="text-xs text-secondary">
                No unassociated contacts available. Create one below.
              </p>
            )}
          <Button
            disabled={disabled || !selectedContact}
            loading={associatePending}
            onClick={onAssociate}
            type="button"
            variant="outline"
          >
            Associate existing contact
          </Button>
        </div>

        <div className="border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">
            Create a new contact
          </h3>
          <form
            className="mt-3 grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const read = (key: string) => readText(data, key) || null;
              onCreate({
                full_name: read("full_name") ?? "",
                email: read("email"),
                role: read("role"),
                company_name: read("company_name"),
                phone: read("phone"),
                linkedin_url: read("linkedin_url"),
                profile_url: null,
                notes: null,
              });
            }}
          >
            <FormField id="application-contact-name" label="Full name">
              <Input
                autoComplete="name"
                id="application-contact-name"
                maxLength={160}
                name="full_name"
                required
              />
            </FormField>
            <FormField id="application-contact-email" label="Email">
              <Input
                autoComplete="email"
                id="application-contact-email"
                name="email"
                type="email"
              />
            </FormField>
            <FormField id="application-contact-role" label="Role">
              <Input
                id="application-contact-role"
                maxLength={160}
                name="role"
              />
            </FormField>
            <FormField id="application-contact-company" label="Company">
              <Input
                id="application-contact-company"
                maxLength={160}
                name="company_name"
              />
            </FormField>
            <FormField id="application-contact-phone" label="Phone">
              <Input
                autoComplete="tel"
                id="application-contact-phone"
                maxLength={40}
                name="phone"
                type="tel"
              />
            </FormField>
            <FormField id="application-contact-linkedin" label="LinkedIn URL">
              <Input
                id="application-contact-linkedin"
                name="linkedin_url"
                placeholder="https://linkedin.com/in/..."
                type="url"
              />
            </FormField>
            <Button
              className="sm:col-span-2"
              disabled={disabled}
              loading={createPending}
              type="submit"
            >
              {createPending ? "Saving..." : "Create and associate"}
            </Button>
          </form>
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <Button onClick={onClose} type="button" variant="ghost">
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function activityTarget(event: CareerActivity): { href: string; label: string } | null {
  if (event.type === "status") {
    return { href: "#status-history-heading", label: "View history" };
  }
  if (
    event.related_entity_id &&
    ["interview", "assessment", "task", "contact"].includes(event.type)
  ) {
    return {
      href: `#${event.type}-${event.related_entity_id}`,
      label: `View ${event.type}`,
    };
  }
  switch (event.type) {
    case "interview":
      return { href: "#interviews-heading", label: "View interviews" };
    case "assessment":
      return { href: "#assessments-heading", label: "View assessments" };
    case "task":
      return { href: "#application-tasks-heading", label: "View tasks" };
    case "contact":
      return { href: "#application-contacts-heading", label: "View contacts" };
    default:
      return null;
  }
}

export function ApplicationCareerSections({
  applicationId,
}: {
  applicationId: string;
}) {
  const { csrfToken } = useAuth();
  const client = useQueryClient();
  const [interviewDialog, setInterviewDialog] = useState<
    CareerInterview | "new" | null
  >(null);
  const [assessmentDialog, setAssessmentDialog] = useState<
    CareerAssessment | "new" | null
  >(null);
  const [taskDialog, setTaskDialog] = useState(false);
  const [contactDialog, setContactDialog] = useState(false);
  const [selectedContact, setSelectedContact] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const base = `/applications/${applicationId}`;

  const interviews = useQuery<CareerPage<CareerInterview>>({
    queryKey: [...CAREER_QUERY_KEY, "application-interviews", applicationId],
    queryFn: async () =>
      (await apiRequest<CareerPage<CareerInterview>>(`${base}/interviews`))
        .data,
    retry: false,
  });
  const assessments = useQuery<CareerPage<CareerAssessment>>({
    queryKey: [...CAREER_QUERY_KEY, "application-assessments", applicationId],
    queryFn: async () =>
      (await apiRequest<CareerPage<CareerAssessment>>(`${base}/assessments`))
        .data,
    retry: false,
  });
  const tasks = useQuery<CareerPage<CareerTask>>({
    queryKey: [...CAREER_QUERY_KEY, "application-tasks", applicationId],
    queryFn: async () =>
      (
        await apiRequest<CareerPage<CareerTask>>(
          `/tasks?application_id=${applicationId}&page_size=100`,
        )
      ).data,
    retry: false,
  });
  const contacts = useQuery<{ contact: CareerContact; associated_at: string }[]>(
    {
      queryKey: [
        ...CAREER_QUERY_KEY,
        "application-contacts",
        applicationId,
      ],
      queryFn: async () =>
        (
          await apiRequest<{ contact: CareerContact; associated_at: string }[]>(
            `${base}/contacts`,
          )
        ).data,
      retry: false,
    },
  );
  const allContacts = useQuery<CareerPage<CareerContact>>({
    queryKey: [...CAREER_QUERY_KEY, "contacts", contactSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ page: "1", page_size: "100" });
      if (contactSearch.trim()) params.set("search", contactSearch.trim());
      return (await apiRequest<CareerPage<CareerContact>>(`/contacts?${params}`))
        .data;
    },
    enabled: contactDialog,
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
    mutationFn: async ({
      method,
      path,
      payload,
    }: {
      method: "POST" | "PATCH";
      path: string;
      payload: Record<string, unknown>;
    }) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest(path, { method, body: payload, csrfToken });
    },
    onSuccess: async () => {
      setInterviewDialog(null);
      setAssessmentDialog(null);
      setTaskDialog(false);
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to save this record.",
      ),
  });
  const remove = useMutation({
    mutationFn: async (path: string) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<void>(path, { method: "DELETE", csrfToken });
    },
    onSuccess: async () => {
      setDeleting(null);
      setDeleteError(null);
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setDeleteError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to delete this record.",
      ),
  });
  const associate = useMutation({
    mutationFn: async (contactId: string) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest(`${base}/contacts`, {
        method: "POST",
        body: { contact_id: contactId },
        csrfToken,
      });
    },
    onSuccess: async () => {
      closeContactDialog();
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to associate this contact.",
      ),
  });
  const createAndAssociateContact = useMutation({
    mutationFn: async (payload: Record<string, string | null>) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<CareerContact>(`${base}/contacts/create`, {
        method: "POST",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      closeContactDialog();
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to create and associate this contact.",
      ),
  });
  const disassociate = useMutation({
    mutationFn: async (contactId: string) => {
      if (!csrfToken) {
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
        );
      }
      return apiRequest<void>(`${base}/contacts/${contactId}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      setDeleting(null);
      setDeleteError(null);
      setError(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: CAREER_QUERY_KEY }),
        client.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
    onError: (reason) =>
      setDeleteError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to remove this contact.",
      ),
  });

  const interviewItems = interviews.data?.items ?? [];
  const assessmentItems = assessments.data?.items ?? [];
  const taskItems = tasks.data?.items ?? [];
  const linkedContacts = contacts.data ?? [];
  const associatedIds = new Set(linkedContacts.map((item) => item.contact.id));
  const availableContacts = (allContacts.data?.items ?? []).filter(
    (item) => !associatedIds.has(item.id),
  );
  const activityEvents = useMemo(() => {
    const seen = new Set<string>();
    return (activity.data?.events ?? []).filter((event) => {
      const fingerprint = [
        event.type,
        event.title,
        event.event_at,
        event.related_entity_id ?? "",
      ].join("|");
      if (seen.has(fingerprint)) return false;
      seen.add(fingerprint);
      return true;
    });
  }, [activity.data]);

  function closeContactDialog() {
    setContactDialog(false);
    setSelectedContact("");
    setContactSearch("");
  }

  function submitInterview(
    event: FormEvent<HTMLFormElement>,
    existing: CareerInterview | null,
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = readText(data, "scheduled_at");
    const payload = {
      title: readText(data, "title"),
      type: readText(data, "type"),
      scheduled_at: date ? new Date(date).toISOString() : null,
      timezone: date
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : null,
      duration_minutes: Number(readText(data, "duration_minutes")),
      format: readText(data, "format"),
      meeting_url: readText(data, "meeting_url") || null,
      location: readText(data, "location") || null,
      interviewer_name: readText(data, "interviewer_name") || null,
      interviewer_contact: readText(data, "interviewer_contact") || null,
      status: readText(data, "status") || "scheduled",
      outcome: readText(data, "outcome") || null,
      notes: readText(data, "notes") || null,
    };
    save.mutate({
      path: existing ? `/interviews/${existing.id}` : `${base}/interviews`,
      method: existing ? "PATCH" : "POST",
      payload,
    });
  }

  function submitAssessment(
    event: FormEvent<HTMLFormElement>,
    existing: CareerAssessment | null,
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const due = readText(data, "due_at");
    const payload = {
      title: readText(data, "title"),
      type: readText(data, "type"),
      description: readText(data, "description") || null,
      instructions_url: readText(data, "instructions_url") || null,
      due_at: due ? new Date(due).toISOString() : null,
      timezone: due
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : null,
      submission_url: readText(data, "submission_url") || null,
      status: readText(data, "status") || "not_started",
      result: readText(data, "result") || null,
      notes: readText(data, "notes") || null,
    };
    save.mutate({
      path: existing ? `/assessments/${existing.id}` : `${base}/assessments`,
      method: existing ? "PATCH" : "POST",
      payload,
    });
  }

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const due = readText(data, "due_at");
    save.mutate({
      path: "/tasks",
      method: "POST",
      payload: {
        application_id: applicationId,
        title: readText(data, "title"),
        type: readText(data, "type"),
        priority: readText(data, "priority"),
        description: readText(data, "description") || null,
        due_at: due ? new Date(due).toISOString() : null,
        timezone: due
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : null,
      },
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    if (deleting.kind === "contact") {
      disassociate.mutate(deleting.id);
      return;
    }
    remove.mutate(`/${deleting.kind}s/${deleting.id}`);
  }

  return (
    <div className="mt-8 space-y-6">
      {error && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <Card className="divide-y divide-border">
        <section
          aria-labelledby="interviews-heading"
          className="p-4 sm:p-6"
        >
          <CareerSectionHeader
            action={
              <Button
                onClick={() => {
                  setError(null);
                  setInterviewDialog("new");
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add interview
              </Button>
            }
            count={interviewItems.length}
            description="Interview rounds scheduled for this application."
            id="interviews-heading"
            title="Interviews"
          />
          {interviews.isLoading && (
            <CareerInlineLoading label="Loading interviews..." />
          )}
          {interviews.isError && (
            <CareerInlineError
              message="Unable to load interviews."
              onRetry={() => {
                void interviews.refetch();
              }}
              retrying={interviews.isFetching}
            />
          )}
          {interviews.isSuccess && interviewItems.length === 0 && (
            <CareerSectionEmpty
              description="Add each round to keep dates, formats, interviewers, and outcomes together."
              icon={<MessageSquare aria-hidden="true" className="size-4" />}
              title="No interviews scheduled yet."
            />
          )}
          {interviewItems.length > 0 && (
            <ol className="mt-4 space-y-3">
              {interviewItems.map((item, index) => (
                <li
                  className="scroll-mt-24 rounded-lg border border-border p-4"
                  id={`interview-${item.id}`}
                  key={item.id}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-subtle text-xs font-semibold text-secondary"
                        >
                          {index + 1}
                        </span>
                        <h3 className="break-words text-sm font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <InterviewStatusBadge status={item.status} />
                        <Badge variant="outline">
                          {formatLabel(item.type)}
                        </Badge>
                      </div>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary">
                        <CalendarClock
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        <time dateTime={item.scheduled_at}>
                          {formatDateTime(item.scheduled_at)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span>{item.duration_minutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatLabel(item.format)}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {item.location && (
                          <span className="inline-flex items-center gap-1.5 text-secondary">
                            <MapPin
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                            <span className="break-words">
                              {item.location}
                            </span>
                          </span>
                        )}
                        {item.meeting_url && (
                          <a
                            className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                            href={item.meeting_url}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <Video
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Join meeting
                          </a>
                        )}
                        {item.interviewer_name && (
                          <span className="inline-flex items-center gap-1.5 text-secondary">
                            <UserRound
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                            <span className="break-words">
                              {item.interviewer_name}
                              {item.interviewer_contact
                                ? ` · ${item.interviewer_contact}`
                                : ""}
                            </span>
                          </span>
                        )}
                      </div>
                      {item.outcome && (
                        <p className="mt-2 rounded-md bg-subtle px-3 py-2 text-sm leading-6 text-foreground">
                          <span className="font-medium">Outcome:</span>{" "}
                          {item.outcome}
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          setError(null);
                          setInterviewDialog(item);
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
                          setDeleteError(null);
                          setDeleting({
                            kind: "interview",
                            id: item.id,
                            label: item.title,
                          });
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
              ))}
            </ol>
          )}
        </section>

        <section
          aria-labelledby="assessments-heading"
          className="p-4 sm:p-6"
        >
          <CareerSectionHeader
            action={
              <Button
                onClick={() => {
                  setError(null);
                  setAssessmentDialog("new");
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add assessment
              </Button>
            }
            count={assessmentItems.length}
            description="Tests and exercises tied to this application."
            id="assessments-heading"
            title="Assessments"
          />
          {assessments.isLoading && (
            <CareerInlineLoading label="Loading assessments..." />
          )}
          {assessments.isError && (
            <CareerInlineError
              message="Unable to load assessments."
              onRetry={() => {
                void assessments.refetch();
              }}
              retrying={assessments.isFetching}
            />
          )}
          {assessments.isSuccess && assessmentItems.length === 0 && (
            <CareerSectionEmpty
              description="Track deadlines, instructions, submission links, and results."
              icon={<ClipboardCheck aria-hidden="true" className="size-4" />}
              title="No assessments recorded yet."
            />
          )}
          {assessmentItems.length > 0 && (
            <ol className="mt-4 space-y-3">
              {assessmentItems.map((item, index) => (
                <li
                  className="scroll-mt-24 rounded-lg border border-border p-4"
                  id={`assessment-${item.id}`}
                  key={item.id}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-subtle text-xs font-semibold text-secondary"
                        >
                          {index + 1}
                        </span>
                        <h3 className="break-words text-sm font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <AssessmentStatusBadge status={item.status} />
                        <AssessmentDueBadge assessment={item} />
                        <Badge variant="outline">
                          {formatLabel(item.type)}
                        </Badge>
                      </div>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary">
                        <CalendarClock
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        <span>Deadline:</span>
                        <time dateTime={item.due_at ?? undefined}>
                          {formatDateTime(item.due_at, "No deadline")}
                        </time>
                      </p>
                      {item.description && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {item.instructions_url && (
                          <a
                            className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                            href={item.instructions_url}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <ExternalLink
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Instructions
                          </a>
                        )}
                        {item.submission_url && (
                          <a
                            className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                            href={item.submission_url}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <ExternalLink
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Submission
                          </a>
                        )}
                      </div>
                      {item.result && (
                        <p className="mt-2 rounded-md bg-subtle px-3 py-2 text-sm leading-6 text-foreground">
                          <span className="font-medium">Result:</span>{" "}
                          {item.result}
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          setError(null);
                          setAssessmentDialog(item);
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
                          setDeleteError(null);
                          setDeleting({
                            kind: "assessment",
                            id: item.id,
                            label: item.title,
                          });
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
              ))}
            </ol>
          )}
        </section>

        <section
          aria-labelledby="application-tasks-heading"
          className="p-4 sm:p-6"
        >
          <CareerSectionHeader
            action={
              <Button
                onClick={() => {
                  setError(null);
                  setTaskDialog(true);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add task
              </Button>
            }
            count={taskItems.length}
            description="Follow-ups and preparation steps linked to this application."
            id="application-tasks-heading"
            title="Tasks"
          />
          {tasks.isLoading && <CareerInlineLoading label="Loading tasks..." />}
          {tasks.isError && (
            <CareerInlineError
              message="Unable to load tasks."
              onRetry={() => {
                void tasks.refetch();
              }}
              retrying={tasks.isFetching}
            />
          )}
          {tasks.isSuccess && taskItems.length === 0 && (
            <CareerSectionEmpty
              description="Add a follow-up or preparation step to keep this application moving."
              icon={<ListTodo aria-hidden="true" className="size-4" />}
              title="No application tasks yet."
            />
          )}
          {taskItems.length > 0 && (
            <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
              {taskItems.map((task) => {
                const closed =
                  task.status === "completed" ||
                  task.status === "cancelled";
                return (
                  <li
                    className="flex scroll-mt-24 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    id={`task-${task.id}`}
                    key={task.id}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "break-words text-sm font-medium text-foreground",
                            task.status === "completed" &&
                              "text-secondary line-through decoration-border",
                          )}
                        >
                          {task.title}
                        </span>
                        <TaskStatusBadge status={task.status} />
                        <TaskDueBadge task={task} />
                        <Badge variant="outline">Application task</Badge>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-secondary">
                        <span>
                          {TASK_TYPE_OPTIONS.find(
                            (option) => option.value === task.type,
                          )?.label ?? formatLabel(task.type)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={task.due_at ?? undefined}>
                          {formatDateTime(task.due_at, "No due date")}
                        </time>
                      </p>
                      {task.description && (
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                          {task.description}
                        </p>
                      )}
                    </div>
                    <Button
                      className="shrink-0 self-start sm:self-auto"
                      disabled={!csrfToken}
                      onClick={() =>
                        save.mutate({
                          path: `/tasks/${task.id}`,
                          method: "PATCH",
                          payload: {
                            status: closed ? "pending" : "completed",
                          },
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
                          <Check aria-hidden="true" className="size-3.5" />
                          Complete
                        </>
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="application-contacts-heading"
          className="p-4 sm:p-6"
        >
          <CareerSectionHeader
            action={
              <Button
                onClick={() => {
                  setError(null);
                  setContactDialog(true);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add contact
              </Button>
            }
            count={linkedContacts.length}
            description="People associated with this application."
            id="application-contacts-heading"
            title="Contacts"
          />
          {contacts.isLoading && (
            <CareerInlineLoading label="Loading contacts..." />
          )}
          {contacts.isError && (
            <CareerInlineError
              message="Unable to load contacts."
              onRetry={() => {
                void contacts.refetch();
              }}
              retrying={contacts.isFetching}
            />
          )}
          {contacts.isSuccess && linkedContacts.length === 0 && (
            <CareerSectionEmpty
              description="Associate a recruiter or hiring manager to keep their details with this application."
              icon={<Users aria-hidden="true" className="size-4" />}
              title="No contacts associated yet."
            />
          )}
          {linkedContacts.length > 0 && (
            <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
              {linkedContacts.map(({ contact }) => (
                <li
                  className="flex scroll-mt-24 flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                  id={`contact-${contact.id}`}
                  key={contact.id}
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-foreground">
                      {contact.full_name}
                    </p>
                    <p className="mt-0.5 break-words text-xs text-secondary">
                      {[contact.role, contact.company_name]
                        .filter(Boolean)
                        .join(" · ") || "No role or company recorded"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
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
                    </div>
                    {contact.notes && (
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                        {contact.notes}
                      </p>
                    )}
                  </div>
                  <Button
                    className="shrink-0 self-start"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleting({
                        kind: "contact",
                        id: contact.id,
                        label: contact.full_name,
                      });
                    }}
                    size="sm"
                    type="button"
                    variant="destructive-outline"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Card>

      <Card>
        <section
          aria-labelledby="application-activity-heading"
          className="p-4 sm:p-6"
        >
          <CareerSectionHeader
            count={activity.data?.total}
            description="Status changes and career records for this application."
            id="application-activity-heading"
            title="Activity"
          />
          {activity.isLoading && (
            <CareerInlineLoading label="Loading activity..." />
          )}
          {activity.isError && (
            <CareerInlineError
              message="Unable to load activity."
              onRetry={() => {
                void activity.refetch();
              }}
              retrying={activity.isFetching}
            />
          )}
          {activity.isSuccess && activityEvents.length === 0 && (
            <CareerSectionEmpty
              description="Status changes, interviews, assessments, tasks, and contacts will appear here."
              icon={<CalendarClock aria-hidden="true" className="size-4" />}
              title="No activity recorded yet."
            />
          )}
          {activityEvents.length > 0 && (
            <ol className="mt-4 space-y-0 border-l border-border pl-4">
              {activityEvents.map((event) => {
                const meta = activityMeta(event.type);
                const Icon = meta.icon;
                const target = activityTarget(event);
                return (
                  <li
                    className="relative pb-5 last:pb-0"
                    key={event.id}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[26px] top-0.5 flex size-5 items-center justify-center rounded-full border border-border bg-white text-secondary"
                    >
                      <Icon className="size-3" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words text-sm font-medium text-foreground">
                        {event.title}
                      </p>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    {event.description && (
                      <p className="mt-1 break-words text-sm leading-6 text-secondary">
                        {event.description}
                      </p>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <time
                        className="text-xs text-secondary"
                        dateTime={event.event_at}
                      >
                        {formatDateTime(event.event_at)}
                      </time>
                      {target && (
                        <a
                          className="rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                          href={target.href}
                        >
                          {target.label}
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {activity.data && activity.data.total > activity.data.events.length && (
              <p className="mt-4 text-xs text-secondary">
                Showing {activityEvents.length} of {activity.data.total} activity
                entries.
              </p>
            )}
        </section>
      </Card>

      {interviewDialog && (
        <InterviewDialog
          disabled={!csrfToken}
          existing={
            interviewDialog === "new" ? undefined : interviewDialog
          }
          onClose={() => setInterviewDialog(null)}
          onSubmit={(event) =>
            submitInterview(
              event,
              interviewDialog === "new" ? null : interviewDialog,
            )
          }
          pending={save.isPending}
        />
      )}
      {assessmentDialog && (
        <AssessmentDialog
          disabled={!csrfToken}
          existing={
            assessmentDialog === "new" ? undefined : assessmentDialog
          }
          onClose={() => setAssessmentDialog(null)}
          onSubmit={(event) =>
            submitAssessment(
              event,
              assessmentDialog === "new" ? null : assessmentDialog,
            )
          }
          pending={save.isPending}
        />
      )}
      {taskDialog && (
        <ApplicationTaskDialog
          disabled={!csrfToken}
          onClose={() => setTaskDialog(false)}
          onSubmit={submitTask}
          pending={save.isPending}
        />
      )}
      {contactDialog && (
        <ContactAssociationDialog
          disabled={!csrfToken}
          associatePending={associate.isPending}
          availableContacts={availableContacts}
          contactSearch={contactSearch}
          contactsError={allContacts.isError}
          contactsLoading={allContacts.isLoading}
          createPending={createAndAssociateContact.isPending}
          onAssociate={() => associate.mutate(selectedContact)}
          onClose={closeContactDialog}
          onContactSearch={setContactSearch}
          onCreate={(payload) =>
            createAndAssociateContact.mutate(payload)
          }
          onSelectContact={setSelectedContact}
          selectedContact={selectedContact}
        />
      )}

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel={
          deleting?.kind === "contact"
            ? "Remove contact"
            : deleting?.kind === "interview"
              ? "Delete interview"
              : "Delete assessment"
        }
        description={
          deleting?.kind === "interview"
            ? `“${deleting.label}” will be permanently removed from this application.`
            : deleting?.kind === "assessment"
              ? `“${deleting.label}” will be permanently removed from this application.`
              : deleting
                ? `“${deleting.label}” will be removed from this application. The contact record will remain in your contacts.`
                : "This record will be removed."
        }
        error={deleteError}
        onClose={() => {
          setDeleting(null);
          setDeleteError(null);
        }}
        onConfirm={confirmDelete}
        open={Boolean(deleting)}
        pending={remove.isPending || disassociate.isPending}
        pendingLabel={
          deleting?.kind === "contact" ? "Removing..." : "Deleting..."
        }
        title={
          deleting?.kind === "contact"
            ? "Remove this contact?"
            : deleting?.kind === "interview"
              ? "Delete this interview?"
              : "Delete this assessment?"
        }
      />
    </div>
  );
}
