---
type: project-brain-report
project: "012"
milestone: "M3-B Side Panel workbench visible motion interpolation"
status: "motion-token-scope-manual-pass"
date: "2026-08-08"
---

# Side Panel 图片工作台布局与动画校准验证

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
- 后续实现提交 `3df9074fa2b282df56f04ddce9de5602b50cbacc` 经用户真实 Chrome 复验确认：最终静态布局正确；动画过程为 `MANUAL FAIL`；本轮总体视觉复验为 `MANUAL FAIL`。
- `3df9074` 的失败表现为：`MAIN` 最终能切换大小但缺少可见连续宽度变化；`DETAIL`/`OTHER` 最终能放大但缺少可见连续浮层缩放；筛选抽屉最终能打开但缺少约 750ms 右侧推入过程；三类交互主要呈现起点和终点，观感卡顿、跳帧。
- 本轮在本地隔离 Chrome `151.0.7922.76`、临时 profile 和本地测试页面中诊断：`prefers-reduced-motion: no-preference` 下 `matchMedia("(prefers-reduced-motion: reduce)").matches === false`；三类动画均真实创建，`getAnimations()` 返回 running transition，duration 未被压缩为 0。
- 共同根因不是“没有 transition”或 reduced-motion 误触发，而是公共缓动 `cubic-bezier(0.22, 1, 0.36, 1)` 过度前冲，加上 `DETAIL`/`OTHER` transform 仅 `380ms`，导致有效视觉变化集中在动画早段，肉眼接近“瞬间跳到终点”。本轮同时移除 Chrome-only Side Panel 中 `pointerenter/pointerleave` 与 `mouseenter/mouseleave` 的重复 hover 监听，避免同一交互二次启动状态切换。
- 修改前本地采样示例：`MAIN` 在约 25% 时间点已从 `431.5px` 缩到 `188.5px`、新卡从 `134.8px` 增到 `377.8px`；`DETAIL`/`OTHER` 在 `95ms` 已到 `scale(1.234)`，目标为 `1.32`；抽屉在 `187ms` 已从 `1px` 到约 `196.5px`，目标约 `260px`。

## KNOWN：动画 CSS 自定义变量作用域修复（2026-08-08）

