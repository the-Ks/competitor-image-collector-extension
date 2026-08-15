---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R3.2 Silk Stack Accent Corrections

## Scope

- 本轮只在 `D:\work\012-system` 内修改前端演示壳、Mock 展示类型、测试、截图、文档和第二大脑。
- 未访问或修改 `D:\work\012`、`D:\work\014`。
- 未实现真实登录、Token/JWT、Cookie、LocalStorage/SessionStorage、后端业务 API、数据库迁移、插件接入、真实电商访问、拼多多支持、remote、push 或 PR。

## Silk Visibility Root Cause

- R3.1R 的 Silk 参数偏保守，shader 时间推进较慢，登录页左侧品牌区和全局白色遮罩透明度过高，导致肉眼看到的效果接近普通浅灰渐变。
- 业务页需要保留可读浅色表面，但登录页和卡片间隙需要让同一个全局 Silk 背景实际透出。

## Silk Implementation

- `Silk` 默认参数调整为 `speed=3`、`scale=1`、`color=#CBCBC7`、`noiseIntensity=0.5`、`rotation=0.2`。
- `uTime` 推进从 `0.1 * delta` 调整为 `0.68 * delta`，让 1-2 秒内可观察到柔和位移。
- `.silk-background` 改为 `position: fixed; inset: 0; pointer-events: none;`，覆盖登录页和登录后 AppShell。
- 全局白色覆盖层降低到 `rgba(255,255,255,0.1)`；登录页品牌区改为轻度半透明表面，登录表单保留高可读白色表面。
- 继续保留 DPR 上限、WebGL fallback、reduced-motion 暂停和页面隐藏暂停。

## Silk Motion Verification

- Live UI 正常动画两帧间隔约 2 秒，像素差异 ratio 为 `0.7689979166666666`。
- 登录卡片位置漂移为 `0px`。
- Reduced Motion 模式下两帧差异 ratio 为 `0`，`.silk-background` 的 `data-paused` 为 `true`。
- 路由切换后复用同一个 Silk Canvas，没有重复创建或闪白。

## Product Dominant Color Implementation

- `UiDemoProductVisual` 增加 Mock-only `mainImageKey` 与 `dominantColor`。
- `demoProducts` 为 5 个 Mock 商品配置不同主色。
- 商品列表、Dashboard 最新变化、店铺事件、变化中心记录、变化中心展开趋势和商品详情顶部使用局部商品主色视觉变量。
- 主色仅用于浅色晕染、细边线、缩略图底色和局部 hover 轻阴影，不改变按钮、状态标签或业务结论含义。

## Color Normalization And Fallback

- `productAccent.ts` 提供 hex 解析、RGB/HSL 转换、saturation/lightness 归一化、中性 fallback `#A8A8A3`。
- 安全 Canvas 提取只处理本地/同源图像输入，缩小到 32x32，跳过透明、接近纯白和接近纯黑像素。
- Canvas 失败、跨域异常或无有效像素时返回中性 fallback。
- 使用内存 `Map` 缓存，测试确认不会重复计算；不访问 LocalStorage、SessionStorage 或网络。

## Scroll Stack Root Cause

- 店铺详情在 ScrollStack 前有独立大号“演示数据”横幅，导致首张业务卡片起点被额外内容推低。
- 06、07、08 模块需要确认真实 DOM 结构是否与 01-05 完全同级；末尾滚动距离不足会让后几张卡片无法进入目标层叠位置。
- 1024px 桌面宽度下，grid 子项默认 `min-width:auto`，`/stores` 页面部分面板按内容最小宽度撑开文档，产生页面横向溢出。

## Stack Start Correction

- 删除独立 `DemoDataBanner` 大横幅；Mock 提示进入 `01 店铺概览` 内部紧凑说明行，页头右侧保留小型演示数据 badge。
- ScrollStack 起点由 sticky `.topbar` 底部加 `--stack-start-gap` 计算，不使用 `20vh`、`30vh` 或页面魔法数字。
- Live UI 验证中 topbar bottom 为 `106px`，首张卡片 top 为 `128px`，间距 `22px`。

## Sections 06-08 Correction

