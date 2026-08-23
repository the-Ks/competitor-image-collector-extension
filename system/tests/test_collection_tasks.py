import json
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.db.base import Base
from app.main import create_app
from app.models.product import CollectionTask, Product
from app.services.collection_tasks import schedule_daily_collection_tasks

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "taobao_visible_product_v1.json"


@contextmanager
def local_client(tmp_path):
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{tmp_path / 'collection-tasks.db'}",
        product_image_storage_dir=str(tmp_path / "product-images"),
    )
    app = create_app(settings)
    with TestClient(app) as client:
        Base.metadata.create_all(client.app.state.engine)
        yield client


def fixture_payload() -> dict:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


def create_product(client: TestClient, payload: dict | None = None) -> dict:
    response = client.post("/api/v1/local-connector/taobao/products", json=payload or fixture_payload())
    assert response.status_code == 200, response.text
    product_id = response.json()["product_id"]
    monitoring = client.post(f"/api/v1/products/{product_id}/monitoring")
    assert monitoring.status_code == 200, monitoring.text
    return response.json()


def send_connector_heartbeat(client: TestClient, taobao_status: str = "NOT_VERIFIED"):
    return client.post(
        "/api/v1/local-connector/heartbeat",
        json={
            "schema": "local-connector-heartbeat.v1",
            "extension_name": "商海观澜采集伴侣",
            "extension_version": "0.2.0",
            "taobao_status": taobao_status,
        },
    )


def second_fixture_payload() -> dict:
    payload = fixture_payload()
    payload["product_id"] = "98765432101"
    payload["product_url"] = "https://item.taobao.com/item.htm?id=98765432101&skuId=2"
    return payload


