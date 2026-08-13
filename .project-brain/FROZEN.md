# FROZEN - 项目 012 后台系统

## Frozen Architecture Boundaries

- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、京东、拼多多等平台。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化 API 契约对接。
- 后台与插件继续物理隔离。
- 项目 014 与本项目无关。

## Frozen M0 Boundaries

- M0 只建立可启动、可测试、可迁移的后台基础。
- M0 没有业务表。
- M0 没有快照接收。
- M0 没有正式前端。
- M0 不实现插件任务领取。
- M0 不实现差异算法、定时任务、通知发送或 AI 分析。
- M0 不使用 Playwright 或 Selenium。
- M0 不引入 React、Vue、Redis、Celery、消息队列、Docker、Kubernetes、微服务框架或复杂领域驱动设计。

## Frozen Git Boundaries

- 默认本地 Git。
- 不配置 remote。
- 不创建 GitHub 仓库。
- 不 push。
- 不合并 `main`。

## Frozen UI V1 Exclusions

- AI 分析
- 支付
- 套餐
- 复杂角色权限
- 服务端自动登录电商平台
- 服务端 Playwright 采集
- 账号池
- Cookie 托管
- 验证码绕过
