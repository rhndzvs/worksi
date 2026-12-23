import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../auth/components/auth-provider";
import { DocumentLibraryPage } from "./document-library-page";
import type { CareerDocument, DocumentPage } from "../types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/documents",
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

function documentPage(items: CareerDocument[] = []): DocumentPage {
  return {
    items,
    total: items.length,
    page: 1,
    page_size: 20,
    upload_max_size_bytes: 10 * 1024 * 1024,
  };
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function mockApi(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return jsonResponse(user, 200, { "X-CSRF-Token": "csrf-documents" });
    }
    return handler(url, init);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function selectAction(action: string) {
  fireEvent.click(
    screen.getByRole("button", { name: "More actions for Current resume" }),
  );
  fireEvent.click(screen.getByRole("menuitem", { name: action }));
}

async function openUploadDialog() {
  const button = await screen.findByRole("button", { name: "Upload document" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  return screen.getByRole("dialog", { name: "Upload document" });
}

describe("document library", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.stubGlobal("File", window.File);
    vi.stubGlobal("FormData", window.FormData);
  });

  it("validates file type and uploads metadata as multipart data", async () => {
    let uploadedBody: BodyInit | null | undefined;
    const fetchMock = mockApi((url, init) => {
      if (url.includes("/documents?")) return jsonResponse(documentPage());
      if (url.endsWith("/documents") && init?.method === "POST") {
        uploadedBody = init.body;
        return jsonResponse(documentRecord, 201);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    const uploadButton = await screen.findByRole("button", { name: "Upload document" });
    await waitFor(() => expect(uploadButton).toBeEnabled());
    fireEvent.click(uploadButton);
    fireEvent.change(screen.getByLabelText("Document file"), {
      target: { files: [new window.File(["bad"], "resume.exe")] },
    });
    fireEvent.submit(screen.getByLabelText("Document file").closest("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose a PDF");
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "POST"),
    ).toBe(false);

    fireEvent.change(screen.getByLabelText("Document file"), {
      target: { files: [new window.File(["%PDF-1.7"], "resume.pdf")] },
    });
    fireEvent.change(screen.getByLabelText("Title (optional)"), {
      target: { value: "Product resume" },
    });
    fireEvent.submit(screen.getByLabelText("Document file").closest("form")!);

    await screen.findByText("Document uploaded.");
    expect(uploadedBody).toBeInstanceOf(FormData);
    expect((uploadedBody as FormData).get("title")).toBe("Product resume");
    expect((uploadedBody as FormData).get("category")).toBe("resume");
  });

  it("searches, edits metadata, and asks before deleting a document", async () => {
    const fetchMock = mockApi((url, init) => {
      if (url.includes("/documents?")) {
        return jsonResponse(documentPage([documentRecord]));
      }
      if (url.endsWith("/documents/document-1") && init?.method === "PATCH") {
        return jsonResponse({ ...documentRecord, title: "Updated resume" });
      }
      if (url.endsWith("/documents/document-1") && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    expect(await screen.findByText("Current resume")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Search documents"), {
      target: { value: "resume" },
    });
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes("search=resume"))).toBe(true);
    });
    expect(await screen.findByText("Current resume")).toBeVisible();

    selectAction("Edit");
    expect(screen.getByLabelText("Title", { selector: "input" })).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Title", { selector: "input" }), {
      target: { value: "Updated resume" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    await screen.findByText("Document details updated.");
    expect(
      screen.getByRole("button", { name: "More actions for Current resume" }),
    ).toHaveFocus();
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          String(url).endsWith("/documents/document-1") && init?.method === "PATCH",
      ),
    ).toBe(true);

    selectAction("Delete");
    expect(screen.getByRole("alertdialog")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE"),
    ).toBe(false);
    selectAction("Delete");
    fireEvent.click(screen.getByRole("button", { name: "Delete document" }));
    await screen.findByText("Document deleted.");
  });

  it("shows one details line and keeps the filename and description available", async () => {
    mockApi((url) => {
      if (url.includes("/documents?")) {
        return jsonResponse(
          documentPage([{ ...documentRecord, description: "Tailored for product roles." }]),
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    expect(
      await screen.findByText(/^Resume · 1 KB · Uploaded .+ · 1 application$/),
    ).toBeVisible();
    expect(
      screen.getByText("resume.pdf · Tailored for product roles."),
    ).toBeVisible();
    selectAction("Show details");
    expect(screen.getByText("resume.pdf")).toBeVisible();
    expect(screen.getByText("Tailored for product roles.")).toBeVisible();
    selectAction("Hide details");
    expect(screen.queryByText("resume.pdf")).not.toBeInTheDocument();
  });

  it("accepts a dropped file and keeps the entered values when the upload fails", async () => {
    let attempts = 0;
    let uploadedBody: BodyInit | null | undefined;
    mockApi((url, init) => {
      if (url.includes("/documents?")) return jsonResponse(documentPage());
      if (url.endsWith("/documents") && init?.method === "POST") {
        attempts += 1;
        uploadedBody = init.body;
        return attempts === 1
          ? jsonResponse({ detail: "Storage is unavailable." }, 503)
          : jsonResponse(documentRecord, 201);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    const dialog = await openUploadDialog();
    const dropZone = screen.getByText("Drag and drop a file here").closest("label")!;
    const first = new window.File(["%PDF-1.7"], "first.pdf");
    const second = new window.File(["%PDF-1.7"], "second.pdf");

    fireEvent.drop(dropZone, { dataTransfer: { files: [first, second] } });
    expect(screen.getByRole("alert")).toHaveTextContent("Choose one file at a time.");
    fireEvent.drop(dropZone, { dataTransfer: { files: [first] } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(within(dialog).getByText("first.pdf")).toBeVisible();
    expect(within(dialog).getByText("1 KB")).toBeVisible();
    expect(within(dialog).getByText("Change file")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Title (optional)"), {
      target: { value: "Product resume" },
    });
    fireEvent.change(within(dialog).getByLabelText("Category"), {
      target: { value: "portfolio" },
    });
    fireEvent.change(screen.getByLabelText("Description (optional)"), {
      target: { value: "Spring version" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save document" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Storage is unavailable.");
    expect(dialog).toBeVisible();
    expect(within(dialog).getByText("first.pdf")).toBeVisible();
    expect(screen.getByLabelText("Title (optional)")).toHaveValue("Product resume");
    expect(within(dialog).getByLabelText("Category")).toHaveValue("portfolio");
    expect(screen.getByLabelText("Description (optional)")).toHaveValue("Spring version");

    fireEvent.click(screen.getByRole("button", { name: "Save document" }));
    await screen.findByText("Document uploaded.");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const body = uploadedBody as FormData;
    expect((body.get("file") as File).name).toBe("first.pdf");
    expect(body.get("category")).toBe("portfolio");
    expect(body.get("description")).toBe("Spring version");
  });

  it("rejects empty and oversized files before uploading", async () => {
    const fetchMock = mockApi((url) => {
      if (url.includes("/documents?")) {
        return jsonResponse({ ...documentPage(), upload_max_size_bytes: 2048 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    await openUploadDialog();
    const input = screen.getByLabelText("Document file");
    fireEvent.click(screen.getByRole("button", { name: "Save document" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a non-empty document");
    expect(input).toHaveFocus();
    await screen.findByText(/up to 2 KB/);
    fireEvent.change(input, {
      target: { files: [new window.File(["x".repeat(2049)], "large.pdf")] },
    });
    expect(screen.getByRole("alert")).toHaveTextContent("must be smaller than 2 KB");
    fireEvent.click(screen.getByRole("button", { name: "Save document" }));
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "POST"),
    ).toBe(false);
  });

  it("keeps description line breaks and leaves an unchanged description alone", async () => {
    // Multipart uploads store Windows line breaks.
    const stored = { ...documentRecord, description: "First line\r\nSecond line" };
    const updates: Record<string, unknown>[] = [];
    mockApi((url, init) => {
      if (url.includes("/documents?")) return jsonResponse(documentPage([stored]));
      if (init?.method === "PATCH") {
        updates.push(JSON.parse(String(init.body)));
        return jsonResponse(stored);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <AuthProvider>
        <DocumentLibraryPage />
      </AuthProvider>,
    );

    async function save(description?: string) {
      selectAction("Edit");
      const field = screen.getByLabelText("Description");
      expect(field.tagName).toBe("TEXTAREA");
      expect(field).toHaveValue("First line\nSecond line");
      if (description !== undefined) {
        fireEvent.change(field, { target: { value: description } });
      }
      const button = screen.getByRole("button", { name: "Save details" });
      await waitFor(() => expect(button).toBeEnabled());
      fireEvent.click(button);
      await waitFor(() => expect(button).not.toBeInTheDocument());
    }

    await screen.findByText("Current resume");
    await save();
    await save("First line\n\nThird line");
    await save("");
    expect(updates[0]).toEqual({ title: "Current resume", category: "resume" });
    expect(updates[1].description).toBe("First line\n\nThird line");
    expect(updates[2].description).toBeNull();
  });
});
