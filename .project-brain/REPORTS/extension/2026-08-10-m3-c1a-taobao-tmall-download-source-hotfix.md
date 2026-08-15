---
type: project-brain-report
project: "012"
status: "verified"
date: "2026-08-10"
---

# M3-C.1A 淘宝/天猫下载来源热修复验证

## 真实 Chrome 发现

- KNOWN：京东 M3-C.1A 风控误报热修复已由用户在真实 Chrome 复测通过，当前平台为 `JD`，当前模式为 `京东只读 DOM 校准`，权限状态为 `GRANTED`，校准状态为 `READY_FOR_EXPORT`，Selector 冻结为 `否`。
- KNOWN：用户已成功导出 `jd_dom_calibration_report.v1.20260810063123.json` 并人工核验：`schema_version = 1`、`stage = M3-C.1A_JD_READONLY_DOM_CALIBRATION`、`page_type = JD_PRODUCT_UNCALIBRATED`、`host = item.jd.com`、`pathname_pattern = /:file.html`、`risk_state = NONE_DETECTED`、`privacy.validation.ok = true`、`privacy.truncated = false`。
- KNOWN：该京东 JSON 中 `image_candidate_counts.total_image_elements = 101`、`sampled_count = 101`、`visible_count = 72`、`candidate_groups = 20`、`image_candidates = 101`；Side Panel 显示“采样元素 106”与 JSON sampled_count 101 的差异仅记录为显示口径差异，不改写报告数据。
- KNOWN：本轮京东状态记录为 `M3-C.1A RISK DETECTION HOTFIX REAL CHROME RETEST = PASS`、`REAL JD DOM CALIBRATION = SAMPLE_EXPORTED_PENDING_MULTI_SAMPLE_ANALYSIS`、`JD candidate_export_count = 1`、`JD report valid_sample_count = 0`、`REAL JD SELECTOR FROZEN = false`。
- KNOWN：同一轮真实 Chrome 发现淘宝/天猫下载回归：淘宝页面识别、分类、预览、分组和选择均正常，用户选择 5 张主图后点击“保存选中图片”返回“下载请求缺少页面来源。”；用户报告天猫相同。

## 根因

- KNOWN：下载消息的旧协议没有显式页面来源字段；`extension/sidebar.js` 只发送 `PROJECT_012_DOWNLOAD_SELECTED` 和候选图片列表。
- KNOWN：`extension/service-worker.js` 的消息监听仍要求 `sender.tab.id` 作为页面来源；该假设适用于网页内容脚本消息，不适用于 Chrome 原生 Side Panel 的 `chrome.runtime.sendMessage()`。
- KNOWN：淘宝和天猫共用同一个 Side Panel 保存按钮、下载消息类型和 Service Worker 下载校验，因此同时受影响。
- KNOWN：扫描结果仍可显示，是因为扫描链路已通过 `PROJECT_012_SCAN_AUTHORIZED_TAB` 在 Service Worker 内绑定 tab 并返回 collection；但下载链路没有沿用该扫描快照来源。

## 修复

- KNOWN：下载请求新增内部运行时协议 `message.source`，只由 Side Panel 从当前已接受扫描快照生成。
- KNOWN：`message.source` 包含 `tabId`、可选 `windowId`、`pageUrl`、`platform`、`scanGeneration`；完整 `pageUrl` 仅用于扩展内部校验，不写入日志、错误提示、导出报告或第二大脑。
- KNOWN：Service Worker 下载前校验来源：来源缺失继续 fail closed；来源平台必须为 `TAOBAO` 或 `TMALL` 且与来源 URL 匹配；当前活动 tab 必须等于来源 `tabId`；当前页面 identity 必须仍等于扫描快照；当前活动页平台必须仍与来源平台一致。
- KNOWN：跨标签页、同标签页导航、平台不匹配、JD 或其他非淘宝/天猫来源都会拒绝图片下载并要求重新扫描。
- KNOWN：本轮未修改淘宝/天猫图片分类 selector、京东 selector、京东报告 schema、PING → 注入 → PING → SCAN 顺序、下载文件命名、图片去重、选择状态语义或 Manifest 权限。

## 自动化验证

- KNOWN：修改前基线完整测试为 `136/136 PASS`。
- KNOWN：修改后完整测试为 `141/141 PASS`。
- KNOWN：新增/调整测试覆盖：淘宝保存消息携带合法来源、天猫保存消息携带合法来源、Service Worker 合法淘宝/天猫请求会调用 `chrome.downloads.download`、下载调用数匹配选择数、未选择图片不发送下载请求、缺失来源拒绝、平台不匹配拒绝、跨标签页拒绝、同 tab 导航后拒绝、迟到扫描结果不覆盖新来源、重新扫描使用新快照、JD 校准模式不产生图片下载候选。
- KNOWN：京东只读校准与风险检测回归测试继续通过；京东校准结果仍不产生正式 `MAIN` / `DETAIL` / `OTHER`。
- KNOWN：Manifest 权限保持 `activeTab`、`scripting`、`downloads`、`sidePanel`；`optional_host_permissions` 保持 `*://*.taobao.com/*`、`*://*.tmall.com/*`、`https://item.jd.com/*`；无 `host_permissions`。
- KNOWN：敏感 API 扫描未发现 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或远程遥测读取。

## 状态边界

- KNOWN：`TAOBAO/TMALL DOWNLOAD HOTFIX AUTOMATED TEST = 141/141 PASS`。
- KNOWN：`TAOBAO/TMALL DOWNLOAD HOTFIX REAL CHROME RETEST = NOT_RUN`。
- KNOWN：本轮没有访问真实网站、没有控制真实 Chrome、没有执行真实下载、没有导出或提交完整页面 URL/图片 URL/DOM/HTML/人工标注 JSON。
- UNKNOWN：真实 Chrome 中淘宝/天猫保存选中图片是否已恢复，需要用户重新加载扩展后在真实商品页复测确认。
- UNKNOWN：京东正式 MAIN/DETAIL/OTHER selector 仍未冻结，必须等待更多真实京东校准样本后再进入 `M3-C.1B`。
