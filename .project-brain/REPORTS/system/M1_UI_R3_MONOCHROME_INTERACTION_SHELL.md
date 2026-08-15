---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R3 Monochrome Interaction Shell

## Scope

- 本轮建立纯黑、灰、白的后台演示交互壳。
- 新增演示登录与演示账户页、编辑式抽屉菜单、Dashboard 区块浮层详情、共享徽章居中规范、已浏览模块导航和全站 Motion Token。
- 保留 R2.2 趋势图 tooltip 稳定修复原则：所有 Tooltip/Popover/详情浮层不得进入正常文档流，不得改变图表绘图区、SVG、数据点或卡片布局位置。
- 未访问或修改 `D:\work\012` 和 `D:\work\014`。

## Start Gate

- Repository: `D:/work/012-system`
- Start branch before R3: `codex/m1-ui-r2-2-tooltip-stability`
- Tooltip baseline commit: `c51d9c2974f693e2b28daac18c6743cf7369be1a`
- Tooltip baseline message: `fix(ui): stabilize metric chart tooltips`
- New branch: `codex/m1-ui-r3-monochrome-interaction-shell`
- Remote: none

## Implemented

- `/login` uses a black/white split demo login screen, validates empty account/password, supports password reveal and Enter submit, and clearly states that it does not validate real accounts.
- `DemoAuthContext` keeps the demo session and editable account fields only in React memory; no Cookie, LocalStorage, SessionStorage, Token, JWT or Refresh Token is used.
- `RequireDemoAuth` redirects unauthenticated backend routes to `/login` and returns to deep links after demo login.
- `/account` shows demo avatar, name, organization, role, contact, demo permission scope and an explicit non-persistent account-edit note.
- The application shell uses a stable black rail plus white editorial drawer menu; Close, Esc, overlay close, focus trap, focus return, route selection and background scroll lock are implemented.
- Global CSS now defines a monochrome token set and shared motion tokens for buttons, cards, drawer, route content, popovers, charts and reduced motion.
- `CardDetailPopover` renders via Portal/fixed overlay and contains concrete Mock business details for monitored products, store dynamics, priority changes, attention items and runtime anomalies.
- `Badge` and `StatusBadge` share inline-flex centered alignment, with semantic states differentiated by text, icons, border style, weight and grayscale contrast.
- `SectionTrail` shows only modules already passed by the user, removes later modules when scrolling back, supports keyboard focus, `aria-current`, hash replace and reduced-motion scroll behavior.
- `MetricTrendChart` remains a stable floating-tooltip chart and now uses grayscale line, marker and dash differentiation.

## Boundary

- R3 remains Mock-only frontend UI.
- No real authentication API, user table, account table, permission table or migration was added.
- No backend business endpoint, snapshot receive endpoint, formal contract, plugin integration, real ecommerce access, notification sending, AI analysis, deployment or remote was added.
- 拼多多 remains excluded.
- `GET /api/v1/capabilities` continues to report `admin_ui=false`.

## Verification

- Baseline before R3: 2 frontend test files, 35 tests passed in R2.2.
- R3 automated verification: `npm run lint`, `npm run test:run`, `npm run build`, `npm audit --omit=dev`, backend `pytest`, backend `compileall`, capability check, static security scan and diff whitespace checks.
- R3 current frontend tests: 2 test files, 42 tests; existing 35-test coverage was not reduced.
- Static production scan covered `fetch(`, Axios, XHR, WebSocket, EventSource, Cookie/storage access, `dangerouslySetInnerHTML`, remote CDN/fonts, 拼多多, formal payload/Contract naming, Token and JWT.

## Live UI Verification

- Live validation used `http://127.0.0.1:18013/`.
- Verified routes: `/login`, `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`, `/account`.
- Responsive widths verified: 1440px, 1024px and 390px; no horizontal overflow was observed.
- Login validation, password reveal, deep-link return, logout, no browser storage, menu interaction, card popover stability, SectionTrail, chart hover stability and reduced-motion usability were verified.
- Card popover and chart hover sampling showed 0px layout drift during stable hover checks; browser console errors were empty.

## Screenshots

- `docs/previews/m1-ui-r3-login.png`
- `docs/previews/m1-ui-r3-editorial-menu.png`
- `docs/previews/m1-ui-r3-card-detail-popover.png`
- `docs/previews/m1-ui-r3-section-trail.png`
- `docs/previews/m1-ui-r3-account.png`

## Project Brain Note

第二大脑：已更新。原因：本轮建立纯黑白交互壳、演示登录账户、区块浮层详情、已浏览模块导航和全站动效基线。

## Next

继续等待插件端稳定真实商品详情样本和店铺目录样本，再定义正式快照契约、敏感字段拒绝规则、幂等接收策略和前后端真实集成方式。
