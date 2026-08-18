---
type: project-brain-integration-report
project: "012"
stage: "M6-UI-R1"
status: "automated-pass-real-ui-pass"
---

# M6-UI-R1 桌面平铺式工作台改造

## 结论

```text
M6_UI_R1_DESKTOP_FLAT_WORKSPACE = PASS
M6_UI_R1_SOLID_APP_BACKGROUND = PASS
M6_UI_R1_SILK_REMOVAL = PASS
M6_UI_R1_CONTINUOUS_CONTENT_LAYOUT = PASS
M6_UI_R1_DESKTOP_PRODUCT_ROWS = PASS
M6_UI_R1_PRODUCT_DETAIL_TABS = PASS
M6_UI_R1_SOURCE_URL_SINGLE_LINE = PASS
M6_UI_R1_SOURCE_URL_FULL_COPY_OPEN = PASS
M6_UI_R1_MAIN_IMAGE_ACCENT_ONLY = PASS
M6_UI_R1_MOBILE_CARD_FALLBACK = PASS
M6_UI_R1_HORIZONTAL_OVERFLOW = PASS
M6_UI_R1_REAL_UI_RETEST = PASS
NEXT = WAITING_FOR_USER_NEXT_STAGE_DECISION
```

## KNOWN：实现范围

- 本轮只修改 `system/frontend` 的页面结构、样式、前端测试、前端依赖清理和 `system/docs/previews/` UI 证据。
- `AppShell` 保留固定侧边栏和普通顶部操作行；页面使用稳定的 `#f3f6fb` 应用背景、白色实色面板、蓝紫主色和低对比度分隔线。
- 已删除生产 Silk Canvas 及 `Silk.tsx`、`SilkBackground.tsx`；Three/R3F 仅为 Silk 服务，因此同步移除对应生产依赖和 lockfile 条目。没有留下隐藏 Canvas 或后台动画。
- Dashboard 改为连续纵向工作区，保留真实概览、今日变化、系统状态、采集端状态和最新接收；未接入的店铺动态/店铺变化空模块已移除。
- `/products` 桌面端使用单列宽行，1440 视口真实本机数据显示 5 行；商品整行支持鼠标、Enter、Space，淘宝外链和监控按钮保持独立。
- `/products/:id` 使用商品摘要加“概览/参数/图片/快照/变化”五个标签页；长来源链接视觉上 `nowrap + overflow:hidden + text-overflow:ellipsis + min-width:0`，复制/打开仍使用完整 raw URL。
- `/stores`、`/changes`、`/tasks`、`/notifications`、`/settings`、`/account` 保留原有数据和操作入口并改为普通桌面工作区；未新增后端接口或网络请求。
- 主图提取色只用于商品行左侧细强调线和有限状态强调，不染整行或整页；移动端商品行按既有断点回退为纵向卡片。

## KNOWN：自动化验证

- `npm run lint`：PASS。
- `npm run test:run`：3 个测试文件、35 个测试 PASS；商品列表、详情标签、来源链接、无 Silk 和响应式断言均通过。
- `npm run build`：PASS。
- `npm audit --omit=dev`：PASS，生产依赖 0 vulnerabilities。
- `scripts/test-all.ps1`：插件 `308/308 PASS`，插件语法 PASS，Manifest 检查 PASS；后端 pytest `68 passed`，compileall PASS，Alembic upgrade head PASS；前端 lint/Vitest/build PASS；第二大脑图谱检查 PASS；git diff check PASS。
- 未新增数据库 migration；没有 `extension/`、`system/src/`、`system/alembic/`、`manifest.json` 或后端测试差异。

## KNOWN：真实本机浏览器验证

- 验证入口为现有本机前端 `http://127.0.0.1:18013`，使用真实登录表单和真实导航；未注入业务代码，未访问真实电商网站。
- 路由覆盖 `/login`、`/`、`/products`、`/products/{local-product-id}`、`/stores`、`/changes`、`/tasks`、`/notifications`、`/settings`、`/account`。
- 视口覆盖 `1920`、`1440`、`1024`、`390`；核心路由在桌面与移动宽度均满足 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`，侧边栏无横向溢出。
- 所有验证页面 Canvas 数量为 `0`，`document.body` 的 `backdrop-filter` 为 `none`，console error 数量为 `0`；详情页五个标签和来源链接单行省略均通过。
- 截图与结构化记录：`system/docs/previews/m6-ui-r1-verification.json` 以及同目录的 M6-UI-R1 PNG 文件。
- 真实商品的原始长 URL 未写入本报告、结构化记录或测试；截图只作为本机 UI 证据。

## INFERRED

- 连续工作区和桌面宽行减少了同一业务数据被多个大卡片切割的问题；移动端保留卡片回退以维持窄屏可操作性。
- 将未接入的店铺空模块移除，比继续保留大面积“等待合同”占位更符合本轮“空模块不展示”的要求；店铺页面本身和既有入口未删除。

## UNKNOWN

- `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN` 仍是前一轮独立的淘宝扩展 UI 复验状态，本轮没有把系统前端验证冒充为扩展复验。
- M6-A/R 真实淘宝商品 context 变化复验仍按既有第二大脑记录保持 UNKNOWN/NOT_RUN，不在本轮扩大范围。

## 边界

- 未访问或修改旧 `D:\work\012-system`；未修改 remote，未 push、PR 或 merge。
- 未修改插件、FastAPI 接口、Pydantic schema、数据库模型、Alembic、Manifest、Vite `/api` proxy、本机端口或运行数据。
- 未进入 M6-B、自动采集、云同步、Tauri、MySQL、多租户或其他平台扩展。
