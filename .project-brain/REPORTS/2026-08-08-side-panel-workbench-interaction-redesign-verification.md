---
type: project-brain-report
project: "012"
milestone: "M3-B Side Panel workbench interaction redesign"
status: "implemented-automated-pass-manual-not-run"
date: "2026-08-08"
---

# Side Panel 图片工作台交互改版实现与自动验证

## KNOWN：任务边界

- 本轮只修改 Side Panel 图片工作台的展示和交互：顶部残留视觉元素、筛选抽屉、`MAIN`/`DETAIL` 展示画廊和统一动效。
- 本轮未修改 `extension/taobao-adapter.js`、`extension/tmall-adapter.js`、图片发现规则、`MAIN`/`DETAIL`/`OTHER` 分类规则、排序、去重、下载协议或 Manifest 权限。
- 本轮未访问真实淘宝/天猫或其他真实网站，未控制 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## KNOWN：真实界面反馈校准

- 用户重新加载扩展后的真实界面反馈表明，上一轮不能继续记录为视觉通过：
  - 筛选抽屉功能存在，但进入视觉上是瞬间出现，动画为 `FAIL`。
  - `MAIN` 默认第一张主导状态不够明显，切换时会突然变大，平滑度为 `FAIL`。
  - `DETAIL` 被做成纵向手风琴，不符合需求；详情图应与主图一样横向排列，每排约 6 至 7 张。
  - `MAIN`、`DETAIL`、`OTHER` 三个分组均需要折叠，`OTHER` 默认折叠。
- 本轮修复后的真实 Chrome 视觉确认仍为 `NOT_RUN`；本报告只记录代码机制和自动化验证结果。

## KNOWN：顶部残留元素来源

- 用户指出的顶部目标先记录为“无响应视觉残留”，不是已证实的开关或 checkbox。
- 真实代码来源位于 `extension/sidebar.js`：旧网页覆盖式工作台仍创建 `.resize-handle` 宽度调整按钮和 `.handle` 收起/展开按钮；原生 Side Panel 模式此前主要依赖 CSS 隐藏这些控件。
- 同一区域的顶部通知 `.notice` 也依赖 `hidden` 属性隐藏；本轮明确保留 `.notice[hidden], .notice-close[hidden] { display: none; }`，避免空通知胶囊残留。
- 第一提交已使原生 Side Panel 模式只挂载 `panel`，不再创建 `.resize-handle` 或 `.handle`，并限制相关事件监听只在非原生网页覆盖模式注册。

## KNOWN：筛选抽屉

- `图片结果` 工具栏新增唯一入口 `.filter-toggle`，文本为“筛选”或“筛选（N）”。
- 抽屉 DOM 为 `aside.filter-panel#project012-filter-drawer`，具有 `aria-label="筛选条件"`；按钮具有 `aria-controls` 和随状态更新的 `aria-expanded`。
- 状态模型新增 `state.filterDrawerOpen`，默认 `false`。
- 根因修正：上一轮使用 `grid-template-columns: minmax(0, 1fr) 0px -> minmax(0, 1fr) minmax(...)`，且抽屉主体只做透明度和短距离位移；Chrome Side Panel 中该 grid 轨道变化不稳定呈现连续插值，视觉上表现为抽屉凭空出现。
- 布局方式改为稳定 flex 推入：`.workspace` 使用 flex；`.filter-panel` 在关闭态保持 DOM 存在但 `width/max-width/flex-basis` 为 `0`，打开态过渡到 `--drawer-width`，结果区随 flex 布局同步收缩；`.filter-panel-inner` 同步执行 `translateX(100%) -> translateX(0)` 与透明度过渡，抽屉不覆盖图片。
- `setFilterDrawerOpen()` 只刷新抽屉呈现状态，不再调用完整 `render()` 重建图片分组，避免打开/关闭筛选时中断画廊视觉连续性。
- 关闭抽屉不会重置筛选值；`Esc` 或“关闭”按钮会关闭抽屉并把焦点返回“筛选”按钮。
- 只有“重置筛选”恢复默认筛选值；本轮将“包含低质量图片”纳入重置，恢复默认隐藏低质量候选。
- `包含低质量图片` 控件保留在抽屉内，继续切换 `state.showSuspicious`，不是标注模式或导出报告入口。

## KNOWN：横向画廊

- 根因修正：上一轮 `MAIN` 在 hover/focus 时直接改变 flex 尺寸，`DETAIL` 使用固定高度压缩预览再切到更大高度和 `height:auto/object-fit: contain`，部分属性没有形成稳定可插值过程；`DETAIL` 方向也与用户要求不符。
- 普通模式中 `MAIN` 与 `DETAIL` 均使用同一套横向画廊容器：`.horizontal-gallery` 包含多行 `.gallery-row`，每行按显示层切片，不改变候选原始顺序、分类结果、URL、选择状态或下载数据。
- 桌面宽度下每行最多 7 张；`getGalleryItemsPerRow()` 按 Side Panel 可用宽度响应式返回 7/6/5/4，避免十几张图片挤在同一行，也避免强行保持 7 张导致图片变成不可识别细条。
- 每个已展开且包含图片的 `MAIN`/`DETAIL` 分组中，整个分组第一张默认获得 `is-gallery-default is-gallery-active`。主导卡片使用 `flex-grow: 2.6` 和 `flex-basis: clamp(148px, 34%, 280px)`；少量图片场景使用 `flex-grow: 2.4` 和 `flex-basis: clamp(176px, 44%, 320px)`。
- hover/focus 其他卡片时，`activateGalleryCard()` 只在稳定卡片节点上切换 `is-gallery-active`；鼠标离开整个画廊或键盘焦点离开画廊后，`restoreDefaultGalleryCard()` 恢复第一张为默认主导图。
- `MAIN` 继续保留 `.main-accordion` class 兼容既有测试和样式语义；`DETAIL` 不再创建 `.detail-accordion`。
- `OTHER` 普通瀑布流、全部候选/标注模式和标注报告导出继续沿用既有业务规则。

