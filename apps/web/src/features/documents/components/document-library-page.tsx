"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiDownload, apiRequest, saveDownload } from "../../auth/lib/api";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENTS_QUERY_KEY,
  type CareerDocument,
  type DocumentCategory,
  type DocumentPage,
} from "../types";

const ACCEPTED_EXTENSIONS = new Set([
  "pdf", "docx", "doc", "txt", "png", "jpg", "jpeg",
]);
const DEFAULT_UPLOAD_LIMIT = 10 * 1024 * 1024;

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function categoryLabel(category: DocumentCategory): string {
  return DOCUMENT_CATEGORIES.find(([value]) => value === category)?.[1] ?? "Other";
}

export function DocumentLibraryPage() {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sortBy, setSortBy] = useState<"created_at" | "title" | "file_size">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<CareerDocument | null>(null);
  const [deleting, setDeleting] = useState<CareerDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const documents = useQuery<DocumentPage>({
    queryKey: [...DOCUMENTS_QUERY_KEY, { search, category, sortBy, sortOrder, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "20",
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      return (await apiRequest<DocumentPage>(`/documents?${params}`)).data;
    },
    retry: false,
  });

  const upload = useMutation({
    mutationFn: async (form: FormData) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerDocument>("/documents", {
        method: "POST",
        body: form,
        csrfToken,
      });
    },
    onSuccess: async () => {
      formRef.current?.reset();
      setSelectedFile(null);
      setUploadOpen(false);
      setError(null);
      setNotice("Document uploaded.");
      await queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
    },
    onError: (reason) => setError(errorText(reason, "Unable to upload this document.")),
  });

  const update = useMutation({
    mutationFn: async ({
      document,
      payload,
    }: {
      document: CareerDocument;
      payload: { title: string; category: DocumentCategory; description: string | null };
    }) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerDocument>(`/documents/${document.id}`, {
        method: "PATCH",
        body: payload,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setEditing(null);
      setError(null);
      setNotice("Document details updated.");
      await queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
    },
    onError: (reason) => setError(errorText(reason, "Unable to update this document.")),
  });

  const remove = useMutation({
    mutationFn: async (document: CareerDocument) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<void>(`/documents/${document.id}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      setDeleting(null);
      setError(null);
      setNotice("Document deleted.");
      await queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
    },
    onError: (reason) => setError(errorText(reason, "Unable to delete this document.")),
  });

  const uploadLimit = documents.data?.upload_max_size_bytes ?? DEFAULT_UPLOAD_LIMIT;
  const items = documents.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((documents.data?.total ?? 0) / 20));

  function submitUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!(selectedFile instanceof File) || selectedFile.size === 0) {
      setError("Choose a non-empty document to upload.");
      return;
    }
    const extension = selectedFile.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPTED_EXTENSIONS.has(extension)) {
      setError("Choose a PDF, DOCX, DOC, TXT, PNG, JPG, or JPEG file.");
      return;
    }
    if (selectedFile.size > uploadLimit) {
      setError(`The file must be smaller than ${formatSize(uploadLimit)}.`);
      return;
    }
    const payload = new FormData();
    payload.set("file", selectedFile);
    payload.set("category", String(form.get("category") ?? "other"));
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (title) payload.set("title", title);
    if (description) payload.set("description", description);
    setError(null);
    setNotice(null);
    upload.mutate(payload);
  }

  async function download(document: CareerDocument) {
    setDownloading(document.id);
    setError(null);
    try {
      const blob = await apiDownload(`/documents/${document.id}/download`);
      saveDownload(blob, document.original_filename);
    } catch (reason) {
      setError(errorText(reason, "Unable to download this document."));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-2 text-sm text-secondary">
            Keep private copies of the documents you use in your career search.
          </p>
        </div>
        <button
          className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
          disabled={!csrfToken}
          onClick={() => {
            setUploadOpen((value) => !value);
            setError(null);
          }}
          type="button"
        >
          {uploadOpen ? "Close upload form" : "Upload document"}
        </button>
      </div>

      {error && <p className="mt-5 text-sm text-error" role="alert">{error}</p>}
      {notice && <p className="mt-5 text-sm text-success" role="status">{notice}</p>}

      {uploadOpen && (
        <form
          className="mt-6 grid gap-4 rounded-lg border border-border bg-white p-5 sm:grid-cols-2"
          onSubmit={submitUpload}
          ref={formRef}
        >
          <label className="text-sm font-medium">
            File
            <input
              accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
              aria-label="Document file"
              className="mt-2 block w-full text-sm text-secondary file:mr-3 file:min-h-10 file:rounded-md file:border file:border-border file:bg-white file:px-3 file:text-sm"
              name="file"
              onChange={(event) => setSelectedFile(event.currentTarget.files?.[0] ?? null)}
              required
              type="file"
            />
            <span className="mt-1 block text-xs text-secondary">
              PDF, DOCX, DOC, TXT, PNG, JPG, or JPEG · up to {formatSize(uploadLimit)}
            </span>
          </label>
          <label className="text-sm font-medium">
            Title (optional)
            <input
              className="mt-2 min-h-10 w-full rounded-md border border-border px-3 text-sm"
              maxLength={160}
              name="title"
              placeholder="Defaults to the file name"
            />
          </label>
          <label className="text-sm font-medium">
            Category
            <select
              className="mt-2 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm"
              defaultValue="resume"
              name="category"
            >
              {DOCUMENT_CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Description (optional)
            <textarea
              className="mt-2 min-h-10 w-full rounded-md border border-border px-3 py-2 text-sm"
              name="description"
              rows={2}
            />
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              className="min-h-10 rounded-md border border-border px-3 text-sm"
              onClick={() => setUploadOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white disabled:opacity-60"
              disabled={upload.isPending || !csrfToken}
              type="submit"
            >
              {upload.isPending ? "Uploading..." : "Save document"}
            </button>
          </div>
        </form>
      )}

      <section aria-label="Document library" className="mt-8">
        <div className="grid gap-3 rounded-lg border border-border bg-white p-4 sm:grid-cols-4">
          <label className="text-sm font-medium sm:col-span-2">
            Search documents
            <input
              className="mt-1 min-h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Title or filename"
              value={search}
            />
          </label>
          <label className="text-sm font-medium">
            Category
            <select
              className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              value={category}
            >
              <option value="">All categories</option>
              {DOCUMENT_CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Sort
            <select
              className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
              onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
              value={sortBy}
            >
              <option value="created_at">Upload date</option>
              <option value="title">Title</option>
              <option value="file_size">File size</option>
            </select>
          </label>
          <button
            className="min-h-10 self-end rounded-md border border-border px-3 text-sm sm:col-start-4"
            onClick={() => setSortOrder((order) => order === "desc" ? "asc" : "desc")}
            type="button"
          >
            {sortOrder === "desc" ? "Newest first" : "Oldest first"}
          </button>
        </div>

        {documents.isLoading && <p className="py-8 text-sm text-secondary" role="status">Loading documents...</p>}
        {documents.isError && <p className="py-8 text-sm text-error" role="alert">Unable to load documents.</p>}
        {documents.isSuccess && items.length === 0 && (
          <p className="py-12 text-center text-sm text-secondary">
            No documents found. Upload a resume or another career document to get started.
          </p>
        )}
        {items.length > 0 && (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-white px-4">
            {items.map((document) => (
              <li className="py-4" key={document.id}>
                {editing?.id === document.id ? (
                  <form
                    className="grid gap-3 sm:grid-cols-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const data = new FormData(event.currentTarget);
                      update.mutate({
                        document,
                        payload: {
                          title: String(data.get("title") ?? "").trim(),
                          category: String(data.get("category")) as DocumentCategory,
                          description: String(data.get("description") ?? "").trim() || null,
                        },
                      });
                    }}
                  >
                    <label className="text-sm font-medium">
                      Title
                      <input
                        className="mt-1 min-h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                        defaultValue={document.title}
                        maxLength={160}
                        name="title"
                        required
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Category
                      <select
                        className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
                        defaultValue={document.category}
                        name="category"
                      >
                        {DOCUMENT_CATEGORIES.map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium">
                      Description
                      <input
                        className="mt-1 min-h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                        defaultValue={document.description ?? ""}
                        name="description"
                      />
                    </label>
                    <div className="flex justify-end gap-2 sm:col-span-3">
                      <button
                        className="min-h-9 rounded-md border border-border px-3 text-sm"
                        onClick={() => setEditing(null)}
                        type="button"
                      >
                        Cancel
                      </button>
                      <button
                        className="min-h-9 rounded-md bg-primary px-3 text-sm font-medium text-white disabled:opacity-60"
                        disabled={update.isPending}
                        type="submit"
                      >
                        Save details
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">{document.title}</h2>
                      <p className="mt-1 break-all text-sm text-secondary">{document.original_filename}</p>
                      <p className="mt-1 text-xs text-secondary">
                        {categoryLabel(document.category)} · {formatSize(document.file_size)} · Uploaded {formatDate(document.created_at)} · {document.associated_application_count} applications
                      </p>
                      {document.description && (
                        <p className="mt-1 text-sm text-secondary">{document.description}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        className="min-h-9 rounded-md border border-border px-3 text-sm"
                        disabled={downloading === document.id}
                        onClick={() => void download(document)}
                        type="button"
                      >
                        {downloading === document.id ? "Downloading..." : "Download"}
                      </button>
                      <button
                        className="min-h-9 rounded-md border border-border px-3 text-sm"
                        onClick={() => setEditing(document)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="min-h-9 rounded-md border border-error px-3 text-sm text-error"
                        onClick={() => setDeleting(document)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {documents.isSuccess && documents.data.total > 0 && (
          <div className="mt-4 flex items-center justify-between text-sm text-secondary">
            <span>{documents.data.total} document{documents.data.total === 1 ? "" : "s"}</span>
            <div className="flex items-center gap-3">
              <button
                className="rounded-md border border-border px-3 py-2 disabled:opacity-50"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                type="button"
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                className="rounded-md border border-border px-3 py-2 disabled:opacity-50"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {deleting && (
        <div
          aria-labelledby="delete-document-title"
          aria-modal="true"
          className="fixed inset-0 z-20 flex items-center justify-center bg-foreground/30 p-6"
          role="alertdialog"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-white p-6">
            <h2 className="text-lg font-semibold" id="delete-document-title">Delete document?</h2>
            <p className="mt-2 text-sm text-secondary">
              This permanently deletes “{deleting.title}” and removes its application links.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="min-h-10 rounded-md border border-border px-3 text-sm"
                disabled={remove.isPending}
                onClick={() => setDeleting(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-10 rounded-md bg-error px-3 text-sm font-medium text-white disabled:opacity-60"
                disabled={remove.isPending || !csrfToken}
                onClick={() => remove.mutate(deleting)}
                type="button"
              >
                {remove.isPending ? "Deleting..." : "Delete document"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
