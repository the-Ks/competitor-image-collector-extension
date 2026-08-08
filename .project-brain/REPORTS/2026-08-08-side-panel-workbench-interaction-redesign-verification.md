---
type: project-brain-report
project: "012"
milestone: "M3-B Side Panel workbench interaction redesign"
status: "implemented-automated-pass-manual-not-run"
date: "2026-08-08"
---

# Side Panel 图片工作台交互改版与二次动画校准验证

## KNOWN：任务边界

- 本轮只修改 Side Panel 图片工作台展示层：筛选抽屉连续推入动画、`MAIN`/`DETAIL` 横向画廊逐行主导状态、图片视觉层放大、overflow/z-index 兼容和直接相关测试。
- 本轮未修改 `extension/taobao-adapter.js`、`extension/tmall-adapter.js`、其他平台适配器、图片发现规则、`MAIN`/`DETAIL`/`OTHER` 分类规则、排序、去重、图片 URL 处理、选择状态、下载协议、文件命名或 Manifest。
- 本轮未访问真实淘宝/天猫或其他真实网站，未控制 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## KNOWN：真实录屏反馈

- 用户基于 `b38ead91c56ceb0b10426b598052787956ecb96c` 版本提供真实 Chrome 录屏并确认：
  - `MAIN` 主导图片切换平滑度：`MANUAL FAIL`。
  - `DETAIL` 主导图片切换平滑度：`MANUAL FAIL`。
  - 筛选抽屉推入/退出动画：`MANUAL FAIL`。
  - `DETAIL` 每行默认主导图片：未实现。
- 录屏中可见问题不是单纯动画时长不足，而是过渡没有稳定作用在持续存在的节点和单一可插值布局属性上：图片直接跳到新尺寸，抽屉直接跳到完整宽度。
- 本轮修复后的真实 Chrome 二次视觉确认仍为 `NOT_RUN`；本报告只记录代码机制和自动化验证结果，不能记为 `MANUAL PASS`。

## KNOWN：用户最终确认的画廊方案

- 采用“方案2 + 方案3”：
  - 每排独立一张主展示图片。
  - 悬停图片宽度重新分配，并在视觉层宽高同步放大。
- 目标行为：
  - 默认保持密集排列，不预留最大放大高度。
  - 每行第一张默认更宽。
  - hover/focus 某一张图片时，只在本行内切换主导图。
  - 离开本行后只恢复该行第一张。
  - 不推动上下行，不重排其他行。
  - 允许适度视觉溢出和覆盖邻近少量内容。
  - 边缘图片按所在位置调整放大方向。

## KNOWN：图片动画失败根因与修复

- 旧代码失败根因：
  - `activateGalleryCard(gallery, card)` 在整个 gallery 范围内清除 `.is-gallery-active`，多行 `DETAIL` 共享同一个主导状态。
  - `renderHorizontalGallery()` 只把全局第一个卡片设为默认主导，第二行及后续行没有独立默认主导图。
  - 卡片尺寸由 `flex` 简写、`flex-grow`、`flex-basis`、`min-width` 等多项规则共同影响，真实插值属性不够单一。
  - 图片视觉层只做 `scale(.985) -> scale(1)`，实际宽高同步放大不明显。
  - 画廊行、卡片或缩略图存在 overflow 裁切风险，放大态容易被截断。
- 当前修复：
  - `.horizontal-gallery` 包含多行稳定 `.gallery-row`；每一行独立维护 `.is-gallery-active`。
  - 每行第一个卡片都获得 `is-gallery-default is-gallery-active`，最后一行不足 7 张时也按该行第一张为默认主导。
  - 卡片布局只用 `flex-basis: var(--gallery-card-basis)` 作为主尺寸动画来源，不再用 `flex-grow`、`min-width`、`max-width` 争夺主导尺寸。
  - 普通端点为 `--gallery-card-basis: 56px`，主导端点为 `124px`；少量图片场景为 `92px -> 176px`；单张场景保持 `100%`。
  - 图片视觉层使用 `transform: scale(var(--gallery-image-scale))`，普通端点为 `1`，主导端点为 `1.14`；少量图片场景为 `1.12`，单张场景为 `1.04`。
  - `object-fit: contain` 在普通态和主导态保持一致，不参与离散跳变。

## KNOWN：逐行状态与节点稳定性

- `wireGalleryCard(row, card, isDefault, rowIndex, itemIndex, rowSize)` 为卡片写入稳定行信息：
  - `data-row-index`。
  - `data-row-item-index`。
  - `is-row-first` / `is-row-last` / `is-row-middle` / `is-row-single`。
- 卡片事件：
  - `pointerenter` / `mouseenter` / `focusin` 只调用 `activateGalleryCard(row, card)`。
  - 该函数只清理当前 `.gallery-row` 内的 active class，并把目标卡片设为主导。
- 行事件：
  - `pointerleave` / `mouseleave` 恢复本行默认卡片。
  - `focusout` 仅在焦点离开本行时恢复本行默认卡片。
