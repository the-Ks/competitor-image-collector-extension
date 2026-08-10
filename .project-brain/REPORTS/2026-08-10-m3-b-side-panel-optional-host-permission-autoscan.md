---
type: project-brain-report
project: "012"
status: "automated-pass-manual-not-run"
---

# M3-B Side Panel 淘宝/天猫可选主机授权与自动扫描验证

## 范围

- KNOWN：本轮从 `a070b39eabe823d29b7287bf6806b8db64d3ce68` 继续实施，目标为 Side Panel 扫描授权和自动扫描链路。
- KNOWN：本轮允许新增淘宝/天猫 `optional_host_permissions`，用于用户首次授权后支持后续 Side Panel 重新扫描。
- KNOWN：本轮不处理“超宽图片缩小时保持足够可视高度”的视觉任务。
- KNOWN：本轮未修改淘宝/天猫分类规则、图片发现、去重、排序、下载协议、平台适配器或 PING → 注入 → PING → SCAN 顺序。

## 实现事实

- KNOWN：Manifest 的 `permissions` 保持为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- KNOWN：Manifest 新增且仅新增以下 `optional_host_permissions`：
  - `*://*.taobao.com/*`
  - `*://*.tmall.com/*`
- KNOWN：Manifest 仍无 `host_permissions`，未新增 `tabs`、`cookies`、`storage`、`webRequest`、`history`、`identity` 或远程脚本权限。
- KNOWN：Service Worker 在 `chrome.action.onClicked(tab)` 中使用事件直接提供的 `tab.id` 建立 activeTab 授权上下文，并为淘宝/天猫 URL 发起可选主机权限请求。
- KNOWN：Side Panel 初始化、标签切换和当前页刷新完成后会自动通过 runtime 消息请求扫描；Side Panel 不直接执行 `chrome.scripting.executeScript()` 或 `chrome.tabs.sendMessage()`。
- KNOWN：扫描链路仍由 Service Worker 调用 `scan-bridge.js`，保持 PING → 依赖顺序注入 → PING → SCAN。
- KNOWN：重新扫描时，若 activeTab 授权上下文已失效但当前淘宝/天猫页面已获可选主机权限，则允许继续扫描；若两类授权均不存在，则返回 `ACTIVE_TAB_ACCESS_MISSING`。
- KNOWN：旧标签页或旧 URL 的迟到扫描结果不会覆盖当前 Side Panel 状态；Service Worker 会在扫描返回后复核 tab/window/page identity，页面变化时返回 `STALE_SCAN_RESULT`。

## 验证

- KNOWN：聚焦测试 `node --test tests\m3-b-1-workbench-ux-classification.test.js tests\m3-b-2c-tmall-classification.test.js` 通过，结果为 `46/46 PASS`。
- KNOWN：完整自动化 `node --test tests\*.js` 通过，结果为 `112/112 PASS`。
- KNOWN：`extension/*.js` 和 `tests/*.js` 的 `node --check` 语法检查通过。
- KNOWN：Manifest JSON 合法；权限边界为 `activeTab`、`scripting`、`downloads`、`sidePanel` 加淘宝/天猫 `optional_host_permissions`；无 `host_permissions`。
- KNOWN：本轮未访问真实淘宝/天猫页面，未控制真实 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
- UNKNOWN：真实 Chrome 中首次可选主机授权提示、授权后自动扫描、标签切换和刷新自动扫描的最终人工体验仍需用户重新加载扩展后复验。

## 状态

- KNOWN：可选主机权限与自动扫描链路：`AUTOMATED PASS / MANUAL NOT_RUN`。
- KNOWN：activeTab 授权入口既有真实 Chrome 状态保持 `MANUAL PASS`，但本轮新增的可选主机授权自动扫描链路尚未人工复验。
- KNOWN：淘宝/天猫分类规则状态不因本轮改变；不得据此宣布淘宝或天猫全站分类通过。
