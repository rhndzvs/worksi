import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated, Literal
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Response,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from starlette.background import BackgroundTask

from app.api.dependencies import DatabaseSession, get_current_user, require_csrf
from app.core.config import get_settings
from app.core.document_types import DocumentCategory
from app.models import Document, User, UserSession
from app.schemas.documents import (
    ApplicationDocumentRead,
    DocumentAssociationCreate,
    DocumentPageRead,
    DocumentRead,
    DocumentUpdate,
    DocumentUploadFields,
)
from app.schemas.exports import (
    ExportCatalogRead,
    ExportDatasetRead,
    ExportRequest,
)
from app.services import documents as document_service
from app.services import exports as export_service
from app.services.document_storage import DocumentStorage, get_document_storage

document_router = APIRouter()
application_document_router = APIRouter()
export_router = APIRouter()


def _not_found(resource: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"{resource} not found",
    )


def _document_read(
    db: DatabaseSession,
    user: User,
    document: Document,
) -> DocumentRead:
    result = DocumentRead.model_validate(document)
    count = document_service.associated_application_count(db, user, document.id)
    return result.model_copy(update={"associated_application_count": count})


@document_router.get("", response_model=DocumentPageRead)
def list_documents(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=160),
    category: DocumentCategory | None = None,
    sort_by: Literal["created_at", "title", "file_size"] = "created_at",
    sort_order: Literal["asc", "desc"] = "desc",
) -> DocumentPageRead:
    rows, total = document_service.list_documents(
        db,
        user,
        page=page,
        page_size=page_size,
        search=search,
        category=category,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return DocumentPageRead(
        items=[
            DocumentRead.model_validate(document).model_copy(
                update={"associated_application_count": count}
            )
            for document, count in rows
        ],
        total=total,
        page=page,
        page_size=page_size,
        upload_max_size_bytes=get_settings().document_max_upload_size_bytes,
    )


@document_router.post(
    "", response_model=DocumentRead, status_code=status.HTTP_201_CREATED
)
async def upload_document(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
    storage: Annotated[DocumentStorage, Depends(get_document_storage)],
    file: UploadFile = File(...),
    category: DocumentCategory = Form(...),
    title: str | None = Form(default=None),
    description: str | None = Form(default=None),
) -> DocumentRead:
    settings = get_settings()
    content = await file.read(settings.document_max_upload_size_bytes + 1)
    try:
        payload = DocumentUploadFields(
            title=title,
            category=category,
            description=description,
        )
        document = document_service.create_document(
            db,
            user,
            payload,
            original_filename=file.filename or "",
            content=content,
            max_size=settings.document_max_upload_size_bytes,
            storage=storage,
        )
    except document_service.DocumentTooLargeError as error:
        raise HTTPException(status_code=413, detail=str(error)) from error
    except document_service.InvalidDocumentError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except ValidationError as error:
        raise HTTPException(
            status_code=422,
            detail="Document metadata is invalid.",
        ) from error
    finally:
        await file.close()
    if document is None:
        raise _not_found("Document")
    return _document_read(db, user, document)


@document_router.get("/{document_id}", response_model=DocumentRead)
def read_document(
    document_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> DocumentRead:
    document = document_service.get_document(db, user, document_id)
    if document is None:
        raise _not_found("Document")
    return _document_read(db, user, document)


@document_router.patch("/{document_id}", response_model=DocumentRead)
def update_document(
    document_id: UUID,
    payload: DocumentUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> DocumentRead:
    document = document_service.get_document(db, user, document_id)
    if document is None:
        raise _not_found("Document")
    updated = document_service.update_document(db, document, payload)
    return _document_read(db, user, updated)


@document_router.get("/{document_id}/download")
def download_document(
    document_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    storage: Annotated[DocumentStorage, Depends(get_document_storage)],
) -> FileResponse:
    document = document_service.get_document(db, user, document_id)
    if document is None:
        raise _not_found("Document")
    try:
        path = storage.path_for(document.storage_key)
    except (FileNotFoundError, ValueError) as error:
        raise HTTPException(
            status_code=404,
            detail="Document file not found",
        ) from error
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=document.original_filename,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@document_router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
    storage: Annotated[DocumentStorage, Depends(get_document_storage)],
) -> Response:
    document = document_service.get_document(db, user, document_id)
    if document is None:
        raise _not_found("Document")
    try:
        document_service.delete_document(db, document, storage)
    except FileNotFoundError as error:
        raise HTTPException(
            status_code=500,
            detail="The stored document could not be removed.",
        ) from error
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@application_document_router.get(
    "/{application_id}/documents",
    response_model=ApplicationDocumentRead,
)
def list_application_documents(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> ApplicationDocumentRead:
    rows = document_service.list_application_documents(db, user, application_id)
    if rows is None:
        raise _not_found("Application")
    return ApplicationDocumentRead(
        items=[
            DocumentRead.model_validate(document).model_copy(
                update={"associated_application_count": count}
            )
            for document, count in rows
        ],
        total=len(rows),
        upload_max_size_bytes=get_settings().document_max_upload_size_bytes,
    )


@application_document_router.post(
    "/{application_id}/documents",
    response_model=DocumentRead,
    status_code=status.HTTP_201_CREATED,
)
def associate_application_document(
    application_id: UUID,
    payload: DocumentAssociationCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> DocumentRead:
    document = document_service.associate_document(
        db, user, application_id, payload.document_id
    )
    if document is None:
        raise _not_found("Application or document")
    return _document_read(db, user, document)


@application_document_router.post(
    "/{application_id}/documents/upload",
    response_model=DocumentRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_application_document(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
    storage: Annotated[DocumentStorage, Depends(get_document_storage)],
    file: UploadFile = File(...),
    category: DocumentCategory = Form(...),
    title: str | None = Form(default=None),
    description: str | None = Form(default=None),
) -> DocumentRead:
    settings = get_settings()
    content = await file.read(settings.document_max_upload_size_bytes + 1)
    try:
        payload = DocumentUploadFields(
            title=title,
            category=category,
            description=description,
        )
        document = document_service.create_document(
            db,
            user,
            payload,
            original_filename=file.filename or "",
            content=content,
            max_size=settings.document_max_upload_size_bytes,
            storage=storage,
            application_id=application_id,
        )
    except document_service.DocumentTooLargeError as error:
        raise HTTPException(status_code=413, detail=str(error)) from error
    except document_service.InvalidDocumentError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except ValidationError as error:
        raise HTTPException(
            status_code=422,
            detail="Document metadata is invalid.",
        ) from error
    finally:
        await file.close()
    if document is None:
        raise _not_found("Application")
    return _document_read(db, user, document)


@application_document_router.delete(
    "/{application_id}/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def disassociate_application_document(
    application_id: UUID,
    document_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    removed = document_service.disassociate_document(
        db, user, application_id, document_id
    )
    if removed is None:
        raise _not_found("Application")
    if not removed:
        raise _not_found("Application document association")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@export_router.get("", response_model=ExportCatalogRead)
def list_export_datasets(
    user: Annotated[User, Depends(get_current_user)],
) -> ExportCatalogRead:
    del user
    return ExportCatalogRead(
        datasets=[
            ExportDatasetRead(id=dataset, description=description)
            for dataset, description in export_service.export_catalog()
        ]
    )


@export_router.post("")
def export_data(
    payload: ExportRequest,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> FileResponse:
    temporary_directory = TemporaryDirectory(prefix="worksi-export-")
    try:
        path, filename, media_type = export_service.create_export(
            db,
            user,
            payload.datasets,
            Path(temporary_directory.name),
        )
    except (OSError, SQLAlchemyError, zipfile.BadZipFile) as error:
        temporary_directory.cleanup()
        raise HTTPException(
            status_code=500,
            detail="Unable to prepare the requested export.",
        ) from error
    return FileResponse(
        path,
        media_type=media_type,
        filename=filename,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
        background=BackgroundTask(temporary_directory.cleanup),
    )
