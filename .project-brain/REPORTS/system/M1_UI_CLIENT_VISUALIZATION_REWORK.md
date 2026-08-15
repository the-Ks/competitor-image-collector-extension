---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1 UI CLIENT VISUALIZATION REWORK REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

M1-UI-R1 重构客户可读性、数据对比与变化中心可视化。目标是让客户快速回答今天发生了什么、较昨日或近期平均是否异常、变化属于哪个店铺或商品、幅度是多少、结论是否可靠以及是否需要关注。

## Start Gate

- Repository: `D:/work/012-system`
- Start branch: `codex/m1-ui-store-monitoring`
- Start HEAD: `5305fccdbde3f3c169e78754cbb7d789aac238d2`
- Worktree: clean
- Remote: none
- New branch: `codex/m1-ui-client-visualization-rework`

## Implemented

- Store monitoring comparison cards for today vs yesterday, previous 3-day average, and previous 7-day average.
- Store comparison excludes incomplete, risk-control, captcha, and no-conclusion dates; insufficient data and zero-baseline cases are explicit.
- Store list uses always-visible search, collapsed filters, applied filter tags, and compact today-dynamic rows.
- Store status help moved into a secondary drawer.
- Product page uses one always-visible name/link search, collapsed filters, applied tags, and independent local sorting.
- `变化记录` renamed to `变化中心`.
- Change center only includes business changes and separates system judgement from user handling status.
- Change rows expand inline with object-specific trend panels and 3/7/30-day ranges.
- Price and inventory changes use single-metric charts with units; promotion, image, and listing changes use timelines or image comparisons instead of forced line charts.
- Store detail trend chart now names the store, uses daily change-event counts, labels date and unit, and marks unreliable days.
- 拼多多 removed from frontend demo data, platform filters, Dashboard summaries, change records, and tests.

## Boundary

- Current work remains frontend mock UI only.
- No real backend business API calls.
- No plugin calls.
- No real ecommerce access.
- No formal payload, snapshot, or response contract frozen.
- `admin_ui=false` continues to hold.
- No business tables or Alembic migrations.

## Verification Results

- Frontend lint: PASS via `npm run lint`.
- Frontend tests: PASS via `npm run test:run`; 16 tests passed.
- Frontend build: PASS via `npm run build`.
- Frontend dependency audit: PASS via `npm audit --omit=dev`; 0 vulnerabilities.
- Backend regression: PASS via `.\.venv\Scripts\python.exe -m pytest -q`; 10 tests passed with the existing FastAPI/Starlette TestClient deprecation warning.
- Backend compile check: PASS via `.\.venv\Scripts\python.exe -m compileall src tests`.
- Capabilities boundary: PASS; `GET /api/v1/capabilities` returned HTTP 200 with `admin_ui=false`.
- Static frontend boundary scan: PASS for no `fetch(`, Axios, `XMLHttpRequest`, `WebSocket`, `EventSource`, Cookie/storage access, `dangerouslySetInnerHTML`, formal contract names, or unsupported platform text in production frontend source.
- Live UI validation used temporary loopback port `18014` because `18013` was occupied by an unrelated process. The validation script stopped only its own Vite process tree and `18014` was confirmed released.
- Live routes verified HTTP 200: `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`.
- Browser interaction checks passed for store comparison switching, collapsed store/product filters, single change-center title, inline change expansion, 3/7/30-day trend range changes, unsupported-platform absence, and 1024px layout usability.
- Console/page errors: none observed during live browser verification.
- Screenshots saved under `docs/previews/`: `m1-ui-r1-store-comparison.png`, `m1-ui-r1-change-center-expanded.png`, and `m1-ui-r1-product-toolbar.png`.

## Next

Wait for stable real plugin samples for product detail and store directory data before defining official snapshot contracts or backend ingest behavior.