- 用户在真实 Chrome Side Panel DevTools 中确认调试对象为 `chrome-extension://.../side-panel...`，不是商品网页。
- 用户真实环境证据：`matchMedia("(prefers-reduced-motion: reduce)").matches` 为 `false`；MAIN 外层 `ARTICLE.card.gallery-card` 的 `transition-property` 为 `flex-grow, filter`，但 `transition-duration` 为 `0s`，`transition-timing-function` 回退为浏览器默认 `ease`。
- 用户真实环境证据：`root`、`body` 和 MAIN card 上的 `--motion-fast`、`--motion-gallery`、`--motion-ease`、`--motion-drawer` 全部为空字符串。
- 决定性根因：`extension/sidebar.js` 使用 `documentRef.createElement("style")` 向普通 Side Panel document 注入样式，但动画 token 只定义在 `:host`；当前普通 Side Panel document 没有 Shadow DOM host，`:host` 不匹配任何元素，导致 `var(--motion-*)` 无法解析，transition duration/easing 声明无效并回退为 `0s/ease`。
- 本轮修复方式：新增单一 `SIDEBAR_CUSTOM_PROPERTIES` 常量，把同一组 token 同步注入到 `:root` 和原 `:host`；保留 `:host { all: initial; color-scheme: dark; ... }` 中的非动画声明，不把 `all: initial` 施加到普通 document 根节点。
- `:root` 修复后的普通 document computed value：`--motion-fast: 160ms`、`--motion-base: 220ms`、`--motion-drawer: 1000ms`、`--motion-gallery: 900ms`、`--motion-zoom: 820ms`、`--motion-layout: 900ms`、`--motion-group: 520ms`、`--motion-ease: cubic-bezier(0.25, 0.1, 0.25, 1)`；`body` 和 card 均继承到 `--motion-gallery: 900ms`。
- 修复后的普通 document computed transition：MAIN 为 `flex-grow, filter / 0.9s, 0.16s / cubic-bezier(0.25, 0.1, 0.25, 1)`；DETAIL/OTHER 为 `transform, filter / 0.82s, 0.16s / cubic-bezier(0.25, 0.1, 0.25, 1)`；筛选抽屉外壳为 `width, border-color / 1s, 1s`；抽屉内容为 `opacity, transform / 0.9s, 1s`。
- 普通 document `getAnimations()` 取证：MAIN 捕获 `flex-grow` running transition，duration `900ms`；DETAIL/OTHER 捕获 `transform` running transition，duration `820ms`；筛选抽屉捕获 `width` running transition，duration `1000ms`；抽屉内容捕获 `opacity` `900ms` 和 `transform` `1000ms` running transition。
- 普通 document 中间值取证：MAIN 旧卡宽度 `482.3 -> 327.3 -> 187.2 -> 120.6`，新卡宽度 `120.6 -> 275.5 -> 415.6 -> 482.3`；DETAIL/OTHER scale `1 -> 1.13 -> 1.258 -> 1.32`；抽屉宽度 `1 -> 117 -> 226.9 -> 280`，图片区宽度 `899 -> 783 -> 673.1 -> 620`，抽屉内容 `translateX 279.5 -> 163 -> 53.1 -> 0`，opacity `0.002 -> 0.478 -> 0.86 -> 1`。
- reduced-motion 覆盖验证：当前源码没有再通过 reduced-motion 改写布局 token；reduce 模式下 `:root` token 仍真实可解析，用户触发布局动画保留完整时长，装饰性粒子/抖动/通知动画仍禁用。
- 本轮未修改动画时长、缓动曲线、动画属性、最终布局尺寸、hover/focus/pointer 逻辑、分类、排序、去重、选择、筛选、下载、Manifest、Service Worker、scan bridge、content bridge 或平台适配器。
- 本轮明确修正上一轮归因：隔离测试中的动画与缓动采样不能证明真实 Side Panel 取得了动画变量；真实 Side Panel computed style 证明主要根因不是缓动前冲，而是变量未生效导致 duration 回退为 `0s`。
- 当前记录为 `动画CSS作用域修复：AUTOMATED PASS`、`普通document变量继承：AUTOMATED PASS`、`动画中间值：AUTOMATED PASS`；动画重点测试 `16/16 PASS`，完整回归 `108/108 PASS`。用户已重新加载扩展并重新打开真实 Chrome Side Panel，确认动画已有连续变化过程、不再瞬间完成；真实视觉复验记录为 `MANUAL PASS`。
## KNOWN：最终展示机制

- `MAIN`：无框手风琴画廊。
- `DETAIL`：无框紧凑瀑布流。
- `OTHER`：无框紧凑瀑布流。
- 筛选抽屉：约 1000ms 从右侧推入，同时逐渐压缩图片结果区。

### MAIN 无框手风琴

- `.gallery-row` 使用 `display: flex`、`width: 100%`、`overflow: hidden`，每行始终铺满可用宽度，图片不浮到相邻面板上方。
- `.horizontal-gallery .card` 使用 `flex-grow: var(--gallery-flex-grow)`、`flex-basis: 0`、`min-width: 0` 参与空间分配。
- 普通端点：`--gallery-flex-grow: 1`。
- 展开端点：`--gallery-flex-grow: 4`；少量图片场景为 `3.4`；单张场景保持 `1`。
- 主要动画属性只使用 `flex-grow` 与 `filter`，时长为 `--motion-gallery: 900ms`，缓动为 `cubic-bezier(0.25, 0.1, 0.25, 1)`；未使用 `transition: all`。
- 内部图片使用 `width: 100%`、`height: 100%`、`object-fit: cover`，不再使用内部 `scale()` 制造展开效果。
- 每行第一张默认展开；hover/focus 只切换当前行；离开当前行后只恢复该行第一张。
- 切换只更新稳定节点 class，不调用完整 `render()`、不写 `innerHTML`、不重建图片节点。
- 无框处理：全局 `.card` 改为透明背景、无边框、无阴影、无额外 padding；选中态保留绿色 outline 和勾选标记。

### DETAIL / OTHER 无框瀑布流

