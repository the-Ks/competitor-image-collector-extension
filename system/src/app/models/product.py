from datetime import datetime

from datetime import timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, event, inspect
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
    last_successful_page_url: Mapped[str | None] = mapped_column(Text, nullable=True)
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
    monitoring_target: Mapped["ProductMonitoringTarget | None"] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        uselist=False,
    )
    change_events: Mapped[list["ProductChangeEvent"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="desc(ProductChangeEvent.detected_at), desc(ProductChangeEvent.id)",
    )
    collection_tasks: Mapped[list["CollectionTask"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="desc(CollectionTask.created_at), desc(CollectionTask.id)",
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
    last_received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    payload_sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    semantic_sha256: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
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
    comparison_context_contract_version: Mapped[str] = mapped_column(
        String(80),
        nullable=False,
        default="taobao-snapshot-context.v1",
    )
    context_status: Mapped[str] = mapped_column(String(16), nullable=False, default="UNKNOWN", index=True)
    selected_options: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    context_signature: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)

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


class ProductMonitoringTarget(Base):
    __tablename__ = "product_monitoring_targets"
    __table_args__ = (
        UniqueConstraint("product_id", name="uq_product_monitoring_targets_product_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    baseline_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    last_compared_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    image_baseline_max_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    paused_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_error_code: Mapped[str | None] = mapped_column(String(80), nullable=True)

    product: Mapped[Product] = relationship(back_populates="monitoring_target")
    baseline_snapshot: Mapped[ProductSnapshot | None] = relationship(
        foreign_keys=[baseline_snapshot_id],
    )
    last_compared_snapshot: Mapped[ProductSnapshot | None] = relationship(
        foreign_keys=[last_compared_snapshot_id],
    )
    collection_tasks: Mapped[list["CollectionTask"]] = relationship(back_populates="monitoring_target")


class CollectionTask(Base):
    __tablename__ = "collection_tasks"
    __table_args__ = (
        UniqueConstraint("dedupe_key", name="uq_collection_tasks_dedupe_key"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    task_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    platform: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    product_id: Mapped[int | None] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=True, index=True)
    target_external_product_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    monitoring_target_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_monitoring_targets.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    target_url: Mapped[str] = mapped_column(Text, nullable=False)
    collection_scope: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    scheduled_for: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    available_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    lease_token: Mapped[str | None] = mapped_column(String(128), nullable=True)
    lease_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    max_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    dedupe_key: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    last_error_code: Mapped[str | None] = mapped_column(String(80), nullable=True)
    last_error_message: Mapped[str | None] = mapped_column(String(480), nullable=True)
    result_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    result_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    product: Mapped[Product | None] = relationship(back_populates="collection_tasks")
    monitoring_target: Mapped[ProductMonitoringTarget | None] = relationship(back_populates="collection_tasks")
    result_snapshot: Mapped[ProductSnapshot | None] = relationship()


class ProductChangeEvent(Base):
    __tablename__ = "product_change_events"
    __table_args__ = (
        UniqueConstraint("fingerprint", name="uq_product_change_events_fingerprint"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    source: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    previous_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    current_snapshot_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_snapshots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    change_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    field_path: Mapped[str] = mapped_column(String(160), nullable=False)
    old_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    new_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    reliable_numeric_delta: Mapped[str | None] = mapped_column(String(80), nullable=True)
    numeric_delta_kind: Mapped[str | None] = mapped_column(String(80), nullable=True)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    comparison_batch: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    fingerprint: Mapped[str] = mapped_column(String(64), nullable=False, index=True)

    product: Mapped[Product] = relationship(back_populates="change_events")
    previous_snapshot: Mapped[ProductSnapshot | None] = relationship(
        foreign_keys=[previous_snapshot_id],
    )
    current_snapshot: Mapped[ProductSnapshot | None] = relationship(
        foreign_keys=[current_snapshot_id],
    )


@event.listens_for(ProductSnapshot, "before_update")
def prevent_snapshot_update(_mapper, _connection, target: ProductSnapshot) -> None:
    changed = {
        attribute.key
        for attribute in inspect(target).attrs
        if attribute.history.has_changes()
    }
    if changed - {"last_received_at", "semantic_sha256"}:
        raise ValueError("Product snapshots are immutable")


@event.listens_for(ProductImage, "before_update")
def refresh_product_image_updated_at(_mapper, _connection, target: ProductImage) -> None:
    target.updated_at = datetime.now(timezone.utc)