## KNOWN：分组折叠

- `MAIN`、`DETAIL`、`OTHER` 三组均支持折叠；`getDefaultCollapsedGroups()` 定义 `MAIN` 与 `DETAIL` 默认展开，`OTHER` 默认折叠。
- 分组标题区域包含明确折叠按钮 `.group-collapse-toggle`，带分组名、数量、箭头、`aria-expanded`、`aria-controls` 和可访问标签；“选择本组”checkbox 独立存在并阻止冒泡，不会误触发折叠。
- 折叠/展开不使用 `display:none`、`hidden` 或删除 DOM。`toggleGroupCollapsed()` 更新状态后，`animateGroupBody()` 读取 `scrollHeight`，在像素高度与 `0px` 之间过渡；展开动画完成后由 `transitionend` 收尾为 `height: auto` 和 `overflow: visible`。
- 动画进行中连续点击时，下一次点击会基于当前内存状态反向设置目标高度；`transitionend` 以当前 `state.collapsedGroups` 为准收尾，避免卡在半开半关状态。

## KNOWN：动效语义边界

- CSS motion token 统一为 `--motion-fast`、`--motion-base`、`--motion-drawer`、`--motion-gallery`、`--motion-group`、`--motion-ease`、`--motion-pop` 和 `--drawer-width`。
- 筛选抽屉外壳过渡 `width`、`max-width`、`flex-basis`、`border-color`，时长 `480ms`；抽屉内部过渡 `opacity` 和 `transform`，时长 `400ms/440ms`；缓动为 `cubic-bezier(0.22, 1, 0.36, 1)`。
- 横向画廊主导状态过渡 `flex-grow`、`flex-basis`、`min-width`、`border-color`、`box-shadow`、`filter`、`transform`，主尺寸时长 `440ms`。
- 分组折叠过渡 `height` 和 `opacity`，时长 `380ms`；箭头同步过渡 `transform`。
- 普通按钮点击使用短暂 `button-pop` 回弹；适用入口包括重新扫描、筛选、重置筛选、模式切换、导出、选择和保存按钮。
- 错误晃动只用于 `statusType === "error"` 的顶部通知；普通成功和 warning 不触发晃动。
- 成功粒子只用于重要成功反馈：
  - 重新扫描成功并取得候选图片。
  - 保存图片完全成功且成功数量大于 0。
- 成功粒子是少量一次性 DOM 节点，动画结束或 fallback 时间到达后立即移除，不拦截鼠标，不无限循环。
- 未使用 `transition: all`；只为实际参与变化的属性设置过渡。
- `prefers-reduced-motion: reduce` 下不产生成功粒子，错误晃动关闭，画廊、抽屉和分组大幅动效降级；必要的最终状态变化仍保留。

## 自动化验证

- 本次视觉反馈校准起始基线：`7d602c486c1918b44e967127ee9678ce2f438e89`，修改前完整测试为 `90/90 PASS`。
- 本轮新增测试数量：1；同时调整既有 Side Panel 展示测试，使其覆盖新的抽屉、横向画廊和分组折叠契约。
- 相关测试：`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `36/36 PASS`。
- 当前完整测试：`node --test tests\*.js` -> `91/91 PASS`。
- 覆盖项包括：抽屉默认关闭和稳定 DOM、打开/关闭不重建抽屉、关闭不重置筛选、重置恢复默认、非默认筛选计数提示、`MAIN`/`DETAIL` 统一横向画廊、`DETAIL` 不再使用纵向手风琴、每行最多 7 张及响应式降级、默认第一张主导、hover/focus 只切换稳定节点 class、离开后恢复第一张、三组默认折叠状态、三组折叠 ARIA、基于高度的折叠/展开过程、连续点击收尾、成功粒子清理、错误晃动边界、reduced-motion 降级、顶部残留控件不再创建。

## Manifest 与安全边界

- Manifest 权限保持：`activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。
- 未新增远程脚本、CDN、动画库、网络请求、遥测、后端、数据库、云端上传、AI 或商品监控。

## 真实人工验收状态

- 新筛选抽屉、手风琴画廊、动效和顶部残留清理后的真实 Chrome 界面重新加载确认：`NOT_RUN`。
- M3-B.2D 淘宝富文本详情分类既有人工复验继续保持：`MANUAL PASS`，边界仍仅为此前两个 `DETAIL` 失败商品的修复回归通过。
- 淘宝全站永久通用性：`NOT CLAIMED`。
- 本报告不声明新布局、动效或所有真实商品页面均已人工通过。
