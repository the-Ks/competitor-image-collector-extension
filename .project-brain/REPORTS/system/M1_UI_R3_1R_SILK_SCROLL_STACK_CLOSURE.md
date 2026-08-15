---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R3.1R Silk Scroll Stack Closure

## Scope

- 本轮继续现有 dirty worktree 收口，没有 reset、stash、清理或丢弃既有改动。
- 工作范围限制在 `D:\work\012-system`，未访问或修改 `D:\work\012`、`D:\work\014`。
- 本轮只调整前端演示壳、Mock 展示语义、测试、截图和第二大脑；不接入真实接口、数据库、插件、通知、AI 或部署。

## Implemented

- 删除右侧“已浏览模块”伪 Scroll Stack 和旧 `SectionTrail` 组件，生产页面不再出现“已浏览模块”文案或右侧导航列。
- 数据总览、店铺详情、商品详情使用原始业务 section 作为 ScrollStack item；每个 item 保持原始 DOM，标题层可点击并平滑回到对应 section。
- 保留桌面常驻编辑式侧栏和移动端抽屉菜单；删除左侧底部重复“当前页面”模块。
- 新增本地 `Silk.tsx`、`SilkBackground.tsx`，使用 ReactBits Silk Shader 图案、低速灰白参数、DPR 上限、WebGL fallback、reduced-motion 和页面隐藏暂停。
- 店铺每日变化趋势改为零基线、多曲线图例显隐、扫描不完整 null 断线和平均值排除。
- 变化时间线把业务结论和流程状态分离：已记录、系统观察中、待人工复核、已确认；人工复核仅为内存演示操作。
- 演示登录真实点击验证通过，演示会话仍只存在 React 内存中，不写 Cookie、LocalStorage、SessionStorage、Token 或 JWT。

## Verification

- Frontend lint: `npm run lint` passed.
- Frontend tests: `npm run test:run` passed, 2 files and 47 tests.
- Frontend build: `npm run build` passed.
- Dependency audit: `npm audit --omit=dev` passed with 0 vulnerabilities.
- Backend tests: `.\.venv\Scripts\python.exe -m pytest -q` passed, 10 tests with the existing Starlette/httpx deprecation warning.
- Backend compile: `.\.venv\Scripts\python.exe -m compileall src tests` passed.
- Capability check: `GET /api/v1/capabilities` returned HTTP 200 and `admin_ui=false`.
- Static scan found no `fetch(`, Axios, XHR, WebSocket, EventSource, browser storage, cookie access, dangerous HTML insertion, Token/JWT, unsupported platform text, old `SectionTrail`, old `已浏览模块`, old `当前页面`, or forbidden Silk sample parameters in `frontend/src`.

## Live UI Evidence

- `18013` was occupied by an existing Vite process and was not stopped or modified.
- Live validation used temporary `127.0.0.1:18014`.
- Verified `/login`, `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`, `/account`.
- Each authenticated route had exactly one `.silk-background`, no pseudo stack, no duplicate “当前页面”, no horizontal overflow at 1440px, and browser console errors were empty.
- Store trend hover sampled 8 times over 4 seconds: tooltip visible in all samples, `pointer-events: none`, plot overflow visible, card/chart/plot/SVG/target drift all 0px.
- Product detail verified price 3/7/30 day ranges, platform displayed sales, sales delta and inventory chart content.
- Mobile 390px validation confirmed drawer menu, one Silk canvas and no horizontal overflow.

## Screenshots

- `docs/previews/m1-ui-r3-1r-reactbits-silk-dashboard.png`
- `docs/previews/m1-ui-r3-1r-real-scroll-stack-two-layers.png`
- `docs/previews/m1-ui-r3-1r-real-scroll-stack-three-layers.png`
- `docs/previews/m1-ui-r3-1r-store-trend-all-series.png`
- `docs/previews/m1-ui-r3-1r-store-trend-single-series.png`
- `docs/previews/m1-ui-r3-1r-change-timeline-statuses.png`
- `docs/previews/m1-ui-r3-1r-mobile-silk-menu.png`

## Boundary

- `three`、`@react-three/fiber` and `@types/three` are the only dependency additions for the local Silk background.
- No real login, real backend business API, database migration, formal snapshot contract, plugin integration, ecommerce access, notification, AI analysis, deployment, remote, push or PR was added.
- 拼多多继续排除。

## Project Brain Note

第二大脑：已更新。原因：本轮完成真实主内容 ScrollStack、ReactBits Silk 背景、店铺趋势图和变化状态语义收口，并记录验证结果。
