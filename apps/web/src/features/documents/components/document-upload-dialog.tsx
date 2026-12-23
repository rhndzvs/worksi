"use client";

import { useState, type FormEvent } from "react";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  DOCUMENT_FILE_ACCEPT,
  documentFileError,
  formatFileSize,
} from "../lib/document-file";
import { DOCUMENT_CATEGORIES } from "../types";
import { FileDropZone } from "./file-drop-zone";

interface DocumentUploadDialogProps {
  description?: string;
  disabled: boolean;
  error: string | null;
  maxSize: number;
  onClose: () => void;
  onSubmit: (payload: FormData) => void;
  pending: boolean;
}

export function DocumentUploadDialog({
  description = "Add a file to your library so you can reuse it across applications.",
  disabled,
  error,
  maxSize,
  onClose,
  onSubmit,
  pending,
}: DocumentUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  function selectFile(files: File[]) {
    if (files.length > 1) {
      setFileError("Choose one file at a time.");
      return;
    }
    setFile(files[0]);
    setFileError(documentFileError(files[0], maxSize));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const invalidFile = documentFileError(file, maxSize);
    setFileError(invalidFile);
    if (!file || invalidFile) {
      document.getElementById("document-file")?.focus();
      return;
    }
    const form = new FormData(event.currentTarget);
    const payload = new FormData();
    payload.set("file", file);
    payload.set("category", String(form.get("category") ?? "other"));
    const title = String(form.get("title") ?? "").trim();
    const details = String(form.get("description") ?? "").trim();
    if (title) payload.set("title", title);
    if (details) payload.set("description", details);
    onSubmit(payload);
  }

  // Closing mid-upload would discard the entered values if the upload failed.
  function close() {
    if (!pending) onClose();
  }

  return (
    <Dialog
      description={description}
      onClose={close}
      open
      title="Upload document"
    >
      <form className="grid gap-4" onSubmit={submit}>
        <FormField
          description={`PDF, DOCX, DOC, TXT, PNG, JPG, or JPEG · up to ${formatFileSize(maxSize)}`}
          error={fileError ?? undefined}
          id="document-file"
          label="Document file"
        >
          <FileDropZone
            accept={DOCUMENT_FILE_ACCEPT}
            describedBy={cn(
              "document-file-description",
              fileError && "document-file-error",
            )}
            disabled={pending}
            file={file}
            id="document-file"
            invalid={Boolean(fileError)}
            label="Document file"
            onSelect={selectFile}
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
          <Select
            defaultValue="resume"
            id="upload-document-category"
            name="category"
          >
            {DOCUMENT_CATEGORIES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          id="upload-document-description"
          label="Description (optional)"
        >
          <Textarea
            id="upload-document-description"
            name="description"
            rows={2}
          />
        </FormField>
        {error && (
          <p
            className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            disabled={pending}
            onClick={close}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
          <Button disabled={disabled} loading={pending} type="submit">
            {pending ? "Uploading..." : "Save document"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
