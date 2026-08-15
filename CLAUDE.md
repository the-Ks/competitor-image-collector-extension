# CLAUDE.md - 项目 012 后台系统入口

请先阅读：

- `@AGENTS.md`
- `@.project-brain/CURRENT.md`
- `@.project-brain/SCOPE.md`
- `@.project-brain/FROZEN.md`
- `@.project-brain/NEXT.md`
- `@.project-brain/DECISIONS.md`

## 当前状态

本仓库处于 M4_C3A_LOCAL_PRODUCT_IMAGE_LIBRARY 阶段。当前包含可启动、可测试、可迁移的后台基础、独立运行的前端演示壳，淘宝 `taobao-visible-product.v1` 本机快照接收、严格校验、SQLite 存储、幂等快照、查询 API、商品列表/详情展示，以及后台系统端商品级本机图片库、单图上传合同和前端本机封面/分类图库展示。当前仍不进行真实认证、商品页面采集、真实淘宝访问、插件真实图片上传、自动同步、桌面 App、Native Messaging、外部图片抓取或差异分析。

## 边界提醒

- 本仓库是后台系统，不是插件端仓库。
- 不修改 `D:\work\012`。
- 不复制插件业务代码。
- 不涉及项目 014。
- 后台不直接登录电商平台，不保存 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化接口契约对接。

## M4-C.3A 禁止项

- 不实现商品页面采集。
- 不实现真实店铺采集。
- 不实现插件任务领取。
- 不冻结正式店铺快照契约。
- 不实现插件手动同步、自动同步、扩展 Origin、配对机制或 Native Messaging。
- 不实现差异算法、定时任务、通知发送或 AI 分析。
- 不接入真实插件或真实电商平台。
- 不实现插件端图片选择、插件真实上传、图片自动同步、图片变化检测、图片删除/编辑或云端存储。
- 不根据外部 URL 抓取、下载或代理淘宝图片。
- 不新增拼多多采集、监控、适配、契约、接口或占位能力。
- 不把 R2/R2.1 的 `UiDemo*` 展示字段、平台展示销量、销量增量、图表布局、图片版本或状态时间线提升为正式 payload、快照字段或后端响应模型。
- 不把 R3/R3.1R/R3.2/R3.2R1 的演示登录、演示账户、主内容 ScrollStack、Silk 背景、Silk route presentation、商品主色视觉、浮层详情或 Motion Token 提升为真实后台能力。
