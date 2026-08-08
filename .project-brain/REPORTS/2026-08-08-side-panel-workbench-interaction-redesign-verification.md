---
type: project-brain-report
project: "012"
milestone: "M3-B Side Panel workbench image-first gallery layouts"
status: "implemented-automated-pass-manual-not-run"
date: "2026-08-08"
---

# Side Panel 图片工作台布局与筛选抽屉动画校准验证

## KNOWN：任务边界

- 本轮只修改 Side Panel 图片工作台展示层、直接相关测试和第二大脑记录。
- 本轮未修改 `extension/taobao-adapter.js`、`extension/tmall-adapter.js`、其他平台适配器、图片发现规则、`MAIN`/`DETAIL`/`OTHER` 分类规则、排序、去重、图片 URL、选择状态、下载协议、文件命名、Manifest、Service Worker、scan bridge 或 content bridge。
- 本轮未访问真实淘宝、天猫或其他真实网站；未控制真实 Chrome；未执行真实下载；未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## KNOWN：真实界面反馈与失败根因

- 起始实现提交：`e4fda31c7ca35344c8bd7da7d4396e66ec9783f0`。
- 用户基于该版本完成真实 Chrome 视觉复验，结论为 `MANUAL FAIL`。
- `MAIN` 右侧留空的真实代码原因：此前使用固定像素宽度模型，普通卡片为约 `56px`，展开卡片为约 `124px`，少量图片场景为约 `92px -> 176px`。图片数量不足时，这些固定宽度无法消费整行可用空间，导致右侧大面积空白。
- `MAIN` 失去手风琴效果的真实代码原因：展开主要由内部 `img` 的 `scale()` 表达，面板本身没有用弹性空间分配承担主要插值；视觉上像图片浮动放大，而不是整块图片面板参与手风琴宽度分配。
- `DETAIL` 长图变成细条的真实代码原因：此前 `DETAIL` 也走横向画廊，长图被放进固定高度预览框并使用 `object-fit: contain`，整张长图被压缩到短横向区域内。
- 卡片感残留的真实代码原因：普通图片单元仍有可见背景、边框、阴影和图片外留白，视觉单位不是图片本身。
- 筛选抽屉瞬间出现的真实代码原因：此前抽屉布局存在多尺寸属性竞争或终态过早生效风险。只延长 duration 不能保证真实布局参与插值；需要稳定 DOM 节点和单一布局插值属性。

## KNOWN：最终展示机制

- `MAIN`：无框手风琴画廊。
- `DETAIL`：无框紧凑瀑布流。
- `OTHER`：无框紧凑瀑布流。
- 筛选抽屉：约 750ms 从右侧推入，同时逐渐压缩图片结果区。

### MAIN 无框手风琴

- `.gallery-row` 使用 `display: flex`、`width: 100%`、`overflow: hidden`，每行始终铺满可用宽度，图片不浮到相邻面板上方。
- `.horizontal-gallery .card` 使用 `flex-grow: var(--gallery-flex-grow)`、`flex-basis: 0`、`min-width: 0` 参与空间分配。
- 普通端点：`--gallery-flex-grow: 1`。
- 展开端点：`--gallery-flex-grow: 4`；少量图片场景为 `3.4`；单张场景保持 `1`。
- 主要动画属性只使用 `flex-grow` 与 `filter`，时长为 `--motion-gallery: 620ms`，缓动为 `cubic-bezier(0.22, 1, 0.36, 1)`；未使用 `transition: all`。
- 内部图片使用 `width: 100%`、`height: 100%`、`object-fit: cover`，不再使用内部 `scale()` 制造展开效果。
- 每行第一张默认展开；hover/focus 只切换当前行；离开当前行后只恢复该行第一张。
- 切换只更新稳定节点 class，不调用完整 `render()`、不写 `innerHTML`、不重建图片节点。
- 无框处理：全局 `.card` 改为透明背景、无边框、无阴影、无额外 padding；选中态保留绿色 outline 和勾选标记。

