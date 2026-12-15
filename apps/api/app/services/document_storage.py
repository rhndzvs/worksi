import os
import re
from pathlib import Path
from typing import Protocol
from uuid import uuid4

from app.core.config import get_settings

_KEY_PATTERN = re.compile(r"^[0-9a-f]{32}$")
_STAGED_PATTERN = re.compile(r"^\.deleting-[0-9a-f]{32}-[0-9a-f]{32}$")


class DocumentStorage(Protocol):
    def save(self, key: str, content: bytes) -> None: ...

    def path_for(self, key: str) -> Path: ...

    def stage_delete(self, key: str) -> str: ...

    def restore_delete(self, staged_key: str, key: str) -> None: ...

    def finish_delete(self, staged_key: str) -> None: ...


class LocalFilesystemStorage:
    def __init__(self, root: Path) -> None:
        self.root = root.resolve()
        public_dir = (Path(__file__).resolve().parents[3] / "web" / "public").resolve()
        if self.root == public_dir or public_dir in self.root.parents:
            raise ValueError(
                "Document storage cannot be inside the public web directory."
            )

    def _ensure_root(self) -> None:
        self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
        if os.name != "nt":
            self.root.chmod(0o700)

    def _document_path(self, key: str) -> Path:
        if not _KEY_PATTERN.fullmatch(key):
            raise ValueError("Invalid internal document key.")
        return self.root / key

    def _staged_path(self, key: str) -> Path:
        if not _STAGED_PATTERN.fullmatch(key):
            raise ValueError("Invalid staged document key.")
        return self.root / key

    def save(self, key: str, content: bytes) -> None:
        self._ensure_root()
        target = self._document_path(key)
        descriptor = os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        try:
            with os.fdopen(descriptor, "wb") as file:
                file.write(content)
        except OSError:
            target.unlink(missing_ok=True)
            raise

    def path_for(self, key: str) -> Path:
        target = self._document_path(key)
        resolved = target.resolve(strict=True)
        if (
            target.is_symlink()
            or resolved.parent != self.root
            or not resolved.is_file()
        ):
            raise FileNotFoundError("Document file is unavailable.")
        return resolved

    def stage_delete(self, key: str) -> str:
        self._ensure_root()
        source = self.path_for(key)
        staged_key = f".deleting-{key}-{uuid4().hex}"
        os.replace(source, self._staged_path(staged_key))
        return staged_key

    def restore_delete(self, staged_key: str, key: str) -> None:
        os.replace(self._staged_path(staged_key), self._document_path(key))

    def finish_delete(self, staged_key: str) -> None:
        self._staged_path(staged_key).unlink()


def get_document_storage() -> DocumentStorage:
    return LocalFilesystemStorage(get_settings().resolved_document_storage_path)
