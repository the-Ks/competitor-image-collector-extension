---
type: project-brain-report
project: "012"
date: "2026-08-07"
status: "implementation-verification"
---

# M3-B.1 第 5 轮 activeTab 授权入口修复验证报告

## 报告结论

本轮只修复 Chrome 原生 Side Panel 扫描链路中的 activeTab 授权入口。已将工具栏点击入口改为显式 `chrome.action.onClicked(tab)`，由 Service Worker 绑定点击事件提供的准确 `tab.id`，再由 Service Worker 通过 `scan-bridge.js` 执行 PING、注入、二次 PING 和 SCAN。Node 自动化回归为 `64/64 PASS`。

真实 Chrome 重新扫描仍为 `NOT_RUN`；真实淘宝分类和噪声过滤仍为 `FAILED/NOT_RUN`；M3-B.1 状态保持 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不能关闭。

## 验证基线

- 项目：012
- 分支：`codex/m3-b-1-workbench-ux-classification`
- 本轮开始 HEAD：`f5d6c8fb770b9e25ccf1113da136f76a62abb4a3`
- 浏览器：未由 Codex 运行；真实 Chrome 反馈来自用户人工验收
- 操作系统：Windows，具体版本 `UNKNOWN`
- Node.js：`v24.15.0`
- 本轮未访问真实网站，未控制 Chrome，未产生真实下载，未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。

## 用户人工验收事实

- 原生 Side Panel 打开：`MANUAL PASS`
- 网页与 Side Panel 真实并排：`MANUAL PASS`
- 活动标签页识别：`MANUAL PASS`
- 受限页面判断修复：`MANUAL PASS`
- 第 4 轮后真实淘宝页显示：`当前页面暂未获得按需扫描授权。` / `(ACTIVE_TAB_ACCESS_MISSING)` / `Cannot access contents of the page...`
- activeTab 临时授权入口：`FAIL`
- 脚本注入：`BLOCKED`
- content bridge 扫描：`NOT_RUN`
- 淘宝分类与噪声过滤：`FAILED/NOT_RUN`

证据来源为用户提供的人工验收反馈；本轮没有将截图归档到仓库，也不记录真实商品 URL 或账号信息。

## 根因

- 旧实现依赖 `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` 由 Chrome 声明式打开原生 Side Panel。
- Side Panel 打开后，`extension/side-panel.js` 再自行查询活动标签页并调用 `chrome.scripting.executeScript()` 和 `chrome.tabs.sendMessage()`。
- 该链路能识别当前标签页，但扫描发生在后续 Side Panel 上下文中，未绑定到工具栏用户点击产生的 activeTab 临时主机授权，因此注入被 Chrome 拒绝并返回 `ACTIVE_TAB_ACCESS_MISSING`。

## 实现修复

- `extension/service-worker.js` 显式设置：

```javascript
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
```

- 唯一工具栏入口改为：

```javascript
chrome.action.onClicked.addListener((tab) => {
  // 使用回调直接提供的 tab.id 建立授权上下文
  // 立即 chrome.sidePanel.open({ tabId: tab.id })
});
```

- Service Worker 在内存中保存短生命周期授权上下文：`tabId`、`windowId`、安全 origin、受限页面标记和授权时间；不使用 `chrome.storage`、LocalStorage 或 SessionStorage。
- Side Panel 点击“重新扫描”时只发送 `PROJECT_012_SCAN_AUTHORIZED_TAB` runtime 消息给 Service Worker，不再直接执行页面脚本注入或内容桥消息。
- Service Worker 验证授权上下文后调用 `scan-bridge.js` 的正式扫描入口。
- 标签页关闭、切换、导航、Service Worker 上下文丢失或授权过期时，安全返回 `ACTIVE_TAB_ACCESS_MISSING` 并提示用户点击扩展工具栏图标授权当前页面。

## scan-bridge.js 处置

