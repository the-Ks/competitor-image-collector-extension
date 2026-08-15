---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1 UI R2.1 LAYOUT CHART CORRECTIONS REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

M1-UI-R2.1 修复数据总览桌面栅格、总览信息架构和变化中心单商品趋势布局。目标是移除无业务解释力的全部商品混合趋势图，改为客户可行动摘要，并让单商品趋势在桌面和 1024px 宽度下充分利用空间。

## Start Gate

- Repository: `D:/work/012-system`
- Start branch: `codex/m1-ui-r2-dark-client-experience`
- Start HEAD: `2b30ced6447fa25c8e21b9c588a1f3ab13af78e0`
- Worktree before work: clean
- Remote: none
- New branch: `codex/m1-ui-r2-1-layout-chart-corrections`
- `D:/work/012` and `D:/work/014` were not read or modified during this work.

## Implemented

- Dashboard 店铺动态 KPI 栅格改为宽屏六列、1024px 三列、小屏两列、手机单列。
- 全仓确认 `异常翻译` 不存在，Dashboard 保持 `异常扫描`。
- 删除 `全部监控商品 · 每日变化事件趋势`。
- 删除仅服务该混合趋势的 `StackedEventChart`、`UiDemoDashboard*` 类型、Mock trend 数据和旧测试入口。
- Dashboard 原趋势区替换为 `今日重点变化` 和 `需要关注`。
- `今日重点变化` 展示具体商品、店铺、平台、变化结论、发现时间、重要程度和变化详情入口。
- `需要关注` 分开展示业务变化和运行状态；扫描异常不伪装成商品变化。
- 变化中心单商品展开改为左侧主趋势图、右侧关键指标摘要。
- 删除展开区域重复商品名、图表内部重复标题、单项图例、长轴说明和整行教学提示。
- 单商品价格图保留非零 Y 轴范围，修复等值数据边距并避免 NaN/重叠刻度。
- 价格摘要展示当前价格、本次变化、最高价格、最低价格、平均价格、较昨日、较前3日平均和较前7日平均。
- sticky topbar 使用 `scroll-padding-top` 和 `scroll-margin-top`，变化记录和展开区域不会被顶栏遮挡。

## Boundary

- Current work remains Mock-only frontend UI.
- No real plugin calls.
- No real ecommerce access.
- No real backend business API calls.
- No `fetch`, Axios, XHR, WebSocket or EventSource usage.
- No Cookie, LocalStorage or SessionStorage access.
- No formal payload, snapshot or response contract frozen.
- No business tables or Alembic migrations.
- `GET /api/v1/capabilities` continues to report `admin_ui=false`.
- 拼多多 remains excluded.

## Verification Results

- Baseline frontend tests before edit: 1 test file, 28 tests passed.
- Current frontend tests: 1 test file, 30 tests passed.
- `npm run lint`: PASS.
- `npm run test:run`: PASS, 30 tests passed.
- `npm run build`: PASS.
- `npm audit --omit=dev`: PASS, 0 vulnerabilities.
- `./.venv/Scripts/python.exe -m pytest -q`: PASS, 10 tests passed with existing FastAPI/Starlette TestClient deprecation warning.
- `./.venv/Scripts/python.exe -m compileall src tests`: PASS.
- Direct capability check: HTTP 200 with `admin_ui=false`.
- Static frontend boundary scan: PASS for no `fetch(`, Axios, `XMLHttpRequest`, `WebSocket`, `EventSource`, Cookie/storage access, `dangerouslySetInnerHTML`, formal contract names, unsupported platform text or remote scripts/fonts/CDN in production frontend source.
- `git diff --check`: PASS before commit.
- `git diff --cached --check`: PASS after staging.

## Live UI Verification

- `127.0.0.1:18013` was occupied by PID `11168`; it was not stopped, signaled, restarted or modified.
- Temporary loopback port `18014` was used for this run.
- Temporary Chrome CDP port `9226` and an isolated temporary browser profile were used.
- Verified routes: `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`.
- 1440px Dashboard store KPI grid rendered 6 columns; 1024px rendered 3 columns.
- Dashboard no longer rendered the global mixed trend.
- Dashboard displayed concrete priority changes and separated business changes from runtime scan anomalies.
- Change center product expansion rendered 70/30-style desktop layout and 1024px double-column layout without horizontal overflow.
- 3/7/30 day switching produced 3, 7 and 30 price data points.
- Tooltip showed the precise latest price value.
- Sticky header did not cover the expanded record after scroll positioning.
- Browser console errors: none observed during CDP validation.
- Temporary Vite and Chrome processes were stopped after validation; `18014` and `9226` had no listener remaining.

## Screenshots

- `docs/previews/m1-ui-r2-1-dashboard-kpi-grid.png`
- `docs/previews/m1-ui-r2-1-dashboard-action-summary.png`
- `docs/previews/m1-ui-r2-1-change-center-product-trend.png`
- `docs/previews/m1-ui-r2-1-change-center-1024.png`

## Next

Wait for stable real plugin samples for product details and store directory data before defining official snapshot contracts, sensitive-field rejection rules, idempotency, backend ingest behavior or frontend/backend integration.
