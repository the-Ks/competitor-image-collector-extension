from datetime import datetime
import re
import unicodedata
from typing import Literal
from urllib.parse import urlparse, parse_qs

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

PRODUCT_DATA_REPORT_TYPE = "PROJECT_012_PRODUCT_DATA_EXPORT"
TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION = "taobao-visible-product.v1"
TAOBAO_VISIBLE_PRODUCT_SOURCE = "VISIBLE_PAGE"
TAOBAO_SELECTOR_CONTRACT_VERSION = "taobao-selector-contract.v1"
TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION = "taobao-snapshot-context.v1"
REVIEW_STATES = ("PRESENT_WITH_ITEMS", "PRESENT_EMPTY", "NOT_FOUND", "AMBIGUOUS")


def normalize_visible_text(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value)
    return re.sub(r"\s+", " ", normalized).strip()


class ProductDisplayFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=240)
    current_price_display: str = Field(min_length=1, max_length=120)
    original_price_display: str | None = Field(default=None, max_length=120)
    promotion_texts: list[str] = Field(default_factory=list, max_length=12)
    sales_display: str | None = Field(default=None, max_length=120)
    stock_display: str | None = Field(default=None, max_length=120)
    store_display: str | None = Field(default=None, max_length=120)

    @field_validator("promotion_texts")
    @classmethod
    def validate_promotion_texts(cls, values: list[str]) -> list[str]:
        for value in values:
            if not isinstance(value, str) or len(value) > 120:
                raise ValueError("promotion_texts entries must be strings up to 120 characters")
        return values


class ProductParameter(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    value: str = Field(min_length=1, max_length=240)


class ProductReviews(BaseModel):
    model_config = ConfigDict(extra="forbid")

    state: Literal["PRESENT_WITH_ITEMS", "PRESENT_EMPTY", "NOT_FOUND", "AMBIGUOUS"]
    summary_display: str | None = Field(default=None, max_length=120)
    visible_contents: list[str] = Field(default_factory=list, max_length=5)

    @field_validator("visible_contents")
    @classmethod
    def validate_visible_contents(cls, values: list[str]) -> list[str]:
        for value in values:
            if not isinstance(value, str) or len(value) > 240:
                raise ValueError("visible_contents entries must be strings up to 240 characters")
        return values


class CaptureContextOption(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    value: str = Field(min_length=1, max_length=240)

    @field_validator("name", "value")
    @classmethod
    def normalize_option_text(cls, value: str) -> str:
        normalized = normalize_visible_text(value)
        if not normalized:
            raise ValueError("selected option name and value must be non-empty")
        return normalized


class CaptureContext(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: Literal["taobao-snapshot-context.v1"]
    status: Literal["KNOWN", "UNKNOWN"]
    selected_options: list[CaptureContextOption] = Field(default_factory=list, max_length=32)

    @model_validator(mode="after")
    def validate_context_status(self) -> "CaptureContext":
        if self.status == "KNOWN" and not self.selected_options:
            raise ValueError("KNOWN capture_context requires at least one selected option")
        if self.status == "UNKNOWN" and self.selected_options:
            raise ValueError("UNKNOWN capture_context cannot include selected options")
        return self


class TaobaoVisibleProductPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reportType: Literal["PROJECT_012_PRODUCT_DATA_EXPORT"]
    schema_version: Literal["taobao-visible-product.v1"]
    captured_at: datetime
    platform: Literal["TAOBAO"]
    product_id: str = Field(min_length=5, max_length=80, pattern=r"^\d{5,}$")
    product_url: str = Field(min_length=1, max_length=512)
    selector_contract_version: Literal["taobao-selector-contract.v1"]
    source: Literal["VISIBLE_PAGE"]
    product: ProductDisplayFields
    parameters: list[ProductParameter] = Field(default_factory=list, max_length=64)
    reviews: ProductReviews
    capture_context: CaptureContext | None = None

    @field_validator("captured_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("captured_at must include a timezone")
        return value

    @model_validator(mode="after")
    def validate_canonical_taobao_url(self) -> "TaobaoVisibleProductPayload":
        parsed = urlparse(self.product_url)
        query = parse_qs(parsed.query, keep_blank_values=False)
        product_ids = query.get("id", [])
        expected_url = f"https://item.taobao.com/item.htm?id={self.product_id}"
        if (
            parsed.scheme != "https"
            or parsed.netloc != "item.taobao.com"
            or parsed.path != "/item.htm"
            or product_ids != [self.product_id]
            or self.product_url != expected_url
        ):
            raise ValueError("product_url must be canonical https://item.taobao.com/item.htm?id=<product_id>")
        return self

    @property
    def canonical_url(self) -> str:
        return f"https://item.taobao.com/item.htm?id={self.product_id}"
