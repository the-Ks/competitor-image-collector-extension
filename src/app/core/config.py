from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = Field(default="012-system")
    app_env: str = Field(default="development")
    app_version: str = Field(default="0.1.0")
    api_v1_prefix: str = Field(default="/api/v1")
    database_url: str = Field(default="sqlite:///./data/012-system.db")
    log_level: str = Field(default="INFO")
    host: str = Field(default="127.0.0.1")
    port: int = Field(default=18012)
    local_connector_host: str = Field(default="127.0.0.1")
    local_connector_port: int = Field(default=18012)
    local_connector_max_body_bytes: int = Field(default=65536)


@lru_cache
def get_settings() -> Settings:
    return Settings()
