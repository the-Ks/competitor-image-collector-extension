---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "read-only-survey"
---

# M3-A 现有代码架构勘察报告

## 报告范围

本报告只记录项目 012 当前 M1/M2 代码、测试和接入风险的只读勘察结果，并为 M3-A 范围冻结提供依据。本次未修改业务代码、Manifest、测试、Fixture 或插件结构。

## PASS：基线与读取范围

- Git 根目录：`D:\work\012`。
- 勘察开始时分支：`codex/m2-image-quality-hardening`。
- 勘察开始时 HEAD：`1a4d6ae81950ea1d6e35b55a57053af0d963dcd3`。
- `origin/main`：`bc5d0efd8232a91a9ca65cfe10277bb40cbf2ceb`。
- upstream 与本地 HEAD 一致，工作区 clean。
- 已读取项目约束、第二大脑、DEC-001 至 DEC-006（其中 DEC-006 在本次新增）、M1/M2 报告、Manifest、Popup HTML/CSS/JS、Fixture 和全部测试文件。

## PASS：当前入口、权限和脚本结构

- `extension/manifest.json:2` 是 Manifest V3。
- `extension/manifest.json:6-10` 的权限只有 `activeTab`、`scripting`、`downloads`。
- `extension/manifest.json:13` 将 `extension/popup.html` 注册为工具栏 Popup。
- 当前仓库没有 `content_scripts`、`background` 或 service worker 配置，也没有独立内容脚本/后台脚本文件。
- 没有 package manifest 或第三方测试框架；现有测试使用 Node 内置 `node:test`。

## PASS：Popup 到图片下载的数据流

1. `popup.html` 加载 `popup.css` 和 `popup.js`；`popup.js:12-34` 在 DOMContentLoaded 时绑定扫描、保存、筛选和显示开关。
2. `popup.js:110-149` 读取当前活动 Tab，拒绝 `chrome:`、`edge:`、`about:`、扩展页等受限 URL，并调用 `chrome.scripting.executeScript`。
3. 注入函数 `popup.js:476-745` 扫描当前 document 和开放 Shadow DOM，读取 HTML 图片、srcset、picture/source、懒加载 data-*、video poster、SVG image、meta 图片、CSS background-image、伪元素和可读取的页面尺寸。
4. `popup.js:579-646` 以解析后的绝对 URL 作为 Map 键去重，累计 `occurrenceCount`，合并来源和可获得的最大尺寸，同时保留查询参数。
5. `popup.js:41-108` 在 Popup 扩展上下文执行原生尺寸优先、渲染尺寸回退和 M2 疑似原因分类。
6. `popup.js:207-365` 使用内存 `state.selected` 按 URL 管理选择，按开关隐藏/显示疑似候选，生成安全的文本节点和缩略图错误回退。
7. `popup.js:153-205` 逐项调用 `chrome.downloads.download`，随后用 `chrome.downloads.search` 轮询完成/中断/未确认状态；`popup.js:393-433` 生成日期目录、清理 Windows 文件名并保留可靠扩展名。

当前没有消息通信、持久化状态或后台任务。Popup 关闭后，选择状态和下载轮询依赖的 Popup 生命周期也结束。

## PASS：M1/M2 可复用能力

- M1 可复用：绝对 URL 解析和协议检查、来源发现、URL 去重、候选字段、来源数组、尺寸采集、候选展示语义、选择语义和本地下载命名/结果语义。
- M2 可复用：`getEffectiveDimension`、`classifyCandidate`、`classifyReport`；有效原生尺寸优先，缺失或无效时回退渲染尺寸，极小尺寸只增加疑似原因而不删除候选。
- Fixture 已覆盖普通图片、srcset、picture/source、懒加载属性、重复 URL、CSS 背景、多背景、伪元素、SVG image、video poster、meta 图片、无效值和开放 Shadow DOM。
- M2 测试直接导入生产函数，18 个测试全部通过；没有伪造浏览器或真实网页结果。

## INFERRED：需要解耦的部分和最小迁移路径

