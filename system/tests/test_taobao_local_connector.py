import copy
import base64
import hashlib
import json
import subprocess
import sys
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.config import Settings
from app.db.base import Base
from app.main import create_app
from app.models.product import Product, ProductImage, ProductSnapshot

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "taobao_visible_product_v1.json"
PNG_BYTES = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=")
JPEG_BYTES = base64.b64decode(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////"
    "2wBDAf//////////////////////////////////////////////////////////////////////////////////////"
    "wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/"
    "9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAA"
    "AAAAAAAA/9oACAEDAQE/ASP/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/ASP/xAAUEAEAAAAAAAAA"
    "AAAAAAAAAAAA/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/If/Z"
)
WEBP_BYTES = base64.b64decode(
    "UklGRiACAABXRUJQVlA4WAoAAAAgAAAAAAAAAAAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3Nw"
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
    "AAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZA"
    "AAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJY"
    "WVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADT"
    "LXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcA"
    "bABlACAASQBuAGMALgAgADIAMAAxADZWUDggMgAAANABAJ0BKgEAAQAAwBIloAJ0ugH4AAOwAP7yqX/+ZefLQvloX/MvP/sZv0Zv0Zv"
    "6ygAA"
)
TRUNCATED_WEBP_BYTES = b"RIFF\x1a\x00\x00\x00WEBPVP8X\n\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00"
TRUNCATED_JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00\x01\x00\x01\x00\x00\xff\xd9"
HTML_BYTES = b"<html><script>alert(1)</script></html>"
SVG_BYTES = b"<svg xmlns='http://www.w3.org/2000/svg'><script /></svg>"


def fixture_payload() -> dict:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


def payload_for_product(product_id: str) -> dict:
    payload = fixture_payload()
    payload["product_id"] = product_id
    payload["product_url"] = f"https://item.taobao.com/item.htm?id={product_id}"
    payload["product"]["title"] = f"ANON_LOCAL_RECEIVER_SAMPLE {product_id}"
    return payload


@contextmanager
def local_connector_client(tmp_path, **settings_overrides):
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{tmp_path / 'taobao-local.db'}",
        **settings_overrides,
    )
    app = create_app(settings)
    with TestClient(app) as client:
        Base.metadata.create_all(client.app.state.engine)
        yield client


def test_local_connector_health_reports_loopback_contract(tmp_path):
    with local_connector_client(tmp_path) as client:
        response = client.get("/api/v1/local-connector/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "012-system",
        "mode": "local",
        "bind_host": "127.0.0.1",
        "port": 18012,
        "platforms": ["TAOBAO"],
        "schemas": ["taobao-visible-product.v1"],
    }


def test_connector_status_is_heartbeat_driven_and_keeps_login_state_explicit(tmp_path):
    with local_connector_client(tmp_path) as client:
        initial = client.get("/api/v1/local-connector/status")
        heartbeat = client.post(
            "/api/v1/local-connector/heartbeat",
            json={
                "schema": "local-connector-heartbeat.v1",
                "extension_name": "商海观澜采集伴侣",
                "extension_version": "0.2.0",
                "taobao_status": "AVAILABLE",
            },
        )
        connected = client.get("/api/v1/local-connector/status")

    assert initial.status_code == 200
    assert initial.json()["status"] == "not_detected"
    assert initial.json()["taobao_status"] == "NOT_VERIFIED"
    assert heartbeat.status_code == 200
    assert heartbeat.json()["status"] == "accepted"
    assert connected.json()["status"] == "connected"
    assert connected.json()["version_status"] == "current"
    assert connected.json()["taobao_status"] == "AVAILABLE"
    assert connected.json()["extension_name"] == "商海观澜采集伴侣"


