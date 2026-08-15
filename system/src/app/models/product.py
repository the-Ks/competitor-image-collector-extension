from datetime import datetime

from datetime import timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, event
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        UniqueConstraint("platform", "external_product_id", name="uq_products_platform_external_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    platform: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    external_product_id: Mapped[str] = mapped_column(String(80), nullable=False)
    canonical_url: Mapped[str] = mapped_column(String(512), nullable=False)
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)

    snapshots: Mapped[list["ProductSnapshot"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="desc(ProductSnapshot.server_received_at)",
    )
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductImage.sort_order, ProductImage.created_at, ProductImage.id",
    )


class ProductSnapshot(Base):
    __tablename__ = "product_snapshots"
    __table_args__ = (
        UniqueConstraint("product_id", "payload_sha256", name="uq_product_snapshots_product_payload_hash"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    schema_version: Mapped[str] = mapped_column(String(80), nullable=False)
    selector_contract_version: Mapped[str] = mapped_column(String(80), nullable=False)
    source_captured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    server_received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    payload_sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    canonical_payload: Mapped[str] = mapped_column(Text, nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    store: Mapped[str | None] = mapped_column(String(120), nullable=True)
    current_price_text: Mapped[str] = mapped_column(String(120), nullable=False)
    original_price_text: Mapped[str | None] = mapped_column(String(120), nullable=True)
    sales_text: Mapped[str | None] = mapped_column(String(120), nullable=True)
    inventory_text: Mapped[str | None] = mapped_column(String(120), nullable=True)
    promotion_texts: Mapped[str] = mapped_column(Text, nullable=False)
    parameters: Mapped[str] = mapped_column(Text, nullable=False)
    review_state: Mapped[str] = mapped_column(String(40), nullable=False)
    review_summary_text: Mapped[str | None] = mapped_column(String(120), nullable=True)
    visible_comments: Mapped[str] = mapped_column(Text, nullable=False)

    product: Mapped[Product] = relationship(back_populates="snapshots")


class ProductImage(Base):
    __tablename__ = "product_images"
    __table_args__ = (
        UniqueConstraint("product_id", "sha256", name="uq_product_images_product_sha256"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    source_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    mime_type: Mapped[str] = mapped_column(String(32), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False)
    first_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    product: Mapped[Product] = relationship(back_populates="images")
    first_snapshot: Mapped[ProductSnapshot | None] = relationship()


@event.listens_for(ProductSnapshot, "before_update")
def prevent_snapshot_update(_mapper, _connection, _target: ProductSnapshot) -> None:
    raise ValueError("Product snapshots are immutable")


@event.listens_for(ProductImage, "before_update")
def refresh_product_image_updated_at(_mapper, _connection, target: ProductImage) -> None:
    target.updated_at = datetime.now(timezone.utc)
