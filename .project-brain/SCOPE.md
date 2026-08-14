# SCOPE - 项目 012 后台系统

## In Scope For M4-C.1

- 只读核对插件仓库 `D:\work\012` 的冻结淘宝可见商品合同。
- FastAPI 本机连接器健康检查与淘宝商品快照接收。
- Pydantic 严格合同校验：未知字段拒绝、大小限制、时区时间、淘宝商品 ID、canonical URL、selector contract、敏感内容递归拒绝。
- SQLAlchemy `products` 与不可变 `product_snapshots` 本地 SQLite 存储。
- Alembic migration `20260814_0002`。
- 服务端 canonical JSON 和 SHA-256 幂等规则。
- 商品列表、商品详情和快照历史查询 API。
- 前端 `/products` 与数字 `/products/:id` 读取本机系统 API。
- 保留 `demo-*` 商品详情路由作为既有 UI/趋势回归演示。
- 后端、前端、迁移、lint、build、audit 和本机临时闭环验证。

## Preserved M0/M1 Scope

- FastAPI app factory、健康检查、就绪检查和能力声明。
- React / TypeScript / Vite frontend under `frontend/`。
- M1/M1-UI-R 系列 Mock UI、Silk、ScrollStack、趋势图和演示登录回归路由。
- README 和第二大脑更新。

## Out of Scope

- 修改 `D:\work\012`
- 复制插件业务代码
- 项目 014 相关工作
- 后台直接登录淘宝、天猫、京东等平台
- 拼多多采集、监控、适配、契约、接口或占位能力
- 后台托管 Cookie、Token、浏览器 Profile、请求头或账号池
- 服务端 Playwright/Selenium 采集
- 商品页面采集
- 真实店铺采集
- 插件任务领取
- 商品图片下载或图片传输
- 正式店铺快照契约
- 店铺目录业务表
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 正式后台管理能力
- 服务器部署
- 插件手动同步、自动同步、扩展 Origin、配对机制或 Native Messaging
- 天猫后端集成
- 京东后端集成

## Repository Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两个仓库是同级独立仓库，不得形成嵌套仓库。
