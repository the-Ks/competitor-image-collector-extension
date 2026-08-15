# 项目 012 后台系统 / 012-system

## Current Status

M4_C1_TAOBAO_LOCAL_RECEIVER_STORAGE

当前仓库是项目 012 的独立后台系统。它包含可启动、可测试、可迁移的 FastAPI 后端基线、独立运行的 M1 前端演示壳，以及 M4-C.1 本机淘宝可见商品快照接收、存储、查询和后台展示基础。当前仍不接入插件真实发送、真实淘宝、桌面 App、Native Messaging、自动同步、图片传输或差异分析。

## Project Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两者物理隔离，独立 Git 仓库。
- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台负责监控任务、快照接收、历史存储、差异分析、状态展示和后续通知的服务端基础。
- M1 前端只展示明确标记的模拟数据，不代表真实业务闭环。
- 店铺扫描未来由插件在用户已登录浏览器环境中执行，后台未来负责店铺目录快照、变化比较和展示。
- 后台不直接登录淘宝、天猫、京东等平台；拼多多已正式排除在本项目采集和监控支持范围之外。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台和插件未来只通过版本化 API 契约连接。

## Backend Technical Baseline

- Python 3.12+
- FastAPI
- Uvicorn
- Pydantic v2
- pydantic-settings
- SQLAlchemy 2
- Alembic
- pytest
- FastAPI TestClient / httpx
- SQLite for local development
- `DATABASE_URL` reserved for future PostgreSQL migration boundary

## Frontend Technical Baseline

- Frontend directory: `frontend/`
- Node.js: must satisfy current Vite requirements
- React
- TypeScript
- Vite
- React Router
- Vitest
- React Testing Library
- ESLint
- Plain CSS
- `lucide-react` icons

The frontend default local address is:

```text
http://127.0.0.1:18013
```

Vite is configured with:

```text
host = 127.0.0.1
port = 18013
strictPort = true
```

## Backend Local Setup

Create the project-local virtual environment:

```powershell
py -3.12 -m venv .venv
```

Install runtime and test dependencies:

```powershell
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
```

Create local configuration from safe examples:

```powershell
Copy-Item .env.example .env
```

The default backend service address is:

```text
http://127.0.0.1:18012
```

The M4-C.1 local connector uses the same loopback backend service:

```text
http://127.0.0.1:18012/api/v1/local-connector
```

The connector is documented as loopback-only:

```text
LOCAL_CONNECTOR_HOST=127.0.0.1
LOCAL_CONNECTOR_PORT=18012
LOCAL_CONNECTOR_MAX_BODY_BYTES=65536
```

## Frontend Setup

Install frontend dependencies:

```powershell
cd frontend
npm install
```

Start the frontend demo:

```powershell
npm run dev
```

Run frontend tests:

```powershell
npm run test:run
```

Run frontend lint:

```powershell
npm run lint
```

Build frontend assets:

```powershell
npm run build
```

## Backend Commands

Run the backend application:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18012
```

Run Alembic migration:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Run backend tests:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m compileall src tests
```

## Implemented In M0

- `create_app()` FastAPI application factory
- `GET /health`
- `GET /health/ready`
- `GET /api/v1/capabilities`
- Pydantic settings from environment variables
- SQLAlchemy 2 engine/session foundation
- Alembic baseline revision
- SQLite local development database boundary
- UI V1 concept documentation
- Test coverage for M0 foundation behavior

## Implemented In M4-C.1 Taobao Local Receiver Storage

- `GET /api/v1/local-connector/health`
- `POST /api/v1/local-connector/taobao/products`
- Strict server-side validation for `taobao-visible-product.v1`, `TAOBAO`, `VISIBLE_PAGE`, and `taobao-selector-contract.v1`
- Loopback-only connector documentation using `127.0.0.1:18012`; no wildcard CORS or public/LAN listener was added
- SQLAlchemy models and Alembic migration for `products` and immutable `product_snapshots`
- Server-generated canonical JSON and SHA-256 idempotency: identical canonical payload returns the existing snapshot with `created=false`
- Safe product list, product detail, and snapshot history APIs under `/api/v1/products`
- `frontend/` product list and numeric product detail routes read the local system API; `demo-*` product detail routes remain available for prior UI/trend demos

