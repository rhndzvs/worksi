from enum import StrEnum


class ExportDataset(StrEnum):
    APPLICATIONS = "applications"
    COMPANIES = "companies"
    INTERVIEWS = "interviews"
    ASSESSMENTS = "assessments"
    TASKS = "tasks"
    CONTACTS = "contacts"
    APPLICATION_STATUS_HISTORY = "application_status_history"
    APPLICATION_CONTACTS = "application_contacts"


EXPORT_DATASETS: dict[ExportDataset, str] = {
    ExportDataset.APPLICATIONS: "Applications and their company and role details.",
    ExportDataset.COMPANIES: "Companies saved in your account.",
    ExportDataset.INTERVIEWS: "Interviews and their application IDs.",
    ExportDataset.ASSESSMENTS: "Assessments and their application IDs.",
    ExportDataset.TASKS: "Career tasks, including tasks without an application.",
    ExportDataset.CONTACTS: "Contacts saved in your account.",
    ExportDataset.APPLICATION_STATUS_HISTORY: "Application status changes.",
    ExportDataset.APPLICATION_CONTACTS: "Application-to-contact associations.",
}
