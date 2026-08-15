---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1 UI STORE MONITORING REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

在现有 M1 前端基础上增加完整的“店铺监控”展示结构，包括店铺监控列表、店铺详情、新发现商品、疑似下架、确认下架、缺货商品、补货商品、店铺扫描完整性和店铺变化时间线。

## Start Gate

- Repository: `D:/work/012-system`
- Resume branch: `codex/m1-ui-store-monitoring`
- HEAD: `aac40f6e4282fbcc6cd8f08a6da6bc572a593cea`
- Worktree before commit: dirty with intended M1-UI.1 changes only
- Remote: none
- Node.js: `v24.15.0`
- npm: `11.12.1`

## Branch

- Created branch: `codex/m1-ui-store-monitoring`

## Boundary Confirmation

- 本轮只实现店铺监控模拟 UI。
- 所有店铺页面使用本地模拟数据。
- 真实采集仍由插件端负责。
- 店铺列表扫描与商品详情检查是两条不同能力。
- UI 类型不属于正式接口契约。
- 前端没有调用后端业务 API。
- 前端没有连接插件端。
- 本轮没有访问或修改插件仓库。
- 本轮没有访问或修改项目 014。
- `admin_ui=false` 继续保持。
- 当前不能创建真实监控任务。

## Store Semantics

- 新发现商品：本次完整店铺目录扫描中出现，但上一份完整目录扫描中不存在的商品。
- 新发现不等于已证明的真实首次上架时间。
- 单次目录缺失不得确认下架，只能显示疑似下架。
- 确认下架当前只展示模拟状态，未来方向可能来自连续多次完整扫描缺失，或商品详情明确返回不可售、已下架或不存在。
- 扫描不完整不得生成新增、上下架、缺货或补货结论。
- 缺货和补货受地区、SKU 和账号口径影响。

## Implemented Routes

- `/stores`
- `/stores/:storeId`
- Existing routes preserved: `/`, `/products`, `/products/:productId`, `/changes`, `/tasks`, `/notifications`, `/settings`, 404 fallback.

## Implemented UI

- Store monitoring list with summary cards, local search, platform/status/scan-result/pending filters, table, disabled real-impact actions, and add store dialog.
- Store detail with base information, dynamic summary, lightweight trend chart, event timeline, product directory, pending changes, and evidence dialog.
- Data overview store dynamic summary and recent store changes.
- Empty and abnormal states for no stores, first scan pending, complete scan with no changes, incomplete scan, risk-control scan, plugin offline copy, no stock-out, no restock, and pending product status.

## Verification

- Default frontend dev address remains `127.0.0.1:18013`.
- `127.0.0.1:18013` was occupied by unknown PID `6164`; PID `6164` was not ended, signaled, restarted, or modified.
- Temporary address `127.0.0.1:18014` was used only after explicit authorization for live UI verification.
- Vite process PID `28028` was started for temporary verification and stopped after validation.
- `127.0.0.1:18014` was released after verification, with no remaining validation Node/Vite process.
- HTTP 200 verified for `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, and `/settings`.
- Browser checks verified non-blank UI, readable Chinese, `店铺监控` navigation, store list, store detail, simulated data visibility, add-store dialog open/escape-close behavior, disabled submit button, store-to-product navigation, and 1440px/1024px usability.
- Browser checks verified distinguishable `新发现`, `疑似下架`, `确认下架`, `缺货`, `补货`, and incomplete-scan `未生成结论` states.
- Application page errors during browser verification: none recorded.
- Screenshots saved:
  - `docs/previews/m1-ui-store-monitoring.png`
  - `docs/previews/m1-ui-store-detail.png`

## Final Regression

- Frontend lint: PASS
- Frontend tests: PASS, `21 passed`
- Frontend build: PASS
- Frontend dependency audit: PASS, `0 vulnerabilities`
- Backend tests: PASS, `10 passed`; existing FastAPI/Starlette TestClient deprecation warning remains non-blocking.
- Backend compileall: PASS
- Production boundary scan under `frontend/src`: PASS for no `fetch(`, `axios`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `document.cookie`, `localStorage`, `sessionStorage`, or `dangerouslySetInnerHTML`.
- Capability boundary: `GET /api/v1/capabilities` continues to report `admin_ui=false`.

## Completion State

- Status: COMPLETE after isolated temporary-port validation and final regression.
- This remains a mock UI only.
- Real store scanning is not implemented.
- Formal store snapshot contract is not frozen.
- No business tables or Alembic migrations were created.

## Next

下一步仍取决于插件产出稳定的店铺目录样本和商品详情样本。如果仍没有真实数据，可以继续完善 UI 空状态和可用性，但不得猜测正式业务字段或冻结店铺快照契约。
