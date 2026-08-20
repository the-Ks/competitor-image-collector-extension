---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R1"
status: "completed-ui-scope-real-chrome-b3-pending"
date: "2026-08-20"
---

# M6-Release-R1 首发版客户界面收口

## 结论

KNOWN：首发客户界面现在只暴露四个真实客户模块：数据总览、监控商品、近期调整和采集任务。

KNOWN：店铺、通知、设置、账户和演示登录不再作为首发客户能力。它们从生产导航、顶栏和按钮入口移除；旧直达路径安全返回数据总览。

KNOWN：导航过滤和禁用路由使用同一份 `system/frontend/src/release/capabilities.ts` 发布能力清单派生，避免入口与路由保护分裂。

KNOWN：本机工作台直接进入数据总览，演示登录不再是启动前置；顶部状态为“商品监控工作台”，侧栏状态说明只描述商品与近期调整。

KNOWN：未发布页面组件、内部合同、后端接口和数据库结构保留供后续版本复用；本轮没有进入 Tauri、Windows 桌面壳、插件采集或后端任务语义改造。

## 代码范围

- `system/frontend/src/App.tsx`：移除客户可达的演示认证/未发布路由，增加统一禁用路由重定向。
- `system/frontend/src/release/capabilities.ts`：声明首发能力、禁用模块和遗留路径模式；导航与路由均从此派生。
- `system/frontend/src/navigation.ts`：只输出首发能力允许的导航项。
- `system/frontend/src/layouts/AppShell.tsx`、`Sidebar.tsx`、`Topbar.tsx`：移除店铺/账户入口，收口客户状态文案。
- `system/frontend/src/pages/DashboardPage.tsx`、`system/frontend/src/index.css`：修复“今日焦点变化”真实商品图片未受约束而撑开总览页面的问题；变化商品封面使用 `42x42` 固定缩略图框，图片内容区使用裁切适配。
- `system/frontend/tests/app.test.tsx`：覆盖直接启动、四模块导航、隐藏模块、演示登录移除和遗留路径重定向。
- `system/docs/previews/`：保存本轮本机 UI 截图和结构化验证记录。

## 验证

```text
FRONTEND_LINT = PASS
FRONTEND_VITEST = 49/49 PASS
FRONTEND_PRODUCTION_BUILD = PASS
M6_RELEASE_R1_LOCAL_UI = PASS
DASHBOARD_CHANGE_IMAGE_THUMBNAIL = PASS (42x42 cover box, 40x40 image box at 1440/390)
RELEASED_ROUTE_CHECKS = 8 (4 routes x 1440/390)
RETIRED_ROUTE_REDIRECT_CHECKS = 10
HORIZONTAL_OVERFLOW_FAILURES = 0
CONSOLE_ERROR_COUNT = 0
EXTERNAL_REQUEST_COUNT = 0
ACCESSED_HOSTS = 127.0.0.1
```

本机 UI 验证使用独立临时 Playwright 浏览器上下文和本机 Chrome 可执行文件，只访问 `127.0.0.1:18013`，复用既有 `127.0.0.1:18012` 本机 API；没有访问淘宝，没有读取 Cookie、Token、LocalStorage、SessionStorage、Profile 或登录态，也没有停止、重启或修改现有本机服务。

补充修复验证：总览“今日焦点变化”中的真实商品封面在桌面 `1440x1000` 和移动 `390x844` 视口下，容器均为 `42x42` CSS px，图片内容区均为 `40x40` CSS px，`object-fit: cover`、横向溢出为 `false`、console error 为 `0`；请求主机仍只有 `127.0.0.1:18013`。本轮已更新 `m6-release-r1-dashboard-1440.png`、`m6-release-r1-dashboard-390.png` 和结构化验证 JSON。

本轮未修改插件、后端或数据库业务代码，因此没有重复执行插件/后端全量回归；当前分支既有 M6-B.3 自动化基线仍记录为插件 `325/325 PASS`、后端 `95 passed`，本轮前端完整验证为 `49/49 PASS`。真实 Chrome 失败路径和租约恢复验收仍是 `NOT_RUN`，不能由本轮本机 UI 验证替代。

## 发布边界

- FROZEN：首发客户界面不暴露店铺、通知、设置或账户能力。
- FROZEN：不重新引入演示登录作为启动前置。
- FROZEN：不因 UI 收口进入 Tauri、Windows 安装包、插件采集改造、后端 lease/recovery 改造或新客户功能。
- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN`。
- UNKNOWN：`M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN`。

下一步：用户完成一次真实 Chrome 失败路径与租约恢复验收；通过后再进入本地版 v0.1 的启动、插件安装、首次配置、升级和备份流程。
