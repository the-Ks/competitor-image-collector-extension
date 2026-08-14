import copy
import hashlib
import json
from contextlib import contextmanager
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.config import Settings
from app.db.base import Base
from app.main import create_app
from app.models.product import Product, ProductSnapshot

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "taobao_visible_product_v1.json"


def fixture_payload() -> dict:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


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
