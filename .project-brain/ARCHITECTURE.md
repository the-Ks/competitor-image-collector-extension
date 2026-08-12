---
type: project-brain-architecture
project: "012"
status: "m4-a-product-workbench-automated-pass"
---

# 项目 012 架构方向

## KNOWN: M4-A Ecommerce Assistant first-level navigation and product workbench (2026-08-11)

- The native Side Panel now uses an Ecommerce Assistant product shell with first-level modules for Product Page Workbench, Store Tracking planned, and AI Product Image Studio planned.
- M4-A opens only Product Page Workbench. The two planned modules retain roadmap entry points and planning notices but do not host business workflows.
- Product Page Workbench is split into image material and product data tabs. Image material continues to reuse the existing scan, grouping, filtering, annotation, preview, and download chain.
- Product data is currently protocol and empty-state only. Product-related fields, parameters, and review selectors are not frozen; the implementation does not extract real fields or create demo values.
- Product data snapshots are bound to scan generation and are cleared on scan start, failure, clear results, or read-only calibration mode to avoid cross-page reuse.
- Store Tracking, AI Image Studio, full review collection, and formal product-data selectors are not implemented and require separate tasks with real-page calibration.

本文件记录产品和架构方向，不把尚未实现的模块写成现状。

## KNOWN：用户确认的长期方向

- 项目 012 面向国内及跨境主流电商平台，产品形态是运营侧边栏插件。
- 长期架构为：通用核心 + 平台适配器 + 通用兜底。
- 长期界面为注入商品页面的网页内侧边浮窗，不等同于 Chrome 原生 Side Panel API。
- 第一个核心模块是图片采集。
- 平台按优先级逐步接入，不要求第一版同时支持全部平台。
- 通用核心保留现有图片预览、筛选、选择、下载和安全边界能力。
- 通用兜底保留现有通用图片发现、URL 规范化、去重和 M2 疑似极小装饰图标记能力。
- 项目仍只开发 Google Chrome 浏览器插件前端，不开发后端、数据库、服务端存储或分析、AI 服务、服务器部署或运维。

## INFERRED：基于方向的设计理解

- 通用核心可以承载侧边浮窗容器、图片采集结果展示、预览、筛选、选择、下载以及通用安全策略。
- 平台适配器可以为平台识别、商品详情页识别、主图和详情图识别提供可替换的前端模块。
- 当平台识别或适配器未命中时，可以回退到通用图片发现核心，并保留“疑似”分类而不永久删除候选。
- 现有 Popup 是 M1/M2 的历史入口，未来可能迁移为网页内侧边浮窗，但迁移顺序、共享状态方式和代码拆分尚未冻结。
- 首个电商化里程碑已冻结为 M3-A；首轮基础代码已实现，但不代表 M3-A 已通过人工验收或关闭。

## UNKNOWN：不得擅自决定的事项

- 正式项目名称。
- 第一个接入平台、平台接入顺序以及第一版覆盖的平台数量。
- 各平台商品页、主图和详情图的具体选择器或识别策略。
- 通用核心与平台适配器的最终接口、目录结构和生命周期。
- SKU 图片是否首期独立分类。
- Shadow DOM、iframe 或其他界面隔离方案。
- 现有 Popup 最终如何迁移到网页内侧边浮窗。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权配置和用户交互方式。
- 云端服务、用户体系、商业化、AI 模型、评论采集和商品监控是否进入近期路线。

## 已实现基础与边界

- M1 已关闭：通用图片发现、去重、选择和本地下载已由历史代码和报告记录。
- M2 代码已实现，本地 Node 自动化测试 `18/18` 通过；M2 Popup 人工复验、真实商品页复验和真实误判边界仍为 `NOT_RUN`。
- 本次只记录方向，不修改插件代码、测试、Fixture、Manifest 或插件结构。

## KNOWN：当前代码架构勘察（2026-08-06）

### Manifest 与入口

- `extension/manifest.json:2` 使用 Manifest V3。
- `extension/manifest.json:6-10` 只有 `activeTab`、`scripting`、`downloads` 权限。
- `extension/manifest.json:13` 的旧入口是 `extension/popup.html`；M1/M2 基线没有 `content_scripts`、`background` 或 service worker 配置。
- M1/M2 基线中页面扫描、Popup UI 和下载逻辑都在 `extension/popup.js`；M3-A 首轮新增 `sidebar.js`、`platform.js`、`adapters.js`、`service-worker.js`，并将共享逻辑移入 `core.js`。

### M1/M2 基线数据流（勘察时）

