from app.core.config import Settings, get_settings


def test_environment_variables_override_default_config(monkeypatch):
    get_settings.cache_clear()
    monkeypatch.setenv("APP_NAME", "custom-012-system")
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("APP_VERSION", "9.9.9")
    monkeypatch.setenv("API_V1_PREFIX", "/custom/v1")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///./tmp/env-test.db")
    monkeypatch.setenv("LOG_LEVEL", "DEBUG")
    monkeypatch.setenv("HOST", "127.0.0.2")
    monkeypatch.setenv("PORT", "19012")

    settings = get_settings()

    assert settings.app_name == "custom-012-system"
    assert settings.app_env == "test"
    assert settings.app_version == "9.9.9"
    assert settings.api_v1_prefix == "/custom/v1"
    assert settings.database_url == "sqlite:///./tmp/env-test.db"
    assert settings.log_level == "DEBUG"
    assert settings.host == "127.0.0.2"
    assert settings.port == 19012
    get_settings.cache_clear()


def test_test_database_can_be_isolated_from_development_database(tmp_path):
    test_url = f"sqlite:///{tmp_path / 'isolated.db'}"
    settings = Settings(app_env="test", database_url=test_url)

    assert settings.database_url == test_url
    assert settings.database_url != Settings().database_url
    assert "data/012-system.db" not in settings.database_url.replace("\\", "/")
