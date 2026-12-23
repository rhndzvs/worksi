import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { ApplicationDocumentsSection } from "./application-documents-section";
import type { ApplicationDocumentList, CareerDocument, DocumentPage } from "../types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/applications/application-1",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

const user = {
  id: "c2f577f5-73d4-45f2-8234-74f9b9ae1d29",
  name: "Alex Jobseeker",
  email: "alex@example.com",
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
};

const documentRecord: CareerDocument = {
  id: "document-1",
  original_filename: "resume.pdf",
  title: "Current resume",
  category: "resume",
  mime_type: "application/pdf",
  file_size: 1200,
  description: null,
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
  associated_application_count: 1,
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function appDocumentList(items: CareerDocument[] = []): ApplicationDocumentList {
  return { items, total: items.length, upload_max_size_bytes: 10 * 1024 * 1024 };
}

function documentPage(items: CareerDocument[]): DocumentPage {
  return {
    items,
    total: items.length,
    page: 1,
    page_size: 100,
    upload_max_size_bytes: 10 * 1024 * 1024,
  };
}

describe("application documents", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.stubGlobal("File", window.File);
    vi.stubGlobal("FormData", window.FormData);
  });

  it("associates an existing document without uploading a duplicate", async () => {
    let linked = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-app-docs" });
      }
      if (url.endsWith("/applications/application-1/documents") && init?.method === "POST") {
        linked = true;
        return jsonResponse(documentRecord, 201);
      }
      if (url.endsWith("/applications/application-1/documents")) {
        return jsonResponse(appDocumentList(linked ? [documentRecord] : []));
      }
      if (url.includes("/documents?page=1&page_size=100")) {
        return jsonResponse(documentPage([documentRecord]));
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <AuthProvider>
        <ApplicationDocumentsSection applicationId="application-1" />
      </AuthProvider>,
    );

    expect(await screen.findByText("No documents associated with this application.")).toBeVisible();
    const addButton = screen.getByRole("button", { name: "Add document" });
    await waitFor(() => expect(addButton).toBeEnabled());
    fireEvent.click(addButton);
    fireEvent.change(screen.getByLabelText("Existing document"), {
      target: { value: "document-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Associate document" }));
    expect(await screen.findByText("Current resume")).toBeVisible();
    const association = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/applications/application-1/documents") &&
        init?.method === "POST",
    );
    expect(JSON.parse(String(association?.[1]?.body))).toEqual({
      document_id: "document-1",
    });
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH"),
    ).toBe(false);
  });

  it("validates and uploads a new document directly to the application", async () => {
    let uploadedBody: BodyInit | null | undefined;
    let attempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) {
        return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-app-upload" });
      }
      if (url.endsWith("/applications/application-1/documents/upload") && init?.method === "POST") {
        attempts += 1;
        uploadedBody = init.body;
        return attempts === 1
          ? jsonResponse({ detail: "Storage is unavailable." }, 503)
          : jsonResponse(documentRecord, 201);
      }
      if (url.endsWith("/applications/application-1/documents")) {
        return jsonResponse(appDocumentList(attempts > 1 ? [documentRecord] : []));
      }
      if (url.includes("/documents?page=1&page_size=100")) {
        return jsonResponse(documentPage([]));
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <AuthProvider>
        <ApplicationDocumentsSection applicationId="application-1" />
      </AuthProvider>,
    );

    const addButton = await screen.findByRole("button", { name: "Add document" });
    await waitFor(() => expect(addButton).toBeEnabled());
    fireEvent.click(addButton);
    fireEvent.click(screen.getByRole("button", { name: "Upload document" }));
    const dialog = screen.getByRole("dialog", { name: "Upload document" });
    const save = within(dialog).getByRole("button", { name: "Save document" });

    fireEvent.change(within(dialog).getByLabelText("Document file"), {
      target: { files: [new window.File(["bad"], "resume.exe")] },
    });
    fireEvent.click(save);
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Choose a PDF");
    expect(attempts).toBe(0);

    fireEvent.drop(within(dialog).getByText("resume.exe").closest("label")!, {
      dataTransfer: { files: [new window.File(["%PDF-1.7"], "resume.pdf")] },
    });
    fireEvent.change(within(dialog).getByLabelText("Title (optional)"), {
      target: { value: "Current resume" },
    });
    fireEvent.click(save);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Storage is unavailable.",
    );
    expect(within(dialog).getByText("resume.pdf")).toBeVisible();
    expect(within(dialog).getByLabelText("Title (optional)")).toHaveValue(
      "Current resume",
    );

    fireEvent.click(save);
    expect(await screen.findByText("Current resume")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(addButton).toHaveFocus();
    expect(addButton).toHaveTextContent("Add document");
    expect((uploadedBody as FormData).get("file")).toBeInstanceOf(File);
    expect((uploadedBody as FormData).get("category")).toBe("resume");
    expect((uploadedBody as FormData).get("title")).toBe("Current resume");
  });
});
