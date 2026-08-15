---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M0 SYSTEM FOUNDATION REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

只在 `D:\work\012-system` 中建立一个可启动、可测试、可迁移的后台工程基础，并把已经确认的第一版前端产品结构写入设计文档。

## Start Gate

- Repository: `D:/work/012-system`
- Branch: `codex/m0-system-foundation`
- HEAD: `1436934098981e22868b009626eef1323ad84485`
- Worktree: clean
- Remote: none

## Boundary Confirmation

- 后台与插件继续物理隔离。
- 本轮没有访问或修改插件仓库。
- 本轮没有访问或修改项目 014。
- 本轮没有创建 remote、GitHub 仓库、push 或合并 `main`。

## Technical Baseline

- Python 3.12+
- FastAPI
- Uvicorn
- Pydantic v2
- pydantic-settings
- SQLAlchemy 2
- Alembic
- pytest
- FastAPI TestClient/httpx
- SQLite local development database
- `DATABASE_URL` retained as future PostgreSQL migration boundary

## Configuration

- Default host: `127.0.0.1`
- Default port: `18012`
- Default database: `sqlite:///./data/012-system.db`
- CORS default: disabled
- `.env.example` contains only safe example values

## Database And Migration

- SQLAlchemy 2 Declarative Base exists.
- Engine and session factory exist.
- Alembic environment exists.
- M0 baseline revision exists.
- M0 has no business tables.
- SQLite is only for local development.
- PostgreSQL is a future deployment candidate, not enabled in M0.

## API

- `GET /health`
- `GET /health/ready`
- `GET /api/v1/capabilities`

## UI V1 Concept

- First version frontend structure is recorded in `docs/UI_V1_CONCEPT.md`.
- AI、支付、套餐和复杂权限不进入第一版。
- The document is design direction only, not an implementation claim.

## Not Implemented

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

## Next

下一阶段定义快照契约、敏感字段拒绝规则和幂等接收。

## Verification

Validation commands executed with project-local `.venv`:

- `.\.venv\Scripts\python.exe -m pytest -q`: PASS, 10 passed, 1 dependency deprecation warning from FastAPI/Starlette TestClient.
- `.\.venv\Scripts\python.exe -m compileall src tests`: PASS.
- `.\.venv\Scripts\python.exe -m alembic upgrade head`: PASS.
- `.\.venv\Scripts\python.exe -m alembic current`: PASS, current revision `20260813_0001 (head)`.
- Live Uvicorn command: `D:\work\012-system\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18012`.
- Live `/health`: HTTP 200, `status=healthy`, `service=012-system`, `version=0.1.0`.
- Live `/health/ready`: HTTP 200, `status=ready`, `database=available`.
- Live `/api/v1/capabilities`: HTTP 200, all unimplemented capabilities are `false`.
- Uvicorn process stopped and `127.0.0.1:18012` was released after verification.