def test_connector_status_expires_without_guessing_plugin_or_login_state(tmp_path):
    with local_connector_client(tmp_path) as client:
        client.post(
            "/api/v1/local-connector/heartbeat",
            json={
                "schema": "local-connector-heartbeat.v1",
                "extension_name": "商海观澜采集伴侣",
                "extension_version": "0.1.0",
                "taobao_status": "LOGIN_EXPIRED",
            },
        )
        client.app.state.connector_heartbeat["last_seen_at"] = (
            datetime.now(timezone.utc) - timedelta(minutes=2)
        )
        expired = client.get("/api/v1/local-connector/status")

    assert expired.status_code == 200
    assert expired.json() == {
        "status": "not_detected",
        "extension_name": None,
        "extension_version": None,
        "expected_extension_version": "0.2.0",
        "version_status": "unknown",
        "taobao_status": "NOT_VERIFIED",
        "last_seen_at": None,
    }


def test_valid_taobao_payload_creates_product_and_snapshot(tmp_path):
    with local_connector_client(tmp_path) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        with client.app.state.session_factory() as session:
            product = session.scalar(select(Product))
            snapshot = session.scalar(select(ProductSnapshot))

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "accepted"
    assert payload["created"] is True
    assert payload["schema_version"] == "taobao-visible-product.v1"
    assert product is not None
    assert snapshot is not None
    assert product.platform == "TAOBAO"
    assert product.external_product_id == "12345678901"
    assert snapshot.title == "ANON_LOCAL_RECEIVER_SAMPLE 商品标题"
    assert snapshot.current_price_text == "¥99.00"


def test_duplicate_payload_is_idempotent_and_changed_payload_creates_second_snapshot(tmp_path):
    payload = fixture_payload()
    changed = copy.deepcopy(payload)
    changed["captured_at"] = "2026-08-14T02:02:03+08:00"
    changed["product"]["current_price_display"] = "¥95.00"

    with local_connector_client(tmp_path) as client:
        first = client.post("/api/v1/local-connector/taobao/products", json=payload)
        duplicate = client.post("/api/v1/local-connector/taobao/products", json=payload)
        second = client.post("/api/v1/local-connector/taobao/products", json=changed)
        history = client.get(f"/api/v1/products/{first.json()['product_id']}/snapshots")

    assert first.status_code == 200
    assert duplicate.status_code == 200
    assert second.status_code == 200
    assert first.json()["created"] is True
    assert duplicate.json()["created"] is False
    assert duplicate.json()["snapshot_id"] == first.json()["snapshot_id"]
    assert second.json()["created"] is True
    assert second.json()["snapshot_id"] != first.json()["snapshot_id"]
    assert history.json()["total"] == 2
    assert history.json()["items"][0]["current_price_text"] == "¥95.00"


def test_product_list_detail_and_history_return_safe_latest_snapshot_fields(tmp_path):
    with local_connector_client(tmp_path) as client:
        ingest = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        product_id = ingest.json()["product_id"]
        listing = client.get("/api/v1/products")
        detail = client.get(f"/api/v1/products/{product_id}")
        history = client.get(f"/api/v1/products/{product_id}/snapshots")

    assert listing.status_code == 200
    assert listing.json()["total"] == 1
    item = listing.json()["items"][0]
    assert item["snapshot_count"] == 1
    assert item["latest_snapshot"]["store"] == "ANON 示例店铺"
    assert "canonical_payload" not in item["latest_snapshot"]
    assert detail.status_code == 200
    assert detail.json()["latest_snapshot"]["parameters"][0] == {
        "name": "ANON_PARAM_MATERIAL",
        "value": "ANON_VALUE_COTTON",
    }
    assert history.status_code == 200
    assert history.json()["items"][0]["reviews"]["visible_contents"] == [
        "ANON_REVIEW_BODY_ALPHA",
        "ANON_REVIEW_BODY_BETA",
    ]


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("schema_version", "unknown-schema.v1"),
        ("platform", "TMALL"),
        ("selector_contract_version", "unknown-selector.v1"),
        ("source", "DOM_SNAPSHOT"),
    ],
)
def test_rejects_unknown_schema_platform_selector_contract_and_source(tmp_path, field, value):
    payload = fixture_payload()
    payload[field] = value

    with local_connector_client(tmp_path) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "invalid_taobao_payload"


