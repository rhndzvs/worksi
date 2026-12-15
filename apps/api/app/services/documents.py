import re
import unicodedata
import zipfile
from io import BytesIO
from pathlib import PurePosixPath
from uuid import UUID, uuid4

from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.document_types import DocumentCategory
from app.models import Application, ApplicationDocument, Document, User
from app.schemas.documents import DocumentUpdate, DocumentUploadFields
from app.services.document_storage import DocumentStorage

_MIME_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".doc": "application/msword",
    ".txt": "text/plain",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}
_CONTROL_CHARS = re.compile(r"[\x00-\x1f\x7f]")


class InvalidDocumentError(ValueError):
    pass


class DocumentTooLargeError(ValueError):
    pass


def sanitize_filename(filename: str) -> str:
    normalized = unicodedata.normalize("NFC", filename).replace("\\", "/")
    basename = PurePosixPath(normalized).name
    safe = _CONTROL_CHARS.sub("", basename).strip().strip(".")
    if not safe or safe in {".", ".."}:
        raise InvalidDocumentError("Choose a file with a valid filename.")
    if len(safe) > 255:
        suffix = PurePosixPath(safe).suffix[:20]
        safe = safe[: 255 - len(suffix)] + suffix
    return safe


def validate_document_content(filename: str, content: bytes) -> tuple[str, str]:
    if not content:
        raise InvalidDocumentError("Empty files cannot be uploaded.")

    safe_filename = sanitize_filename(filename)
    extension = PurePosixPath(safe_filename).suffix.lower()
    mime_type = _MIME_TYPES.get(extension)
    if mime_type is None:
        raise InvalidDocumentError("This document format is not supported.")

    valid_content = False
    if extension == ".pdf":
        valid_content = content.startswith(b"%PDF-")
    elif extension in {".jpg", ".jpeg"}:
        valid_content = content.startswith(b"\xff\xd8\xff")
    elif extension == ".png":
        valid_content = content.startswith(b"\x89PNG\r\n\x1a\n")
    elif extension == ".doc":
        valid_content = content.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")
    elif extension == ".txt":
        try:
            decoded = content.decode("utf-8-sig")
            valid_content = "\x00" not in decoded
        except UnicodeDecodeError:
            valid_content = False
    elif extension == ".docx":
        try:
            with zipfile.ZipFile(BytesIO(content)) as archive:
                files = set(archive.namelist())
                valid_content = {
                    "[Content_Types].xml",
                    "word/document.xml",
                }.issubset(files)
        except (OSError, zipfile.BadZipFile):
            valid_content = False

    if not valid_content:
        raise InvalidDocumentError(
            "The file contents do not match the selected document format."
        )
    return safe_filename, mime_type


def _owned_application(
    db: Session, user: User, application_id: UUID
) -> Application | None:
    return db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == user.id,
        )
    )


def _commit(db: Session) -> None:
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise


def associated_application_count(db: Session, user: User, document_id: UUID) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(ApplicationDocument)
            .where(
                ApplicationDocument.document_id == document_id,
                ApplicationDocument.user_id == user.id,
            )
        )
        or 0
    )


