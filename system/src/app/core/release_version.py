from __future__ import annotations

import os
import re


DEFAULT_APP_VERSION = "0.1.0-rc.2"
_APP_VERSION_PATTERN = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$")


def validate_app_version(value: str) -> str:
    version = value.strip()
    if not _APP_VERSION_PATTERN.fullmatch(version):
        raise ValueError("App 版本号无效。")
    return version


def current_app_version() -> str:
    return validate_app_version(os.environ.get("GUANLAN_APP_VERSION", DEFAULT_APP_VERSION))
