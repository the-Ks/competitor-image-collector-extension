---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M4-C.1R2 - 宽屏空间利用与响应式布局收口

## Scope

- 本轮只修改 `D:\work\012-system` 前端布局、测试和验证证据。
- 未修改 FastAPI、Pydantic schema、数据库模型、migration、Vite `/api` proxy、127.0.0.1:18012 端口、淘宝本机接收逻辑或插件端。
- 未访问或修改 `D:\work\012`、`D:\work\014`。

## Changes

- 登录后 AppShell 改为 `var(--sidebar-width) + minmax(0, 1fr)` 主框架，主内容移除 1180px 固定限制，新增 `--app-max-width: 1680px` 并在可用主区内居中。
- Dashboard、商品列表、店铺列表、变化中心和商品详情加入 `context-layout`；1440px 以上使用主内容 + 300-360px 辅助栏，辅助栏只展示已有摘要数据。
- 设置页和账户页保留合理表单宽度，不把输入区拉满宽屏。
- 侧栏横向滚动条根因修复：移除导航 hover/active 的 `translateX(5px)`，导航内容允许收缩，滚动容器使用 `overflow-x: clip` 作为安全边界。
- 表格继续只在自身 `.table-wrap` 内横向滚动，页面级不横向滚动。

## Verification Flags

- M4_C1R2_FLUID_MAIN_WIDTH = PASS
- M4_C1R2_WIDE_SCREEN_UTILIZATION = PASS
- M4_C1R2_CONTEXTUAL_LAYOUT = PASS
- M4_C1R2_SIDEBAR_OVERFLOW_REMOVED = PASS
- M4_C1R2_PAGE_HORIZONTAL_OVERFLOW = PASS
- M4_C1R2_RESPONSIVE_REGRESSION = PASS
- M4_C1R2_PRODUCT_API_UI_REGRESSION = PASS
- M4_C1R2_REAL_UI_RETEST = PASS

## Automated Validation

- `npm run lint` = PASS
- `npm run test:run` = PASS, 57 tests passed; coverage count not reduced.
- `npm run build` = PASS
- `npm audit --omit=dev` = PASS, 0 vulnerabilities.
- `.venv\Scripts\python.exe -m pytest -q` = PASS, 23 passed, 1 upstream deprecation warning.
- `.venv\Scripts\python.exe -m compileall src tests` = PASS

## Live UI Evidence

- `docs/previews/m4-c1r2-responsive-verification.json`
- `docs/previews/m4-c1r2-dashboard-wide.png`
- `docs/previews/m4-c1r2-dashboard-mobile.png`
- `docs/previews/m4-c1r2-products-wide.png`
- `docs/previews/m4-c1r2-changes-wide.png`
- `docs/previews/m4-c1r2-product-detail-wide.png`
- `docs/previews/m4-c1r2-settings-mobile.png`

Live CDP validation covered `/`, `/stores`, `/products`, `/changes`, `/products/1`, and `/settings` at the requested widths. Results: `documentElement.scrollWidth <= clientWidth`, sidebar/nav `scrollWidth <= clientWidth`, product API UI content visible, console errors empty, and maximum wide-screen right gap was 33px.

## Next

- NEXT = M4-C.2_TAOBAO_PLUGIN_LOCAL_SEND
- 本轮未提前实现插件发送链路。