def list_documents(
    db: Session,
    user: User,
    *,
    page: int,
    page_size: int,
    search: str | None,
    category: DocumentCategory | None,
    sort_by: str,
    sort_order: str,
) -> tuple[list[tuple[Document, int]], int]:
    filters: list[object] = [Document.user_id == user.id]
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Document.title.ilike(pattern), Document.original_filename.ilike(pattern)
            )
        )
    if category is not None:
        filters.append(Document.category == category.value)

    total = int(
        db.scalar(select(func.count()).select_from(Document).where(*filters)) or 0
    )
    columns = {
        "created_at": Document.created_at,
        "title": Document.title,
        "file_size": Document.file_size,
    }
    order_column = columns[sort_by]
    order_expression = (
        order_column.asc() if sort_order == "asc" else order_column.desc()
    )
    rows = db.execute(
        select(Document, func.count(ApplicationDocument.document_id))
        .outerjoin(
            ApplicationDocument,
            (ApplicationDocument.document_id == Document.id)
            & (ApplicationDocument.user_id == Document.user_id),
        )
        .where(*filters)
        .group_by(Document.id)
        .order_by(order_expression, Document.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return [(document, int(count)) for document, count in rows], total


def get_document(db: Session, user: User, document_id: UUID) -> Document | None:
    return db.scalar(
        select(Document).where(
            Document.id == document_id,
            Document.user_id == user.id,
        )
    )


def create_document(
    db: Session,
    user: User,
    payload: DocumentUploadFields,
    *,
    original_filename: str,
    content: bytes,
    max_size: int,
    storage: DocumentStorage,
    application_id: UUID | None = None,
) -> Document | None:
    if len(content) > max_size:
        raise DocumentTooLargeError("The selected file exceeds the upload size limit.")
    if (
        application_id is not None
        and _owned_application(db, user, application_id) is None
    ):
        return None

    safe_filename, mime_type = validate_document_content(original_filename, content)
    storage_key = uuid4().hex
    document_id = uuid4()
    storage.save(storage_key, content)
    document = Document(
        id=document_id,
        user_id=user.id,
        original_filename=safe_filename,
        storage_key=storage_key,
        title=payload.title or PurePosixPath(safe_filename).stem,
        category=payload.category.value,
        mime_type=mime_type,
        file_size=len(content),
        description=payload.description,
    )
    db.add(document)
    try:
        db.flush()
        if application_id is not None:
            db.add(
                ApplicationDocument(
                    application_id=application_id,
                    document_id=document_id,
                    user_id=user.id,
                )
            )
        db.flush()
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        staged_key = storage.stage_delete(storage_key)
        storage.finish_delete(staged_key)
        raise
    db.refresh(document)
    return document


def update_document(
    db: Session, document: Document, payload: DocumentUpdate
) -> Document:
    for field, value in payload.model_dump(exclude_unset=True).items():
        if field == "category":
            value = value.value
        setattr(document, field, value)
    _commit(db)
    return document


def delete_document(db: Session, document: Document, storage: DocumentStorage) -> None:
    staged_key = storage.stage_delete(document.storage_key)
    db.delete(document)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        storage.restore_delete(staged_key, document.storage_key)
        raise
    storage.finish_delete(staged_key)


def list_application_documents(
    db: Session, user: User, application_id: UUID
) -> list[tuple[Document, int]] | None:
    if _owned_application(db, user, application_id) is None:
        return None
    rows = db.execute(
        select(Document, func.count(ApplicationDocument.document_id))
        .join(
            ApplicationDocument,
            (ApplicationDocument.document_id == Document.id)
            & (ApplicationDocument.user_id == Document.user_id),
        )
        .where(
            ApplicationDocument.application_id == application_id,
            ApplicationDocument.user_id == user.id,
        )
        .group_by(Document.id)
        .order_by(Document.title.asc(), Document.id.asc())
    ).all()
    return [(document, int(count)) for document, count in rows]


def associate_document(
    db: Session,
    user: User,
    application_id: UUID,
    document_id: UUID,
) -> Document | None:
    if _owned_application(db, user, application_id) is None:
        return None
    document = get_document(db, user, document_id)
    if document is None:
        return None
    association = db.get(ApplicationDocument, (application_id, document_id))
    if association is None:
        db.add(
            ApplicationDocument(
                application_id=application_id,
                document_id=document_id,
                user_id=user.id,
            )
        )
        _commit(db)
    return document


def disassociate_document(
    db: Session, user: User, application_id: UUID, document_id: UUID
) -> bool | None:
    if _owned_application(db, user, application_id) is None:
        return None
    association = db.get(ApplicationDocument, (application_id, document_id))
    if association is None or association.user_id != user.id:
        return False
    db.delete(association)
    _commit(db)
    return True