- 本轮开始时 `extension/scan-bridge.js` 为未跟踪半成品，已按用户授权在修改前备份到仓库外诊断目录。
- 原始文件 SHA-256：`357BFA091BC33AD93C03286D11D7991468FD5B6455345B80015822FB552349D6`
- 当前处置：保留文件名、允许修改、接入正式运行链路，并纳入本轮提交。
- Service Worker 是经典 MV3 Service Worker，未声明 `type: "module"`；因此通过 `importScripts("scan-bridge.js")` 加载。
- 本轮修正了跨 runtime 消息的错误序列化，使 Service Worker 返回稳定 `code`、中文 `error` 和安全 `diagnostic` 字段。

## 扫描桥契约

注入顺序保持为：

1. `core.js`
2. `platform.js`
3. `structured-adapter.js`
4. `adapters.js`
5. `taobao-adapter.js`
6. `tmall-adapter.js`
7. `content-bridge.js`

消息流程保持为：

```text
PING
→ 无接收端
→ 按依赖顺序注入
→ 注入完成后再次 PING
→ PING 成功后发送 SCAN
→ 返回 collection 或稳定错误码
```

保留错误码：

- `TAB_NOT_FOUND`
- `RESTRICTED_URL`
- `ACTIVE_TAB_ACCESS_MISSING`
- `INJECTION_FAILED`
- `BRIDGE_UNREACHABLE`
- `BRIDGE_DEPENDENCY_MISSING`
- `SCAN_FAILED`

## PASS：自动化验证

执行命令：

```text
node --test tests\m2-image-quality.test.js tests\m3-a-foundation.test.js tests\m3-b-image-workbench.test.js tests\m3-b-1-workbench-ux-classification.test.js
```

结果：`64/64 PASS`，`0` 个失败。

- M2：`18/18 PASS`
- M3-A：`11/11 PASS`
- M3-B：`11/11 PASS`
- M3-B.1：`24/24 PASS`

新增/更新测试覆盖：工具栏点击直接使用事件 `tab.id`；`sidePanel.open({ tabId })` 在点击处理链中调用；`openPanelOnActionClick` 显式关闭；Manifest 无 `default_popup`；授权 tabId、注入 tabId 和消息 tabId 一致；无授权上下文时不尝试注入；Service Worker 上下文丢失、标签页切换和导航后安全失败；Side Panel 扫描请求经 runtime 消息进入 Service Worker；`scan-bridge.js` 被 Service Worker 加载并调用；第 4 轮 PING/注入顺序/SCAN 契约不回归。

## PASS：安全和范围

- Manifest 实际权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- 未新增 `tabs`、`cookies`、`storage`、`host_permissions`、`optional_host_permissions`、`webRequest`、`history` 或 `identity`。
- `action.default_popup` 不存在，不阻止 `chrome.action.onClicked`。
- 未修改图片发现、分类规则、淘宝/天猫适配器选择器、Logo 过滤、下载协议或 Manifest 权限。
- 未恢复网页覆盖式工作台，未修改原生 Side Panel 布局。
- 未实现上传、后端、AI、评论、商品监控或新平台适配。

## NOT_RUN / FAILED 边界

- 真实 Chrome 重新加载扩展后再次点击工具栏图标并点击“重新扫描”：`NOT_RUN`
- 真实淘宝页面是否成功返回 Side Panel 扫描结果：`NOT_RUN`
- 真实淘宝主图、详情图、Logo、推荐图和广告分类准确性：`FAILED/NOT_RUN`
- 真实淘宝噪声过滤和小图误判修复：`FAILED/NOT_RUN`
- 真实天猫页面分类准确性：`UNKNOWN/NOT_RUN`
- 真实下载、动态懒加载、跨域 iframe、CSP、防盗链、大量图片性能和其他网站兼容性：`NOT_RUN`

## 当前状态

M3-B.1 第 5 轮代码和本地自动化验证已完成，但真实 Chrome 重新扫描尚待用户复验。M3-B.1 仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不得关闭。