def test_rejects_product_id_and_url_mismatch(tmp_path):
    payload = fixture_payload()
    payload["product_url"] = "https://item.taobao.com/item.htm?id=99999999999"

    with local_connector_client(tmp_path) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "invalid_taobao_payload"


def test_rejects_unknown_fields_and_recursive_sensitive_content(tmp_path):
    unknown = fixture_payload()
    unknown["unexpected"] = "not allowed"
    sensitive = fixture_payload()
    sensitive["product"]["innerHTML"] = "<div>ANON</div>"
    dynamic_class = fixture_payload()
    dynamic_class["reviews"]["visible_contents"] = ["ItemTitle--AaBbCc12"]

    with local_connector_client(tmp_path) as client:
        unknown_response = client.post("/api/v1/local-connector/taobao/products", json=unknown)
        sensitive_response = client.post("/api/v1/local-connector/taobao/products", json=sensitive)
        dynamic_class_response = client.post("/api/v1/local-connector/taobao/products", json=dynamic_class)

    assert unknown_response.status_code == 422
    assert sensitive_response.status_code == 422
    assert "forbidden_key" in sensitive_response.text
    assert dynamic_class_response.status_code == 422
    assert "forbidden_dynamic_class" in dynamic_class_response.text


def test_rejects_oversized_payload_before_persistence(tmp_path):
    with local_connector_client(tmp_path, local_connector_max_body_bytes=100) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        with client.app.state.session_factory() as session:
            count = len(session.scalars(select(ProductSnapshot)).all())

    assert response.status_code == 413
    assert response.json()["detail"]["code"] == "payload_too_large"
    assert count == 0


def test_canonical_hash_is_generated_server_side(tmp_path):
    with local_connector_client(tmp_path) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        with client.app.state.session_factory() as session:
            snapshot = session.get(ProductSnapshot, response.json()["snapshot_id"])

    assert snapshot is not None
    assert snapshot.payload_sha256 == hashlib.sha256(snapshot.canonical_payload.encode("utf-8")).hexdigest()
    assert snapshot.payload_sha256 != "client-provided"


def test_product_snapshots_are_immutable(tmp_path):
    with local_connector_client(tmp_path) as client:
        response = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        with client.app.state.session_factory() as session:
            snapshot = session.get(ProductSnapshot, response.json()["snapshot_id"])
            snapshot.title = "mutated"
            with pytest.raises(ValueError, match="immutable"):
                session.commit()


def upload_image(client, product_id: str, content: bytes, mime_type: str, **form_overrides):
    form = {
        "category": form_overrides.pop("category", "main"),
        "sort_order": str(form_overrides.pop("sort_order", 0)),
    }
    source_url = form_overrides.pop("source_url", None)
    if source_url is not None:
        form["source_url"] = source_url
    filename = form_overrides.pop("filename", "image.bin")
    return client.post(
        f"/api/v1/local-connector/taobao/products/{product_id}/images",
        data=form,
        files={"file": (filename, content, mime_type)},
    )