## Implemented In M1-UI

- Independent React/Vite frontend demo shell
- Sidebar, topbar, global demo-data banner, and route outlet
- Routes for overview, store monitoring, store detail, monitored products, product detail, changes, tasks, notifications, settings, and 404
- Local mock data under `frontend/src/mocks/`
- UI-only display models under `frontend/src/types/`
- Local filtering, sorting, modal, read-state, and demo status interactions
- Frontend tests for navigation, KPI display, routing, local filtering, dialog behavior, no request calls, and accessibility landmarks

## Implemented In M1-UI.1 Store Monitoring

- `店铺监控` navigation and `/stores` route
- Store detail route `/stores/:storeId`
- Store summary cards, local search and filters, scan status display, and disabled real-impact actions
- Store detail sections for base information, dynamic summary, directory trend, event timeline, product directory, and pending changes
- Add store dialog with disabled final action `等待插件能力接入`
- Dashboard store dynamic summary and recent store changes
- Store mock data and UI-only display models, including `UiDemoStore`, `UiDemoStoreProduct`, `UiDemoStoreScan`, `UiDemoStoreEvent`, and `UiDemoStoreSummary`
## Implemented In M1-UI-R1 Client Visualization Rework

- Store monitoring summary cards now answer today vs selected baseline: yesterday, previous 3-day average, or previous 7-day average.
- Store and product search are always visible; filters are collapsed by default and show applied tags.
- Status help moved out of the main store page into a secondary drawer.
- `变化记录` is renamed to `变化中心` and only shows business changes, not collection task failures or plugin offline state.
- Change records separate system judgement status from user handling status.
- Change records expand inline with object-specific trend panels for price, inventory, promotion, image, listing evidence, and store dynamics.
- Trend charts are bound to a specific product or store, use one metric/unit per chart, expose dates, axis labels, units, exact points, and 3/7/30-day ranges.
- Demo data no longer includes unsupported platform examples.

## Implemented In M1-UI-R2 Dark Client Experience

- 全站改为暗色电商情报看板方向，统一页面背景、侧边栏、面板、弹窗、筛选层、表格和图表色阶。
- 左侧菜单加入 hover、active、点击 ripple、键盘激活和 reduced-motion 边界；选中态不通过宽高变化推挤布局。
- 每个路由只保留一个视觉主标题；内容区模块标题改为具体业务模块，不再重复页面名。
- 顶部操作改为上下文相关：店铺页添加店铺、商品页添加商品、详情页返回对应列表、设置页不展示添加按钮。
- 店铺监控工具栏压缩为搜索、筛选、状态说明同层结构；无筛选时显示 `筛选`，不显示 `筛选 0`。
- 店铺汇总卡明确统计范围、单位、涉及店铺数和对比口径，并支持点击下钻到具体店铺和 Mock 商品。
- R2 曾加入全部监控商品的每日变化事件堆叠图；R2.1 已因跨商品、跨店铺、跨口径混合后缺乏业务解释力而删除。
- 商品详情增加价格、平台展示销量、销量增量、库存、优惠和图片/状态切换；优惠与图片/状态使用时间线或版本对比，不强行画无意义折线。
- 平台展示销量只表示页面展示值，不等于真实销量、真实成交量或订单量；销量平均对比基于相邻有效快照增量。
- 缺失、重置或口径变化的数据断开趋势并标注原因，不按 0 或负销量处理。

## Implemented In M1-UI-R2.1 Layout And Chart Corrections

