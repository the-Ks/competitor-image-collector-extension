---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "implementation-verification"
---

# M3-B.1 真实商品分类与图片工作台交互修正实现验证报告

## 报告结论

M3-B.1 代码实现和离线自动化验证完成，本轮新增图片卡片选择与 Shadow DOM 预览交互验证。真实 Chrome 交互未执行，真实淘宝分类没有新的通过证据，状态记录为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`（真实页面为 `FAILED/NOT_RUN`）。因此 M3-B.1 尚未关闭；M2、M3-A、M3-B 同样保持开放。

## 验证基线

- 项目：012
- 实现分支：`codex/m3-b-1-workbench-ux-classification`
- 实现前 HEAD：`3ed238751fabba5319ed18ba0cacf7977cb9fcac`
- `origin/main`：`bc5d0efd8232a91a9ca65cfe10277bb40cbf2ceb`，本轮未修改
- 浏览器：未运行，具体版本 `UNKNOWN`
- 操作系统：Windows，具体版本 `UNKNOWN`
- Node.js：`v24.15.0`
- 本轮未访问真实网站，未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。

## PASS：代码和自动化验证

### 平台适配与质量处理

- 新增共享 `extension/structured-adapter.js`，淘宝和天猫薄适配器分别保留清晰的 `adapterId`、平台标识、hostname 范围和诊断信息。
- 淘宝适配器继续限定 `item.taobao.com`；天猫适配器限定 `detail.tmall.com`。当前实现覆盖 gallery/主图和详情描述的明确 DOM 证据选择器，并保留无证据候选为 `OTHER`。
- 通用核心记录来源元素的 id、class、role、aria-label 和有限祖先上下文；Logo、导航/图标、头像、推荐、广告和装饰语义可增加低质量原因，候选不会被删除。
- 适配器回退继续使用现有通用发现、URL 去重、M2 分类和 Service Worker 下载边界。

### 工作台和 Popup

- `extension/sidebar.js` 改为右侧停靠、最小/最大宽度约束、左侧 resize 手柄、键盘宽度调整、收起/展开和实例内宽度保留。
- Shadow DOM 内使用暗色半透明样式；三类图片使用列式原比例布局，未使用 `object-fit: cover`；图片预览错误显示占位。
- `OTHER` 候选支持拖入 `MAIN`/`DETAIL` 和键盘等价按钮，人工分类写入 `classificationSource: "MANUAL"`，选择状态和来源保持。
- 底部状态栏已移除；单一顶部通知层承载持续、成功、警告和失败状态，错误可关闭并提供无障碍属性；选择数量进入 `保存选中图片（N）`。
- `extension/popup.js` 在工作台返回 `{ accepted: true }` 后清理旧 Popup 状态并调用 `window.close()`；启动失败和受限页面不会关闭。
- 图片卡片默认只保留图片在正常文档流中；复选框、预览按钮、分类、尺寸、格式、来源域名和低质量原因位于悬浮/键盘聚焦信息层，不为隐藏内容预留卡片高度。
- 图片主体点击和键盘 Enter/Space 可以切换选择；选中状态通过绿色描边、外发光和持久勾选图标表达，复选框、预览按钮和分类按钮均阻止冒泡。
- 预览层位于工作台 Shadow DOM 内，使用 `object-fit: contain`，支持失败提示、关闭按钮、Esc、遮罩关闭和关闭后焦点回到原预览按钮；预览不改变选择且不发起下载。
- 卡片拖拽使用 6px 移动阈值并抑制拖拽结束后的误点击，保留 `OTHER` 到 `MAIN`/`DETAIL` 的原有拖拽分类能力。

### 自动化结果

执行命令：

```text
node --test tests/m2-image-quality.test.js tests/m3-a-foundation.test.js tests/m3-b-image-workbench.test.js tests/m3-b-1-workbench-ux-classification.test.js
```

结果：`54/54 PASS`，`0` 个失败。

- 原 M2：`18/18 PASS`。
- 原 M3-A：`11/11 PASS`。
- 原 M3-B：`11/11 PASS`。
- M3-B.1 新增：`14/14 PASS`。
- 测试使用 Node 内置 `node:test`、`assert/strict` 和可控 DOM/Chrome API mock，不产生真实下载或公网请求。

### 离线边界检查

- 所有新增或修改 JavaScript 均通过 `node --check`。
- `manifest.json` JSON 解析通过；实际权限仍为 `activeTab`、`scripting`、`downloads`。
- 淘宝、天猫 Fixture 使用本地 HTML、内联 SVG 或 `data:` 图片，不连接外部网站。
- 静态检查确认未加入远程脚本、HTTP 上传、页面存储读取或敏感登录信息读取逻辑。

## PASS：本轮新增卡片交互自动化

- 实际构造工作台 DOM，验证图片主体选中和再次点击取消。
- 实际验证选中卡片重新渲染后仍保留选择状态和 `is-selected` 视觉状态。
- 实际验证复选框只触发一次选择变更，预览按钮不改变选择状态。
- 实际验证 6px 拖拽阈值，以及拖拽移动后紧随的点击不会误切换选择。
- 实际验证预览失败提示、Esc 关闭、遮罩关闭和关闭后焦点恢复。
- 真实 Chrome 交互未运行；这些 PASS 仅代表 Node mock DOM 的可观察状态验证。

## INFERRED：证据边界

- 当前淘宝/天猫选择器和 DOM 证据优先级是基于现有 Fixture、历史实现和本轮用户描述的保守实现；它们不能证明所有真实页面版本都能被命中。
- 低质量分类能利用 DOM 上下文和语义信号标记明显噪声，但不能证明图片价值判断完全准确。
- 工作台的宽度、通知生命周期和人工分类状态只在当前页面实例中维护，不代表跨浏览器重启持久化。

## FAILED / NOT_RUN：等待用户人工验收

- 用户在 Chrome 重新加载扩展并验证 Popup 扫描后自动关闭、工作台自动打开和扫描状态。
- 本地 `generic-image-fixture.html`、`taobao-image-fixture.html`、`tmall-image-fixture.html` 的实际 Chrome 分组、低质量开关、筛选、选择、收起/展开、调宽和重复注入。
- 真实 `item.taobao.com` 页面主图、详情图、Logo、推荐图和广告的准确分类：`FAILED/NOT_RUN`；没有新的真实页面通过证据。
- 真实 `detail.tmall.com` 页面主图、详情图和其他图片的准确分类。
- 拖拽纠错、键盘分类、长图完整展示、预览失败占位、顶部通知和受限页面错误的人工表现：`NOT_RUN`。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。
- 动态懒加载完整率、跨域 iframe、closed Shadow DOM、CSP、防盗链、大量图片性能和其他平台兼容性。

## 当前状态

M3-B.1 已实现并通过本地自动化验证，但人工验收状态为 `FAILED/NOT_RUN`，尚未关闭。必须等待用户控制的 Chrome、Fixture 和真实商品页重新验收；本报告不构成真实淘宝/天猫分类准确性证明，也不关闭 M2、M3-A 或 M3-B。
