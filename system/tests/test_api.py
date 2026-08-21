from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def build_test_client(database_url: str) -> TestClient:
    app = create_app(Settings(app_env="test", database_url=database_url))
    return TestClient(app)


def test_create_app_builds_application(tmp_path):
    app = create_app(Settings(app_env="test", database_url=f"sqlite:///{tmp_path / 'app.db'}"))
    assert app.title == "012-system"


def test_health_returns_stable_fields(tmp_path):
    with build_test_client(f"sqlite:///{tmp_path / 'health.db'}") as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "service": "012-system",
        "version": "0.1.0",
    }
    assert "DATABASE_URL" not in response.text
    assert "sqlite" not in response.text


def test_readiness_uses_available_test_database(tmp_path):
    test_db = tmp_path / "ready.db"
    with build_test_client(f"sqlite:///{test_db}") as client:
        response = client.get("/health/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "available"}
    assert test_db.exists()


def test_desktop_health_is_hidden_outside_desktop_mode(tmp_path):
    with build_test_client(f"sqlite:///{tmp_path / 'desktop-off.db'}") as client:
        response = client.get('/health/desktop')

    assert response.status_code == 404
    assert response.json() == {'detail': 'desktop mode is not active'}


def test_desktop_health_returns_readiness_and_launch_token(tmp_path):
    settings = Settings(
        app_env='desktop-internal',
        database_url=f"sqlite:///{tmp_path / 'desktop-on.db'}",
        desktop_launch_token='test-launch-token',
    )
    with TestClient(create_app(settings)) as client:
        response = client.get('/health/desktop')

    assert response.status_code == 200
    assert response.json() == {'status': 'ready', 'launch_token': 'test-launch-token'}


def test_capabilities_report_unimplemented_features_as_false(tmp_path):
    with build_test_client(f"sqlite:///{tmp_path / 'capabilities.db'}") as client:
        response = client.get("/api/v1/capabilities")

    assert response.status_code == 200
    payload = response.json()
    assert payload["api_version"] == "v1"
    assert payload["snapshot_ingest"] is True
    for key, value in payload.items():
        if key not in {"api_version", "snapshot_ingest"}:
            assert value is False


def test_openapi_contains_m0_routes(tmp_path):
    with build_test_client(f"sqlite:///{tmp_path / 'openapi.db'}") as client:
        response = client.get("/openapi.json")

    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/health" in paths
    assert "/health/ready" in paths
    assert "/api/v1/capabilities" in paths
    assert "/api/v1/local-connector/health" in paths
    assert "/api/v1/local-connector/taobao/products" in paths
    assert "/api/v1/local-connector/tasks/schedule-daily" in paths
    assert "/api/v1/local-connector/tasks/claim" in paths
    assert "/api/v1/local-connector/tasks/{task_id}/complete" in paths
    assert "/api/v1/local-connector/tasks/{task_id}/fail" in paths
    assert "/api/v1/products" in paths
    assert "/api/v1/products/{product_id}/collection-tasks" in paths
    assert "/api/v1/collection-tasks" in paths
    assert "/api/v1/collection-tasks/{task_id}" in paths


def test_database_error_response_does_not_leak_internals(tmp_path):
    class BrokenEngine:
        def connect(self):
            raise RuntimeError(
                f"Traceback DATABASE_URL sqlite:///{tmp_path / 'secret.db'} Authorization token"
            )

    app = create_app(Settings(app_env="test", database_url=f"sqlite:///{tmp_path / 'broken.db'}"))
    with TestClient(app) as client:
        app.state.engine = BrokenEngine()
        response = client.get("/health/ready")

    assert response.status_code == 503
    assert response.json() == {
        "detail": {"status": "not_ready", "database": "unavailable"}
    }
    body = response.text
    assert "DATABASE_URL" not in body
    assert "Traceback" not in body
    assert "Authorization" not in body
    assert "token" not in body
    assert str(tmp_path) not in body


def test_api_responses_do_not_leak_database_url(tmp_path):
    database_url = f"sqlite:///{tmp_path / 'leak-check.db'}"
    with build_test_client(database_url) as client:
        responses = [
            client.get("/health"),
            client.get("/health/ready"),
            client.get("/api/v1/capabilities"),
        ]

    for response in responses:
        assert response.status_code == 200
        assert "DATABASE_URL" not in response.text
        assert database_url not in response.text