- `discoverPageImages`、Popup 状态、DOM 渲染和下载 API 目前集中在一个文件；首步应抽出不依赖 Popup DOM 的发现/分类/选择状态/下载请求核心。
- Popup 应继续调用同一核心，作为旧入口和回退基线；侧边浮窗不应复制一套扫描和分类实现。
- 页面注入宿主应由用户手势触发，避免在没有长期主机权限的情况下常驻监视所有页面。
- 平台识别器只返回平台标识或 `UNKNOWN`；适配器注册表负责命中/未命中和优先级；适配器负责平台语义识别；通用兜底负责现有图片发现和 M2 分类。
- 页面 UI 需要通过扩展上下文消息边界请求 `chrome.downloads` 等特权能力；消息必须校验类型、来源和候选字段，不能接受页面任意下载请求。

## INFERRED：三种页面隔离方式

| 方案 | 适配性 | 风险 | 结论 |
| --- | --- | --- | --- |
| 普通 DOM 注入 | 最简单，页面事件和 DOM 直接可用 | CSS/命名冲突，页面脚本可删除或改写宿主 | 只建议作为宿主节点或降级方案 |
| 普通 DOM 宿主 + `open` Shadow DOM | 仍可注入页面，组件样式隔离较好，方便调试与测试 | 宿主节点仍可能被页面删除；不是安全边界 | M3-A 的 `INFERRED` 首选 |
| iframe | 隔离最强 | 需要考虑 `web_accessible_resources`、CSP、消息、尺寸、焦点和无障碍同步 | 不建议作为 M3-A 首步 |

当前 Popup 不存在页面样式污染风险，因为它不注入页面；上述风险属于 M3-A 新增页面 UI 的残余风险。最终隔离技术仍为 `UNKNOWN`。

## INFERRED：M3-A 验收与建议测试范围

### 冻结后的验收重点

- 浮窗按用户操作注入、展开和收起；受限页面和注入失败有明确状态。
- “图片采集”入口存在；识别器可表达命中和 `UNKNOWN`，注册表可表达适配器未命中。
- 未命中适配器时通用发现/分类核心可调用，候选不被永久删除。
- Popup 仍可加载；M1/M2 去重、疑似标记、选择、本地下载语义不变。
- 新增核心、识别、注册/回退和消息边界测试通过，且现有 M2 18/18 测试继续通过。
- 本地 Fixture 和至少一个用户控制的普通商品页面人工验证完成后才能关闭 M3-A。

### 建议的离线/人工测试

- 平台识别：已知信号、未知平台、空页面、受限页面。
- 适配器注册：注册、优先级、无匹配回退、重复注册处理。
- 浮窗：重复注入、展开收起、页面刷新、宿主节点被移除、样式命名隔离。
- 核心回归：M1/M2 候选字段、去重、尺寸回退、疑似标记、选择和下载请求数据。
- 消息安全：未知消息类型、缺失候选字段、非预期来源、非法 URL 和重复请求被拒绝。
- 人工验证：本地 Fixture 以及用户控制的普通商品页；不把真实网页结果提前写成 PASS。

## NOT_RUN：本次未执行

- 未实现或运行 M3-A 侧边浮窗、平台识别、适配器注册或消息桥。
- 未运行浏览器，未访问真实电商网站，未读取 Cookie、Token、Storage 或浏览器 Profile。
- 未进行跨域 iframe、CSP、防盗链、页面样式污染或宿主删除的浏览器验证。
- 未关闭 M2；M2 Popup 人工回归、真实商品页复验、真实下载逐项确认和误判边界仍按既有报告保持 `NOT_RUN`。

## UNKNOWN：实现前仍需确认

- 第一平台、平台选择器、适配器具体方法名、注册优先级和数据契约。
- 最终采用 open/closed Shadow DOM、普通 DOM 或 iframe。
- 侧边浮窗与 Popup 的状态共享、消息协议和下载承载上下文。
- M3-A 是否在同一里程碑完成完整选择/下载 UI，还是先完成通用兜底展示基础。