- 快速从本行一张图片移动到另一张图片时，DOM 不先恢复全局首图；浏览器会从当前 flex-basis/scale 中间状态继续过渡到新目标状态。
- 自动化已验证切换前后卡片节点引用保持相同，不调用完整 `render()`，不写 `innerHTML`，不重建图片节点，不改变图片 URL、排序、分类、下载选择状态。

## KNOWN：宽高同步放大、overflow 与 z-index

- 横向画廊、行、卡片和缩略图区允许 `overflow: visible`，避免主导图 `scale()` 后被错误裁切。
- 主导卡片设置 `--gallery-card-z: 5`，所在行获得 `.is-row-active` 与更高 `z-index`，保证放大图片位于邻近普通卡片之上。
- 每行第一张图片使用 `transform-origin: left center`，主要向右放大；最后一张使用 `right center`，主要向左放大；中间图片和单张使用 `center center`。
- 未为最大放大态设置固定大行高；真实行高仍由默认缩略图区域决定。放大高度主要来自视觉层 `transform`，因此不会推动上下两行或页面内容。
- 分组折叠动画保持兼容：折叠/展开过程中 `.group-body` 使用 `height` 和 `overflow: hidden`；`transitionend` 后展开态恢复 `height: auto` 与 `overflow: visible`。

## KNOWN：筛选抽屉失败根因与修复

- 旧代码失败根因：
  - 抽屉布局同时修改 `width`、`max-width` 和 `flex-basis`，真实 Side Panel 中主导布局尺寸的属性不稳定。
  - 结果区也有布局过渡参与，抽屉显示容易在同一帧跳到最终宽度。
- 当前修复：
  - `.workspace` 保持稳定 flex 布局。
  - `.results` 保持 `flex: 1 1 auto`，不单独声明抽屉相关 transition。
  - `.filter-panel` 关闭态为 `width: 0`、`flex: 0 0 auto`、`overflow: hidden`、`pointer-events: none`。
  - `.workspace.is-filter-open .filter-panel` 打开态仅把 `width` 过渡到 `var(--drawer-width)`，并启用指针交互。
  - `.filter-panel-inner` 始终存在并保持目标宽度 `var(--drawer-width)`，内部使用 `translateX(100%) -> translateX(0)` 和 `opacity: 0 -> 1`。
  - `setFilterDrawerOpen()` 只刷新抽屉呈现状态，不触发完整 `render()`，因此不会因打开/关闭筛选重建图片分组。
- 当前抽屉动画的布局插值属性为 `width`；内部视觉插值属性为 `transform` 与 `opacity`；未使用 `transition: all`。

## KNOWN：自动化验证

- 修改前基线：
  - 分支：`codex/m3-b-1-workbench-ux-classification`。
  - HEAD：`b38ead91c56ceb0b10426b598052787956ecb96c`。
  - 工作区：clean。
  - 完整测试：`node --test tests\*.js` -> `91/91 PASS`。
- 本轮测试处理：
  - 调整既有 Side Panel 源码契约测试，使其覆盖 width-only 抽屉、CSS 变量驱动的 `flex-basis`、图片 `scale()`、`object-fit` 稳定、overflow/z-index 和 transform-origin。
  - 调整既有 DOM 交互测试，使其覆盖逐行默认主导、跨行隔离、row 边界恢复、快速切换只保留一个 active、节点引用稳定。
  - 未新增新的测试用例数量；本轮为增强既有测试断言。
- 重点测试：`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `36/36 PASS`。
- 完整测试：`node --test tests\*.js` -> `91/91 PASS`。
- 动画机制：`AUTOMATED PASS`。
- 真实 Chrome 二次视觉复验：`NOT_RUN`。

## KNOWN：Manifest 与安全边界

- Manifest 权限保持：`activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。
- 未新增依赖、React、动画库、远程脚本、CDN、网络请求、遥测、后端、数据库、云端上传、AI 或商品监控。
- 未读取或导出 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile、完整商品 URL、完整图片 URL、录屏、截图或完整标注 JSON。

## UNKNOWN / NOT_RUN：真实人工验收状态

- 二次校准后的真实 Chrome 视觉确认：`NOT_RUN`。
- 用户仍需重新加载扩展后确认：
  - 筛选抽屉是否连续从右侧推入并同步压缩图片结果区。
  - `MAIN` 和 `DETAIL` 是否逐行默认第一张更宽。
  - hover/focus 其他图片时，是否只在本行内平滑切换并宽高同步放大。
  - 离开本行后是否恢复该行第一张。
  - 上下行是否不被推动，且无明显裁切或抖动。
- M3-B.2D 淘宝富文本详情分类既有人工复验继续保持：`MANUAL PASS`，边界仍仅为此前两个 `DETAIL` 失败商品的修复回归通过。
- 淘宝全站永久通用性：`NOT CLAIMED`。
- 本报告不声明新布局、动效或所有真实商品页面均已人工通过。
