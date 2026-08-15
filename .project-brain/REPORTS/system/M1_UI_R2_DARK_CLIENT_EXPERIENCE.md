---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1 UI R2 DARK CLIENT EXPERIENCE REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

M1-UI-R2 重构暗色客户展示体验、页面层级、店铺汇总下钻和商品销量趋势语义。目标是让客户在 Mock-only 前端演示中更清楚地看到全部监控商品每日变化事件、店铺今日动态范围、具体涉及店铺和商品，以及“平台展示销量”与真实成交量的边界。

## Start Gate

- Repository: `D:/work/012-system`
- Expected branch before R2: `codex/m1-ui-client-visualization-rework`
- Expected HEAD: `572b6bca69c7941023ae69e5d852516f88fbf150`
- Worktree before R2: clean
- Remote: none
- New branch: `codex/m1-ui-r2-dark-client-experience`
- `D:/work/012` and `D:/work/014` were not read or modified during this work.

## Implemented

- Dark ecommerce intelligence visual system for app shell, sidebar, topbar, cards, tables, charts, dialogs, filter popovers, drawers, empty states, and focus rings.
- Sidebar hover, active, keyboard and click ripple states without layout width/height shifts; `prefers-reduced-motion` disables ripple, transform, scale, and transition.
- Single visual H1 per route; content headings now describe business modules rather than repeating page names.
- Contextual topbar actions: store list adds stores, product list/dashboard add products, detail pages return to the relevant list, settings shows no add action.
- Store toolbar compressed into one row with search, filter and status help; empty filter state is `筛选`, active state is `筛选 N`.
- Store summary cards now state statistical scope, effective scan count, unit, involved store count, comparison baseline, delta and percent.
- Store summary cards drill into specific stores and Mock products; repeated click cancels the shortcut filter.
- Store detail trend title deduplicated; chart uses daily change-event count axis and marks unreliable scan days instead of treating them as zero.
- Dashboard trend rebuilt as a global stacked event-count chart for all monitored products, with event categories for price, platform displayed sales, promotion, inventory and image changes.
- Product detail rebuilt as a multi-metric panel for price, platform displayed sales, sales delta, inventory, promotion, and image/status.
- Promotion and image/status use timelines or version cards, not meaningless numeric line charts.
- Product mock data now includes platform displayed sales history, sales-delta history, inventory history, promotion timeline, image versions, and status timeline.
- Dashboard mock data now includes global daily event counts and drilldown items.

## Displayed Sales Semantics

- The UI uses the exact term `平台展示销量`.
- `平台展示销量` does not mean true sales, true transaction volume, or order volume.
- Sales-delta comparisons use adjacent valid snapshot increments, not averages over cumulative displayed sales.
- Missing collection, display reset, platform correction, parsing uncertainty, `100+`, `1万+`, and ranges must not be treated as zero, negative sales, or precise transaction numbers.
- Current fields remain `UiDemo*` presentation data and do not freeze payload, snapshot, or response contracts.

## Boundary

- Mock-only frontend demo remains in force.
- All business data is under `frontend/src/mocks/`.
- No real plugin calls.
- No real ecommerce access.
- No real backend business API calls.
- No `fetch`, Axios, XHR, WebSocket or EventSource usage.
- No Cookie, LocalStorage or SessionStorage access.
- No remote font, CDN or remote script.
- No formal payload, snapshot, or response contract frozen.
- No business tables or Alembic migrations.
- `GET /api/v1/capabilities` continues to report `admin_ui=false`.
- 拼多多 remains excluded.

## Test Count Audit

- Current frontend test files: 1 (`frontend/tests/app.test.tsx`).
- Current frontend test cases: 28.
- R1 report recorded 16 frontend test cases; historical prompt noted an older 21-case reference.
- R2 did not delete the test file; coverage was expanded to cover dark theme, navigation, title deduplication, summary drilldown, detail navigation, dashboard event chart, product metric tabs, displayed-sales semantics, image/status non-line-chart behavior, mock-only boundary, and dialogs.

## Verification Results

- `npm run lint`: PASS.
- `npm run test:run`: PASS, 28 tests passed.
- `npm run build`: PASS.
- `npm audit --omit=dev`: PASS, 0 vulnerabilities.
- `./.venv/Scripts/python.exe -m pytest -q`: PASS, 10 tests passed with the existing FastAPI/Starlette TestClient deprecation warning.
- `./.venv/Scripts/python.exe -m compileall src tests`: PASS.
- Direct capability check: HTTP 200 with `admin_ui=false`.
- Static frontend scan: PASS for no `fetch(`, Axios, `XMLHttpRequest`, `WebSocket`, `EventSource`, Cookie/storage access, `dangerouslySetInnerHTML`, formal contract names, 拼多多/PDD/pinduoduo/yangkeduo, or remote scripts/fonts/CDN in production TypeScript/CSS. Mock `demo.local` links remain display-only demo links.
- `git diff --check`: PASS before commit.
- `git diff --cached --check`: PASS after staging.

## Live UI Verification

- `127.0.0.1:18013` was occupied by PID `616`; the process was not stopped, signaled, restarted or modified.
- Temporary loopback port `18014` was used for this run.
- Verified routes: `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`.
- 1440px and 1024px layouts did not show uncontrolled horizontal overflow in the checked routes.
- Verified dark body/background, single route H1, no `M1-UI`, no unsupported platform text, one demo-data notice on list/dashboard routes, dark filter dialog, dashboard event drilldown, store summary drilldown, store detail trend deduplication, product sales-delta tab, navigation hover/click without layout shift, and reduced-motion transition disabled.
- Browser console errors: none observed during CDP validation.
- Temporary Vite/Chrome processes were stopped after validation.
- Temporary port `18014` was confirmed released.

## Screenshots

- `docs/previews/m1-ui-r2-dark-dashboard.png`
- `docs/previews/m1-ui-r2-dark-store-monitoring.png`
- `docs/previews/m1-ui-r2-store-detail.png`
- `docs/previews/m1-ui-r2-product-sales-trend.png`
- `docs/previews/m1-ui-r2-navigation-interaction.png`

## Next

Wait for stable real plugin samples for product details and store directory data before defining official snapshot contracts, sensitive-field rejection rules, idempotency, backend ingest behavior, or frontend/backend integration.