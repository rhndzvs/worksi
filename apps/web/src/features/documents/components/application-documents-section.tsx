"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiDownload, apiRequest, saveDownload } from "../../auth/lib/api";
import {
  APPLICATION_QUERY_KEY,
} from "../../applications/types";
import {
  DOCUMENTS_QUERY_KEY,
  type ApplicationDocumentList,
  type CareerDocument,
  type DocumentPage,
} from "../types";
import { formatFileSize } from "../lib/document-file";
import { DocumentUploadDialog } from "./document-upload-dialog";

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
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
  const [uploadOpen, setUploadOpen] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CareerDocument | null>(null);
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
      // The upload button closes with the panel, so return focus to its opener.
      flushSync(() => {
        setUploadOpen(false);
        setFormOpen(false);
      });
      addButtonRef.current?.focus();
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
      setRemoving(null);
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

  return (
    <section
      aria-labelledby="application-documents-heading"
      className="mt-10 border-t border-border pt-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground" id="application-documents-heading">
          Documents
        </h2>
        <Button
          disabled={!csrfToken}
          onClick={() => {
            setFormOpen((value) => !value);
            setError(null);
          }}
          ref={addButtonRef}
          size="sm"
          type="button"
          variant={formOpen ? "outline" : "primary"}
        >
          <Plus aria-hidden="true" className="size-4" />
          {formOpen ? "Close document options" : "Add document"}
        </Button>
      </div>
      {error && !uploadOpen && (
        <p
          className="mt-3 rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}
      {documents.isLoading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-secondary" role="status">
          Loading documents...
        </p>
      )}
      {documents.isError && (
        <p className="mt-3 text-sm text-error" role="alert">
          Unable to load application documents.
        </p>
      )}
      {documents.isSuccess && associated.length === 0 && (
        <p className="mt-3 text-sm text-secondary">
          No documents associated with this application.
        </p>
      )}
      {associated.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {associated.map((document) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-3"
              key={document.id}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">
                  {document.title}
                </span>
                <span className="block break-all text-xs text-secondary">
                  {document.original_filename} · {formatFileSize(document.file_size)}
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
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
                  onClick={() => setRemoving(document)}
                  size="sm"
                  type="button"
                  variant="destructive-outline"
                >
                  Remove link
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <div className="mt-4 grid gap-5 rounded-xl border border-border bg-white p-4 sm:p-5">
          <form
            className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              if (!selectedDocument) {
                setError("Select an existing document first.");
                return;
              }
              associate.mutate(selectedDocument);
            }}
          >
            <FormField id="application-document-existing" label="Existing document">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  aria-label="Search documents"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by title or filename"
                  type="search"
                  value={search}
                />
                <Select
                  aria-label="Existing document"
                  id="application-document-existing"
                  onChange={(event) => setSelectedDocument(event.target.value)}
                  value={selectedDocument}
                >
                  <option value="">Select a document</option>
                  {options.map((document) => (
                    <option key={document.id} value={document.id}>
                      {document.title} — {document.original_filename}
                    </option>
                  ))}
                </Select>
              </div>
            </FormField>
            <Button
              disabled={!selectedDocument || !csrfToken}
              loading={associate.isPending}
              type="submit"
              variant="outline"
            >
              {associate.isPending ? "Associating..." : "Associate document"}
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground">
              Or upload and associate a new document
            </h3>
            <Button
              disabled={!csrfToken}
              onClick={() => {
                setError(null);
                setUploadOpen(true);
              }}
              type="button"
              variant="outline"
            >
              <Upload aria-hidden="true" className="size-4" />
              Upload document
            </Button>
          </div>
        </div>
      )}

      {uploadOpen && (
        <DocumentUploadDialog
          description="Add a file to your library and link it to this application."
          disabled={!csrfToken}
          error={error}
          maxSize={uploadLimit}
          onClose={() => {
            setError(null);
            setUploadOpen(false);
          }}
          onSubmit={(payload) => {
            setError(null);
            upload.mutate(payload);
          }}
          pending={upload.isPending}
        />
      )}

      <ConfirmDialog
        confirmDisabled={!csrfToken}
        confirmLabel="Remove link"
        description={
          <>
            This removes the link between “{removing?.title}” and this application. The
            document stays in your library.
          </>
        }
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) disassociate.mutate(removing);
        }}
        open={removing !== null}
        pending={disassociate.isPending}
        pendingLabel="Removing..."
        title="Remove document link?"
      />
    </section>
  );
}
