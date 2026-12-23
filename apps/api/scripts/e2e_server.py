"""Run the API for browser end-to-end tests against disposable data.

Every start recreates the E2E database and empties the E2E document directory.
Playwright starts this module; see apps/web/playwright.config.ts.
"""

import argparse
import os
import shutil
import subprocess
import sys
from collections.abc import Iterable
from pathlib import Path

import uvicorn
from pydantic_settings import DotEnvSettingsSource, EnvSettingsSource
from sqlalchemy import create_engine, text

from app.core.config import Settings, get_settings

API_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = API_ROOT.parents[1]
# Fixed on purpose: a configurable target could be pointed at real data.
E2E_DATABASE_NAME = "worksi_e2e"
E2E_STORAGE_PATH = REPO_ROOT / ".local" / "e2e-documents"


class UnsafeTargetError(RuntimeError):
    """The E2E target overlaps with development data."""


def development_targets() -> tuple[set[str], set[Path]]:
    """Return every database name and document path development may use."""
    sources = [
        {name: field.default for name, field in Settings.model_fields.items()},
        DotEnvSettingsSource(Settings)(),
        EnvSettingsSource(Settings)(),
    ]
    names = {str(s["database_name"]) for s in sources if s.get("database_name")}
    paths = {
        REPO_ROOT / str(s["document_storage_path"])
        for s in sources
        if s.get("document_storage_path")
    }
    return names, paths


def ensure_safe_targets(names: Iterable[str], paths: Iterable[Path]) -> None:
    """Stop unless the E2E database and storage are separate from development."""
    if E2E_DATABASE_NAME in {name.strip().lower() for name in names}:
        raise UnsafeTargetError(
            f"DATABASE_NAME is '{E2E_DATABASE_NAME}', which is reserved for "
            "end-to-end tests and is erased on every run."
        )
    target = E2E_STORAGE_PATH.resolve()
    for path in paths:
        development = path.resolve()
        if development.is_relative_to(target) or target.is_relative_to(development):
            raise UnsafeTargetError(
                f"DOCUMENT_STORAGE_PATH '{development}' overlaps the end-to-end "
                f"test storage '{target}', which is erased on every run."
            )


def configure_environment(web_origin: str) -> Settings:
    """Point this process and its children at the E2E database and storage."""
    os.environ.update(
        DATABASE_NAME=E2E_DATABASE_NAME,
        DOCUMENT_STORAGE_PATH=str(E2E_STORAGE_PATH),
        APP_ENV="test",
        CORS_ORIGINS=f'["{web_origin}"]',
        SESSION_COOKIE_SECURE="false",
        SESSION_COOKIE_SAME_SITE="lax",
    )
    get_settings.cache_clear()
    settings = get_settings()
    if (
        settings.database_name != E2E_DATABASE_NAME
        or settings.resolved_document_storage_path != E2E_STORAGE_PATH
    ):
        raise UnsafeTargetError("The API did not pick up the end-to-end settings.")
    return settings


def reset_test_data(settings: Settings) -> None:
    """Recreate the E2E database, migrate it, and empty the E2E storage."""
    # Connect through the maintenance database, never the development one.
    engine = create_engine(
        settings.database_url.set(database="postgres"),
        isolation_level="AUTOCOMMIT",
    )
    try:
        with engine.connect() as connection:
            connection.execute(
                text(f'DROP DATABASE IF EXISTS "{E2E_DATABASE_NAME}" WITH (FORCE)')
            )
            connection.execute(text(f'CREATE DATABASE "{E2E_DATABASE_NAME}"'))
    finally:
        engine.dispose()
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=API_ROOT,
        check=True,
    )
    if E2E_STORAGE_PATH.exists():
        shutil.rmtree(E2E_STORAGE_PATH)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--web-origin", required=True)
    args = parser.parse_args()

    try:
        ensure_safe_targets(*development_targets())
        settings = configure_environment(args.web_origin)
    except UnsafeTargetError as error:
        sys.exit(f"End-to-end tests stopped: {error}")
    reset_test_data(settings)
    uvicorn.run("app.main:app", host="localhost", port=args.port)


if __name__ == "__main__":
    main()
