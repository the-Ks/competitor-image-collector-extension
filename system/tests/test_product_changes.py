import base64
import copy
import json
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import select

import app.services.product_changes as product_changes
from app.core.config import Settings
from app.db.base import Base
from app.main import create_app
from app.models.product import Product, ProductChangeEvent, ProductImage, ProductMonitoringTarget, ProductSnapshot
from app.schemas.taobao_visible_product import TaobaoVisibleProductPayload
from app.services.taobao_snapshots import canonical_payload_json, payload_sha256, store_taobao_product_snapshot

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "taobao_visible_product_v1.json"
PNG_BYTES = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=")


def fixture_payload() -> dict:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


def with_context(payload: dict, status: str = "KNOWN", options: list[dict[str, str]] | None = None) -> dict:
    updated = copy.deepcopy(payload)
    updated["capture_context"] = {
        "schema_version": "taobao-snapshot-context.v1",
        "status": status,
        "selected_options": options or [],
    }
    return updated


def without_context(payload: dict) -> dict:
    updated = copy.deepcopy(payload)
    updated.pop("capture_context", None)
    return updated

def changed_payload(**updates) -> dict:
    payload = copy.deepcopy(fixture_payload())
    payload["captured_at"] = updates.pop("captured_at", "2026-08-14T02:02:03+08:00")
    for path, value in updates.items():
        target = payload
        parts = path.split(".")
        for part in parts[:-1]:
            target = target[part]
        target[parts[-1]] = value
    return payload


@contextmanager
def local_client(tmp_path, **settings_overrides):
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{tmp_path / 'changes.db'}",
        product_image_storage_dir=str(tmp_path / "product-images"),
        **settings_overrides,
    )
    app = create_app(settings)
    with TestClient(app) as client:
        Base.metadata.create_all(client.app.state.engine)
        yield client


def post_product(client, payload):
    response = client.post("/api/v1/local-connector/taobao/products", json=payload)
    assert response.status_code == 200, response.text
    return response.json()


def start_monitoring(client, product_id: int):
    response = client.post(f"/api/v1/products/{product_id}/monitoring")
    assert response.status_code == 200, response.text
    return response.json()


def list_events(client, product_id: int | None = None):
    path = "/api/v1/changes" if product_id is None else f"/api/v1/products/{product_id}/changes"
    response = client.get(path)
    assert response.status_code == 200, response.text
    return response.json()["items"]


def upload_image(client, product_id: str, content: bytes = PNG_BYTES):
    return client.post(
        f"/api/v1/local-connector/taobao/products/{product_id}/images",
        data={"category": "main", "sort_order": "1"},
        files={"file": ("anon.png", content, "image/png")},
    )


def event_types(client, product_id: int):
    return [item["change_type"] for item in list_events(client, product_id)]


def first_event(client, product_id: int, change_type: str) -> dict:
    return next(item for item in list_events(client, product_id) if item["change_type"] == change_type)


