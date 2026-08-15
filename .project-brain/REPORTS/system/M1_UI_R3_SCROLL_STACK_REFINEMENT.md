---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R3 Scroll Stack Refinement

## Scope

- 本轮只调整 `frontend/` 演示壳视觉、桌面导航、已浏览模块导航和对应测试。
- 参考 ReactBits Scroll Stack 的卡片层叠、top-center transform origin、大圆角、景深阴影和轻质感背景方向，但不复制业务代码、不新增依赖、不引入 Lenis 或新图表框架。
- 未访问或修改 `D:\work\012` 和 `D:\work\014`。

## Implemented

- 桌面菜单从“黑色窄栏入口 + 白色抽屉”改为常驻编辑式侧栏；当前导航无需点击“菜单”，也不使用遮罩、Esc 关闭或背景滚动锁定。
- `SectionTrail` 从顶部横向标签栏改为右侧 Scroll Stack 卡片层叠导航；卡片对应原始页面板块，展示“已浏览/未经过”状态，点击仍跳回原板块并更新 hash。
- 全局视觉从过暗纯黑面板改为明亮、圆润、丝绸光影质感的黑白灰界面；黑色保留为当前导航、关键按钮和状态强调色。
- 表格、筛选器、按钮、徽章、缩略图、趋势图、登录页、顶部栏、面板和浮层统一为浅色玻璃/丝绸表面。
- `TrendChart` 线条调整为白底可读的黑白灰层级，不改变图表数据或趋势逻辑。

## Boundary

- 本轮仍是 Mock-only 前端演示。
- 未修改后端、数据库、业务接口、Mock 业务数据、真实认证、插件对接、采集能力、快照接收、差异算法、通知或部署。
- `admin_ui=false` 继续保持。
- 拼多多继续排除。

## Verification

- `npm run lint` passed.
- `npm run test:run` passed: 2 test files, 43 tests.
- `npm run build` passed.
- Live UI verification used existing `http://127.0.0.1:18013/`; no unknown process was stopped.
- Browser verification confirmed `.editorial-sidebar` exists, the old “菜单” drawer button is absent, `.section-stack-trail` exists, `.section-stack-card` uses sticky positioning, 28px radius and top-center transform origin, and browser console errors were empty.

## Screenshot

- `docs/previews/m1-ui-r3-scroll-stack-refinement.png`

## R3.1R Follow-Up

- R3 refinement's right-side module navigation was superseded by R3.1R.
- R3.1R deletes the old `SectionTrail` pseudo stack and uses original business sections as ScrollStack items.
- R3.1R adds local ReactBits Silk Shader background, store trend chart corrections and timeline status semantics.

## Project Brain Note

第二大脑：已更新。原因：本轮记录常驻编辑式侧栏、Scroll Stack 已浏览模块导航和明亮丝绸质感黑白灰视觉修正。
