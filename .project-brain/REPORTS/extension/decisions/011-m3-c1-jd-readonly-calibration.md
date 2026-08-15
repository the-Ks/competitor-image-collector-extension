---
type: project-brain-decision
project: "012"
id: "DEC-011"
status: "accepted"
date: "2026-08-10"
---

# DEC-011：M3-C.1A 京东只读 DOM 校准与权限组隔离

## 决策状态

本记录记录 M3-C.1A 的京东接入前置方式：先建立只读 DOM 校准工作流，不实现正式京东图片分类适配器。当前状态为 `IMPLEMENTED / AUTOMATED PASS / REAL_JD_DOM_CALIBRATION NOT_RUN`。

## 决策

- KNOWN：淘宝/天猫自动扫描权限与京东校准权限必须按平台组隔离。
- KNOWN：淘宝/天猫组继续使用 `*://*.taobao.com/*` 与 `*://*.tmall.com/*`，用于现有正式图片扫描链路。
- KNOWN：京东组仅使用 `https://item.jd.com/*`，仅用于本轮只读 DOM 校准样本导出。
- KNOWN：京东商品页在真实 selector 冻结前不得进入正式 `MAIN` / `DETAIL` / `OTHER` 分类规则，也不得复用淘宝/天猫适配器猜测分类。
- KNOWN：京东只读校准报告必须最小化、匿名化、隐私安全；不得保存完整 URL、完整 HTML、完整页面文本、Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## 实现边界

- KNOWN：Side Panel 用户点击“允许京东只读校准”时直接请求 `https://item.jd.com/*` optional host permission，并用 `permissions.contains()` 验证结果。
- KNOWN：Service Worker 负责京东校准页面注入和消息链路，执行 `PING → 注入 jd-calibration.js → PING → COLLECT`。
- KNOWN：Side Panel 不直接执行页面注入或 `tabs.sendMessage()`；它只发送页面状态、校准请求和导出请求给 Service Worker。
- KNOWN：`jd-calibration.js` 是校准桥，不是正式平台适配器；它只读取结构证据，不进行商品图片分类。

## 后续边界

- UNKNOWN：真实京东商品页 MAIN/DETAIL/OTHER selector、推荐区排除规则和跨商品通用性仍未确认。
- KNOWN：至少 3 份真实京东校准 JSON 样本收集并人工确认前，不进入 `M3-C.1B` 京东正式分类规则实现。
- KNOWN：本决策不扩大到 1688、拼多多、Amazon 或其他平台。