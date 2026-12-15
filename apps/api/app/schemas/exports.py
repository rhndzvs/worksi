from typing import Self

from pydantic import BaseModel, Field, model_validator

from app.core.export_types import ExportDataset


class ExportRequest(BaseModel):
    datasets: list[ExportDataset] = Field(min_length=1, max_length=8)

    @model_validator(mode="after")
    def require_unique_datasets(self) -> Self:
        if len(set(self.datasets)) != len(self.datasets):
            raise ValueError("Export datasets must not contain duplicates.")
        return self


class ExportDatasetRead(BaseModel):
    id: ExportDataset
    description: str


class ExportCatalogRead(BaseModel):
    datasets: list[ExportDatasetRead]