- 数据总览店铺动态 KPI 栅格修复为 1440px 六列、1024px 三列、小屏两列、手机单列，不再退化成桌面单列。
- `异常翻译` 已全仓扫描并保持为 `异常扫描`。
- 删除数据总览中无业务意义的全部商品混合趋势图和仅服务该图的 `StackedEventChart` 组件、Mock 类型与数据。
- 数据总览改为 `今日重点变化` 与 `需要关注`：前者定位到具体商品、店铺、平台、变化结论和时间，后者区分业务变化与运行状态。
- 变化中心单商品展开面板改为主图加右侧关键指标摘要，删除重复商品标题、单项图例、长轴说明和整行教学提示。
- 单商品价格图保留非零 Y 轴范围，并展示当前值、本次变化、最高、最低、平均、较昨日、较前3日平均和较前7日平均。
- sticky topbar 增加滚动偏移契约，展开记录和详情区域使用 `scroll-margin-top` 防止锚点/键盘定位被顶栏遮挡。

## Implemented In M1-UI-R3 Monochrome Interaction Shell

- 新增 `/login` 演示登录页和 `/account` 演示账户页；登录状态只保存在 React 内存中，刷新后不会持久化。
- 未登录访问后台路由会跳转 `/login`，深层链接在演示登录后返回原路径；退出演示登录后回到 `/login`。
- 全站视觉改为纯黑、灰、白系统，覆盖应用壳、菜单、按钮、面板、表格、徽章、浮窗、Tooltip 和趋势图。
- 左侧导航改为黑色窄栏加白色编辑式抽屉菜单，支持 Close、遮罩、Esc、焦点回收、背景滚动锁定和键盘操作。
- 数据总览关键区块支持克制 Hover 上浮和 `CardDetailPopover` 浮层详情；浮层使用 Portal/fixed 覆盖层，不进入正常文档流。
- `Badge` 和 `StatusBadge` 统一使用 inline-flex 居中规范，避免单个徽章用 `top`、`translateY`、负 margin 或字符补位修正。
- `SectionTrail` 在长页面顶部展示已经浏览过的业务模块，支持点击回跳、当前项高亮、单行横向滚动和 reduced-motion 边界。
- 全站 CSS 建立 Motion Token，页面内容、Drawer、Popover、按钮、卡片和图表切换统一使用 transform/opacity 动画，并支持 `prefers-reduced-motion: reduce`。

## Implemented In M1-UI-R3.1R Silk Scroll Stack Closure

- 删除右侧“已浏览模块”伪 Scroll Stack 和旧 `SectionTrail` 组件；页面不再生成额外模块导航列。
- 数据总览、店铺详情和商品详情使用原始业务 section 作为 ScrollStack item，层叠时保留可点击标题层。
- 全局背景使用本地 `Silk` Shader 组件，依赖 `three` 与 `@react-three/fiber`，并提供 WebGL fallback、低速灰白参数、DPR 限制、reduced-motion 和页面隐藏暂停。
- 店铺每日变化趋势使用零基线、多曲线图例显隐和扫描不完整断线，不把不完整日期当作 0 或平均值。
- 变化时间线将业务结论与流程状态拆开，使用已记录、系统观察中、待人工复核和已确认，不再使用笼统“待确认”。

## Implemented In M1-UI-R3.2 Silk Stack Accent Corrections

- Silk 使用更可见的本地 Shader 参数：`speed=3`、`scale=1`、`color=#CBCBC7`、`noiseIntensity=0.5`、`rotation=0.2`，登录页遮罩降到轻量透明层，业务页仍保持浅色可读表面。
- 全站仍只挂载一个 fixed Silk 背景层，覆盖 `/login` 与登录后 AppShell，`pointer-events: none`，路由切换不重新创建 canvas。
- 商品拥有 Mock `UiDemoProductVisual` 主色字段，并通过 `productAccentStyle()` 生成 CSS 变量；主色只作为卡片、缩略图和局部边线的轻量识别，不承载状态语义。
- `productAccent.ts` 提供 hex 解析、HSL 归一化、中性 fallback、同源/本地 canvas 提取和内存缓存；不访问网络、Cookie、LocalStorage 或 SessionStorage。
- 店铺详情删除独立大号“演示数据”横幅，Mock 提示进入 `01 店铺概览`；01-08 全部为同一 ScrollStack 容器的直接同级项。
- ScrollStack 起点由 sticky topbar 底部和固定 gap 计算，不再使用 viewport 百分比；末尾透明 runway 由 viewport 与最后卡片尺寸动态计算。
- ScrollStack 露出的标题层可点击并通过 `history.replaceState` 更新 hash；reduced-motion 下使用即时滚动。
- 1024px 宽度下修复主内容 grid 子项最小宽度撑开页面的问题，表格继续在内部容器横向滚动，页面本身无横向溢出。