def test_first_monitoring_join_uses_latest_snapshot_as_baseline_without_events(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        target = start_monitoring(client, ingest["product_id"])
        events = list_events(client, ingest["product_id"])

    assert target["status"] == "ACTIVE"
    assert target["baseline_snapshot_id"] == ingest["snapshot_id"]
    assert target["last_compared_snapshot_id"] == ingest["snapshot_id"]
    assert events == []


def test_monitoring_requires_an_existing_snapshot(tmp_path):
    with local_client(tmp_path) as client:
        response = client.post("/api/v1/products/999/monitoring")

    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "product_not_found"


def test_monitoring_patch_is_strict_about_unknown_fields(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        response = client.patch(
            f"/api/v1/products/{ingest['product_id']}/monitoring",
            json={"status": "PAUSED", "raw_payload": {"unsafe": True}},
        )

    assert response.status_code == 422
    assert "extra_forbidden" in response.text


def test_unmonitored_product_and_paused_monitoring_do_not_generate_events(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        start_monitoring(client, ingest["product_id"])
        paused = client.patch(f"/api/v1/products/{ingest['product_id']}/monitoring", json={"status": "PAUSED"})
        post_product(client, changed_payload(captured_at="2026-08-14T03:02:03+08:00", **{"product.current_price_display": "¥90.00"}))
        events = list_events(client, ingest["product_id"])

    assert paused.status_code == 200
    assert paused.json()["status"] == "PAUSED"
    assert events == []


def test_resume_monitoring_rebuilds_baseline_without_replaying_paused_changes(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        client.patch(f"/api/v1/products/{ingest['product_id']}/monitoring", json={"status": "PAUSED"})
        paused_change = post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        resumed = client.patch(f"/api/v1/products/{ingest['product_id']}/monitoring", json={"status": "ACTIVE"})
        events = list_events(client, ingest["product_id"])

    assert resumed.status_code == 200
    assert resumed.json()["baseline_snapshot_id"] == paused_change["snapshot_id"]
    assert resumed.json()["last_compared_snapshot_id"] == paused_change["snapshot_id"]
    assert events == []


def test_identical_payload_is_idempotent_and_does_not_generate_events(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        duplicate = post_product(client, fixture_payload())
        events = list_events(client, ingest["product_id"])

    assert duplicate["created"] is False
    assert duplicate["change_detection"]["reason"] == "existing_snapshot"
    assert events == []


def test_semantic_duplicate_ignores_capture_time_and_tracking_url_but_updates_last_received(tmp_path):
    first_payload = fixture_payload()
    second_payload = copy.deepcopy(first_payload)
    second_payload["captured_at"] = "2026-08-17T06:15:00Z"
    second_payload["product_url"] = (
        "https://item.taobao.com/item.htm?skuId=9001&abbucket=16&id=12345678901&spm=anon"
    )
    first = TaobaoVisibleProductPayload.model_validate(first_payload)
    second = TaobaoVisibleProductPayload.model_validate(second_payload)

    with local_client(tmp_path) as client:
        with client.app.state.session_factory() as session:
            _, first_snapshot, first_created = store_taobao_product_snapshot(
                session,
                first,
                received_at=datetime(2026, 8, 17, 6, 15, tzinfo=timezone.utc),
            )
            first_payload_sha256 = first_snapshot.payload_sha256
            first_semantic_sha256 = first_snapshot.semantic_sha256
            _, second_snapshot, second_created = store_taobao_product_snapshot(
                session,
                second,
                received_at=datetime(2026, 8, 17, 6, 20, tzinfo=timezone.utc),
            )
        product_response = client.get("/api/v1/products/1")
        history_response = client.get("/api/v1/products/1/snapshots")

    assert first_created is True
    assert second_created is False
    assert second_snapshot.id == first_snapshot.id
    assert second_snapshot.payload_sha256 == first_payload_sha256
    assert first_payload_sha256 != payload_sha256(canonical_payload_json(second))
    assert second_snapshot.semantic_sha256 == first_semantic_sha256
    assert second_snapshot.last_received_at.replace(tzinfo=timezone.utc) == datetime(2026, 8, 17, 6, 20, tzinfo=timezone.utc)
    assert product_response.status_code == 200
    assert product_response.json()["canonical_url"] == "https://item.taobao.com/item.htm?id=12345678901"
    assert product_response.json()["last_successful_page_url"] == second_payload["product_url"]
    assert product_response.json()["snapshot_count"] == 1
    assert product_response.json()["latest_snapshot"]["status_formed_at"].startswith("2026-08-17T06:15:00")
    assert product_response.json()["latest_snapshot"]["last_received_at"].endswith("Z")
    assert history_response.status_code == 200
    assert history_response.json()["total"] == 1


def test_incomplete_payload_cannot_overwrite_last_successful_page_url_or_create_snapshot(tmp_path):
    complete = fixture_payload()
    complete["product_url"] = (
        "https://item.taobao.com/item.htm?id=12345678901&abbucket=16&skuId=9001&spm=anon"
    )
    incomplete = copy.deepcopy(complete)
    incomplete["captured_at"] = "2026-08-17T06:25:00Z"
    incomplete["parameters"] = []
    incomplete["reviews"] = {
        "state": "NOT_FOUND",
        "summary_display": None,
        "visible_contents": [],
    }

    with local_client(tmp_path) as client:
        first = post_product(client, complete)
        rejected = client.post("/api/v1/local-connector/taobao/products", json=incomplete)
        product_response = client.get(f"/api/v1/products/{first['product_id']}")
        history_response = client.get(f"/api/v1/products/{first['product_id']}/snapshots")

    assert rejected.status_code == 422
    assert rejected.json()["detail"]["code"] == "incomplete_taobao_payload"
    assert product_response.status_code == 200
    assert product_response.json()["last_successful_page_url"] == complete["product_url"]
    assert history_response.status_code == 200
    assert history_response.json()["total"] == 1


def test_current_price_change_records_text_and_reliable_numeric_delta(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["CURRENT_PRICE_CHANGED"]
    assert events[0]["old_value"] == "¥99.00"
    assert events[0]["new_value"] == "¥95.00"
    assert events[0]["reliable_numeric_delta"] == "-4"
    assert events[0]["numeric_delta_kind"] == "CNY"


def test_change_event_payload_is_safe_and_does_not_expose_raw_snapshot_or_paths(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        response = client.get("/api/v1/changes")

    assert response.status_code == 200
    body = json.dumps(response.json(), ensure_ascii=False)
    assert "canonical_payload" not in body
    assert "storage_path" not in body
    assert "D:\\" not in body
    assert "XPath" not in body
    assert "dynamic class" not in body


def test_original_price_null_to_value_and_back_records_display_text(tmp_path):
    first = fixture_payload()
    first["product"]["original_price_display"] = None
    with local_client(tmp_path) as client:
        ingest = post_product(client, first)
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.original_price_display": "优惠前 ¥129.00"}))
        post_product(client, changed_payload(captured_at="2026-08-14T03:02:03+08:00", **{"product.original_price_display": None, "product.current_price_display": "¥98.00"}))
        events = [event for event in list_events(client, ingest["product_id"]) if event["change_type"] == "ORIGINAL_PRICE_CHANGED"]

    assert len(events) == 2
    assert {event["old_value"] for event in events} == {None, "优惠前 ¥129.00"}
    assert {event["new_value"] for event in events} == {None, "优惠前 ¥129.00"}


def test_original_price_value_to_value_records_reliable_numeric_delta(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.original_price_display": "优惠前 ¥139.00"}))
        event = first_event(client, ingest["product_id"], "ORIGINAL_PRICE_CHANGED")

    assert event["old_value"] == "¥129.00"
    assert event["new_value"] == "优惠前 ¥139.00"
    assert event["reliable_numeric_delta"] == "10"
    assert event["numeric_delta_kind"] == "CNY"


def test_starting_price_and_multi_amount_prices_do_not_create_numeric_delta(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "¥88起"}))
        post_product(client, changed_payload(captured_at="2026-08-14T03:02:03+08:00", **{"product.current_price_display": "¥88-¥99"}))
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["CURRENT_PRICE_CHANGED", "CURRENT_PRICE_CHANGED"]
    assert all(event["reliable_numeric_delta"] is None for event in events)


def test_multi_amount_price_text_fails_closed_without_interpreting_delta(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "优惠 ¥88 ¥99"}))
        event = first_event(client, ingest["product_id"], "CURRENT_PRICE_CHANGED")

    assert event["old_value"] == "¥99.00"
    assert event["new_value"] == "优惠 ¥88 ¥99"
    assert event["reliable_numeric_delta"] is None
    assert event["numeric_delta_kind"] is None


def test_promotion_and_sales_changes_preserve_display_text(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.promotion_texts": ["ANON 新优惠"], "product.sales_display": "已售 200+"}))
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["PROMOTION_CHANGED", "SALES_CHANGED"]
    sales = next(event for event in events if event["change_type"] == "SALES_CHANGED")
    assert sales["old_value"] == "已售 100+"
    assert sales["new_value"] == "已售 200+"
    assert sales["reliable_numeric_delta"] == "100"
    assert sales["numeric_delta_kind"] == "DISPLAYED_SALES_LOWER_BOUND"


def test_sales_incompatible_plus_expression_has_no_numeric_delta(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.sales_display": "已售 200"}))
        event = first_event(client, ingest["product_id"], "SALES_CHANGED")

    assert event["old_value"] == "已售 100+"
    assert event["new_value"] == "已售 200"
    assert event["reliable_numeric_delta"] is None
    assert event["numeric_delta_kind"] is None


def test_promotion_added_and_removed_are_display_text_changes_only(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.promotion_texts": ["ANON 满100减10", "ANON 第二条优惠"]}))
        post_product(client, changed_payload(captured_at="2026-08-14T03:02:03+08:00", **{"product.promotion_texts": []}))
        events = [event for event in list_events(client, ingest["product_id"]) if event["change_type"] == "PROMOTION_CHANGED"]

    assert len(events) == 2
    assert {
        (event["old_value"], event["new_value"])
        for event in events
    } == {
        ("ANON 满100减10；ANON 店铺券可叠加", "ANON 满100减10；ANON 第二条优惠"),
        ("ANON 满100减10；ANON 第二条优惠", None),
    }
    assert all(event["reliable_numeric_delta"] is None for event in events)


def test_parameter_order_does_not_generate_change_but_added_removed_and_changed_do(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        reordered = changed_payload(parameters=[
            {"name": "ANON_PARAM_SIZE", "value": "ANON_VALUE_STANDARD"},
            {"name": "ANON_PARAM_MATERIAL", "value": "ANON_VALUE_COTTON"},
        ])
        post_product(client, reordered)
        changed = changed_payload(
            captured_at="2026-08-14T03:02:03+08:00",
            parameters=[
                {"name": "ANON_PARAM_MATERIAL", "value": "ANON_VALUE_LINEN"},
                {"name": "ANON_PARAM_COLOR", "value": "ANON_VALUE_BLUE"},
            ],
        )
        post_product(client, changed)
        types = event_types(client, ingest["product_id"])

    assert types == ["PARAMETER_ADDED", "PARAMETER_REMOVED", "PARAMETER_CHANGED"]


def test_parameter_name_whitespace_is_normalized_for_key_matching(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(parameters=[
            {"name": " ANON_PARAM_MATERIAL ", "value": "ANON_VALUE_COTTON"},
            {"name": "ANON_PARAM_SIZE", "value": "ANON_VALUE_STANDARD"},
        ]))
        types = event_types(client, ingest["product_id"])

    assert types == []


def test_title_whitespace_is_ignored_but_real_title_change_is_recorded(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.title": "  ANON_LOCAL_RECEIVER_SAMPLE   商品标题  "}))
        post_product(client, changed_payload(captured_at="2026-08-14T03:02:03+08:00", **{"product.title": "ANON_LOCAL_RECEIVER_SAMPLE 新标题"}))
        types = event_types(client, ingest["product_id"])

    assert types == ["TITLE_CHANGED"]


def test_review_body_rotation_is_ignored_but_review_state_or_count_change_is_recorded(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        rotated = changed_payload(reviews={"state": "PRESENT_WITH_ITEMS", "summary_display": "共 10 条匿名评价", "visible_contents": ["ANON_REVIEW_BODY_GAMMA", "ANON_REVIEW_BODY_DELTA"]})
        post_product(client, rotated)
        empty = changed_payload(captured_at="2026-08-14T03:02:03+08:00", reviews={"state": "PRESENT_EMPTY", "summary_display": None, "visible_contents": []})
        post_product(client, empty)
        types = event_types(client, ingest["product_id"])

    assert types == ["REVIEW_STATE_CHANGED"]


def test_created_image_generates_image_added_but_duplicate_image_and_deletion_are_not_inferred(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        baseline = upload_image(client, "12345678901")
        assert baseline.status_code == 200
        start_monitoring(client, ingest["product_id"])
        new_image = upload_image(client, "12345678901", PNG_BYTES + b"changed")
        duplicate = upload_image(client, "12345678901", PNG_BYTES + b"changed")
        events = list_events(client, ingest["product_id"])

    assert new_image.status_code == 200
    assert new_image.json()["image"]["created"] is True
    assert duplicate.status_code == 200
    assert duplicate.json()["image"]["created"] is False
    assert [event["change_type"] for event in events] == ["IMAGE_ADDED"]
    assert events[0]["new_value"].startswith(f"/api/v1/products/{ingest['product_id']}/images/")


def test_unmonitored_image_upload_does_not_generate_change_event(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        response = upload_image(client, "12345678901")
        events = list_events(client, ingest["product_id"])

    assert response.status_code == 200
    assert response.json()["change_detection"]["reason"] == "not_active"
    assert events == []


def test_image_added_event_is_idempotent_when_reprocessed(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        response = upload_image(client, "12345678901", PNG_BYTES + b"new")
        image_id = response.json()["image"]["id"]
        with client.app.state.session_factory() as session:
            image = session.get(ProductImage, image_id)
            replay = product_changes.process_image_added_change(session, image, True)
            count = len(session.scalars(select(ProductChangeEvent)).all())

    assert response.json()["change_detection"]["created"] == 1
    assert replay["status"] == "processed"
    assert replay["created"] == 0
    assert count == 1


def test_reprocessing_same_snapshot_pair_is_idempotent(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        changed = post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        with client.app.state.session_factory() as session:
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == ingest["product_id"]))
            target.last_compared_snapshot_id = ingest["snapshot_id"]
            session.commit()
            replay = product_changes.process_snapshot_change(session, ingest["product_id"], changed["snapshot_id"])
            already_compared = product_changes.process_snapshot_change(session, ingest["product_id"], changed["snapshot_id"])
            count = len(session.scalars(select(ProductChangeEvent)).all())

    assert replay["status"] == "processed"
    assert replay["created"] == 0
    assert already_compared["reason"] == "already_compared"
    assert count == 1


def test_same_known_context_price_change_generates_deterministic_price_event(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["CURRENT_PRICE_CHANGED"]
    assert events[0]["reliable_numeric_delta"] == "-4"


def test_different_known_context_generates_only_context_changed_for_sensitive_fields(tmp_path):
    changed = changed_payload(
        **{
            "product.current_price_display": "¥88.00",
            "product.original_price_display": "¥118.00",
            "product.promotion_texts": ["ANON_SKU_PROMO"],
            "product.sales_display": "已售 200+",
            "capture_context": {
                "schema_version": "taobao-snapshot-context.v1",
                "status": "KNOWN",
                "selected_options": [
                    {"name": "ANON_OPTION_COLOR", "value": "ANON_OPTION_WHITE"},
                    {"name": "ANON_OPTION_SIZE", "value": "ANON_OPTION_STANDARD"},
                ],
            },
        }
    )
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed)
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["CONTEXT_CHANGED"]
    assert not {"CURRENT_PRICE_CHANGED", "ORIGINAL_PRICE_CHANGED", "PROMOTION_CHANGED", "SALES_CHANGED"} & {event["change_type"] for event in events}
    assert events[0]["old_value"] == "商品展示上下文 A"
    assert events[0]["new_value"] == "商品展示上下文 B"


def test_legacy_unknown_context_sensitive_text_change_generates_visible_text_changed_only(tmp_path):
    base = without_context(fixture_payload())
    changed = without_context(changed_payload(
        **{
            "product.current_price_display": "¥95.00",
            "product.original_price_display": "¥119.00",
            "product.promotion_texts": ["ANON_UNKNOWN_PROMO"],
            "product.sales_display": "已售 200+",
        }
    ))
    with local_client(tmp_path) as client:
        ingest = post_product(client, base)
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed)
        events = list_events(client, ingest["product_id"])

    assert [event["change_type"] for event in events] == ["VISIBLE_TEXT_CHANGED"]
    assert not {"CURRENT_PRICE_CHANGED", "ORIGINAL_PRICE_CHANGED", "PROMOTION_CHANGED", "SALES_CHANGED"} & {event["change_type"] for event in events}
    assert "当前价=¥99.00" in events[0]["old_value"]
    assert "当前价=¥95.00" in events[0]["new_value"]


def test_legacy_unknown_to_known_context_does_not_generate_deterministic_price_event(tmp_path):
    base = without_context(fixture_payload())
    changed = changed_payload(**{"product.current_price_display": "¥95.00"})
    with local_client(tmp_path) as client:
        ingest = post_product(client, base)
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed)
        types = event_types(client, ingest["product_id"])

    assert types == ["VISIBLE_TEXT_CHANGED"]


def test_selected_option_order_does_not_change_context_signature(tmp_path):
    reordered = changed_payload(
        **{
            "product.current_price_display": "¥95.00",
            "capture_context": {
                "schema_version": "taobao-snapshot-context.v1",
                "status": "KNOWN",
                "selected_options": [
                    {"name": "ANON_OPTION_SIZE", "value": "ANON_OPTION_STANDARD"},
                    {"name": "ANON_OPTION_COLOR", "value": "ANON_OPTION_BLACK"},
                ],
            },
        }
    )
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        changed = post_product(client, reordered)
        events = list_events(client, ingest["product_id"])
        with client.app.state.session_factory() as session:
            first = session.get(ProductSnapshot, ingest["snapshot_id"])
            second = session.get(ProductSnapshot, changed["snapshot_id"])

    assert [event["change_type"] for event in events] == ["CURRENT_PRICE_CHANGED"]
    assert first.context_signature == second.context_signature
    assert first.context_status == "KNOWN"
    assert second.context_status == "KNOWN"


def test_product_level_changes_continue_when_context_changes(tmp_path):
    changed = changed_payload(
        parameters=[
            {"name": "ANON_PARAM_MATERIAL", "value": "ANON_VALUE_LINEN"},
            {"name": "ANON_PARAM_SIZE", "value": "ANON_VALUE_STANDARD"},
        ],
        reviews={"state": "PRESENT_EMPTY", "summary_display": None, "visible_contents": []},
        **{
            "product.current_price_display": "¥88.00",
            "product.title": "ANON_LOCAL_RECEIVER_SAMPLE 新标题",
            "capture_context": {
                "schema_version": "taobao-snapshot-context.v1",
                "status": "KNOWN",
                "selected_options": [
                    {"name": "ANON_OPTION_COLOR", "value": "ANON_OPTION_WHITE"},
                    {"name": "ANON_OPTION_SIZE", "value": "ANON_OPTION_STANDARD"},
                ],
            },
        },
    )
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        post_product(client, changed)
        types = event_types(client, ingest["product_id"])

    assert types == ["CONTEXT_CHANGED", "TITLE_CHANGED", "PARAMETER_CHANGED", "REVIEW_STATE_CHANGED"]


def test_context_changed_event_is_idempotent_when_reprocessed(tmp_path):
    changed = changed_payload(
        **{
            "product.current_price_display": "¥88.00",
            "capture_context": {
                "schema_version": "taobao-snapshot-context.v1",
                "status": "KNOWN",
                "selected_options": [
                    {"name": "ANON_OPTION_COLOR", "value": "ANON_OPTION_WHITE"},
                    {"name": "ANON_OPTION_SIZE", "value": "ANON_OPTION_STANDARD"},
                ],
            },
        }
    )
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        saved = post_product(client, changed)
        with client.app.state.session_factory() as session:
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == ingest["product_id"]))
            target.last_compared_snapshot_id = ingest["snapshot_id"]
            session.commit()
            replay = product_changes.process_snapshot_change(session, ingest["product_id"], saved["snapshot_id"])
            count = len(session.scalars(select(ProductChangeEvent)).all())

    assert replay["status"] == "processed"
    assert replay["created"] == 0
    assert count == 1

def test_changes_api_supports_filtering_pagination_and_product_scope(tmp_path):
    second = fixture_payload()
    second["product_id"] = "22222222222"
    second["product_url"] = "https://item.taobao.com/item.htm?id=22222222222"
    with local_client(tmp_path) as client:
        first_ingest = post_product(client, fixture_payload())
        second_ingest = post_product(client, second)
        start_monitoring(client, first_ingest["product_id"])
        start_monitoring(client, second_ingest["product_id"])
        post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        second_changed = copy.deepcopy(second)
        second_changed["captured_at"] = "2026-08-14T03:02:03+08:00"
        second_changed["product"]["title"] = "ANON_SECOND_PRODUCT_TITLE"
        post_product(client, second_changed)
        filtered = client.get("/api/v1/changes", params={"change_type": "CURRENT_PRICE_CHANGED", "page_size": 1})
        scoped = client.get(f"/api/v1/products/{second_ingest['product_id']}/changes")

    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["change_type"] == "CURRENT_PRICE_CHANGED"
    assert scoped.status_code == 200
    assert scoped.json()["total"] == 1
    assert scoped.json()["items"][0]["product_id"] == second_ingest["product_id"]


def test_changes_api_rejects_unsupported_filters(tmp_path):
    with local_client(tmp_path) as client:
        bad_type = client.get("/api/v1/changes", params={"change_type": "RAW_PAYLOAD_CHANGED"})
        bad_range = client.get("/api/v1/changes", params={"time_range": "forever"})
        bad_page = client.get("/api/v1/changes", params={"page": 0})

    assert bad_type.status_code == 422
    assert bad_type.json()["detail"]["code"] == "unsupported_change_type"
    assert bad_range.status_code == 422
    assert bad_range.json()["detail"]["code"] == "unsupported_time_range"
    assert bad_page.status_code == 422


def test_unknown_contract_fail_closed_without_loose_comparison(tmp_path):
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        client.patch(f"/api/v1/products/{ingest['product_id']}/monitoring", json={"status": "PAUSED"})
        changed = post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        with client.app.state.session_factory() as session:
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == ingest["product_id"]))
            target.status = "ACTIVE"
            target.last_compared_snapshot_id = ingest["snapshot_id"]
            session.execute(
                ProductSnapshot.__table__.update()
                .where(ProductSnapshot.id == changed["snapshot_id"])
                .values(schema_version="unknown-schema.v1")
            )
            session.commit()
            result = product_changes.process_snapshot_change(session, ingest["product_id"], changed["snapshot_id"])
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == ingest["product_id"]))
            count = len(session.scalars(select(ProductChangeEvent)).all())

    assert result["reason"] == "unsupported_snapshot_contract"
    assert target.last_error_code == "UNSUPPORTED_SNAPSHOT_CONTRACT"
    assert count == 0


def test_comparison_failure_does_not_rollback_saved_snapshot(monkeypatch, tmp_path):
    def explode(_previous, _current):
        raise RuntimeError("forced failure")

    monkeypatch.setattr(product_changes, "build_snapshot_change_candidates", explode)
    with local_client(tmp_path) as client:
        ingest = post_product(client, fixture_payload())
        start_monitoring(client, ingest["product_id"])
        changed = post_product(client, changed_payload(**{"product.current_price_display": "¥95.00"}))
        with client.app.state.session_factory() as session:
            snapshots = session.scalars(select(ProductSnapshot)).all()
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == ingest["product_id"]))

    assert changed["created"] is True
    assert changed["change_detection"]["reason"] == "comparison_failed"
    assert len(snapshots) == 2
    assert target.last_error_code == "COMPARISON_FAILED"
