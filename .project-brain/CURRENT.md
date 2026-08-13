# CURRENT - 项目 012 后台系统

## KNOWN

- 项目暂定名：项目 012 后台系统 / 012-system
- 仓库路径：`D:\work\012-system`
- 插件端仓库路径：`D:\work\012`
- 当前阶段：M0_SYSTEM_FOUNDATION
- 本仓库独立于 `D:\work\012` 插件端开发。
- 后台与插件继续物理隔离，未来只通过版本化 API 契约连接。
- 本轮没有访问或修改插件仓库。
- 后台负责监控任务、快照接收、历史存储、差异分析、状态展示和后续通知的服务端基础。
- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、京东、拼多多等平台。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- M0 技术基线：Python 3.12+、FastAPI、Uvicorn、Pydantic v2、pydantic-settings、SQLAlchemy 2、Alembic、pytest、FastAPI TestClient/httpx。
- 默认本地服务端口为 `18012`，默认监听 `127.0.0.1`。
- SQLite 仅用于本地开发。
- PostgreSQL 是未来部署候选，但本轮不启用。
- M0 没有业务表。
- M0 没有快照接收。
- M0 没有正式前端。
- 第一版前端结构已经确认并写入 `docs/UI_V1_CONCEPT.md`。
- AI、支付、套餐和复杂权限不进入第一版。

## INFERRED

- 下一阶段应先定义快照契约、敏感字段拒绝规则和幂等接收规则，再实现快照接收接口。

## UNKNOWN

- 正式部署环境
- 未来 PostgreSQL 托管方式
- 版本化 API 契约细节
- 快照敏感字段拒绝规则
- 幂等键与去重策略
- 插件在线状态判定协议
- 通知渠道

## NOT_IMPLEMENTED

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
