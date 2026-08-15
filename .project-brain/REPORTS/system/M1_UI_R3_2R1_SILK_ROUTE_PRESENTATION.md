---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R3.2R1 Silk Route Presentation

## Scope

- 本轮只在 `D:\work\012-system` 内修复 Silk 登录前后展示模式、相关测试、截图、文档和第二大脑。
- 未访问或修改 `D:\work\012`、`D:\work\014`。
- 未修改 Mock 业务数据、后端业务逻辑、数据库、真实认证、插件对接、接口契约、remote、push 或 PR。

## Blur Root Cause

- R3.2 只有一套全局 Silk 参数：`speed=3`、`scale=1`、`color=#CBCBC7`、`noiseIntensity=0.5`、`rotation=0.2`，登录页和后台页没有视觉职责区分。
- `/login` 左侧品牌区使用 `backdrop-filter: blur(8px)`，会把本应作为主视觉的 Silk 纹理进一步虚化。
- `SilkBackground` 没有可独立控制的 Canvas 包裹层，因此无法只对后台背景应用柔化，而不影响前景 AppShell、图表、卡片和文字。

## Login Silk Mode

- 登录页和未登录状态使用 `mode="login"`。
- 参数为 `speed=1.5`、`scale=1.2`、`color=#C9C9C5`、`noiseIntensity=0.3`、`rotation=0.2`。
- `.silk-background[data-mode='login'] .silk-canvas-layer` 使用 `filter: none`、`transform: scale(1)`。
- 登录模式遮罩为 `rgba(255, 255, 255, 0.06)`。
- 登录品牌区和登录卡片均设置 `backdrop-filter: none`，品牌文字提高对比度，表单保持清晰可读。

## App Silk Mode

- 登录后后台路由使用 `mode="app"`。
- 参数为 `speed=0.5`、`scale=1.1`、`color=#D1D1CD`、`noiseIntensity=0.24`、`rotation=0.2`。
- 只在 `.silk-canvas-layer` 应用 `filter: blur(10px)`、`transform: scale(1.035)`，防止 blur 边缘露白。
- 后台模式遮罩为 `rgba(255, 255, 255, 0.24)`。
- AppShell、主内容区、ScrollStack、图表和业务卡片保持 `filter: none`。

## Canvas Reuse

- `RoutedSilkBackground` 位于 `DemoAuthProvider` 内、`Routes` 外，使用 `useLocation()` 和 `useDemoAuth()` 计算 `login` / `app` 模式。
- `SilkBackground` 不使用 route-specific key；路由和登录状态切换只更新 `data-mode`、配置和 shader 目标参数。
- Live UI 验证：登录页 Canvas 数量为 1，登录后 Canvas 数量仍为 1，登录前后 Canvas DOM 节点复用结果为 `true`。

## Mode Transition

- `Silk` uniforms 不再因 prop 变化重建；初始 uniforms 只创建一次。
- `uSpeed`、`uScale`、`uNoiseIntensity`、`uRotation` 和 `uColor` 在 `useFrame` 中向目标值平滑插值。
- `uTime` 使用 `SILK_TIME_FACTOR` 推进，reduced-motion 或页面 hidden 时不继续推进时间。
- CSS 层对 `filter`、`opacity` 和 `transform` 使用 520ms transition；reduced-motion 全局规则会关闭明显动画。

## Reduced Motion And Visibility

- `prefers-reduced-motion: reduce` 下 `data-paused=true`，Silk 纹理保留但截图像素差为 0。
- `visibilitychange` 继续同步页面 hidden 状态，hidden 时暂停时间推进，恢复 visible 后从当前状态继续。

## Pixel Diff And Layout Verification

- `loginMotionDiff.changedRatio = 0.889154`，登录页 2 秒内可见清晰缓慢变化。
- `appMotionDiff.changedRatio = 0.382323`，后台背景仍可见但明显弱于登录页。
- `reducedMotionDiff.changedRatio = 0`，reduced-motion 下稳定不动。
- 登录卡片、品牌标题、AppShell、Dashboard 卡片、图表和 ScrollStack 最大布局漂移均为 `0px`。
- Console errors 为空。

## Route And Trend Verification

- 1440px、1024px、390px 均验证 `/login`、`/`、`/stores`、`/products`、`/changes`、`/settings`、`/account`，每个路由只有一个 Silk 背景和一个 Canvas，页面横向溢出均为 0。
- 变化中心价格趋势近3天、近7天、近30天均正常显示。
- 商品详情价格、平台展示销量、销量增量和库存趋势均正常显示。

## Screenshot Evidence

- `docs/previews/m1-ui-r3-2r1-login-crisp-silk-a.png`
- `docs/previews/m1-ui-r3-2r1-login-crisp-silk-b.png`
- `docs/previews/m1-ui-r3-2r1-app-soft-silk-a.png`
- `docs/previews/m1-ui-r3-2r1-app-soft-silk-b.png`
- `docs/previews/m1-ui-r3-2r1-login-mobile.png`
- `docs/previews/m1-ui-r3-2r1-app-dashboard.png`
- `docs/previews/m1-ui-r3-2r1-silk-route-verification.json`

## Automated Verification

- `npm run lint` passed.
- `npm run test:run` passed: 2 files, 53 tests.
- `npm run build` passed with existing Vite large chunk warning only.
- `npm audit --omit=dev` passed with 0 vulnerabilities.
- `./.venv/Scripts/python.exe -m pytest -q` passed: 10 tests, existing Starlette/httpx deprecation warning.
- `./.venv/Scripts/python.exe -m compileall src tests` passed.
- `GET /api/v1/capabilities` returned HTTP 200 and `admin_ui=false`.

## Mock-Only And Security Boundary

- 前端源码静态扫描未新增 `fetch(`、Axios、XHR、WebSocket、EventSource、Cookie、LocalStorage、SessionStorage、Token、JWT、`dangerouslySetInnerHTML`、远程 CDN、远程字体、拼多多、正式 payload 或 Contract 类型。
- 扫描命中仅为既有 `demo.local` Mock 链接/占位和 SVG 命名空间，不是网络请求实现。
- Silk route presentation 仍是 Mock-only 前端展示逻辑，不代表真实认证、权限、后台管理能力、正式接口契约或商品图片处理服务。

## Project Brain Note

第二大脑：已更新。原因：本轮建立登录页清晰 Silk 与登录后柔化减速 Silk 的双模式视觉边界，并验证同一 Canvas 复用、前景清晰和动效稳定性。
