---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "implementation-verification"
---

# M3-B.1 第 4 轮 Side Panel 扫描桥接修复验证报告

## 报告结论

本轮只修复 Chrome 原生 Side Panel 到当前活动标签页内容桥的扫描链路。已完成本地自动化回归，结果为 `60/60 PASS`。真实 Chrome 重新扫描仍为 `NOT_RUN`；真实淘宝分类和噪声过滤仍为 `FAILED/NOT_RUN`；M3-B.1 状态保持 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不能关闭。

## 验证基线

- 项目：012
- 分支：`codex/m3-b-1-workbench-ux-classification`
- 本轮开始 HEAD：`a874d1094dab3977acc9bc13c22aa4b16f119232`
- 浏览器：未由 Codex 运行；真实 Chrome 反馈来自用户人工验收
- 操作系统：Windows，具体版本 `UNKNOWN`
- 本轮未访问真实网站，未控制 Chrome，未产生真实下载，未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。

## 用户人工验收事实

- 原生 Side Panel 打开：`PASS`
- 网页与 Side Panel 真实并排：`PASS`
- Side Panel 到当前淘宝页面扫描：`FAIL`
- 用户已重试关闭 Side Panel、保持淘宝商品页为当前页面、再次点击插件图标打开 Side Panel、点击“重新扫描”，结果仍为“不支持扫描 / 当前平台：UNKNOWN / 尚未连接当前页面”。
- 证据来源为用户提供的人工验收反馈；本轮没有将截图归档到仓库，也不记录真实商品 URL 或账号信息。

## 根因

- 旧实现中 `extension/side-panel.js` 使用 `chrome.tabs.query({ active: true, currentWindow: true })` 获取活动标签页；在原生 Side Panel 环境中，该查询可能落到 Side Panel 所属窗口上下文，而不是用户正在浏览的商品页窗口。
- 旧实现的 `isRestrictedPage()` 在 `tab.url` 缺失时直接返回受限页，导致有效 `tab.id` 存在但 URL 暂缺的普通 HTTP/HTTPS 页面被误报为“不支持扫描”。
- 旧实现没有内容桥 PING 握手；首次无接收端、注入失败、依赖缺失、二次握手失败和扫描异常都容易被折叠成模糊错误，无法区分真实失败分支。

## 实现修复

- `extension/side-panel.js` 改为优先使用 `chrome.tabs.query({ active: true, lastFocusedWindow: true })`，以有效 `tab.id` 作为注入目标；只有明确受限 URL 才返回 `RESTRICTED_URL`。
- `tab.url` 缺失不再直接判为“不支持扫描”；普通 HTTP/HTTPS 页面进入桥接、注入和扫描流程。
- 扫描顺序改为：解析当前活动 `tabId` → PING 内容桥 → 无接收端时按依赖顺序注入 → 注入完成后再次 PING → 发送 SCAN 请求。
- 注入顺序为：`core.js`、`platform.js`、`structured-adapter.js`、`adapters.js`、`taobao-adapter.js`、`tmall-adapter.js`、`content-bridge.js`。
- `extension/content-bridge.js` 新增 `PROJECT_012_CONTENT_BRIDGE_PING`，并在 PING/SCAN 中检查核心依赖，注册逻辑保持幂等。

## 错误码

- `TAB_NOT_FOUND`：未取得可扫描活动标签页。
- `RESTRICTED_URL`：明确属于 Chrome 禁止注入的页面。
- `ACTIVE_TAB_ACCESS_MISSING`：当前页面缺少按需扫描授权或主机访问能力。
- `INJECTION_FAILED`：内容桥脚本注入失败。
- `BRIDGE_UNREACHABLE`：注入后内容桥仍不可达或消息接收端不存在。
- `BRIDGE_DEPENDENCY_MISSING`：内容桥缺少 core、平台识别、适配器注册或平台适配器依赖。
- `SCAN_FAILED`：内容桥已连接但扫描过程失败或返回结果无效。

## PASS：自动化验证

执行命令：

```text
node --test tests\m2-image-quality.test.js tests\m3-a-foundation.test.js tests\m3-b-image-workbench.test.js tests\m3-b-1-workbench-ux-classification.test.js
```

结果：`60/60 PASS`，`0` 个失败。

- M2：`18/18 PASS`
- M3-A：`11/11 PASS`
- M3-B：`11/11 PASS`
- M3-B.1：`20/20 PASS`

新增/更新测试覆盖：活动标签页使用 `lastFocusedWindow`；`tab.url` 缺失但 `tab.id` 有效时继续桥接；受限 URL；已有内容桥直接扫描；首次无接收端时注入并重试；注入文件顺序；注入后再扫描；`ACTIVE_TAB_ACCESS_MISSING`、`INJECTION_FAILED`、`BRIDGE_UNREACHABLE`、`BRIDGE_DEPENDENCY_MISSING`、`SCAN_FAILED` 错误码；内容桥注册幂等；页面 URL 变化清空旧结果；Manifest 权限和原生 Side Panel 布局不回归。

## PASS：安全和范围

- Manifest 实际权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- 未新增 `tabs`、`cookies`、`storage`、`host_permissions`、`webRequest`、`history` 或 `identity`。
- 未修改图片分类规则、淘宝/天猫适配器选择器、M2 低质量标记规则、Service Worker 下载协议或 Manifest 权限。
- 未恢复网页覆盖式工作台，未修改原生 Side Panel 布局。
- 未实现上传、后端、AI、评论、商品监控或新平台适配。

## NOT_RUN / FAILED 边界

- 真实 Chrome 重新加载扩展后再次点击“重新扫描”：`NOT_RUN`
- 真实淘宝页面是否成功返回 Side Panel 扫描结果：`NOT_RUN`
- 真实淘宝主图、详情图、Logo、推荐图和广告分类准确性：`FAILED/NOT_RUN`
- 真实淘宝噪声过滤和小图误判修复：`FAILED/NOT_RUN`
- 真实天猫页面分类准确性：`UNKNOWN/NOT_RUN`
- 真实下载、动态懒加载、跨域 iframe、CSP、防盗链、大量图片性能和其他网站兼容性：`NOT_RUN`

## 当前状态

M3-B.1 第 4 轮代码和本地自动化验证已完成，但真实 Chrome 重新扫描尚待用户复验。M3-B.1 仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不得关闭。
