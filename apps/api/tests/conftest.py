import os

import pytest

os.environ.setdefault("DATABASE_HOST", "localhost")
os.environ.setdefault("DATABASE_PORT", "5432")
os.environ.setdefault("DATABASE_NAME", "worksi_test")
os.environ.setdefault("DATABASE_USER", "worksi_test")
os.environ.setdefault("DATABASE_PASSWORD", "test-only")


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"
