"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiDownload, apiRequest, saveDownload } from "../../auth/lib/api";
import {
  APPLICATION_QUERY_KEY,
} from "../../applications/types";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENTS_QUERY_KEY,
  type ApplicationDocumentList,
  type CareerDocument,
  type DocumentPage,
} from "../types";

const ACCEPTED_EXTENSIONS = new Set([
  "pdf", "docx", "doc", "txt", "png", "jpg", "jpeg",
]);

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ApplicationDocumentsSection({
  applicationId,
}: {
  applicationId: string;
}) {
  const { csrfToken } = useAuth();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDocument, setSelectedDocument] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const base = `/applications/${applicationId}/documents`;

  const documents = useQuery<ApplicationDocumentList>({
    queryKey: [...DOCUMENTS_QUERY_KEY, "application", applicationId],
    queryFn: async () => (await apiRequest<ApplicationDocumentList>(base)).data,
    retry: false,
  });
  const available = useQuery<DocumentPage>({
    queryKey: [...DOCUMENTS_QUERY_KEY, "available", search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: "1", page_size: "100" });
      if (search.trim()) params.set("search", search.trim());
      return (await apiRequest<DocumentPage>(`/documents?${params}`)).data;
    },
    retry: false,
  });

  const invalidateDocuments = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: [...APPLICATION_QUERY_KEY, applicationId] }),
  ]);
  const associate = useMutation({
    mutationFn: async (documentId: string) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerDocument>(base, {
        method: "POST",
        body: { document_id: documentId },
        csrfToken,
      });
    },
    onSuccess: async () => {
      setSelectedDocument("");
      setError(null);
      await invalidateDocuments();
    },
    onError: (reason) => setError(message(reason, "Unable to associate this document.")),
  });
  const upload = useMutation({
    mutationFn: async (form: FormData) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<CareerDocument>(`${base}/upload`, {
        method: "POST",
        body: form,
        csrfToken,
      });
    },
    onSuccess: async () => {
      setSelectedFile(null);
      setFormOpen(false);
      setError(null);
      await invalidateDocuments();
    },
    onError: (reason) => setError(message(reason, "Unable to upload and associate this document.")),
  });
  const disassociate = useMutation({
    mutationFn: async (document: CareerDocument) => {
      if (!csrfToken) throw new ApiError("Your session has expired. Please sign in again.", 401);
      return apiRequest<void>(`${base}/${document.id}`, {
        method: "DELETE",
        csrfToken,
      });
    },
    onSuccess: async () => {
      setError(null);
      await invalidateDocuments();
    },
    onError: (reason) => setError(message(reason, "Unable to remove this association.")),
  });

  const associated = documents.data?.items ?? [];
  const linkedIds = new Set(associated.map((document) => document.id));
  const options = (available.data?.items ?? []).filter(
    (document) => !linkedIds.has(document.id),
  );
  const uploadLimit = documents.data?.upload_max_size_bytes ?? 10 * 1024 * 1024;

  async function download(document: CareerDocument) {
    setDownloading(document.id);
    setError(null);
    try {
      const blob = await apiDownload(`/documents/${document.id}/download`);
      saveDownload(blob, document.original_filename);
    } catch (reason) {
      setError(message(reason, "Unable to download this document."));
    } finally {
      setDownloading(null);
    }
  }

  function submitUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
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
    const form = new FormData();
    form.set("file", selectedFile);
    form.set("category", String(data.get("category") ?? "other"));
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (title) form.set("title", title);
    if (description) form.set("description", description);
    setError(null);
    upload.mutate(form);
  }

  return (
    <section
      aria-labelledby="application-documents-heading"
      className="mt-10 border-t border-border pt-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" id="application-documents-heading">
          Documents
        </h2>
        <button
          className="min-h-9 rounded-md border border-border px-3 text-sm font-medium hover:bg-subtle disabled:opacity-60"
          disabled={!csrfToken}
          onClick={() => {
            setFormOpen((value) => !value);
            setError(null);
          }}
          type="button"
        >
          {formOpen ? "Close document options" : "Add document"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-error" role="alert">{error}</p>}
      {documents.isLoading && <p className="mt-3 text-sm text-secondary" role="status">Loading documents...</p>}
      {documents.isError && <p className="mt-3 text-sm text-error" role="alert">Unable to load application documents.</p>}
      {documents.isSuccess && associated.length === 0 && (
        <p className="mt-3 text-sm text-secondary">No documents associated with this application.</p>
      )}
      {associated.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {associated.map((document) => (
            <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={document.id}>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{document.title}</span>
                <span className="block break-all text-xs text-secondary">
                  {document.original_filename} · {formatSize(document.file_size)}
                </span>
              </span>
              <span className="flex gap-3">
                <button
                  className="text-sm text-primary disabled:opacity-60"
                  disabled={downloading === document.id}
                  onClick={() => void download(document)}
                  type="button"
                >
                  {downloading === document.id ? "Downloading..." : "Download"}
                </button>
                <button
                  className="text-sm text-error"
                  onClick={() => {
                    if (window.confirm(`Remove "${document.title}" from this application?`)) {
                      disassociate.mutate(document);
                    }
                  }}
                  type="button"
                >
                  Remove link
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <div className="mt-4 grid gap-5 rounded-lg border border-border bg-white p-4">
          <form
            className="grid gap-3 sm:grid-cols-[1fr_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              if (!selectedDocument) {
                setError("Select an existing document first.");
                return;
              }
              associate.mutate(selectedDocument);
            }}
          >
            <label className="text-sm font-medium">
              Associate an existing document
              <input
                className="mt-2 min-h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title or filename"
                value={search}
              />
              <select
                aria-label="Existing document"
                className="mt-2 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
                onChange={(event) => setSelectedDocument(event.target.value)}
                value={selectedDocument}
              >
                <option value="">Select a document</option>
                {options.map((document) => (
                  <option key={document.id} value={document.id}>
                    {document.title} — {document.original_filename}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="min-h-10 self-end rounded-md border border-border px-3 text-sm disabled:opacity-60"
              disabled={!selectedDocument || associate.isPending || !csrfToken}
              type="submit"
            >
              {associate.isPending ? "Associating..." : "Associate document"}
            </button>
          </form>

          <form
            className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2"
            onSubmit={submitUpload}
          >
            <p className="text-sm font-semibold sm:col-span-2">Or upload and associate a new document</p>
            <label className="text-sm font-medium">
              File
              <input
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
                aria-label="Document file"
                className="mt-2 block w-full text-sm text-secondary"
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
              <input
                className="mt-2 min-h-10 w-full rounded-md border border-border px-3 text-sm"
                name="description"
              />
            </label>
            <div className="flex justify-end sm:col-span-2">
              <button
                className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white disabled:opacity-60"
                disabled={upload.isPending || !csrfToken}
                type="submit"
              >
                {upload.isPending ? "Uploading..." : "Upload and associate"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