## Implemented In M1-UI-R3.2R1 Silk Route Presentation

- Silk 背景建立 `login` / `app` 双展示模式：`/login` 与未登录状态使用清晰无 blur 的登录模式，登录后后台路由使用柔化降噪的 app 模式。
- 登录模式参数为 `speed=1.5`、`scale=1.2`、`color=#C9C9C5`、`noiseIntensity=0.3`、`rotation=0.2`，不再沿用 R3.2 过快的 `speed=3`。
- App 模式参数为 `speed=0.5`、`scale=1.1`、`color=#D1D1CD`、`noiseIntensity=0.24`、`rotation=0.2`，并只在 `.silk-canvas-layer` 上应用 `blur(10px)` 与轻微 scale。
- `SilkBackground` 仍挂载在路由外层，登录前后只更新 `mode` 与 shader 目标参数；Canvas DOM 节点不因路由切换重新创建。
- shader uniforms 使用逐帧平滑插值，避免从清晰登录态切换到柔化后台态时速度、颜色、噪声或缩放突变。
- 登录品牌区和登录卡片不再使用 `backdrop-filter: blur(...)`；AppShell、主内容、ScrollStack、图表和业务卡片不应用 `filter: blur()`。
- Reduced Motion 下继续保留 Silk 纹理但暂停时间推进；页面 hidden 状态继续暂停动画。
- Live UI 验证截图和结构化结果保存到 `docs/previews/m1-ui-r3-2r1-*`，确认 1440/1024/390 路由无横向溢出、console errors 为空、布局漂移为 0px。

## Store Monitoring Semantics

- 新发现商品：本次完整店铺目录扫描中出现，但上一份完整目录扫描中不存在的商品。
- 新发现不等于已证明的真实首次上架时间。
- 单次完整目录扫描缺失只能显示为疑似下架，不得直接确认下架。
- 确认下架当前只展示模拟状态；未来方向可能来自连续多次完整扫描缺失，或商品详情明确返回不可售、已下架或不存在。
- 缺货和补货需要固定地区、SKU 和账号口径；店铺列表中的暂时缺失不得直接当作缺货。
- 扫描不完整时不得生成新增、下架、缺货或补货数量结论。
- 当前没有真实店铺数据或正式店铺快照契约。

## Current Demo Limits

- Most frontend routes still use mock data; `/products` and numeric `/products/:id` now read local M4-C.1 backend APIs.
- Demo product detail routes such as `/products/demo-001` remain mock-only for UI/trend regression.
- The frontend does not connect to the plugin.
- The frontend cannot create real monitoring tasks.
- The store monitoring UI cannot create real store monitoring tasks.
- Store monitoring UI types are not official API contracts.
- R1 comparison and chart data are frontend demonstration logic, not official payload or backend response models.
- R2/R2.1 dark dashboard, platform-displayed sales, sales-delta, image-version, status-timeline, layout and chart fields remain `UiDemo*` mock presentation data only.
- R3/R3.1R/R3.2/R3.2R1 demo login, account fields, monochrome shell, card popovers, real-content ScrollStack, Silk background, product accent visuals, route presentation modes and motion rules remain Mock-only frontend presentation logic.
- R2 screenshot files under `docs/previews/` contain Mock data only.
- R3 screenshot files under `docs/previews/` contain Mock data only.
- 拼多多 is not supported by the project and is absent from frontend demo data and platform filters.
- `GET /api/v1/capabilities` reports `snapshot_ingest=true` for M4-C.1 and still reports `admin_ui=false`.

## Explicitly Not Implemented

- 商品页面采集
- 插件任务领取
- 商品图片下载
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 真实 API 接入
- 正式后台管理能力
- 服务器部署
- 自动监控闭环
- 真实店铺扫描
- 正式店铺快照契约