1. `popup.html:12-32` 在 DOMContentLoaded 时绑定扫描、保存、全选、取消全选、仅选非疑似和显示开关。
2. `popup.js:110-149` 通过 `chrome.tabs.query` 获取当前活动页，检查受限页面，再以 `chrome.scripting.executeScript` 注入 `discoverPageImages`。
3. `popup.js:476-745` 在被注入函数中读取普通 DOM、图片属性、懒加载属性、CSS 背景、伪元素、SVG image、video poster、meta 图片和开放 Shadow DOM，按绝对 URL 去重并返回候选报告。
4. `popup.js:41-108` 在 Popup 扩展上下文执行原生/渲染尺寸回退和 M2 分类，更新疑似计数。
5. `popup.js:207-365` 使用内存中的 `state.selected` 和候选 URL 处理选择、筛选、缩略图及状态显示。
6. `popup.js:153-205` 通过 `chrome.downloads.download` 发起逐项下载，并用 `chrome.downloads.search` 轮询最终状态；文件名由 `popup.js:393-433` 生成。

M1/M2 基线没有跨上下文消息通信、持久化状态或 service worker；M3-A 浮窗下载改由 Service Worker 承载，页面浮窗状态仍为当前页面内存状态，不读取持久化登录或页面存储。

### 可复用、需解耦与旧 Popup 专属部分

- 可直接复用的事实能力：URL 解析与协议检查、来源发现、绝对 URL 去重、来源数组、尺寸采集、M2 分类、候选字段和下载命名/结果语义。
- M3-A 实现已解耦：`discoverPageImages`、分类和下载命名位于 `extension/core.js`；候选状态和渲染仍分别由 Popup 与侧边浮窗维护。
- 只适合旧 Popup 的部分：`popup.html` 的工具栏弹窗布局、Popup DOM 引用、Popup 内存 state、旧 Popup 直接调用 `chrome.downloads` 的下载轮询和 Popup 状态文案。
- 旧 Popup 不应被一次性重写；迁移期间应保留它作为回退入口和 M1/M2 回归基线。

## INFERRED：接入网页侧边浮窗的最小路径

1. 将图片发现、候选分类、选择状态变换和下载请求数据抽为不依赖 Popup DOM 的核心模块；保持候选字段、URL 去重和下载语义不变。
2. 通过用户明确点击扩展入口后按需注入一个唯一宿主节点；在宿主节点内挂载侧边浮窗和“图片采集”入口。
3. 在页面上下文建立平台识别器，返回规范化平台标识或 `UNKNOWN`；注册表按识别结果寻找适配器，未命中时调用通用图片发现核心。
4. 对需要扩展权限的下载和后续能力建立明确的扩展上下文消息边界；不要让页面 UI 直接获得 Cookie、Token、Storage 或浏览器 Profile。
5. 让旧 Popup 继续调用同一套核心能力，先形成双入口，再逐步迁移界面，不一次性重写现有链路。

M3-A 冻结上述职责和接入边界；首轮实现使用具体文件和方法完成基础层，但不冻结首个平台或平台选择器。

## INFERRED：界面隔离方案比较（勘察时）

| 方案 | 适配性 | 主要风险 | M3-A 建议 |
| --- | --- | --- | --- |
| 普通 DOM 注入 | 实现最简单，事件和页面 DOM 直接可用 | 页面 CSS 污染、命名冲突、页面脚本删除/改写节点 | 仅作为宿主节点或降级方案 |
| 普通 DOM 宿主 + `open` Shadow DOM | 保留页面注入能力，组件样式隔离较好，便于调试和测试 | 宿主节点仍可被页面删除；Shadow DOM 不是安全边界 | 推荐的 `INFERRED` 首选 |
| iframe | 隔离最强 | `web_accessible_resources`、CSP、跨上下文消息、尺寸/焦点/无障碍同步复杂 | 不作为 M3-A 首步 |

M3-A 首轮已采用普通 DOM 宿主节点 + `open` Shadow DOM；这降低页面样式污染风险并保留调试/测试能力，但不是长期不可变的安全边界，宿主被页面删除、CSP 和页面生命周期仍需人工验证。

## INFERRED：职责边界

- 平台识别器只负责从页面可安全读取的 URL、域名和页面结构信号得出平台标识或未识别结果，不负责主图/详情图选择器。
- 适配器只负责平台特定的商品页和图片语义识别；M3-A 不实现任何平台专属适配器。
- 注册表负责适配器注册、优先级和未命中结果；通用兜底负责复用现有图片发现与 M2 分类，不因无适配器而删除候选。
- 页面 UI 负责展示、筛选和用户操作；下载等扩展特权动作必须经过受控消息边界。

## INFERRED：风险与验证重点

