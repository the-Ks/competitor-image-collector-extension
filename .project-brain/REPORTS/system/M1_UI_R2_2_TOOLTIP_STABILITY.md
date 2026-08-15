---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1-UI-R2.2 Tooltip Stability

## Scope

- 本轮只修复趋势图数据点 tooltip 悬停抖动。
- 未修改 Mock 业务数据、统计逻辑、后端、数据库、真实接口、采集能力或其他页面布局问题。
- 未访问或修改 `D:\work\012` 和 `D:\work\014`。

## Root Cause

- 原 tooltip 作为 `.readable-chart` 内的普通块级内容条件渲染。
- 鼠标进入数据点后 tooltip 进入文档流，图表卡片高度变化并推动 SVG 和数据点位置。
- 数据点离开鼠标后 tooltip 消失，图表回落，鼠标又重新进入数据点，形成显示/隐藏循环。

## Fix

- `MetricTrendChart` 新增稳定 `.chart-plot` 容器，把 SVG 和 tooltip 放在同一图表绘图区内。
- `.chart-tooltip` 常驻 DOM，使用 `position: absolute`、`visibility/opacity` 切换和 `pointer-events: none`，不再影响布局或抢占鼠标。
- 数据点保留可见圆点，并新增透明 `.chart-hit-area` 扩大命中范围；真实浏览器中命中层使用 `pointer-events: all` 接收 hover/focus。
- tooltip 通过 `data-x-edge` 和 `data-y-edge` 在靠近边缘时自动切换位置，避免被图表容器裁掉。
- 键盘 focus 与 mouse hover 使用同一 tooltip 状态。

## Verification

- `npm run lint`：通过。
- `npm run test:run`：通过，2 个测试文件，35 项测试；未减少原有 30 项覆盖。
- `npm run build`：通过。
- Live UI：使用临时端口 `18014` 和 Chrome CDP 验证，`18013` 既有 PID `27088` 未处理。
- Live hover：验证 `/changes` 价格趋势 3/7/30 天，以及商品详情价格、平台展示销量、销量增量、库存各 3/7/30 天。
- 连续采样结果：每个场景 9 次采样，卡片、图表、SVG 和目标数据点漂移均为 0px；tooltip 持续可见，`pointer-events` 为 `none`，浏览器 console errors 为空。
- 验证截图：`docs/previews/m1-ui-r2-2-stable-tooltip.png`。
- 验证结束后仅停止本轮 Vite PID `33920` 和 Chrome PID `17004` 及其子进程；`18014` 和 `9223` 无监听，仅剩短暂 `TIME_WAIT`。

## Remaining Boundaries

- 当前仍只使用本地 Mock UI。
- 真实接口、正式快照契约、差异算法、管理页面真实能力、通知、AI 分析、服务器部署均未实现。
