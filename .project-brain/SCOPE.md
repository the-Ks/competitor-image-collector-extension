# SCOPE - 项目 012 后台系统

## In Scope For M1-UI

- React / TypeScript / Vite frontend under `frontend/`
- React Router routes for first UI structure
- Data overview, monitored products, product detail, changes, tasks, notifications, settings, and 404 pages
- Store monitoring and store detail routes: `/stores`, `/stores/:storeId`
- Store monitoring list, store detail, add store dialog, store event timeline, pending changes, and store directory table
- Store monitoring status semantics for new discovery, suspected removal, confirmed removal, stock-out, restock, incomplete scan, and risk-control scan
- Local mock data under `frontend/src/mocks/`
- UI display models under `frontend/src/types/`
- Local-only filtering, sorting, modal, read-state, and status interactions
- Frontend lint, tests, build, dependency audit, and live local run verification
- README and second brain updates
- M1-UI-R1 customer-readable comparison cards, collapsed filters, change center, inline trend panels, and mock-only charting

## Preserved M0 Scope

- FastAPI app factory
- Health endpoint
- Readiness endpoint
- Capabilities endpoint
- Pydantic settings
- SQLAlchemy 2 engine/session foundation
- Alembic baseline revision without business tables
- Backend tests

## Out of Scope

- 访问或修改 `D:\work\012`
- 复制插件业务代码
- 项目 014 相关工作
- 后台直接登录淘宝、天猫、京东等平台
- 拼多多采集、监控、适配、契约、接口或占位能力
- 后台托管 Cookie、Token、浏览器 Profile 或账号池
- 服务端 Playwright/Selenium 采集
- 商品页面采集
- 真实店铺采集
- 快照接收接口
- 插件任务领取
- 商品图片下载
- 业务数据表
- 正式商品快照契约
- 正式店铺快照契约
- 店铺目录业务表
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 真实 API 接入
- 正式后台管理能力
- 服务器部署

## Repository Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两个仓库是同级独立仓库，不得形成嵌套仓库。