- `activeTab` 是用户手势后的临时访问能力，浮窗何时注入、页面导航后是否保留和重新激活需要验证。
- Popup 关闭后不能继续依赖 Popup 内存 state 或 `window.setTimeout` 完成页面侧 UI 的长期任务；消息桥和下载承载位置需要单独设计。
- 页面 CSS、DOM 重写和宿主节点删除可能影响浮窗；Shadow DOM 只能降低样式冲突，不能防止页面删除宿主。
- 跨域 iframe、closed Shadow DOM、CSP/防盗链和页面私有变量仍可能阻止通用兜底发现；不得宣称全量采集。
- 新消息桥必须校验消息类型、来源和候选字段，不能扩大敏感权限或接受页面任意请求执行下载。

## UNKNOWN：M3-A 实现前仍需确认

- 第一个接入平台、平台识别信号和所有平台专属选择器。
- 适配器接口的具体方法名、数据契约、注册优先级和生命周期。
- 长期是否继续采用 open Shadow DOM、改用其他 Shadow DOM 模式还是 iframe。
- 现有 Popup 与侧边浮窗的完整状态共享方式；M3-A 首轮由侧边浮窗经 runtime 消息请求 Service Worker 下载。
- M3-A 是否需要在同一里程碑内完成侧边浮窗中的完整选择/下载 UI，或先完成通用兜底展示基础。

## KNOWN：M3-B 当前实现架构（2026-08-06）

- Popup 的“扫描当前页面”先按用户手势注入 `core.js`、`platform.js`、`structured-adapter.js`、`adapters.js`、`taobao-adapter.js`、`tmall-adapter.js` 和 `sidebar.js`，再调用已存在的工作台实例 `requestScan()`；工作台只返回启动确认，扫描在页面侧异步执行；重复注入复用唯一宿主，不创建第二个工作台。
- `extension/core.js` 继续负责图片发现、绝对 URL 解析、去重、来源保留、尺寸回退、格式/域名派生、M2 低质量原因和下载命名；候选扩展字段包括 `width`、`height`、`format`、`hostname`、`qualityStatus`、`category`、`classificationSource` 和 `adapterId`。
- `extension/structured-adapter.js` 提供共享的结构化 DOM 证据读取、懒加载值解析和冲突优先级；`extension/taobao-adapter.js` 只在 `item.taobao.com` 命中，`extension/tmall-adapter.js` 只在 `detail.tmall.com` 命中。两者先调用通用发现，再读取明确主图/详情区域 DOM 作为分类证据；不依据尺寸、长宽比或页面位置猜测。分类冲突固定采用 `MAIN > DETAIL > OTHER`，通用来源数组仍保留。
- `extension/adapters.js` 支持 `adapterId`/`supportedPlatform`/`discover(context)` 契约，同时兼容 M3-A 的 `id`/`platforms`/`collect(context)`；适配器未命中、拒绝或异常时回退通用发现并保留 warning。
- `extension/sidebar.js` 将工作台结果按 `MAIN`、`DETAIL`、`OTHER` 分组，使用右侧类型、最低宽高、格式、域名和选择状态筛选；筛选采用 AND 逻辑，只影响显示，选择集合独立保留。低质量候选默认隐藏，用户可打开“包含低质量图片”；右侧停靠、调宽、原比例瀑布流、人工分类和顶部通知均在同一 Shadow DOM 实例内维护。
- 工作台保存仍发送固定 `PROJECT_012_DOWNLOAD_SELECTED` 消息给 Service Worker；页面 UI 不直接获得 Cookie、Token、Storage 或 Profile，也不发起上传请求。

## KNOWN：M3-B.1 实现架构（2026-08-06）

- `extension/core.js` 在统一候选模型中保留来源元素的 id、class、role、aria-label 和有限祖先上下文；M2 尺寸规则、DOM/语义质量信号只增加低质量原因，不删除候选。
- `extension/structured-adapter.js` 是淘宝和天猫适配器共享的证据辅助模块，不执行第二套发现/去重算法；两个适配器仍分别表达平台身份、hostname 范围和 warning。
- `extension/sidebar.js` 使用唯一宿主和 `open` Shadow Root，工作台 shell 右侧固定，宽度通过左边缘 resize 手柄和箭头/Home/End 键调整；收起后只保留右侧展开入口。
- `OTHER` 卡片可拖动到 `MAIN`/`DETAIL` 分组，且提供按钮形式的键盘等价操作；状态变更只修改统一候选的分类和来源标记，URL、sources、selected 不变。
- 工作台不再渲染底部白色状态栏；`notice` 是唯一顶部通知节点，扫描/下载状态替换同一条通知，成功/警告自动消退，错误可关闭。
- `extension/popup.js` 在 `requestScan()` 返回 `{ accepted: true }` 后关闭 Popup，不等待页面扫描 Promise；失败路径不关闭。
- 新增 `tests/m3-b-1-workbench-ux-classification.test.js` 和 `test-fixtures/tmall-image-fixture.html`；现有 M2、M3-A、M3-B 测试未删除。