def test_valid_jpeg_png_and_webp_uploads_create_product_image_records_and_cover(tmp_path):
    storage_dir = tmp_path / "product-images"
    with local_connector_client(tmp_path, product_image_storage_dir=str(storage_dir)) as client:
        ingest = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        product_id = ingest.json()["product_id"]
        first = upload_image(
            client,
            "12345678901",
            JPEG_BYTES,
            "image/jpeg",
            category="sku",
            sort_order=2,
            source_url="https://img.alicdn.com/imgextra/anon.jpg",
        )
        second = upload_image(client, "12345678901", PNG_BYTES, "image/png", category="main", sort_order=1)
        third = upload_image(client, "12345678901", WEBP_BYTES, "image/webp", category="detail", sort_order=3)
        listing = client.get("/api/v1/products")
        images = client.get(f"/api/v1/products/{product_id}/images")
        main_content = client.get(second.json()["image"]["content_url"])
        with client.app.state.session_factory() as session:
            stored = session.scalars(select(ProductImage)).all()

    assert first.status_code == 200
    assert second.status_code == 200
    assert third.status_code == 200
    assert first.json()["image"]["created"] is True
    assert first.json()["image"]["sha256"] == hashlib.sha256(JPEG_BYTES).hexdigest()
    assert first.json()["image"]["source_url"] == "https://img.alicdn.com/imgextra/anon.jpg"
    assert first.json()["image"]["width"] == 1
    assert first.json()["image"]["height"] == 1
    assert second.json()["image"]["width"] == 1
    assert second.json()["image"]["height"] == 1
    assert listing.json()["items"][0]["cover_image_url"] == second.json()["image"]["content_url"]
    assert listing.json()["items"][0]["image_count"] == 3
    assert images.json()["total"] == 3
    assert [item["category"] for item in images.json()["items"]] == ["main", "sku", "detail"]
    assert main_content.status_code == 200
    assert main_content.headers["content-type"] == "image/png"
    assert main_content.headers["cache-control"] == "private, max-age=86400, immutable"
    assert len(stored) == 3
    assert all(not Path(image.storage_path).is_absolute() for image in stored)
    assert all(".." not in Path(image.storage_path).parts for image in stored)
    assert (storage_dir / "taobao" / "12345678901" / f"{hashlib.sha256(PNG_BYTES).hexdigest()}.png").exists()


def test_duplicate_upload_returns_existing_record_without_rewriting_file(tmp_path):
    storage_dir = tmp_path / "product-images"
    with local_connector_client(tmp_path, product_image_storage_dir=str(storage_dir)) as client:
        client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        first = upload_image(client, "12345678901", PNG_BYTES, "image/png", category="main")
        image_path = storage_dir / "taobao" / "12345678901" / f"{hashlib.sha256(PNG_BYTES).hexdigest()}.png"
        mtime = image_path.stat().st_mtime_ns
        duplicate = upload_image(client, "12345678901", PNG_BYTES, "image/png", category="detail", sort_order=99)
        with client.app.state.session_factory() as session:
            count = len(session.scalars(select(ProductImage)).all())

    assert duplicate.status_code == 200
    assert duplicate.json()["image"]["created"] is False
    assert duplicate.json()["image"]["id"] == first.json()["image"]["id"]
    assert count == 1
    assert image_path.stat().st_mtime_ns == mtime


def test_same_image_content_can_belong_to_different_products(tmp_path):
    with local_connector_client(tmp_path, product_image_storage_dir=str(tmp_path / "product-images")) as client:
        first_ingest = client.post("/api/v1/local-connector/taobao/products", json=payload_for_product("12345678901"))
        second_ingest = client.post("/api/v1/local-connector/taobao/products", json=payload_for_product("22222222222"))
        first = upload_image(client, "12345678901", PNG_BYTES, "image/png")
        second = upload_image(client, "22222222222", PNG_BYTES, "image/png")

    assert first_ingest.status_code == 200
    assert second_ingest.status_code == 200
    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["image"]["sha256"] == second.json()["image"]["sha256"]
    assert first.json()["image"]["product_id"] != second.json()["image"]["product_id"]
    assert first.json()["image"]["id"] != second.json()["image"]["id"]


