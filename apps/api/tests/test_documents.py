import csv
import io
import tempfile
import zipfile
from uuid import UUID, uuid4

import httpx
import pytest
from sqlalchemy import func, select

from app.core.export_types import ExportDataset
from app.models import (
    ApplicationDocument,
    Document,
    Task,
    User,
)
from app.services.document_storage import LocalFilesystemStorage

ORIGIN = "http://localhost:3000"
AUTH_URL = "/api/v1/auth/register"
APPLICATIONS_URL = "/api/v1/applications"
DOCUMENTS_URL = "/api/v1/documents"
EXPORTS_URL = "/api/v1/exports"
ALL_DATASETS = [item.value for item in ExportDataset]


async def register(client: httpx.AsyncClient) -> str:
    response = await client.post(
        AUTH_URL,
        json={
            "name": "Document Tester",
            "email": f"document-{uuid4().hex}@example.com",
            "password": "a-very-long-password-123",
        },
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 201, response.text
    me = await client.get("/api/v1/auth/me")
    return me.headers["x-csrf-token"]


def headers(csrf_token: str) -> dict[str, str]:
    return {"Origin": ORIGIN, "X-CSRF-Token": csrf_token}


async def create_application(
    client: httpx.AsyncClient,
    csrf_token: str,
    *,
    job_title: str = "Software Engineer",
) -> str:
    response = await client.post(
        APPLICATIONS_URL,
        json={
            "company_name": "Documents Example Co",
            "job_title": job_title,
            "employment_type": "full_time",
            "work_arrangement": "remote",
            "status": "applied",
        },
        headers=headers(csrf_token),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


async def upload_document(
    client: httpx.AsyncClient,
    csrf_token: str,
    *,
    filename: str = "resume.pdf",
    content: bytes = b"%PDF-1.7\nprivate test data",
    category: str = "resume",
    url: str = DOCUMENTS_URL,
) -> httpx.Response:
    return await client.post(
        url,
        data={"category": category},
        files={"file": (filename, content, "application/octet-stream")},
        headers=headers(csrf_token),
    )


@pytest.mark.anyio
async def test_document_upload_validation_metadata_and_private_download(
    client, db_session, tmp_path
):
    csrf_token = await register(client)
    uploaded = await upload_document(
        client,
        csrf_token,
        filename=r"C:\Users\Tester\resume.pdf",
        content=b"%PDF-1.7\nprivate bytes",
    )
    assert uploaded.status_code == 201, uploaded.text
    document = uploaded.json()
    assert document["original_filename"] == "resume.pdf"
    assert document["title"] == "resume"
    assert document["category"] == "resume"
    assert document["mime_type"] == "application/pdf"
    assert document["file_size"] == len(b"%PDF-1.7\nprivate bytes")
    assert "storage_key" not in document
    assert "storage_path" not in document

    updated = await client.patch(
        f"{DOCUMENTS_URL}/{document['id']}",
        json={
            "title": "Product role resume",
            "category": "certificate",
            "description": "Updated for this search.",
        },
        headers=headers(csrf_token),
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Product role resume"
    assert updated.json()["category"] == "certificate"

    listing = await client.get(
        f"{DOCUMENTS_URL}?search=Product&category=certificate&sort_by=title"
    )
    assert listing.status_code == 200
    assert listing.json()["total"] == 1
    assert listing.json()["items"][0]["id"] == document["id"]
    assert listing.json()["upload_max_size_bytes"] == 10 * 1024 * 1024

    download = await client.get(f"{DOCUMENTS_URL}/{document['id']}/download")
    assert download.status_code == 200
    assert download.content == b"%PDF-1.7\nprivate bytes"
    assert download.headers["content-type"] == "application/octet-stream"
    assert "attachment" in download.headers["content-disposition"]
    assert download.headers["x-content-type-options"] == "nosniff"
    assert download.headers["cache-control"] == "private, no-store"

    docx = io.BytesIO()
    with zipfile.ZipFile(docx, "w") as archive:
        archive.writestr("[Content_Types].xml", "<Types/>")
        archive.writestr("word/document.xml", "<document/>")
    valid_docx = await upload_document(
        client,
        csrf_token,
        filename="cover.docx",
        content=docx.getvalue(),
        category="cover_letter",
    )
    assert valid_docx.status_code == 201, valid_docx.text
    assert (
        valid_docx.json()["mime_type"]
        == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )

    storage_path = db_session.scalar(
        select(Document.storage_key).where(Document.id == UUID(document["id"]))
    )
    assert storage_path is not None
    storage = LocalFilesystemStorage(tmp_path / "private-documents")
    assert storage.path_for(storage_path).read_bytes() == b"%PDF-1.7\nprivate bytes"


@pytest.mark.anyio
async def test_document_upload_rejects_empty_unsupported_mismatched_and_large_files(
    client,
):
    csrf_token = await register(client)
    empty = await upload_document(client, csrf_token, content=b"")
    unsupported = await upload_document(
        client, csrf_token, filename="script.exe", content=b"%PDF-1.7"
    )
    incorrect_content = await upload_document(
        client, csrf_token, filename="not-a-pdf.pdf", content=b"plain text"
    )
    oversized = await upload_document(
        client,
        csrf_token,
        filename="too-large.txt",
        content=b"x" * (10 * 1024 * 1024 + 1),
    )
    assert empty.status_code == 400
    assert unsupported.status_code == 400
    assert incorrect_content.status_code == 400
    assert oversized.status_code == 413
    assert (await client.get(DOCUMENTS_URL)).json()["total"] == 0


@pytest.mark.anyio
async def test_documents_are_owner_scoped_reusable_and_deleted_without_orphans(
    client, db_session, tmp_path
):
    owner_csrf = await register(client)
    first_application = await create_application(client, owner_csrf)
    second_application = await create_application(
        client, owner_csrf, job_title="Data Engineer"
    )
    uploaded = await upload_document(client, owner_csrf)
    assert uploaded.status_code == 201, uploaded.text
    document_id = uploaded.json()["id"]
    stored_key = db_session.scalar(
        select(Document.storage_key).where(Document.id == UUID(document_id))
    )
    storage = LocalFilesystemStorage(tmp_path / "private-documents")
    stored_path = storage.path_for(stored_key)

    first_link = await client.post(
        f"{APPLICATIONS_URL}/{first_application}/documents",
        json={"document_id": document_id},
        headers=headers(owner_csrf),
    )
    duplicate_link = await client.post(
        f"{APPLICATIONS_URL}/{first_application}/documents",
        json={"document_id": document_id},
        headers=headers(owner_csrf),
    )
    second_link = await client.post(
        f"{APPLICATIONS_URL}/{second_application}/documents",
        json={"document_id": document_id},
        headers=headers(owner_csrf),
    )
    assert first_link.status_code == duplicate_link.status_code == 201
    assert second_link.status_code == 201
    assert db_session.scalar(select(func.count()).select_from(ApplicationDocument)) == 2
    assert first_link.json()["associated_application_count"] == 1

    removed_link = await client.delete(
        f"{APPLICATIONS_URL}/{first_application}/documents/{document_id}",
        headers=headers(owner_csrf),
    )
    assert removed_link.status_code == 204
    assert stored_path.exists()
    assert (
        await client.get(f"{APPLICATIONS_URL}/{second_application}/documents")
    ).json()["total"] == 1

    from app.main import app

    other = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        other_csrf = await register(other)
        assert (await other.get(f"{DOCUMENTS_URL}/{document_id}")).status_code == 404
        assert (
            await other.get(f"{DOCUMENTS_URL}/{document_id}/download")
        ).status_code == 404
        assert (
            await other.post(
                f"{APPLICATIONS_URL}/{second_application}/documents",
                json={"document_id": document_id},
                headers=headers(other_csrf),
            )
        ).status_code == 404
        assert (await other.get(DOCUMENTS_URL)).json()["total"] == 0
    finally:
        await other.aclose()

    deleted = await client.delete(
        f"{DOCUMENTS_URL}/{document_id}",
        headers=headers(owner_csrf),
    )
    assert deleted.status_code == 204
    assert not stored_path.exists()
    assert db_session.scalar(select(func.count()).select_from(ApplicationDocument)) == 0
    assert (await client.get(f"{DOCUMENTS_URL}/{document_id}")).status_code == 404
    with pytest.raises(ValueError):
        storage.path_for("../outside")


@pytest.mark.anyio
async def test_upload_to_application_persists_document_before_association(client):
    csrf_token = await register(client)
    application_id = await create_application(client, csrf_token)

    uploaded = await upload_document(
        client,
        csrf_token,
        url=f"{APPLICATIONS_URL}/{application_id}/documents/upload",
    )

    assert uploaded.status_code == 201, uploaded.text
    document_id = uploaded.json()["id"]
    associated = await client.get(f"{APPLICATIONS_URL}/{application_id}/documents")
    assert associated.status_code == 200
    assert associated.json()["total"] == 1
    assert associated.json()["items"][0]["id"] == document_id
    assert associated.json()["items"][0]["associated_application_count"] == 1


@pytest.mark.anyio
async def test_document_upload_and_association_are_owner_checked(client):
    owner_csrf = await register(client)
    application_id = await create_application(client, owner_csrf)
    from app.main import app

    other = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        other_csrf = await register(other)
        unauthorized_upload = await upload_document(
            other,
            other_csrf,
            url=f"{APPLICATIONS_URL}/{application_id}/documents/upload",
        )
        assert unauthorized_upload.status_code == 404
        assert (await other.get(DOCUMENTS_URL)).json()["total"] == 0
    finally:
        await other.aclose()


@pytest.mark.anyio
async def test_csv_and_zip_exports_cover_all_datasets_and_escape_formulas(
    client, db_session, monkeypatch, tmp_path
):
    from app.api.v1.endpoints import documents as document_endpoints

    real_temporary_directory = tempfile.TemporaryDirectory
    export_root = tmp_path / "exports"
    export_root.mkdir()

    def temporary_directory(*, prefix: str):
        return real_temporary_directory(prefix=prefix, dir=export_root)

    monkeypatch.setattr(
        document_endpoints,
        "TemporaryDirectory",
        temporary_directory,
    )
    csrf_token = await register(client)
    application_id = await create_application(
        client,
        csrf_token,
        job_title="Software, Engineer",
    )
    interview = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/interviews",
        json={
            "title": "Technical round",
            "type": "technical",
            "scheduled_at": "2027-01-15T10:00:00+08:00",
            "timezone": "Asia/Manila",
            "duration_minutes": 60,
            "format": "online",
        },
        headers=headers(csrf_token),
    )
    assessment = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/assessments",
        json={
            "title": "Take-home",
            "type": "take_home",
            "due_at": "2027-01-20T10:00:00+08:00",
            "timezone": "Asia/Manila",
        },
        headers=headers(csrf_token),
    )
    task = await client.post(
        "/api/v1/tasks",
        json={"title": "Follow up", "type": "follow_up_email"},
        headers=headers(csrf_token),
    )
    contact = await client.post(
        "/api/v1/contacts",
        json={"full_name": '=HYPERLINK("https://example.com","Click")'},
        headers=headers(csrf_token),
    )
    assert interview.status_code == assessment.status_code == task.status_code == 201
    assert contact.status_code == 201
    association = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/contacts",
        json={"contact_id": contact.json()["id"]},
        headers=headers(csrf_token),
    )
    assert association.status_code == 201

    owner = db_session.scalar(
        select(User).where(User.email.like("document-%@example.com"))
    )
    assert owner is not None
    db_session.add_all(
        [
            Task(user_id=owner.id, title=f"Large export {index}", type="other")
            for index in range(505)
        ]
    )
    db_session.commit()

    catalog = await client.get(EXPORTS_URL)
    assert catalog.status_code == 200
    assert {item["id"] for item in catalog.json()["datasets"]} == set(ALL_DATASETS)

    archive_response = await client.post(
        EXPORTS_URL,
        json={"datasets": ALL_DATASETS},
        headers=headers(csrf_token),
    )
    assert archive_response.status_code == 200
    assert archive_response.headers["content-type"] == "application/zip"
    assert "attachment" in archive_response.headers["content-disposition"]
    with zipfile.ZipFile(io.BytesIO(archive_response.content)) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == {f"{dataset}.csv" for dataset in ALL_DATASETS}
        application_rows = list(
            csv.reader(io.StringIO(archive.read("applications.csv").decode("utf-8")))
        )
        contact_rows = list(
            csv.reader(io.StringIO(archive.read("contacts.csv").decode("utf-8")))
        )
        task_rows = list(
            csv.reader(io.StringIO(archive.read("tasks.csv").decode("utf-8")))
        )
    assert application_rows[1][3] == "Software, Engineer"
    assert contact_rows[1][1].startswith("'=HYPERLINK(")
    assert len(task_rows) == 507
    assert list(export_root.iterdir()) == []

    for dataset in ALL_DATASETS:
        response = await client.post(
            EXPORTS_URL,
            json={"datasets": [dataset]},
            headers=headers(csrf_token),
        )
        assert response.status_code == 200, (dataset, response.text)
        assert response.headers["content-type"].startswith("text/csv")
        rows = list(csv.reader(io.StringIO(response.content.decode("utf-8"))))
        assert rows[0]
        assert list(export_root.iterdir()) == []

    duplicate_dataset = await client.post(
        EXPORTS_URL,
        json={"datasets": ["tasks", "tasks"]},
        headers=headers(csrf_token),
    )
    assert duplicate_dataset.status_code == 422

    from app.main import app

    other = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        other_csrf = await register(other)
        private_export = await other.post(
            EXPORTS_URL,
            json={"datasets": ["applications"]},
            headers=headers(other_csrf),
        )
        assert private_export.status_code == 200
        rows = list(csv.reader(io.StringIO(private_export.text)))
        assert len(rows) == 1
        assert all("Software, Engineer" not in cell for cell in rows[0])
    finally:
        await other.aclose()


@pytest.mark.anyio
async def test_exports_require_authentication_and_csv_request_has_csrf(client):
    unauthenticated = await client.get(EXPORTS_URL)
    assert unauthenticated.status_code == 401
    await register(client)
    missing_csrf = await client.post(
        EXPORTS_URL,
        json={"datasets": ["applications"]},
        headers={"Origin": ORIGIN},
    )
    assert missing_csrf.status_code == 403
