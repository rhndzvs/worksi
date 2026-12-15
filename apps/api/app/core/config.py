from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

# Find the repository-level .env file when running locally.
# Inside Docker, environment variables are provided by Docker Compose.
ENV_FILE = next(
    (
        parent / ".env"
        for parent in Path(__file__).resolve().parents
        if (parent / ".env").is_file()
    ),
    None,
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_host: str = "localhost"
    database_port: int = 5432
    database_name: str = "worksi"
    database_user: str = "worksi"
    database_password: SecretStr = SecretStr("")
    app_env: Literal["development", "production", "test"] = "development"
    cors_origins: list[str] = ["http://localhost:3000"]
    session_ttl_seconds: int = Field(default=604800, ge=300, le=2592000)
    session_cookie_secure: bool = False
    session_cookie_same_site: Literal["lax", "strict", "none"] = "lax"
    document_storage_path: Path = Path(".local/documents")
    document_max_upload_size_bytes: int = Field(
        default=10 * 1024 * 1024,
        gt=0,
        le=100 * 1024 * 1024,
    )

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, origins: list[str]) -> list[str]:
        normalized = [origin.rstrip("/") for origin in origins]
        if not normalized or any(
            origin == "*"
            or urlsplit(origin).scheme not in {"http", "https"}
            or not urlsplit(origin).netloc
            for origin in normalized
        ):
            raise ValueError("CORS origins must be explicit HTTP(S) origins")
        return normalized

    @model_validator(mode="after")
    def validate_cookie_settings(self) -> "Settings":
        if self.app_env == "production" and not self.session_cookie_secure:
            raise ValueError("Session cookies must be secure in production")
        if self.session_cookie_same_site == "none" and not self.session_cookie_secure:
            raise ValueError("SameSite=None requires secure session cookies")
        return self

    @property
    def resolved_document_storage_path(self) -> Path:
        if self.document_storage_path.is_absolute():
            return self.document_storage_path
        return Path(__file__).resolve().parents[4] / self.document_storage_path

    @property
    def database_url(self) -> URL:
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.database_user,
            password=self.database_password.get_secret_value(),
            host=self.database_host,
            port=self.database_port,
            database=self.database_name,
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