def test_upload_rejects_missing_product_invalid_id_empty_large_bad_mime_and_unsafe_types(tmp_path):
    with local_connector_client(
        tmp_path,
        product_image_storage_dir=str(tmp_path / "product-images"),
        product_image_max_bytes=512,
    ) as client:
        client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        missing = upload_image(client, "99999999999", PNG_BYTES[:10], "image/png")
        invalid_id = upload_image(client, "abc123", PNG_BYTES[:10], "image/png")
        empty = upload_image(client, "12345678901", b"", "image/png")
        too_large = upload_image(client, "12345678901", b"\x89PNG\r\n\x1a\n" + (b"x" * 600), "image/png")
        mismatch = upload_image(client, "12345678901", PNG_BYTES, "image/jpeg")
        truncated_jpeg = upload_image(client, "12345678901", TRUNCATED_JPEG_BYTES, "image/jpeg")
        truncated_webp = upload_image(client, "12345678901", TRUNCATED_WEBP_BYTES, "image/webp")
        svg = upload_image(client, "12345678901", SVG_BYTES, "image/svg+xml")
        html = upload_image(client, "12345678901", HTML_BYTES, "text/html")
        bad_source_url = upload_image(client, "12345678901", PNG_BYTES[:10], "image/png", source_url="http://example.test/a.png")
        with client.app.state.session_factory() as session:
            count = len(session.scalars(select(ProductImage)).all())

    assert missing.status_code == 404
    assert missing.json()["detail"]["code"] == "product_not_found"
    assert invalid_id.status_code == 422
    assert empty.status_code == 422
    assert empty.json()["detail"]["code"] == "empty_image_file"
    assert too_large.status_code == 413
    assert mismatch.status_code == 422
    assert mismatch.json()["detail"]["code"] == "image_mime_signature_mismatch"
    assert truncated_jpeg.status_code == 422
    assert truncated_jpeg.json()["detail"]["code"] == "invalid_image_file"
    assert truncated_webp.status_code == 422
    assert truncated_webp.json()["detail"]["code"] == "invalid_image_file"
    assert svg.status_code == 422
    assert html.status_code == 422
    assert bad_source_url.status_code == 422
    assert count == 0


def test_upload_ignores_client_filename_and_does_not_fetch_source_url(tmp_path):
    with local_connector_client(tmp_path, product_image_storage_dir=str(tmp_path / "product-images")) as client:
        ingest = client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        product_id = ingest.json()["product_id"]
        response = upload_image(
            client,
            "12345678901",
            PNG_BYTES,
            "image/png",
            filename="../../evil.png",
            source_url="https://127.0.0.1/this-must-not-be-fetched.png",
        )
        wrong_product = client.get(f"/api/v1/products/{product_id + 1}/images/{response.json()['image']['id']}/content")
        missing_image = client.get(f"/api/v1/products/{product_id}/images/999999/content")
        detail = client.get(f"/api/v1/products/{product_id}")
        with client.app.state.session_factory() as session:
            image = session.scalar(select(ProductImage))

    assert response.status_code == 200
    assert response.json()["image"]["source_url"] == "https://127.0.0.1/this-must-not-be-fetched.png"
    assert image is not None
    assert "evil" not in image.storage_path
    assert image.storage_path == f"taobao/12345678901/{hashlib.sha256(PNG_BYTES).hexdigest()}.png"
    assert wrong_product.status_code == 404
    assert missing_image.status_code == 404
    assert detail.json()["cover_image_url"] == response.json()["image"]["content_url"]


def test_product_list_reports_null_cover_when_no_images_exist(tmp_path):
    with local_connector_client(tmp_path) as client:
        client.post("/api/v1/local-connector/taobao/products", json=fixture_payload())
        listing = client.get("/api/v1/products")

    item = listing.json()["items"][0]
    assert item["cover_image_url"] is None
    assert item["image_count"] == 0
    assert item["image_categories"] == {"main": 0, "sku": 0, "detail": 0, "other": 0}


