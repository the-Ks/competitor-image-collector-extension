# 项目 012 后台系统 / 012-system

## Current Status

M1_UI_DASHBOARD_SHELL

当前仓库是项目 012 的独立后台系统。它包含可启动、可测试、可迁移的 FastAPI M0 后端基线，以及独立运行的 M1 前端演示壳。当前仍不是完整商品监控系统。

## Project Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两者物理隔离，独立 Git 仓库。
- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台负责监控任务、快照接收、历史存储、差异分析、状态展示和后续通知的服务端基础。
- M1 前端只展示明确标记的模拟数据，不代表真实业务闭环。
- 后台不直接登录淘宝、京东、拼多多等平台。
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
- Routes for overview, monitored products, product detail, changes, tasks, notifications, settings, and 404
- Local mock data under `frontend/src/mocks/`
- UI-only display models under `frontend/src/types/`
- Local filtering, sorting, modal, read-state, and demo status interactions
- Frontend tests for navigation, KPI display, routing, local filtering, dialog behavior, no request calls, and accessibility landmarks

## Current Demo Limits

- The frontend only uses mock data.
- The frontend does not call real backend business APIs.
- The frontend does not connect to the plugin.
- The frontend cannot create real monitoring tasks.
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
