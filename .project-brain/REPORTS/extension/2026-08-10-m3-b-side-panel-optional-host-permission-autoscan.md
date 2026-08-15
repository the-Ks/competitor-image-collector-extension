---
type: project-brain-report
project: "012"
status: "regression-remediation-real-chrome-manual-pass"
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
- KNOWN：用户已在真实 Chrome 中完成复验并确认本轮回归修复全部通过。

## 状态

- KNOWN：可选主机权限与自动扫描链路：`AUTOMATED PASS / MANUAL PASS`。
- KNOWN：activeTab 授权入口既有真实 Chrome 状态保持 `MANUAL PASS`；本轮新增的可选主机授权自动扫描链路也已由用户完成真实 Chrome 复验并确认通过。
- KNOWN：推送状态为 `PUSH = SUCCESS`，远程开发分支同步到 `0a7dd78a3812d7d13edc22d1f99fa23571cb899c`。
- KNOWN：淘宝/天猫分类规则状态不因本轮改变；不得据此宣布淘宝或天猫全站分类通过。

## 真实 Chrome 回归事实（2026-08-10 二次）

- KNOWN：用户在真实 Chrome 复验 `83f44e4fcbee277b3e7f99a65cb97b69fe2475a4` 后确认：淘宝商品页点击扩展图标并授权后可扫描，天猫商品页点击扩展图标并授权后也可扫描。
- KNOWN：同一复验确认一次授权后新淘宝/天猫商品页仍需再次点击扩展图标，说明 optional host permission 没有真正跨页面生效。
- KNOWN：Google 等普通 HTTPS 页面被归类为 `RESTRICTED_URL`，且用户界面主状态暴露技术码和诊断信息。
- KNOWN：MAIN 主图默认第 1 张，hover 第 3 张后可切到第 3 张，但鼠标移出主图区域后又恢复第 1 张。
- KNOWN：上述状态记录为 `REAL CHROME MANUAL FAILED`，不得改写为整体 `MANUAL PASS`。

## 回归根因与修复

- KNOWN：持久授权失败根因是旧实现仅按当前页请求单个 origin，并且没有在 `permissions.request()` 后用 Chrome permissions API 验证淘宝与天猫两个可选 origin 均已授予；`activeTab` 临时授权让当前页可扫，但不能证明后续页面已有持久权限。
- KNOWN：本轮将 `*://*.taobao.com/*` 与 `*://*.tmall.com/*` 统一收敛到 `platform.js`，工具栏入口和 Side Panel 授权按钮都复用这组 origin；请求成功后逐个调用 `permissions.contains()`，内部状态区分 `GRANTED`、`PARTIAL`、`DENIED`、`NONE`。
- KNOWN：Side Panel 新增“允许淘宝/天猫自动扫描”按钮；按钮点击链直接触发 `chrome.permissions.request()`，不在请求前执行会丢失用户手势的异步等待；完整授权后立即走既有 Service Worker 扫描链路。
- KNOWN：普通 HTTPS 非淘宝/天猫商品页先返回 `UNSUPPORTED_PAGE` 且不执行脚本注入；只有 `chrome://` 等浏览器内部/受限页面返回 `RESTRICTED_URL`。
- KNOWN：Side Panel 错误对象仍保留 `code` 与 `diagnosticMessage`，但用户主状态 `message` 不再拼接技术码或诊断详情。
- KNOWN：MAIN 主图复位根因是 `gallery-row` 的 `pointerleave`/`focusout` 事件调用 `restoreDefaultGalleryCard(row)`；本轮移除离开复位监听，每个 row 的最后 hover/focus 卡片保持到下一次用户切换或新扫描重建。

## 回归验证补充

- KNOWN：聚焦测试 `node --test tests\m3-b-1-workbench-ux-classification.test.js` 结果为 `44/44 PASS`。
- KNOWN：完整自动化 `node --test tests\*.js` 结果为 `115/115 PASS`。
- KNOWN：全部 `extension/*.js` 与 `tests/*.js` 的 `node --check` 语法检查通过。
- KNOWN：Manifest JSON 合法；最终权限为 `activeTab`、`scripting`、`downloads`、`sidePanel`，`optional_host_permissions` 为淘宝/天猫两个 origin；仍无 `host_permissions`、`tabs`、`cookies`、`storage`、`webRequest`、`webNavigation`、`history`、`identity`、`<all_urls>`。
- KNOWN：生产敏感 API 扫描通过：未发现 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile、远程 AI 或遥测读取路径。
- KNOWN：`git diff --check` 通过。
- KNOWN：本轮修复后的真实 Chrome 复验为 `MANUAL PASS`。用户确认：淘宝/天猫只授权一次即可自动跟随扫描，新商品页无需再次点击扩展图标；刷新、标签页切换、重新打开 Side Panel 后仍可扫描；普通网页不再显示技术码；浏览器内部页提示正确；MAIN 保持最后一次悬停图片；快速页面切换没有旧结果覆盖。
- KNOWN：本轮历史状态记录为 `M3-B IMPLEMENTED`、`M3-B AUTOMATED TEST = 115/115 PASS`、`M3-B REAL CHROME MANUAL TEST = PASS`、`M3-B PUSH = SUCCESS`、`REMOTE SYNC = 0a7dd78a3812d7d13edc22d1f99fa23571cb899c`。
- KNOWN：该 `MANUAL PASS` 只代表用户本次真实 Chrome 回归复验范围，不代表淘宝/天猫全站所有店铺、版本和页面结构永久覆盖，也不代表后续新分支的真实 Chrome 回归已执行。