def run_cleanup_script(database_url: str, *args: str, image_storage_dir: Path | None = None):
    root = Path(__file__).resolve().parents[1]
    command = [sys.executable, str(root / "scripts" / "cleanup_demo_business_data.py"), *args, "--database-url", database_url]
    if image_storage_dir is not None:
        command.extend(["--image-storage-dir", str(image_storage_dir)])
    result = subprocess.run(
        command,
        cwd=root,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(result.stdout)


def test_cleanup_demo_business_data_dry_run_reports_only_explicit_demo_records(tmp_path):
    database_path = tmp_path / "taobao-local.db"
    database_url = f"sqlite:///{database_path}"
    storage_dir = tmp_path / "product-images"
    demo_payload = payload_for_product("1000123")
    demo_payload["product"]["title"] = "ANON_TITLE_ALPHA"
    real_payload = payload_for_product("810424495799")
    real_payload["product"]["title"] = "ANON 真实淘宝商品"
    real_payload["product"]["store_display"] = "ANON 真实店铺"
    with local_connector_client(tmp_path, product_image_storage_dir=str(storage_dir)) as client:
        client.post("/api/v1/local-connector/taobao/products", json=demo_payload)
        client.post("/api/v1/local-connector/taobao/products", json=real_payload)
        client.post("/api/v1/local-connector/taobao/products", json=payload_for_product("1055488863462"))
        upload_image(client, "1000123", PNG_BYTES, "image/png")

    report = run_cleanup_script(database_url, "--dry-run", image_storage_dir=storage_dir)

    assert report["mode"] == "dry-run"
    assert report["preserved_product_exists"] is True
    assert report["counts"] == {"product_images": 1, "product_snapshots": 1, "products": 1}
    assert [record["external_id"] for record in report["records"] if record["table"] == "products"] == ["1000123"]
    assert all(record["external_id"] not in {"810424495799", "1055488863462"} for record in report["records"])
    assert [target["external_id"] for target in report["image_directory_targets"]] == ["1000123"]
    assert report["image_file_count"] == 1


def test_cleanup_demo_business_data_apply_backs_up_deletes_fixture_images_and_preserves_real_product(tmp_path):
    database_path = tmp_path / "taobao-local.db"
    database_url = f"sqlite:///{database_path}"
    backup_dir = tmp_path / "backups"
    storage_dir = tmp_path / "product-images"
    demo_payload = payload_for_product("1000123")
    demo_payload["product"]["title"] = "ANON_TITLE_ALPHA"
    real_payload = payload_for_product("810424495799")
    real_payload["product"]["title"] = "ANON 真实淘宝商品"
    real_payload["product"]["store_display"] = "ANON 真实店铺"
    with local_connector_client(tmp_path, product_image_storage_dir=str(storage_dir)) as client:
        client.post("/api/v1/local-connector/taobao/products", json=demo_payload)
        client.post("/api/v1/local-connector/taobao/products", json=real_payload)
        client.post("/api/v1/local-connector/taobao/products", json=payload_for_product("1055488863462"))
        upload_image(client, "1000123", PNG_BYTES, "image/png")

    demo_image_dir = storage_dir / "taobao" / "1000123"
    assert demo_image_dir.exists()

    report = run_cleanup_script(database_url, "--apply", "--backup-dir", str(backup_dir), image_storage_dir=storage_dir)

    assert report["mode"] == "apply"
    assert report["deleted_counts"] == {"product_images": 1, "product_snapshots": 1, "products": 1}
    assert report["deleted_file_counts"] == {"directories": 1, "files": 1}
    assert report["remaining_demo_records"] == []
    assert Path(report["backup_path"]).exists()
    assert not demo_image_dir.exists()

    with local_connector_client(tmp_path, product_image_storage_dir=str(storage_dir)) as client:
        with client.app.state.session_factory() as session:
            products = session.scalars(select(Product).order_by(Product.external_product_id)).all()
            snapshots = session.scalars(select(ProductSnapshot)).all()
            images = session.scalars(select(ProductImage)).all()

    assert [product.external_product_id for product in products] == ["1055488863462", "810424495799"]
    assert len(snapshots) == 2
    assert images == []
