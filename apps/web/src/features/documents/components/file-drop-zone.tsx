"use client";

import { FileText, Upload } from "lucide-react";
import { useEffect, useState, type DragEvent } from "react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "../lib/document-file";

interface FileDropZoneProps {
  accept: string;
  describedBy?: string;
  disabled?: boolean;
  file: File | null;
  id: string;
  invalid?: boolean;
  label: string;
  onSelect: (files: File[]) => void;
}

/**
 * Large drop target wrapped around a native file input, so clicking, tapping,
 * and pressing Enter or Space all open the browser's file picker.
 */
export function FileDropZone({
  accept,
  describedBy,
  disabled = false,
  file,
  id,
  invalid = false,
  label,
  onSelect,
}: FileDropZoneProps) {
  const [dragging, setDragging] = useState(false);
  const selectionId = `${id}-selection`;

  useEffect(() => {
    // A file dropped beside the zone would otherwise replace the whole page.
    function blockStrayDrop(event: globalThis.DragEvent) {
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
    }
    window.addEventListener("dragover", blockStrayDrop);
    window.addEventListener("drop", blockStrayDrop);
    return () => {
      window.removeEventListener("dragover", blockStrayDrop);
      window.removeEventListener("drop", blockStrayDrop);
    };
  }, []);

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    if (disabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    if (disabled) return;
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onSelect(files);
  }

  const Icon = file ? FileText : Upload;
  return (
    <label
      className={cn(
        "relative flex min-h-40 flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
        "focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        dragging
          ? "border-primary bg-primary-light"
          : invalid
            ? "border-error bg-white"
            : "border-strong-border bg-subtle hover:border-primary",
      )}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        accept={accept}
        aria-describedby={cn(selectionId, describedBy)}
        aria-invalid={invalid || undefined}
        aria-label={label}
        className="sr-only"
        disabled={disabled}
        id={id}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          // Allows the same file to be chosen again after a correction.
          event.currentTarget.value = "";
          if (files.length > 0) onSelect(files);
        }}
        type="file"
      />
      <Icon aria-hidden="true" className="size-6 text-secondary" />
      <span className="mt-3 block max-w-full text-sm" id={selectionId}>
        {file ? (
          <>
            <span className="block font-medium text-foreground [overflow-wrap:anywhere]">
              {file.name}
            </span>
            <span className="mt-0.5 block text-xs text-secondary">
              {formatFileSize(file.size)}
            </span>
          </>
        ) : (
          <span className="font-medium text-foreground">
            Drag and drop a file here
          </span>
        )}
      </span>
      <span className="mt-2 text-sm font-medium text-primary">
        {file ? "Change file" : "or browse your files"}
      </span>
    </label>
  );
}
