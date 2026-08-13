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
