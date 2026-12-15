from datetime import datetime
from typing import Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.document_types import DocumentCategory


class DocumentUploadFields(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    category: DocumentCategory
    description: str | None = None

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("description", mode="before")
    @classmethod
    def trim_description(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip() or None
        return value


class DocumentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    category: DocumentCategory | None = None
    description: str | None = None

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("description", mode="before")
    @classmethod
    def trim_description(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip() or None
        return value

    @model_validator(mode="after")
    def require_updates(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one document field is required.")
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title cannot be null.")
        if "category" in self.model_fields_set and self.category is None:
            raise ValueError("Category cannot be null.")
        return self


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    original_filename: str
    title: str
    category: DocumentCategory
    mime_type: str
    file_size: int
    description: str | None
    created_at: datetime
    updated_at: datetime
    associated_application_count: int = 0


class DocumentPageRead(BaseModel):
    items: list[DocumentRead]
    total: int
    page: int
    page_size: int
    upload_max_size_bytes: int


class ApplicationDocumentRead(BaseModel):
    items: list[DocumentRead]
    total: int
    upload_max_size_bytes: int


class DocumentAssociationCreate(BaseModel):
    document_id: UUID
