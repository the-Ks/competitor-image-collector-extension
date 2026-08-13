# 项目 012 后台系统 / 012-system

## Current Status

M1_UI_R2_DARK_CLIENT_EXPERIENCE

当前仓库是项目 012 的独立后台系统。它包含可启动、可测试、可迁移的 FastAPI M0 后端基线，以及独立运行的 M1 前端演示壳。店铺监控已经进入第一版 UI 方向，M1-UI-R2 已完成暗色客户展示体验、页面层级去重、店铺汇总下钻和商品销量趋势语义重构；当前仍不是完整商品或店铺监控系统。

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
- 数据总览趋势改为全部监控商品的每日变化事件堆叠图，按价格、平台展示销量、优惠、库存和图片事件计数。
- 商品详情增加价格、平台展示销量、销量增量、库存、优惠和图片/状态切换；优惠与图片/状态使用时间线或版本对比，不强行画无意义折线。
- 平台展示销量只表示页面展示值，不等于真实销量、真实成交量或订单量；销量平均对比基于相邻有效快照增量。
- 缺失、重置或口径变化的数据断开趋势并标注原因，不按 0 或负销量处理。

## Store Monitoring Semantics

- 新发现商品：本次完整店铺目录扫描中出现，但上一份完整目录扫描中不存在的商品。
- 新发现不等于已证明的真实首次上架时间。
- 单次完整目录扫描缺失只能显示为疑似下架，不得直接确认下架。
- 确认下架当前只展示模拟状态；未来方向可能来自连续多次完整扫描缺失，或商品详情明确返回不可售、已下架或不存在。
- 缺货和补货需要固定地区、SKU 和账号口径；店铺列表中的暂时缺失不得直接当作缺货。
- 扫描不完整时不得生成新增、下架、缺货或补货数量结论。
- 当前没有真实店铺数据或正式店铺快照契约。

## Current Demo Limits

- The frontend only uses mock data.
- The frontend does not call real backend business APIs.
- The frontend does not connect to the plugin.
- The frontend cannot create real monitoring tasks.
- The store monitoring UI cannot create real store monitoring tasks.
- Store monitoring UI types are not official API contracts.
- R1 comparison and chart data are frontend demonstration logic, not official payload or backend response models.
- R2 dark dashboard, event chart, platform-displayed sales, sales-delta, image-version, and status-timeline fields remain `UiDemo*` mock presentation data only.
- R2 screenshot files under `docs/previews/` contain Mock data only.
- 拼多多 is not supported by the project and is absent from frontend demo data and platform filters.
- `GET /api/v1/capabilities` still reports `admin_ui=false` because M1 is an independent UI demo shell, not an integrated backend capability.

## Explicitly Not Implemented

- 商品页面采集
- 快照接收接口
- 插件任务领取
- 商品图片下载
- 业务数据表
- 正式商品快照契约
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