## INFERRED：M3-B.1 迁移和运行边界

- 现有结构化选择器可以作为真实淘宝/天猫页面的保守证据入口，但真实平台 DOM 的跨版本稳定性仍需用户人工验证。
- 当前工作台的人工分类、筛选、选择和宽度只在页面实例内存中维护，不使用 `storage` 权限，也不构成后端快照接口。

## UNKNOWN / NOT_RUN：M3-B.1

- 真实淘宝/天猫页面的 DOM 是否持续匹配现有 evidence selectors、分类完整率和小图噪声漏判边界。
- Chrome 中实际的拖动、通知动画、Popup 关闭时序、预览失败占位、长图滚动、受限页面和下载反馈。
- 跨域 iframe、closed Shadow DOM、CSP、防盗链、大量图片性能以及其他平台适配。

## INFERRED：M3-B 迁移边界

- 旧 Popup 的底层选择和下载函数保留为兼容路径，但主操作已转为工作台入口；Popup 与工作台仍是两套页面内存状态，尚未形成跨入口状态同步。
- 本地淘宝 Fixture 的明确结构可以验证适配器规则和回退语义，但不能代表真实淘宝不同页面版本的 DOM 稳定性；真实分类准确性仍需用户人工对照。

## UNKNOWN / NOT_RUN：M3-B

- 真实淘宝 DOM 与 `#J_ImgBooth`、`#J_UlThumb`、`#description`、`#detail` 选择器的覆盖关系和跨版本稳定性。
- 新工作台在 Chrome、本地 Fixture、真实淘宝商品页和受限页面中的实际布局、可见性、筛选、下载和焦点表现。
- 跨域 iframe、closed Shadow DOM、CSP、防盗链、宿主节点删除和大量图片性能。

## KNOWN：M3-A 首轮实现架构（2026-08-06）

### 入口与数据流

- `extension/popup.html` 继续加载 `core.js` 和 `popup.js`；Popup 新增“打开页面侧边浮窗”按钮，用户手势触发 `chrome.scripting.executeScript` 注入本地 `core.js`、`platform.js`、`adapters.js` 和 `sidebar.js`。
- `extension/sidebar.js` 在页面中创建稳定 ID 为 `project-012-ecommerce-sidebar-host` 的唯一宿主，宿主内使用 `open` Shadow Root；重复注入时复用已有实例并展开，不创建第二个宿主。
- 浮窗扫描直接调用共享 `core.discoverPageImages`，再经共享 `classifyReport` 保留 M1 去重和 M2 疑似标记；未命中真实适配器时返回 `GENERIC_FALLBACK` 并显示“当前使用通用发现模式”。
- 浮窗保存通过固定消息类型 `PROJECT_012_DOWNLOAD_SELECTED` 调用 `chrome.runtime.sendMessage`；`extension/service-worker.js` 校验页面来源、候选 URL 和相对文件名，再逐项调用 `chrome.downloads` 并返回 success/failed/unconfirmed 结果。

### 模块职责

- `extension/core.js`：共享图片发现、URL/候选去重、M2 分类、文件命名及下载输入校验。
- `extension/platform.js`：对 DEC-005 记录的主流平台域名做安全 hostname 边界识别，未知或非 HTTP/HTTPS 页面返回 `UNKNOWN`；不读取登录态。
- `extension/adapters.js`：最小适配器契约、注册表、命中和通用回退；本次没有注册真实平台专属适配器。
- `extension/sidebar.js`：页面侧边浮窗、扫描、显示/隐藏疑似图片、选择和下载消息请求；不直接调用 `chrome.downloads`。
- `extension/service-worker.js`：受控下载消息边界；不上传、不读取 Cookie/Token/Storage/Profile、不执行定时任务。
- `extension/popup.js`：旧 Popup 兼容包装和回退入口，继续保留原扫描、选择、M2 标记和本地下载能力。

### 当前验证状态

- Node 自动化测试 `node --test tests/m2-image-quality.test.js tests/m3-a-foundation.test.js` 为 `29/29 PASS`；M2 原有 `18/18` 未减少。
- 所有新增/修改 JavaScript 均通过 `node --check`，Manifest JSON、权限范围、敏感边界和 `git diff --check` 通过。
- Chrome、Fixture 页面、真实普通商品页、受限页面和真实下载人工验证均为 `NOT_RUN`；M3-A 尚未关闭，M2 仍开放。
