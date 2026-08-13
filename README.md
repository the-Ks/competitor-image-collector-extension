# 项目 012 后台系统 / 012-system

## Current Status

M0_SYSTEM_FOUNDATION

当前仓库是项目 012 的独立后台系统基础工程。它是可启动、可测试、可迁移的 FastAPI 后台基线，但还不是完整商品监控系统。

## Project Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两者物理隔离，独立 Git 仓库。
- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台负责监控任务、快照接收、历史存储、差异分析、状态展示和后续通知的服务端基础。
- 后台不直接登录淘宝、京东、拼多多等平台。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台和插件未来只通过版本化 API 契约连接。

## Technical Baseline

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

## Local Setup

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

The default local service address is:

```text
http://127.0.0.1:18012
```

## Configuration

Supported settings:

- `APP_NAME`
- `APP_ENV`
- `APP_VERSION`
- `API_V1_PREFIX`
- `DATABASE_URL`
- `LOG_LEVEL`
- `HOST`
- `PORT`

Safe defaults are documented in `.env.example`. Do not commit `.env`, SQLite databases, logs, secrets, tokens, cookies, browser profiles, or customer data.

## Run The Application

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18012
```

The application must not be exposed on `0.0.0.0` by default.

## Database Migration

Upgrade an empty local database to the current Alembic head:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Show the current Alembic revision:

```powershell
.\.venv\Scripts\python.exe -m alembic current
```

M0 includes only an Alembic engineering baseline revision. It does not create business tables.

## Test

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m compileall src tests
```

Tests use isolated SQLite files and must not access external networks, real ecommerce platforms, the plugin repository, or production databases.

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

## Explicitly Not Implemented

- 商品页面采集
- 快照接收接口
- 插件任务领取
- 商品图片下载
- 业务数据表
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- React/Vue 前端
- 服务器部署
- 自动监控闭环