- `DETAIL` 和 `OTHER` 使用 `.masonry-grid`，不再使用横向手风琴或每行主导图状态。
- `.masonry-grid` 使用 `column-width: 132px`、`column-gap: 6px`、`overflow: visible`。
- 瀑布流图片使用 `width: 100%`、`height: auto`，保持自然比例；不再用固定高度 `object-fit: contain` 压缩长图。
- hover/focus 时只对当前透明图片单元应用 `transform: scale(1.32)`，不改变真实布局尺寸，不推动或挤压其他图片。
- transform 插值时长为 `--motion-zoom: 820ms`，缓动为 `cubic-bezier(0.25, 0.1, 0.25, 1)`。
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
- 正常模式 duration 为 `--motion-drawer: 1000ms`，缓动为 `cubic-bezier(0.25, 0.1, 0.25, 1)`；reduced-motion 下不再压缩用户触发的布局动画。
- 内部 `.filter-panel-inner` 固定目标宽度，使用 `transform: translateX(100%) -> translateX(0)` 和 `opacity: 0 -> 1` 协同过渡；transform 时长同为 1000ms，opacity 为 900ms。
- 筛选按钮只调用 `setFilterDrawerOpen()` 更新稳定节点状态，不触发完整图片区 `render()`。
- 因为 `.workspace` 是 flex 布局、`.results` 为 `flex: 1 1 auto`，抽屉宽度增加时左侧图片区域会同步压缩。

## KNOWN：节点稳定与回归边界

- 自动化已验证：MAIN 切换、DETAIL/OTHER hover/focus、筛选抽屉快速开关均保持原图片节点和抽屉节点引用稳定。
- 自动化已验证：分类、排序、去重、下载选择、普通筛选值、人工分类和下载协议未因展示层交互而改变。
- 自动化已验证：选中态绿色描边不会被键盘焦点描边覆盖。
- 自动化已验证：当前 Chrome-only hover 事件链只保留 `pointerenter`/`pointerleave` 与键盘 `focusin`/`focusout`，不再重复注册 `mouseenter`/`mouseleave` 备用链。
- Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。

## KNOWN：自动化验证

- 本轮动画插值修复修改前完整测试：`node --test tests\*.js` -> `92/92 PASS`。
- 本轮新增隔离 Chrome 动画采样测试：`tests/m3-b-side-panel-animation-interpolation.test.js`，当前 `node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `10/10 PASS`。
- 新增测试覆盖：no-preference 下 computed duration 非 0、reduced-motion 下保留完整用户触发布局动画、`MAIN` flex-grow 动画创建与 0/25/50/75/100 中间宽度单调变化、`DETAIL`/`OTHER` transform scale 正反向插值、瀑布流相邻布局不变、筛选抽屉 width/translateX/opacity/图片区宽度正反向插值、快速反向从当前进度继续、rAF 帧间隔无长任务证据、关键节点保持同一对象、无重复 mouse hover 监听。
- 本轮最终完整测试：`node --test tests\*.js` -> `102/102 PASS`。
- 本轮最终代码机制：`动画机制自动化验证：AUTOMATED PASS`。
- 本轮真实 Chrome 再次视觉复验：后续已由用户重新加载扩展并重新打开 Side Panel 确认为 `MANUAL PASS`。
- 此前布局校准修改前完整测试：`node --test tests\*.js` -> `91/91 PASS`。
- 此前布局校准新增测试用例数量：`1`。
- 此前布局校准重点测试：`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `37/37 PASS`。
- 此前布局校准完整测试：`node --test tests\*.js` -> `92/92 PASS`。
- 所有 extension/test JavaScript 语法检查：`PASS`。
- 此前布局校准代码机制：`AUTOMATED PASS`。

## KNOWN：画廊重排 FLIP 跟进修复（2026-08-08）

