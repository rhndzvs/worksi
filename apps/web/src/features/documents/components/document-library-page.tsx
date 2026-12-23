"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FilterField } from "@/components/shared/filter-field";
import { FormField } from "@/components/shared/form-field";
import { LoadingState } from "@/components/shared/loading-state";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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

  function submitUpload(event: FormEvent<HTMLFormElement>) {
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
    <PageContainer className="space-y-6 sm:space-y-8" width="wide">
      <PageHeader
        actions={
          <Button
            disabled={!csrfToken}
            onClick={() => {
              setUploadOpen((value) => !value);
              setError(null);
            }}
            type="button"
            variant={uploadOpen ? "outline" : "primary"}
          >
            <Plus aria-hidden="true" className="size-4" />
            {uploadOpen ? "Close upload form" : "Upload document"}
          </Button>
        }
        title="Documents"
      />

      {error && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="rounded-lg border border-success/20 bg-success-background px-3 py-2 text-sm text-success"
          role="status"
        >
          {notice}
        </p>
      )}

      {uploadOpen && (
        <Card className="p-4 sm:p-6">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={submitUpload}
            ref={formRef}
          >
            <h2 className="text-base font-semibold text-foreground sm:col-span-2">
              Upload a document
            </h2>
            <FormField
              description={`PDF, DOCX, DOC, TXT, PNG, JPG, or JPEG · up to ${formatSize(uploadLimit)}`}
              id="document-file"
              label="Document file"
            >
              <input
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
                aria-label="Document file"
                className="block w-full text-sm text-secondary file:mr-3 file:min-h-10 file:rounded-lg file:border file:border-border file:bg-white file:px-3 file:text-sm file:font-medium file:text-foreground hover:file:bg-subtle"
                id="document-file"
                name="file"
                onChange={(event) => setSelectedFile(event.currentTarget.files?.[0] ?? null)}
                required
                type="file"
              />
            </FormField>
            <FormField id="upload-document-title" label="Title (optional)">
              <Input
                id="upload-document-title"
                maxLength={160}
                name="title"
                placeholder="Defaults to the file name"
              />
            </FormField>
            <FormField id="upload-document-category" label="Category">
              <Select defaultValue="resume" id="upload-document-category" name="category">
                {DOCUMENT_CATEGORIES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </FormField>
            <FormField
              className="sm:col-span-2"
              id="upload-document-description"
              label="Description (optional)"
            >
              <Textarea id="upload-document-description" name="description" rows={2} />
            </FormField>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button
                onClick={() => setUploadOpen(false)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={!csrfToken}
                loading={upload.isPending}
                type="submit"
              >
                {upload.isPending ? "Uploading..." : "Save document"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <section aria-label="Document library" className="space-y-4">
        <div className="mb-6 rounded-xl border border-border bg-white p-4 sm:mb-8 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_180px_auto]">
            <FilterField htmlFor="documents-search" label="Search documents">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  className="pl-9"
                  id="documents-search"
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Title or filename"
                  type="search"
                  value={search}
                />
              </div>
            </FilterField>
            <FilterField htmlFor="documents-category" label="Category">
              <Select
                id="documents-category"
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
              </Select>
            </FilterField>
            <FilterField htmlFor="documents-sort" label="Sort">
              <Select
                id="documents-sort"
                onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
                value={sortBy}
              >
                <option value="created_at">Upload date</option>
                <option value="title">Title</option>
                <option value="file_size">File size</option>
              </Select>
            </FilterField>
            <div>
              <span
                aria-hidden="true"
                className="mb-1.5 block text-xs font-medium text-secondary"
              >
                Order
              </span>
              <Button
                aria-label={`Sort ${sortOrder === "desc" ? "ascending" : "descending"}`}
                className="w-full"
                onClick={() => setSortOrder((order) => order === "desc" ? "asc" : "desc")}
                type="button"
                variant="outline"
              >
                {sortOrder === "desc" ? (
                  <ArrowDown aria-hidden="true" className="size-4" />
                ) : (
                  <ArrowUp aria-hidden="true" className="size-4" />
                )}
                {sortOrder === "desc" ? "Newest first" : "Oldest first"}
              </Button>
            </div>
          </div>
        </div>

        {documents.isLoading && <LoadingState label="Loading documents..." />}
        {documents.isError && (
          <ErrorState
            onRetry={() => {
              void documents.refetch();
            }}
            retrying={documents.isFetching}
            title="Unable to load documents."
          />
        )}
        {documents.isSuccess && items.length === 0 && (
          <EmptyState
            description="Upload a resume or another career document to keep it ready for your applications."
            icon={<FileText aria-hidden="true" className="size-4" />}
            title="No documents yet"
          />
        )}
        {items.length > 0 && (
          <Card>
            <ul className="divide-y divide-border px-4 sm:px-5">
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
                      <FormField id={`edit-document-title-${document.id}`} label="Title">
                        <Input
                          defaultValue={document.title}
                          id={`edit-document-title-${document.id}`}
                          maxLength={160}
                          name="title"
                          required
                        />
                      </FormField>
                      <FormField
                        id={`edit-document-category-${document.id}`}
                        label="Category"
                      >
                        <Select
                          defaultValue={document.category}
                          id={`edit-document-category-${document.id}`}
                          name="category"
                        >
                          {DOCUMENT_CATEGORIES.map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </Select>
                      </FormField>
                      <FormField
                        id={`edit-document-description-${document.id}`}
                        label="Description"
                      >
                        <Input
                          defaultValue={document.description ?? ""}
                          id={`edit-document-description-${document.id}`}
                          name="description"
                        />
                      </FormField>
                      <div className="flex justify-end gap-2 sm:col-span-3">
                        <Button
                          onClick={() => setEditing(null)}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          Cancel
                        </Button>
                        <Button loading={update.isPending} size="sm" type="submit">
                          Save details
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-sm font-semibold text-foreground">
                            {document.title}
                          </h2>
                          <Badge variant="outline">
                            {categoryLabel(document.category)}
                          </Badge>
                        </div>
                        <p className="mt-1 break-all text-sm text-secondary">
                          {document.original_filename}
                        </p>
                        <p className="mt-1 text-xs text-secondary">
                          {formatSize(document.file_size)} · Uploaded {formatDate(document.created_at)} ·{" "}
                          {document.associated_application_count}{" "}
                          {document.associated_application_count === 1
                            ? "application"
                            : "applications"}
                        </p>
                        {document.description && (
                          <p className="mt-1 text-sm text-secondary">
                            {document.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          disabled={downloading === document.id}
                          onClick={() => void download(document)}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          <Download aria-hidden="true" className="size-4" />
                          {downloading === document.id ? "Downloading..." : "Download"}
                        </Button>
                        <Button
                          onClick={() => setEditing(document)}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                          Edit
                        </Button>
                        <Button
                          onClick={() => setDeleting(document)}
                          size="sm"
                          type="button"
                          variant="destructive-outline"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {documents.isSuccess && documents.data.total > 0 && (
          <nav
            aria-label="Document pages"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-secondary">
              {documents.data.total} document{documents.data.total === 1 ? "" : "s"} ·
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                size="sm"
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
                size="sm"
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </div>
          </nav>
        )}
      </section>

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel="Delete document"
        description={
          <>
            This permanently deletes “{deleting?.title}” and removes its application
            links.
          </>
        }
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
        open={deleting !== null}
        pending={remove.isPending}
        pendingLabel="Deleting..."
        title="Delete document?"
      />
    </PageContainer>
  );
}