def test_manual_task_creation_copies_full_source_url_and_default_scope(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        response = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["created"] is True
    task = body["task"]
    assert task["task_type"] == "TAOBAO_PRODUCT_SNAPSHOT"
    assert task["platform"] == "TAOBAO"
    assert task["product_id"] == "12345678901"
    assert task["target_url"] == fixture_payload()["product_url"]
    assert task["collection_scope"] == {
        "product_data": True,
        "image_categories": ["MAIN", "DETAIL"],
    }
    assert task["status"] == "PENDING"
    assert task["lease_token"] is None
    assert task["scheduled_for"].endswith("Z")
    assert task["available_at"].endswith("Z")


def test_task_creation_fails_closed_without_a_successful_full_source_url(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        with client.app.state.session_factory() as session:
            product = session.get(Product, ingest["product_id"])
            assert product is not None
            product.last_successful_page_url = None
            session.commit()

        response = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        tasks = client.get("/api/v1/collection-tasks")

    assert response.status_code == 409
    assert response.json()["detail"] == {
        "code": "missing_last_successful_page_url",
        "message": "缺少完整采集链接，请先通过插件成功保存一次商品",
    }
    assert tasks.status_code == 200
    assert tasks.json()["total"] == 0


def test_active_task_creation_is_idempotent_and_keeps_the_original_target_url(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        first = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        second = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["created"] is True
    assert second.json()["created"] is False
    assert second.json()["task"]["id"] == first.json()["task"]["id"]
    assert second.json()["task"]["target_url"] == fixture_payload()["product_url"]


def test_daily_schedule_covers_each_active_product_once_per_local_day(tmp_path):
    with local_client(tmp_path) as client:
        first = create_product(client)
        second = create_product(client, second_fixture_payload())
        scheduled = client.post("/api/v1/local-connector/tasks/schedule-daily")
        repeated = client.post("/api/v1/local-connector/tasks/schedule-daily")
        paused = client.patch(f"/api/v1/products/{second['product_id']}/monitoring", json={"status": "PAUSED"})
        with client.app.state.session_factory() as session:
            next_day = schedule_daily_collection_tasks(
                session,
                local_date=datetime.now().astimezone().date() + timedelta(days=1),
            )

    assert scheduled.status_code == 200, scheduled.text
    assert scheduled.json()["target_count"] == 2
    assert scheduled.json()["created_count"] == 2
    assert repeated.status_code == 200
    assert repeated.json()["created_count"] == 0
    assert repeated.json()["existing_count"] == 2
    assert paused.status_code == 200
    assert next_day["run_date"] == (datetime.now().astimezone().date() + timedelta(days=1)).isoformat()
    assert next_day["target_count"] == 1
    assert next_day["created_count"] == 0
    assert next_day["existing_count"] == 1
    assert next_day["tasks"] == []


def test_daily_schedule_reuses_same_day_manual_task_instead_of_creating_duplicate(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        manual = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        with client.app.state.session_factory() as session:
            scheduled = schedule_daily_collection_tasks(session)
        tasks = client.get("/api/v1/collection-tasks")

    assert manual.status_code == 200
    assert scheduled["created_count"] == 0
    assert scheduled["existing_count"] == 1
    assert tasks.json()["total"] == 1


def test_task_scope_is_fail_closed_to_product_data_and_main_detail_images(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        response = client.post(
            f"/api/v1/products/{ingest['product_id']}/collection-tasks",
            json={"collection_scope": {"product_data": True, "image_categories": ["MAIN", "DETAIL", "SKU"]}},
        )

    assert response.status_code == 422
    assert "image_categories" in response.text


def test_future_task_is_not_claimed_before_scheduled_time(tmp_path):
    future = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(
            f"/api/v1/products/{ingest['product_id']}/collection-tasks",
            json={"scheduled_for": future},
        )
        claim = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())

    assert created.status_code == 200
    assert claim.status_code == 200
    assert claim.json() == {"task": None}


def claim_payload(**overrides) -> dict:
    payload = {
        "schema": "local-collection-task-claim.v1",
        "executor": "PROJECT_012_EXTENSION",
        "platforms": ["TAOBAO"],
        "task_types": ["TAOBAO_PRODUCT_SNAPSHOT"],
    }
    payload.update(overrides)
    return payload


def test_claim_is_lease_bounded_and_second_claim_cannot_take_the_same_task(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]

        first = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        second = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        detail = client.get(f"/api/v1/collection-tasks/{task_id}")

    assert first.status_code == 200
    claimed = first.json()["task"]
    assert claimed["id"] == task_id
    assert claimed["status"] == "LEASED"
    assert isinstance(claimed["lease_token"], str) and len(claimed["lease_token"]) >= 8
    assert claimed["lease_expires_at"].endswith("Z")
    assert second.status_code == 200
    assert second.json() == {"task": None}
    assert detail.status_code == 200
    assert detail.json()["status"] == "LEASED"
    assert detail.json()["lease_token"] is None


def test_expired_lease_is_recovered_when_task_list_and_detail_are_read(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        with client.app.state.session_factory() as session:
            task = session.get(CollectionTask, task_id)
            assert task is not None
            task.lease_expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
            session.commit()

        listed = client.get("/api/v1/collection-tasks")
        detailed = client.get(f"/api/v1/collection-tasks/{task_id}")

    assert claimed["status"] == "LEASED"
    assert listed.status_code == 200
    assert listed.json()["items"][0]["status"] == "PENDING"
    assert listed.json()["items"][0]["lease_expires_at"] is None
    assert detailed.status_code == 200
    assert detailed.json()["status"] == "PENDING"
    assert detailed.json()["lease_token"] is None


def test_expired_lease_is_recovered_before_product_status_is_read(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        with client.app.state.session_factory() as session:
            task = session.get(CollectionTask, task_id)
            assert task is not None
            task.lease_expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
            session.commit()

        product = client.get(f"/api/v1/products/{ingest['product_id']}")

    assert product.status_code == 200
    assert product.json()["collection_task"]["status"] == "PENDING"


def test_leased_task_can_be_renewed_and_expired_renewal_is_rejected(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        renewed = client.post(
            f"/api/v1/local-connector/tasks/{task_id}/renew",
            json={"lease_token": claimed["lease_token"]},
        )
        with client.app.state.session_factory() as session:
            task = session.get(CollectionTask, task_id)
            assert task is not None
            task.lease_expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
            session.commit()
        expired = client.post(
            f"/api/v1/local-connector/tasks/{task_id}/renew",
            json={"lease_token": claimed["lease_token"]},
        )

    assert renewed.status_code == 200, renewed.text
    assert renewed.json()["status"] == "LEASED"
    assert renewed.json()["task"]["lease_token"] is None
    assert expired.status_code == 409
    assert expired.json()["detail"]["code"] == "lease_expired"


def test_correct_completion_is_idempotent_and_keeps_result_summary(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        completion = {
            "lease_token": claimed["lease_token"],
            "result": {
                "product_id": "12345678901",
                "snapshot_id": ingest["snapshot_id"],
                "images": {"succeeded": 2, "failed": 1, "existing": 0},
            },
        }
        first = client.post(f"/api/v1/local-connector/tasks/{created.json()['task']['id']}/complete", json=completion)
        second = client.post(f"/api/v1/local-connector/tasks/{created.json()['task']['id']}/complete", json=completion)

    assert first.status_code == 200
    assert first.json()["status"] == "SUCCEEDED"
    assert first.json()["idempotent"] is False
    assert first.json()["task"]["result"] == completion["result"]
    assert second.status_code == 200
    assert second.json()["status"] == "SUCCEEDED"
    assert second.json()["idempotent"] is True
    assert second.json()["task"]["result"] == completion["result"]


def test_real_product_result_remains_available_after_worker_restart_heartbeat(tmp_path):
    with local_client(tmp_path) as client:
        assert send_connector_heartbeat(client).status_code == 200
        create_product(client)
        restarted_worker = send_connector_heartbeat(client, "NOT_VERIFIED")
        status = client.get("/api/v1/local-connector/status")

    assert restarted_worker.status_code == 200
    assert status.status_code == 200
    assert status.json()["status"] == "connected"
    assert status.json()["taobao_status"] == "AVAILABLE"


def test_login_required_task_result_survives_worker_restart_heartbeat(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        failed = client.post(
            f"/api/v1/local-connector/tasks/{created.json()['task']['id']}/fail",
            json={
                "lease_token": claimed["lease_token"],
                "error_code": "LOGIN_REQUIRED",
                "retryable": False,
                "message": "需要登录淘宝后重试",
            },
        )
        assert send_connector_heartbeat(client, "NOT_VERIFIED").status_code == 200
        status = client.get("/api/v1/local-connector/status")

    assert failed.status_code == 200
    assert status.status_code == 200
    assert status.json()["status"] == "connected"
    assert status.json()["taobao_status"] == "LOGIN_EXPIRED"


def test_failure_classification_releases_the_lease_and_manual_retry_requeues(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]

        wrong_lease = client.post(
            f"/api/v1/local-connector/tasks/{task_id}/fail",
            json={
                "lease_token": "wrong-lease-token",
                "error_code": "NETWORK_ERROR",
                "retryable": True,
                "message": "网络暂时不可用",
            },
        )
        failed = client.post(
            f"/api/v1/local-connector/tasks/{task_id}/fail",
            json={
                "lease_token": claimed["lease_token"],
                "error_code": "NETWORK_ERROR",
                "retryable": True,
                "message": "网络暂时不可用",
            },
        )
        retried = client.post(f"/api/v1/collection-tasks/{task_id}/retry")

    assert wrong_lease.status_code == 409
    assert wrong_lease.json()["detail"]["code"] == "lease_mismatch"
    assert failed.status_code == 200
    assert failed.json()["status"] == "RETRYABLE_FAILED"
    assert failed.json()["task"]["lease_token"] is None
    assert retried.status_code == 200
    assert retried.json()["status"] == "PENDING"
    assert retried.json()["task"]["attempt_count"] == 1


def test_failure_error_code_is_authoritative_over_client_retryable_flag(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)

        temporary_created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        temporary_id = temporary_created.json()["task"]["id"]
        temporary_claim = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        temporary_failure = client.post(
            f"/api/v1/local-connector/tasks/{temporary_id}/fail",
            json={
                "lease_token": temporary_claim["lease_token"],
                "error_code": "PAGE_NOT_READY",
                "retryable": False,
                "message": "页面尚未准备完成",
            },
        )

        blocked_created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        blocked_id = blocked_created.json()["task"]["id"]
        blocked_claim = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        blocked_failure = client.post(
            f"/api/v1/local-connector/tasks/{blocked_id}/fail",
            json={
                "lease_token": blocked_claim["lease_token"],
                "error_code": "LOGIN_REQUIRED",
                "retryable": True,
                "message": "需要登录淘宝后重试",
            },
        )

    assert temporary_failure.status_code == 200
    assert temporary_failure.json()["status"] == "RETRYABLE_FAILED"
    assert temporary_failure.json()["task"]["lease_token"] is None
    assert blocked_failure.status_code == 200
    assert blocked_failure.json()["status"] == "BLOCKED"
    assert blocked_failure.json()["task"]["lease_token"] is None


def test_all_user_action_failure_codes_block_on_the_first_attempt(tmp_path):
    user_action_codes = (
        "LOGIN_REQUIRED",
        "RISK_CONTROL",
        "PERMISSION_DENIED",
        "UNSUPPORTED_PAGE",
        "INCOMPLETE_PAGE",
    )
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        results = []
        for error_code in user_action_codes:
            created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
            task_id = created.json()["task"]["id"]
            claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
            results.append(client.post(
                f"/api/v1/local-connector/tasks/{task_id}/fail",
                json={
                    "lease_token": claimed["lease_token"],
                    "error_code": error_code,
                    "retryable": True,
                    "message": "需要用户处理后重新入队",
                },
            ))

    assert [result.status_code for result in results] == [200] * len(user_action_codes)
    assert [result.json()["status"] for result in results] == ["BLOCKED"] * len(user_action_codes)
    assert [result.json()["task"]["attempt_count"] for result in results] == [1] * len(user_action_codes)


def test_retryable_failures_become_blocked_at_max_attempts(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        last_failure = None
        for _ in range(3):
            claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
            last_failure = client.post(
                f"/api/v1/local-connector/tasks/{task_id}/fail",
                json={
                    "lease_token": claimed["lease_token"],
                    "error_code": "PAGE_NOT_READY",
                    "retryable": True,
                    "message": "页面尚未准备完成",
                },
            )
            if last_failure.json()["status"] != "BLOCKED":
                retried = client.post(f"/api/v1/collection-tasks/{task_id}/retry")
                assert retried.status_code == 200

    assert last_failure is not None
    assert last_failure.status_code == 200
    assert last_failure.json()["status"] == "BLOCKED"
    assert last_failure.json()["task"]["attempt_count"] == 3


def test_cancel_is_allowed_only_before_lease_and_releases_active_deduplication(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        cancelled = client.post(f"/api/v1/collection-tasks/{task_id}/cancel")
        recreated = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        leased_cancel = client.post(f"/api/v1/collection-tasks/{recreated.json()['task']['id']}/cancel")

    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED"
    assert recreated.status_code == 200
    assert recreated.json()["created"] is True
    assert claimed.status_code == 200
    assert leased_cancel.status_code == 409
    assert leased_cancel.json()["detail"]["code"] == "task_not_cancellable"


def test_claim_filters_capabilities_and_reclaims_expired_leases(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        task_id = created.json()["task"]["id"]
        unsupported = client.post(
            "/api/v1/local-connector/tasks/claim",
            json=claim_payload(platforms=["TMALL"], task_types=["TMALL_PRODUCT_SNAPSHOT"]),
        )
        first = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        with client.app.state.session_factory() as session:
            task = session.get(CollectionTask, task_id)
            assert task is not None
            task.lease_expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
            session.commit()
        reclaimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]

    assert unsupported.status_code == 200
    assert unsupported.json() == {"task": None}
    assert reclaimed["id"] == first["id"]
    assert reclaimed["status"] == "LEASED"
    assert reclaimed["lease_token"] != first["lease_token"]
    assert reclaimed["attempt_count"] == 2


def test_claim_order_is_available_then_scheduled_then_created(tmp_path):
    second_payload = fixture_payload()
    second_payload["product_id"] = "22345678901"
    second_payload["product_url"] = "https://item.taobao.com/item.htm?id=22345678901"
    second_payload["captured_at"] = "2026-08-14T01:03:03+08:00"
    with local_client(tmp_path) as client:
        first_product = create_product(client)
        second_product = create_product(client, second_payload)
        first_task = client.post(f"/api/v1/products/{first_product['product_id']}/collection-tasks", json={})
        second_task = client.post(f"/api/v1/products/{second_product['product_id']}/collection-tasks", json={})
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())

    assert first_task.status_code == 200
    assert second_task.status_code == 200
    assert claimed.status_code == 200
    assert claimed.json()["task"]["id"] == first_task.json()["task"]["id"]


def test_concurrent_claim_requests_can_only_lease_one_task(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        with ThreadPoolExecutor(max_workers=2) as executor:
            responses = list(
                executor.map(
                    lambda _: client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()),
                    range(2),
                )
            )

    assert [response.status_code for response in responses] == [200, 200]
    leased = [response.json()["task"] for response in responses if response.json()["task"] is not None]
    assert len(leased) == 1


def test_manual_full_link_creates_unbound_task_without_fake_product_and_binds_on_first_capture(tmp_path):
    target_url = "https://item.taobao.com/item.htm?id=99887766554&skuId=2001#detail"
    with local_client(tmp_path) as client:
        created = client.post("/api/v1/products/monitoring-links", json={"target_url": target_url})
        task = created.json()["task"]
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]

        payload = fixture_payload()
        payload["product_id"] = "99887766554"
        payload["product_url"] = target_url
        ingested = client.post("/api/v1/local-connector/taobao/products", json=payload)
        completed = client.post(
            f"/api/v1/local-connector/tasks/{task['id']}/complete",
            json={
                "lease_token": claimed["lease_token"],
                "result": {
                    "product_id": "99887766554",
                    "snapshot_id": ingested.json()["snapshot_id"],
                    "images": {"succeeded": 1, "failed": 0, "existing": 0},
                },
            },
        )

    assert created.status_code == 200, created.text
    assert task["product_id"] == "99887766554"
    assert task["product_internal_id"] is None
    assert task["product"]["id"] is None
    assert task["target_url"] == target_url
    assert ingested.status_code == 200, ingested.text
    assert ingested.json()["bound_task_count"] == 1
    assert completed.status_code == 200, completed.text
    assert completed.json()["status"] == "SUCCEEDED"


def test_manual_link_reuses_product_resumes_monitoring_and_deduplicates_active_task(tmp_path):
    target_url = "https://item.taobao.com/item.htm?id=12345678901&skuId=9001&abbucket=16#detail"
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        first = client.post("/api/v1/products/monitoring-links", json={"target_url": target_url})
        second = client.post("/api/v1/products/monitoring-links", json={"target_url": target_url})

    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    assert first.json()["created"] is True
    assert second.json()["created"] is False
    assert first.json()["task"]["product_internal_id"] == ingest["product_id"]
    assert first.json()["task"]["target_url"] == target_url
    assert second.json()["task"]["id"] == first.json()["task"]["id"]


def test_manual_link_deduplicates_active_task_across_schedule_buckets(tmp_path):
    first_url = "https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail"
    second_url = "https://item.taobao.com/item.htm?skuId=9001&id=12345678901#detail"
    with local_client(tmp_path) as client:
        first = client.post("/api/v1/products/monitoring-links", json={"target_url": first_url})
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        second = client.post(
            "/api/v1/products/monitoring-links",
            json={"target_url": second_url, "scheduled_for": "2030-01-01T10:02:00+08:00"},
        )

    assert first.status_code == 200, first.text
    assert claimed.status_code == 200 and claimed.json()["task"] is not None, claimed.text
    assert second.status_code == 200, second.text
    assert first.json()["created"] is True
    assert second.json()["created"] is False
    assert second.json()["task"]["id"] == first.json()["task"]["id"]


def test_product_detail_task_reuses_active_link_task_across_entry_points_and_schedule_buckets(tmp_path):
    target_url = "https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail"
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        first = client.post(
            "/api/v1/products/monitoring-links",
            json={"target_url": target_url, "scheduled_for": "2030-01-01T10:02:00+08:00"},
        )
        second = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        tasks = client.get("/api/v1/collection-tasks")

    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    assert first.json()["created"] is True
    assert second.json()["created"] is False
    assert second.json()["task"]["id"] == first.json()["task"]["id"]
    assert tasks.json()["total"] == 1


def test_product_response_exposes_queue_task_and_completed_task_status(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        created = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        queued = client.get(f"/api/v1/products/{ingest['product_id']}")
        claimed = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload()).json()["task"]
        completed = client.post(
            f"/api/v1/local-connector/tasks/{created.json()['task']['id']}/complete",
            json={
                "lease_token": claimed["lease_token"],
                "result": {
                    "product_id": fixture_payload()["product_id"],
                    "snapshot_id": ingest["snapshot_id"],
                    "images": {"succeeded": 2, "failed": 0, "existing": 0},
                },
            },
        )
        finished = client.get(f"/api/v1/products/{ingest['product_id']}")

    assert created.status_code == 200, created.text
    assert queued.status_code == 200, queued.text
    assert queued.json()["collection_task"]["status"] == "PENDING"
    assert completed.status_code == 200, completed.text
    assert finished.status_code == 200, finished.text
    assert finished.json()["collection_task"]["status"] == "SUCCEEDED"
    assert isinstance(finished.json()["collection_task"]["completed_at"], str)


def test_active_duplicate_rows_are_collapsed_for_display_and_not_claimed_twice(tmp_path):
    with local_client(tmp_path) as client:
        ingest = create_product(client)
        first = client.post(f"/api/v1/products/{ingest['product_id']}/collection-tasks", json={})
        with client.app.state.session_factory() as session:
            original = session.get(CollectionTask, first.json()["task"]["id"])
            assert original is not None
            duplicate = CollectionTask(
                task_type=original.task_type,
                platform=original.platform,
                product_id=original.product_id,
                target_external_product_id=original.target_external_product_id,
                monitoring_target_id=original.monitoring_target_id,
                target_url=original.target_url,
                collection_scope=original.collection_scope,
                status="PENDING",
                scheduled_for=original.scheduled_for + timedelta(minutes=1),
                available_at=original.available_at,
                lease_token=None,
                lease_expires_at=None,
                attempt_count=0,
                max_attempts=original.max_attempts,
                dedupe_key="b" * 64,
                last_error_code=None,
                last_error_message=None,
                result_snapshot_id=None,
                result_summary=None,
                created_at=original.created_at + timedelta(minutes=1),
                updated_at=original.updated_at + timedelta(minutes=1),
                completed_at=None,
            )
            session.add(duplicate)
            session.commit()
        listed = client.get("/api/v1/collection-tasks")
        first_claim = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        second_claim = client.post("/api/v1/local-connector/tasks/claim", json=claim_payload())
        listed_after_claim = client.get("/api/v1/collection-tasks")

    assert first.status_code == 200
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert first_claim.status_code == 200
    assert first_claim.json()["task"] is not None
    assert second_claim.status_code == 200
    assert second_claim.json() == {"task": None}
    assert listed_after_claim.status_code == 200
    assert listed_after_claim.json()["total"] == 1


def test_manual_link_rejects_short_or_non_taobao_urls_without_creating_tasks(tmp_path):
    with local_client(tmp_path) as client:
        short_url = client.post(
            "/api/v1/products/monitoring-links",
            json={"target_url": "https://item.taobao.com/item.htm?id=12345678901".replace("item.htm", "item")},
        )
        non_taobao = client.post(
            "/api/v1/products/monitoring-links",
            json={"target_url": "https://detail.tmall.com/item.htm?id=12345678901"},
        )
        tasks = client.get("/api/v1/collection-tasks")

    assert short_url.status_code == 422
    assert non_taobao.status_code == 422
    assert tasks.json()["total"] == 0
