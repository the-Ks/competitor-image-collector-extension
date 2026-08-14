# CLAUDE.md - 项目 012 后台系统入口

请先阅读：

- `@AGENTS.md`
- `@.project-brain/CURRENT.md`
- `@.project-brain/SCOPE.md`
- `@.project-brain/FROZEN.md`
- `@.project-brain/NEXT.md`
- `@.project-brain/DECISIONS.md`

## 当前状态

本仓库处于 M1_UI_R3_2R1_SILK_ROUTE_PRESENTATION 阶段。当前包含可启动、可测试、可迁移的后台基础，以及独立运行的前端演示壳。M1-UI-R3.2R1 已完成 Silk 登录页清晰模式与登录后柔化降噪模式，继续复用同一个 fixed Canvas，并验证前景内容清晰、动效稳定和 reduced-motion 边界；当前仍只使用模拟数据，不进行真实认证、采集、快照接收、正式契约冻结、正式前端集成或插件对接。

## 边界提醒

- 本仓库是后台系统，不是插件端仓库。
- 不修改 `D:\work\012`。
- 不复制插件业务代码。
- 不涉及项目 014。
- 后台不直接登录电商平台，不保存 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化接口契约对接。

## M1 禁止项

- 不实现商品页面采集。
- 不实现真实店铺采集。
- 不实现快照接收接口。
- 不实现插件任务领取。
- 不创建业务数据表。
- 不冻结正式商品快照契约。
- 不冻结正式店铺快照契约。
- 不调用真实后端业务 API。
- 不实现差异算法、定时任务、通知发送或 AI 分析。
- 不接入真实插件或真实电商平台。
- 不新增拼多多采集、监控、适配、契约、接口或占位能力。
- 不把 R2/R2.1 的 `UiDemo*` 展示字段、平台展示销量、销量增量、图表布局、图片版本或状态时间线提升为正式 payload、快照字段或后端响应模型。
- 不把 R3/R3.1R/R3.2/R3.2R1 的演示登录、演示账户、主内容 ScrollStack、Silk 背景、Silk route presentation、商品主色视觉、浮层详情或 Motion Token 提升为真实后台能力。