- 用户提供的真实录屏显示：hover/手风琴已有部分中间帧，但筛选或分类切换导致图片集合重排时，图片区仍接近硬切到最终位置。
- 本轮只读诊断确认：`extension/sidebar.js` 的 `render()` 在状态变化时通过 `ui.groups.replaceChildren()` 重建分组 DOM；旧位置到新位置之间没有布局插值，因此浏览器只能直接显示最终重排结果。
- 本轮实现选择：保留既有渲染与分类结果，增加稳定 `data-layout-key`、渲染前布局快照和渲染后的 FLIP 过渡。已存在卡片从旧坐标 translate 到新坐标，新进入卡片使用轻微下移与透明度淡入，动画结束后清理临时 class 与 CSS 变量。
- 稳定布局键仅用于 Shadow DOM 内部重排动画，不展示给用户；未修改图片发现、分类、去重、排序、下载选择、扫描桥、activeTab 授权链路或 Manifest 权限。
- 本轮新增自动化覆盖：真实节点重排时保持同一 DOM 引用、移动卡片产生 transform 过渡、位移逐帧接近 0、新进入卡片 opacity 从低值过渡到可见，以及实际渲染卡片带有稳定布局键。
- 本轮最终完整测试：`node --test tests\*.js` -> `102/102 PASS`。
- 本轮重点测试：`node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `10/10 PASS`；`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `37/37 PASS`。
- 本轮真实 Chrome 重新加载后的视觉复验：后续已由用户确认更新为 `MANUAL PASS`。

## KNOWN：动画时长延长跟进（2026-08-08）

- 用户在 FLIP 重排修复后要求“时间再长一点试试”；本轮只调整展示层 duration，不修改动画触发条件、最终布局、图片分类、筛选语义、下载协议、扫描桥或 Manifest。
- 实际时长：`MAIN` 手风琴从 `700ms` 延长至 `900ms`；`DETAIL`/`OTHER` hover 放大从 `600ms` 延长至 `820ms`；筛选抽屉从 `750ms` 延长至 `1000ms`；抽屉内部 opacity 从 `700ms` 延长至 `900ms`；画廊重排 FLIP 从 `620ms` 延长至 `900ms`；分组折叠从 `380ms` 延长至 `520ms`。
- 本轮保留公共缓动 `cubic-bezier(0.25, 0.1, 0.25, 1)`，按钮和通知等微交互时长不变，避免把整个工作台响应感一起拖慢。
- 焦点验证：`node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `10/10 PASS`；`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `37/37 PASS`。完整回归：`node --test tests\*.js` -> `102/102 PASS`。
- 真实 Chrome 重新加载后的视觉复验：后续已由用户确认更新为 `MANUAL PASS`。

## KNOWN：用户触发布局动效保留（2026-08-08）

- 用户提供真实 Side Panel 录屏 `20260808-0728-08.5483223.mp4`；本轮只读分析录屏，未访问真实电商网站、未控制真实 Chrome、未读取 Cookie/Token/浏览器 Profile。
- OpenCV 取证显示录屏为 30fps、约 449 帧；筛选抽屉、`MAIN` 手风琴和 `DETAIL`/`OTHER` hover/重排均有中间帧，但视觉变化低对比、低幅度且集中，用户感知为“一帧秒变”的反馈成立。
- 最终实现策略：不再在 `prefers-reduced-motion: reduce` 下缩短用户主动触发的布局动画。完整布局时长保持为 `MAIN` 900ms、`DETAIL`/`OTHER` 820ms、筛选抽屉 1000ms、抽屉 opacity 900ms、画廊重排 FLIP 900ms、分组折叠 520ms。
- reduced-motion 仍只用于停用装饰动画：成功粒子、错误抖动和通知入场动画；不再降低 hover 放大幅度，也不再把布局动画压缩成短过渡。
- 自动化已新增/调整断言：reduce 模式下 `MAIN`、瀑布流悬浮、筛选抽屉和画廊重排的 computed duration 必须保持完整用户布局时长并产生可观察动画；`node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `10/10 PASS`；完整回归 `node --test tests\*.js` -> `102/102 PASS`。
- 真实 Chrome 重新加载后的视觉复验：后续已由用户确认更新为 `MANUAL PASS`。

## KNOWN：真实人工验收状态

- 真实 Chrome 再次视觉复验：`MANUAL PASS`。
- 用户复验事实：重新加载扩展并重新打开 Side Panel 后，动画现在确实存在连续变化过程，不再瞬间跳到终态。
- 修复前事实：动画变量为空，`transition-duration` 回退为 `0s`。
- 修复后事实：普通 document 可从 `:root` 取得动画 token，真实 Side Panel 视觉上已有连续变化过程。
- 本报告不扩大既有淘宝/天猫分类人工验收结论，也不代表后续新展示需求或所有浏览器环境均已覆盖。