- 店铺详情 01-08 均为同一 `ScrollStack` 容器下的直接同级项：`store-detail-overview`、`store-detail-scan`、`store-detail-metrics`、`store-detail-trends`、`store-detail-summary`、`store-detail-timeline`、`store-detail-directory`、`store-detail-pending`。
- 06 变化时间线、07 店铺商品目录、08 需复核或观察变化不再嵌套到 05 或其他模块内部。
- 所有 stack item 统一 wrapper、sticky top、z-index、圆角、标题层、padding 和点击回跳逻辑。

## Dynamic Tail Runway

- `ScrollStack` 使用 `ResizeObserver` 与 window resize 计算透明 `.scroll-stack-runway` 高度。
- runway 根据 viewport、最后卡片目标 top、最后卡片可见高度和安全边距计算，不显示边框、背景、标题或占位文字。
- Live UI 验证中 06-08 到底部时均进入同一层叠结构，08 可见且没有跳动。

## Stack Click And Reverse Scroll

- 每个露出的 ScrollStack 标题层都是 button，可 Tab 聚焦。
- 点击标题调用 `scrollIntoView`，并用 `history.replaceState` 更新 hash，不新增历史记录。
- Reduced Motion 下使用 `behavior: auto`，正常模式使用 smooth。
- Live UI 点击 `06 变化时间线` 后 hash 为 `#store-detail-timeline`。

## Tooltip Regression

- R2.2 的 chart tooltip 浮层方案保持不变：`.chart-tooltip` 绝对定位，`pointer-events: none`，不进入正常文档流。
- Live UI 对变化中心价格趋势与商品详情指标趋势各采样 9 次，tooltip 持续显示，卡片、plot、SVG 和目标点最大漂移均为 `0px`。

## Mock-Only And Security Boundary

- 前端源码静态扫描未发现 `fetch(`、Axios、XHR、WebSocket、EventSource、Cookie、LocalStorage、SessionStorage、Token、JWT、`dangerouslySetInnerHTML`、远程 CDN、远程字体、拼多多、正式 payload 或 Contract 类型。
- 商品主色字段保留在 `UiDemo*` 前端展示类型内，不是插件 payload、后端响应模型、数据库字段或正式接口契约。
- `GET /api/v1/capabilities` 返回 HTTP 200 且 `admin_ui=false`。

## Verification

- `npm run lint` passed.
- `npm run test:run` passed: 2 files, 51 tests. 基线 47 项未减少。
- `npm run build` passed with existing Vite large chunk warning only.
- `npm audit --omit=dev` passed with 0 vulnerabilities.
- `./.venv/Scripts/python.exe -m pytest -q` passed: 10 tests, existing Starlette/httpx deprecation warning.
- `./.venv/Scripts/python.exe -m compileall src tests` passed.
- `git diff --check` passed.
- `git diff --cached --check` passed after staging.

## Live UI Evidence

- `127.0.0.1:18013` was occupied by PID `8260`; `127.0.0.1:18014` was occupied by PID `31796`; neither process was stopped or modified.
- Temporary validation used `127.0.0.1:18015`, owned by this run's node process PID `24072`.
- Verified routes: `/login`, `/`, `/stores`, `/stores/demo-store-001`, `/products`, `/products/demo-001`, `/changes`, `/tasks`, `/notifications`, `/settings`, `/account`.
- Viewports verified: 1440px, 1024px, 390px.
- Each route had one `.silk-background`, no pseudo “已浏览模块/当前页面” text, no horizontal overflow, and console errors were empty.
- Product accents showed 5 distinct Mock product accents; status labels and store rows did not receive product accent semantics.

## Screenshots

- `docs/previews/m1-ui-r3-2-login-silk-frame-a.png`
- `docs/previews/m1-ui-r3-2-login-silk-frame-b.png`
- `docs/previews/m1-ui-r3-2-app-silk-surface.png`
- `docs/previews/m1-ui-r3-2-product-dominant-accents.png`
- `docs/previews/m1-ui-r3-2-change-product-accents.png`
- `docs/previews/m1-ui-r3-2-store-stack-start.png`
- `docs/previews/m1-ui-r3-2-store-stack-all-sections.png`
- `docs/previews/m1-ui-r3-2-mobile.png`
- `docs/previews/m1-ui-r3-2-live-verification.json`

## Project Brain Note

第二大脑：已更新。原因：本轮修复 Silk 可见性、商品主色视觉识别以及店铺详情 01-08 模块的完整 Scroll Stack 几何结构。