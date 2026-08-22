---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R2"
status: "completed-internal-artifact-not-formal-release"
date: "2026-08-21"
---

# M6-Release-R2 Tauri 桌面 App 基础闭环

## 结论

KNOWN：R2 已形成可运行的 Windows 内部桌面版本。双击 `商海观澜.exe` 后，Tauri 2 启动同目录的 PyInstaller FastAPI sidecar，健康检查通过后打开“商品监控工作台”。

KNOWN：Chrome 插件不嵌入桌面壳，也不读取浏览器登录态；它继续通过固定 `127.0.0.1:18012` loopback API 与本机服务协作。桌面构建的前端直接请求该 API，不依赖 Vite proxy。

KNOWN：R2 已实现单实例、窗口关闭隐藏到托盘、托盘“退出应用”安全关闭 sidecar、启动 token 健康检查和端口冲突 fail-closed。“退出应用”使用 Tauri/Muda 原生预定义 Quit，由应用事件循环统一清理 sidecar。窗口标题、图标和托盘使用商海观澜品牌资产。

KNOWN：这是内部测试产物，不是客户正式安装包。R2 没有做数据目录迁移、首次启动引导、插件安装流程、自动更新、云端或手机端。

## 实现范围

- `system/frontend/src-tauri/`：Tauri 2 应用、单实例插件、托盘菜单、窗口生命周期、启动失败消息与 Windows 图标配置。
- `system/desktop/sidecar_main.py`：sidecar 入口，启动前校验端口、在隔离 SQLite 执行 Alembic、以 token 保护桌面健康检查，并在父进程关闭 stdin 后退出。
- `system/desktop/build-sidecar.ps1` 与 `build-internal.ps1`：从现有 `system/.venv` 构建 PyInstaller sidecar 和 Tauri release EXE；内部产物位于 Git ignored 的 `system/desktop/artifacts/m6-release-r2-internal/`。
- `system/desktop/test-tray-exit.ps1`：从无既有实例和无端口占用的前提启动最终内部产物，验证第二实例退出、关闭转托盘、托盘恢复、原生退出，以及桌面进程、sidecar、端口和真实数据库哈希的共同收口。
- `system/frontend/src/api/backendOrigin.ts`、`vite.config.ts` 与 API 调用点：desktop build 采用 `http://127.0.0.1:18012`，普通 Vite 开发仍保留既有 proxy 工作流。
- `system/src/app/api/health.py`、`main.py` 与 `core/config.py`：新增只在桌面 sidecar 模式可用的 `/health/desktop` token readiness，并允许 Tauri WebView 的本机 CORS 来源。
- `scripts/test-all.ps1`：自动创建 `system/.cache/test-all-<guid>` 验证数据库和图片目录，避免测试误触真实业务数据。
- `system/frontend/src/pages/DashboardPage.tsx` 与 `index.css`：修复数据总览“今日焦点变化”商品图片尺寸失控，封面固定为 `42x42` 缩略图框、图片内容区为 `40x40` 并裁切适配；KPI 网格改为窄窗口可收缩布局。

## 数据与安全边界

R2 的 sidecar 只使用 `%LOCALAPPDATA%/com.shanghaiguanlan.workbench.internal/r2-internal-test`。构建、测试和 lifecycle smoke 不读取、迁移或修改 `system/data/012-system.db`；验证前后该数据库 SHA-256 均为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。

启动时如果 `18012` 已被其他服务占用，sidecar 退出而桌面程序显示启动失败；不会接管未知服务。桌面壳仅在 `/health/desktop` 返回本次随机 token 时认为后端属于本次启动。

## 验证

```text
TEST_ALL = PASS
PLUGIN_NODE = 325/325 PASS
BACKEND_PYTEST = 97 passed
FRONTEND_VITEST = 51/51 PASS
FRONTEND_LINT = PASS
FRONTEND_BUILD = PASS
FRONTEND_DESKTOP_BUILD = PASS
PYTHON_COMPILEALL = PASS
ALEMBIC_ISOLATED_SQLITE = PASS
PROJECT_BRAIN_GRAPH = PASS
GIT_DIFF_CHECK = PASS
TAURI_CARGO_CHECK = PASS
TAURI_RUST_TEST = 2 passed
SIDECAR_SMOKE = PASS
PORT_CONFLICT_FAIL_CLOSED = PASS
DESKTOP_CLEAN_START = PASS_3_CONSECUTIVE_FRESH_STARTS
WINDOW_CLOSE_TO_TRAY = PASS_3_CONSECUTIVE_FRESH_STARTS
WINDOW_REOPEN_FROM_TRAY = PASS_3_CONSECUTIVE_FRESH_STARTS
DESKTOP_SINGLE_INSTANCE = PASS_3_CONSECUTIVE_FRESH_STARTS
TRAY_EXIT_STOPS_SIDECAR = PASS_3_CONSECUTIVE_FRESH_STARTS_NATIVE_COMMAND
FINAL_ARTIFACT_MANUAL_TRAY_EXIT_RETEST = PASS_USER_CONFIRMED
```

KNOWN：收口期间用户曾在一个已被多轮 Win32 菜单探针操作的旧运行实例上点击“退出应用”但未退出；该实例不满足干净验证前提，不能作为最终产物的通过或失败证据。退出路径随后改为原生预定义 Quit，并由上述最终内部产物全新进程 lifecycle smoke 连续 3 次验证通过。

KNOWN：2026-08-22 用户已在加固后的最终内部产物上手动点击“退出应用”，确认桌面进程、sidecar、`18012` 和托盘图标均正常退出/消失；人工验收与自动化原生生命周期证据一致。

本轮未访问淘宝或其他真实电商网站，未读取 Cookie、Token、Storage、Profile 或浏览器登录态。当前无桌面实例、无 sidecar，`18012` 未监听。

## 后续边界

- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN`。
- UNKNOWN：`M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN`。
- UNKNOWN：`M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`。
- NEXT：R3 处理正式数据目录、首次启动引导和插件安装流程；正式安装包、自动更新、云端和手机端不在 R2 范围。
