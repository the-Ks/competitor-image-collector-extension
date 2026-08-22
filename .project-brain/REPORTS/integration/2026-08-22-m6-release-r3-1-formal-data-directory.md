---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R3-1"
status: "completed-formal-layout-tools-not-migrated"
date: "2026-08-22"
---

# M6-Release-R3-1 正式数据目录与显式迁移

## 结论

KNOWN：正式用户数据目录固定为 `%LOCALAPPDATA%/Shanghaiguanlan/data`，包含 SQLite、商品图片、备份、日志和缓存支持目录。R2 内部桌面版本仍默认使用 `%LOCALAPPDATA%/com.shanghaiguanlan.workbench.internal/r2-internal-test`，两者隔离。

KNOWN：R3-1 提供显式迁移工具。迁移要求 `127.0.0.1:18012` 未监听，先创建 SQLite backup API 和图片 SHA-256 备份，再复制到全新的正式目录，并校验 SQLite 完整性、表计数和图片清单；目标已存在、源/目标/备份路径重叠或校验失败时 fail-closed。

KNOWN：sidecar 支持 `internal` 与已迁移的 `formal` 模式，默认仍为 `internal`。formal 模式要求正式数据库和布局标记同时存在，日志写入 `data/logs/sidecar.log`。

KNOWN：本轮没有执行真实数据迁移，没有修改 `D:/work/012/system/data/012-system.db`，没有修改或清理旧 `D:/work/012-system`。首次启动引导、用户可见模式选择、插件安装流程、正式安装包和自动更新仍未实现。

## 实现范围

- `system/src/app/core/data_layout.py`：定义 formal/internal/legacy 布局、版本标记和支持目录。
- `system/src/app/core/data_migration.py`：实现显式迁移、备份、路径重叠保护、完整性/计数/图片清单校验。
- `system/scripts/migrate-data.py` 与 `scripts/migrate-local-data.ps1`：提供 Python 和 PowerShell 迁移入口。
- `system/desktop/sidecar_main.py`：接入 internal/formal 模式；formal 未完成迁移时拒绝启动。
- `system/frontend/src-tauri/src/lib.rs`：按数据模式选择目录，并将 formal sidecar 日志放入 `data/logs`。
- `scripts/test-all.ps1`：检查原生命令退出码并加入迁移脚本语法检查。

## 验证

```text
DATA_MIGRATION_TESTS = 4 passed
TAURI_RUST_TEST = 4 passed
INTERNAL_DESKTOP_BUILD = PASS
TRAY_LIFECYCLE_SMOKE = PASS
REAL_DATABASE_SHA256 = AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0
PLUGIN_NODE = 325/325 PASS
BACKEND_PYTEST = 101 passed
FRONTEND_VITEST = 51/51 PASS
PROJECT_BRAIN_GRAPH = PASS
GIT_DIFF_CHECK = PASS
```

全量 `scripts/test-all.ps1` 已在本轮收口后通过，使用隔离验证数据目录；未读取或写入真实业务数据库。

## 后续边界

- UNKNOWN：正式模式尚未完成人工桌面验收。
- UNKNOWN：真实 `system/data` 到正式目录的迁移尚未执行。
- NEXT：实现可恢复的首次启动引导、正式模式选择和插件安装/连接检查；继续保持 R2 隔离默认值。
