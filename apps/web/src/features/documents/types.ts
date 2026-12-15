export const DOCUMENTS_QUERY_KEY = ["documents"] as const;

export const DOCUMENT_CATEGORIES = [
  ["resume", "Resume"],
  ["cover_letter", "Cover letter"],
  ["certificate", "Certificate"],
  ["portfolio", "Portfolio"],
  ["transcript", "Transcript"],
  ["recommendation_letter", "Recommendation letter"],
  ["other", "Other"],
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number][0];

export interface CareerDocument {
  id: string;
  original_filename: string;
  title: string;
  category: DocumentCategory;
  mime_type: string;
  file_size: number;
  description: string | null;
  created_at: string;
  updated_at: string;
  associated_application_count: number;
}

export interface DocumentPage {
  items: CareerDocument[];
  total: number;
  page: number;
  page_size: number;
  upload_max_size_bytes: number;
}

export interface ApplicationDocumentList {
  items: CareerDocument[];
  total: number;
  upload_max_size_bytes: number;
}

export const EXPORT_DATASETS = [
  ["applications", "Applications"],
  ["companies", "Companies"],
  ["interviews", "Interviews"],
  ["assessments", "Assessments"],
  ["tasks", "Tasks"],
  ["contacts", "Contacts"],
  ["application_status_history", "Application status history"],
  ["application_contacts", "Application-contact associations"],
] as const;

export type ExportDataset = (typeof EXPORT_DATASETS)[number][0];

export interface ExportCatalog {
  datasets: { id: ExportDataset; description: string }[];
}
