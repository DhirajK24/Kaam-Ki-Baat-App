"""Application configuration with safe key-free defaults."""

from functools import lru_cache
import os
import secrets
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration loaded optionally from environment variables."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "KaamKiBaat API"
    app_version: str = "1.0.0"
    app_env: str = Field(default="demo")
    database_url: str = Field(default="sqlite:///./kaamkibaat.db")
    ai_provider: str = Field(default="local")
    gemini_api_key: str = Field(default="")
    session_secret: str = Field(default="")
    allowed_origins: str = Field(default="http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173")
    max_request_bytes: int = 1_048_576  # 1 MB
    session_cookie_name: str = "kaamkibaat_session"
    session_ttl_seconds: int = 60 * 60 * 24 * 7  # 7 days

    def get_allowed_origins(self) -> List[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


_RUNTIME_SECRET = secrets.token_urlsafe(32)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    if not settings.session_secret:
        settings.session_secret = os.environ.get("KAAMKIBAAT_RUNTIME_SECRET") or _RUNTIME_SECRET
    return settings
