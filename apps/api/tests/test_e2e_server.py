import pytest

from app.core.config import get_settings
from scripts import e2e_server
from scripts.e2e_server import (
    E2E_DATABASE_NAME,
    E2E_STORAGE_PATH,
    REPO_ROOT,
    UnsafeTargetError,
    configure_environment,
    development_targets,
    ensure_safe_targets,
)

DEVELOPMENT_STORAGE = REPO_ROOT / ".local" / "documents"


def test_separate_targets_are_allowed():
    ensure_safe_targets({"worksi"}, {DEVELOPMENT_STORAGE})


@pytest.mark.parametrize("name", [E2E_DATABASE_NAME, E2E_DATABASE_NAME.upper()])
def test_development_database_is_refused(name):
    with pytest.raises(UnsafeTargetError, match="DATABASE_NAME"):
        ensure_safe_targets({"worksi", name}, {DEVELOPMENT_STORAGE})


@pytest.mark.parametrize(
    "path",
    [E2E_STORAGE_PATH, E2E_STORAGE_PATH.parent, E2E_STORAGE_PATH / "nested"],
)
def test_overlapping_storage_is_refused(path):
    with pytest.raises(UnsafeTargetError, match="DOCUMENT_STORAGE_PATH"):
        ensure_safe_targets({"worksi"}, {path})


def test_development_targets_include_env_file_and_environment(monkeypatch, tmp_path):
    env_file = tmp_path / ".env"
    env_file.write_text(
        "DATABASE_NAME=from_file\nDOCUMENT_STORAGE_PATH=.local/file\n",
        encoding="utf-8",
    )
    monkeypatch.setitem(e2e_server.Settings.model_config, "env_file", env_file)
    monkeypatch.setenv("DATABASE_NAME", "from_environment")
    monkeypatch.setenv("DOCUMENT_STORAGE_PATH", str(tmp_path / "environment"))

    names, paths = development_targets()

    assert names == {"worksi", "from_file", "from_environment"}
    assert paths == {
        DEVELOPMENT_STORAGE,
        REPO_ROOT / ".local" / "file",
        tmp_path / "environment",
    }


def test_main_stops_before_touching_data(monkeypatch):
    monkeypatch.setenv("DATABASE_NAME", E2E_DATABASE_NAME)
    monkeypatch.setattr(
        "sys.argv",
        ["e2e_server", "--port", "8100", "--web-origin", "http://localhost:3100"],
    )
    monkeypatch.setattr(
        e2e_server, "reset_test_data", lambda _: pytest.fail("data was reset")
    )
    with pytest.raises(SystemExit, match="End-to-end tests stopped"):
        e2e_server.main()


def test_configured_api_uses_only_test_targets(monkeypatch):
    # Register the variables so monkeypatch restores them afterwards.
    for name in (
        "DATABASE_NAME",
        "DOCUMENT_STORAGE_PATH",
        "APP_ENV",
        "CORS_ORIGINS",
        "SESSION_COOKIE_SECURE",
        "SESSION_COOKIE_SAME_SITE",
    ):
        monkeypatch.setenv(name, "replaced")
    try:
        settings = configure_environment("http://localhost:3100")
        assert settings.database_url.database == E2E_DATABASE_NAME
        assert settings.resolved_document_storage_path == E2E_STORAGE_PATH
        assert settings.cors_origins == ["http://localhost:3100"]
    finally:
        get_settings.cache_clear()
