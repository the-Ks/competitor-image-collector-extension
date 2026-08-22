---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R3-2"
status: "completed-internal-first-run-onboarding"
date: "2026-08-22"
---

# M6-Release-R3-2 首次启动与插件连接引导

## 结论

KNOWN：R3-2 已完成可中断、可恢复和可重新打开的首次启动引导。正式模式依次检查本机服务、正式数据目录、Chrome、采集伴侣释放、插件连接与版本、淘宝任务状态和第一个监控商品；完成后进入工作台，并保留“运行状态 / 重新配置插件”入口。

KNOWN：数据模式由编译期 `GUANLAN_DESKTOP_DATA_MODE` 决定，客户界面不展示 internal/formal 切换。正式目录未就绪时桌面壳可以进入引导，但不启动 sidecar；只有用户显式创建空白正式工作区或完成既有迁移后，才允许初始化并启动正式服务。本轮没有自动迁移真实 `system/data`。

KNOWN：采集伴侣释放到 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`。App 只提供打开 Chrome 扩展管理页和插件目录，不静默修改 Chrome。插件以 `local-connector-heartbeat.v1` 向 `127.0.0.1:18012` 发送内存心跳；没有有效心跳时只显示“未检测到插件，可能未安装或 Chrome 未启动”。

KNOWN：淘宝状态只由插件真实任务结果更新为 `NOT_VERIFIED`、`AVAILABLE` 或 `LOGIN_EXPIRED`，不读取 Cookie、Token、Storage 或 Profile；心跳和引导状态都不持久化登录凭据或敏感浏览器信息。

## 实现范围

- `system/frontend/src-tauri/src/lib.rs`：接入编译期数据模式、可选 sidecar 生命周期、正式目录前置检查、Chrome 检测、扩展稳定释放、引导状态恢复和桌面命令。
- `system/frontend/src/pages/OnboardingPage.tsx`：实现七步首次启动引导及中断恢复。
- `system/frontend/src/pages/RuntimeStatusPage.tsx`：展示服务、Chrome、插件版本、连接和淘宝任务状态，并提供重新配置入口。
- `system/src/app/api/local_connector.py` 与 `system/src/app/core/connector.py`：提供内存心跳和版本/任务状态合同。
- `extension/service-worker.js` 与 `extension/manifest.json`：采集伴侣升级到 `0.2.0`，在启动、安装和定时 alarm 时发送心跳，并由真实任务结果更新淘宝状态。
- `system/desktop/build-internal.ps1`：生成 R3-2 内部 EXE，并把完整扩展目录放入内部 artifact。

## 验证

```text
PLUGIN_NODE = 328/328 PASS
BACKEND_PYTEST = 103 passed
FRONTEND_VITEST = 59/59 PASS
TAURI_RUST_INTERNAL = 8/8 PASS
TAURI_RUST_FORMAL = 8/8 PASS
INTERNAL_DESKTOP_BUILD = PASS
DESKTOP_SINGLE_INSTANCE = PASS
TRAY_EXIT_STOPS_SIDECAR = PASS
ONBOARDING_DESKTOP_VISUAL = PASS
ONBOARDING_MOBILE_VISUAL = PASS
PROJECT_BRAIN_GRAPH = PASS
REAL_DATABASE_SHA256 = AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0
```

全量 `scripts/test-all.ps1` 已通过，后端和桌面测试使用隔离目录。桌面/移动真实浏览器渲染验证无横向溢出、控件文字溢出、console error 或 request failure；证据位于 `system/docs/previews/m6-release-r3-2-onboarding-desktop.png`、`system/docs/previews/m6-release-r3-2-onboarding-mobile.png` 和 `system/docs/previews/m6-release-r3-2-onboarding-verification.json`。

内部测试产物为 `system/desktop/artifacts/m6-release-r3-2-internal/商海观澜.exe`，SHA-256 为 `AC1A3431F7E0682AF06874F160C6482A5E1BD24AED87BE0840A56ABE5559128D`。该产物继续使用隔离数据，不作为客户正式安装包。

## 数据保护

- KNOWN：`%LOCALAPPDATA%/Shanghaiguanlan/data` 在最终验证后仍不存在；没有执行真实数据迁移。
- KNOWN：`D:/work/012/system/data/012-system.db` 的 SHA-256 保持为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN：旧 `D:/work/012-system` 未修改、未清理。

## 后续边界

- UNKNOWN：正式客户模式 EXE 尚未完成人工首次启动验收。
- UNKNOWN：真实 Chrome 尚未人工完成“释放扩展 → 开启开发者模式 → 加载已解压扩展 → 心跳与版本识别 → 淘宝真实任务状态”的完整流程。
- UNKNOWN：真实 `system/data` 到正式目录的迁移尚未执行。
- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST` 与 `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST` 仍为 `NOT_RUN`，继续作为正式发布门槛。
- NEXT：M6-Release-R3-3 备份/恢复界面；完成后进入 R4 正式安装包，不在 R3-2 提前实现自动更新或新业务功能。
