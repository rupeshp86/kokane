from functools import lru_cache
from typing import Union

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    app_name: str = "Kokane Practice API"
    database_url: str = "postgresql+psycopg://kokane:kokane@localhost:5432/kokane_practice"
    jwt_secret_key: str = "change-me-in-production"
    jwt_access_minutes: int = 30
    refresh_token_days: int = 14
    frontend_origins: Union[list[str], str] = ["http://localhost:4321", "http://127.0.0.1:4321"]
    storage_dir: str = "./storage"
    max_upload_mb: int = 20
    auto_create_schema: bool = True
    admin_email: str = ""
    google_application_credentials: str = ""
    fcm_project_id: str = ""
    fcm_web_origin: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @field_validator("frontend_origins")
    @classmethod
    def parse_origins(cls, value: object) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return list(value) if isinstance(value, (list, tuple)) else []


@lru_cache
def get_settings() -> Settings:
    return Settings()
