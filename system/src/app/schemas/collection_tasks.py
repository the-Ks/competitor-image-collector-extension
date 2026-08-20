from __future__ import annotations

import re
import unicodedata
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

TASK_TYPE_TAOBAO_SNAPSHOT = "TAOBAO_PRODUCT_SNAPSHOT"
TASK_PLATFORM_TAOBAO = "TAOBAO"
TASK_CLAIM_SCHEMA = "local-collection-task-claim.v1"
TASK_CLAIM_EXECUTOR = "PROJECT_012_EXTENSION"
TASK_IMAGE_CATEGORIES = ["MAIN", "DETAIL"]

TaskPlatform = Literal["TAOBAO"]
TaskType = Literal["TAOBAO_PRODUCT_SNAPSHOT"]
TaskErrorCode = Literal[
    "PAGE_NOT_READY",
    "INCOMPLETE_PAGE",
    "LOGIN_REQUIRED",
    "RISK_CONTROL",
    "NETWORK_ERROR",
    "SYSTEM_UNAVAILABLE",
    "STALE_TARGET",
    "UNSUPPORTED_PAGE",
    "PERMISSION_DENIED",
    "TASK_TIMEOUT",
    "PRODUCT_SAVE_FAILED",
    "BRIDGE_UNREACHABLE",
    "IMAGE_UPLOAD_FAILED",
    "TASK_LEASE_LOST",
    "UNKNOWN_FAILURE",
]


def normalize_task_text(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value)
    return re.sub(r"\s+", " ", normalized).strip()


class CollectionScope(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_data: bool = True
    image_categories: list[Literal["MAIN", "DETAIL"]] = Field(default_factory=lambda: list(TASK_IMAGE_CATEGORIES))

    @model_validator(mode="after")
    def require_supported_scope(self) -> "CollectionScope":
        if not self.product_data or sorted(set(self.image_categories)) != ["DETAIL", "MAIN"] or len(self.image_categories) != 2:
            raise ValueError("M6-B.1 only supports product_data and MAIN plus DETAIL images")
        self.image_categories = list(TASK_IMAGE_CATEGORIES)
        return self


class CollectionTaskCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    task_type: TaskType = TASK_TYPE_TAOBAO_SNAPSHOT
    scheduled_for: datetime | None = None
    collection_scope: CollectionScope = Field(default_factory=CollectionScope)

    @field_validator("scheduled_for")
    @classmethod
    def require_scheduled_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and (value.tzinfo is None or value.utcoffset() is None):
            raise ValueError("scheduled_for must include a timezone")
        return value


class CollectionTaskLinkCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    target_url: str = Field(min_length=1, max_length=2048)
    task_type: TaskType = TASK_TYPE_TAOBAO_SNAPSHOT
    scheduled_for: datetime | None = None
    collection_scope: CollectionScope = Field(default_factory=CollectionScope)

    @field_validator("target_url")
    @classmethod
    def preserve_raw_target_url(cls, value: str) -> str:
        if not value or value != value.strip() or any(char.isspace() for char in value):
            raise ValueError("target_url must be a single raw URL without surrounding whitespace")
        return value

    @field_validator("scheduled_for")
    @classmethod
    def require_scheduled_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and (value.tzinfo is None or value.utcoffset() is None):
            raise ValueError("scheduled_for must include a timezone")
        return value


class CollectionTaskClaimRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    schema_: Literal["local-collection-task-claim.v1"] = Field(alias="schema")
    executor: Literal["PROJECT_012_EXTENSION"]
    platforms: list[str] = Field(min_length=1, max_length=8)
    task_types: list[str] = Field(min_length=1, max_length=8)

    @field_validator("platforms", "task_types")
    @classmethod
    def normalize_capabilities(cls, values: list[str]) -> list[str]:
        normalized = [normalize_task_text(value) for value in values]
        if any(not value for value in normalized):
            raise ValueError("capability values must be non-empty")
        return list(dict.fromkeys(normalized))


class CollectionTaskLeaseRenewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lease_token: str = Field(min_length=8, max_length=128)


class CollectionTaskImageResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    succeeded: int = Field(default=0, ge=0, le=10000)
    failed: int = Field(default=0, ge=0, le=10000)
    existing: int = Field(default=0, ge=0, le=10000)


class CollectionTaskResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str = Field(min_length=1, max_length=80, pattern=r"^\d+$")
    snapshot_id: int | None = Field(default=None, ge=1)
    images: CollectionTaskImageResult = Field(default_factory=CollectionTaskImageResult)


class CollectionTaskCompleteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lease_token: str = Field(min_length=8, max_length=128)
    result: CollectionTaskResult


class CollectionTaskFailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lease_token: str = Field(min_length=8, max_length=128)
    error_code: TaskErrorCode
    retryable: bool
    message: str = Field(min_length=1, max_length=240)

    @field_validator("message")
    @classmethod
    def normalize_safe_message(cls, value: str) -> str:
        normalized = normalize_task_text(value)
        lowered = normalized.lower()
        if not normalized:
            raise ValueError("message must be non-empty")
        if any(token in lowered for token in ("<html", "<script", "traceback", "authorization:", "cookie", "token=")):
            raise ValueError("message contains disallowed diagnostic content")
        return normalized