### DETAIL / OTHER 无框瀑布流

- `DETAIL` 和 `OTHER` 使用 `.masonry-grid`，不再使用横向手风琴或每行主导图状态。
- `.masonry-grid` 使用 `column-width: 132px`、`column-gap: 6px`、`overflow: visible`。
- 瀑布流图片使用 `width: 100%`、`height: auto`，保持自然比例；不再用固定高度 `object-fit: contain` 压缩长图。
- hover/focus 时只对当前透明图片单元应用 `transform: scale(1.32)`，不改变真实布局尺寸，不推动或挤压其他图片。
- 同一网格切换 hover/focus 时清理旧 `is-masonry-hover`，避免多个浮层状态残留。
- 边缘图片放大方向：真实布局矩形可用时用 `getBoundingClientRect()` 判断图片中心在网格左/中/右；无布局矩形时回退到稳定索引与列数近似，分别设置 `is-masonry-left`、`is-masonry-middle`、`is-masonry-right`。

### 分组折叠与 overflow

- 折叠或展开动画过程中，`.group-body` 仍使用高度与 `overflow: hidden` 控制动画。
- `transitionend` 完成后，展开态恢复 `height: auto` 与 `overflow: visible`，允许 `DETAIL`/`OTHER` 悬浮图片适度视觉溢出。
- 完全折叠时继续保持隐藏与不可交互，不删除 DOM。

### 筛选抽屉

- 抽屉外壳 `.filter-panel` 始终稳定存在于 DOM。
- 关闭端点：`width: 0px`。
- 打开端点：`width: var(--drawer-width)`。
- 布局插值属性只使用 `width`；不使用 `auto` 端点，不同时动画 `width/max-width/flex-basis`。
- 正常模式 duration 为 `--motion-drawer: 750ms`；reduced-motion 下安全降级。
- 内部 `.filter-panel-inner` 固定目标宽度，使用 `transform: translateX(100%) -> translateX(0)` 和 `opacity: 0 -> 1` 协同过渡；transform 时长同为 750ms，opacity 为 700ms。
- 筛选按钮只调用 `setFilterDrawerOpen()` 更新稳定节点状态，不触发完整图片区 `render()`。
- 因为 `.workspace` 是 flex 布局、`.results` 为 `flex: 1 1 auto`，抽屉宽度增加时左侧图片区域会同步压缩。

## KNOWN：节点稳定与回归边界

- 自动化已验证：MAIN 切换、DETAIL/OTHER hover/focus、筛选抽屉快速开关均保持原图片节点和抽屉节点引用稳定。
- 自动化已验证：分类、排序、去重、下载选择、普通筛选值、人工分类和下载协议未因展示层交互而改变。
- 自动化已验证：选中态绿色描边不会被键盘焦点描边覆盖。
- Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。

## KNOWN：自动化验证

- 修改前完整测试：`node --test tests\*.js` -> `91/91 PASS`。
- 本轮新增测试用例数量：`1`。
- 重点测试：`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `37/37 PASS`。
- 完整测试：`node --test tests\*.js` -> `92/92 PASS`。
- 所有 extension/test JavaScript 语法检查：`PASS`。
- 代码机制：`AUTOMATED PASS`。

## UNKNOWN / NOT_RUN：真实人工验收状态

- 真实 Chrome 再次视觉复验：`NOT_RUN`。
- 用户仍需重新加载扩展后确认：筛选抽屉是否连续推入并同步压缩图片区；`MAIN` 是否为无框手风琴且无右侧留空；`DETAIL`/`OTHER` 是否为无框瀑布流且长图不再被压成细条；hover/focus 放大是否不推动相邻图片；分组折叠和保存按钮是否正常。
- 本报告不记录 `MANUAL PASS`，也不扩大既有淘宝/天猫分类人工验收结论。
