const ACCEPTED_EXTENSIONS = ["pdf", "docx", "doc", "txt", "png", "jpg", "jpeg"];

export const DOCUMENT_FILE_ACCEPT = ACCEPTED_EXTENSIONS.map(
  (extension) => `.${extension}`,
).join(",");

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Returns a message when the file cannot be uploaded, otherwise null. */
export function documentFileError(
  file: File | null,
  maxSize: number,
): string | null {
  if (!file || file.size === 0) {
    return "Choose a non-empty document to upload.";
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return "Choose a PDF, DOCX, DOC, TXT, PNG, JPG, or JPEG file.";
  }
  if (file.size > maxSize) {
    return `The file must be smaller than ${formatFileSize(maxSize)}.`;
  }
  return null;
}
