"""Pytest fixtures with isolated temporary SQLite database."""

import os
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="session")
def test_db_path() -> str:
    tmp_dir = tempfile.mkdtemp(prefix="kaamkibaat_test_")
    db_file = str(Path(tmp_dir) / "test.db")
    os.environ["APP_ENV"] = "test"
    os.environ["DATABASE_URL"] = f"sqlite:///{db_file}"
    os.environ["AI_PROVIDER"] = "local"
    os.environ["GEMINI_API_KEY"] = ""
    return db_file


@pytest.fixture(scope="session")
def client(test_db_path: str):
    from app.config import get_settings

    get_settings.cache_clear()
    from app.main import create_app

    app = create_app()
    with TestClient(app) as tc:
        yield tc
