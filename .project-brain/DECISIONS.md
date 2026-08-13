# DECISIONS - 项目 012 后台系统

## DEC-001 - 独立后台仓库

- Date: 2026-08-13
- Status: Accepted

项目 012 后台系统使用独立仓库 `D:\work\012-system`，与插件端仓库 `D:\work\012` 完全分离。

## DEC-002 - 初始化阶段不开发业务功能

- Date: 2026-08-13
- Status: Accepted

当前阶段为 INITIALIZED_ONLY。初始化只创建仓库、基础规则和第二大脑，不创建 FastAPI、数据库、接口、页面、任务、插件对接、通知、AI 分析或部署内容。

## DEC-003 - 后台不持有电商账号登录材料

- Date: 2026-08-13
- Status: Accepted

后台不直接登录淘宝、京东、拼多多等平台，不托管 Cookie、Token、浏览器 Profile 或账号池。插件在用户已登录的浏览器环境中读取页面，后台未来只接收符合版本化接口契约的数据。

## DEC-004 - M0 技术基线

- Date: 2026-08-13
- Status: Accepted

M0 使用 Python 3.12+、FastAPI、Uvicorn、Pydantic v2、pydantic-settings、SQLAlchemy 2、Alembic、pytest、FastAPI TestClient/httpx 和 SQLite 本地开发数据库。依赖由 `pyproject.toml` 管理，并使用项目内 `.venv`。

## DEC-005 - SQLite 只作为本地开发边界

- Date: 2026-08-13
- Status: Accepted

M0 默认 `DATABASE_URL=sqlite:///./data/012-system.db`，仅用于本地开发。PostgreSQL 是未来部署候选，但本轮不启用。

## DEC-006 - M0 Alembic baseline 不创建业务表

- Date: 2026-08-13
- Status: Accepted

M0 只创建 Alembic 工程基线 revision，不创建商品表、监控目标表、快照表、图片表、变化记录表、采集任务表、用户表或通知表。

## DEC-007 - UI V1 只记录设计方向

- Date: 2026-08-13
- Status: Accepted

第一版前端结构已经确认并写入 `docs/UI_V1_CONCEPT.md`。本轮不开发正式前端页面，不保存效果图文件，不声称前端已经实现。
