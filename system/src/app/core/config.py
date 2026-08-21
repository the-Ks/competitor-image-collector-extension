from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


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
    product_image_storage_dir: str = Field(default="data/product-images")
    product_image_max_bytes: int = Field(default=12 * 1024 * 1024)
    product_image_max_per_product: int = Field(default=300)
    desktop_launch_token: str | None = Field(default=None)

    @property
    def resolved_product_image_storage_dir(self) -> Path:
        path = Path(self.product_image_storage_dir).expanduser()
        if not path.is_absolute():
            path = PROJECT_ROOT / path
        return path.resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
