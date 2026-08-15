---
type: project-brain-decision
project: "012"
id: "DEC-010"
status: "accepted"
date: "2026-08-06"
---

# DEC-010：M3-B.1 迁移到 Chrome 原生 Side Panel

## 决策状态

本记录记录 M3-B.1 第 3 轮对工作台承载方式的实现澄清。它不代表真实 Chrome、Fixture 或真实电商页面人工验收通过；当前状态为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`。

## 与既有决策的关系

- 本记录取代 M3-B.1 早期实现中“网页固定覆盖层 + 普通 DOM 宿主 + open Shadow DOM 作为工具栏工作台入口”的实现路径。
- DEC-009 中关于淘宝/天猫范围、明确 DOM 证据分类、`OTHER` 回退、低质量候选只标记不删除、图片选择、图片预览、人工分类、安全边界和不进入上传/后端/监控的产品原则继续保留。
- DEC-009 仍保留为上一轮 M3-B.1 交互冻结和历史实现记录；本记录是当前工作台承载与通信边界的后续实现决策，不修改其历史正文。
- DEC-008、DEC-007 和 DEC-006 的 M3-B/M3-A 历史范围与验证记录继续保留；本轮只把当前实现入口迁移到 Chrome 原生 Side Panel。

## KNOWN：当前实现边界

- Manifest V3 使用 `sidePanel` 权限和 `side_panel.default_path = "side-panel.html"`；Service Worker 配置 `openPanelOnActionClick: true`；action 不再使用 `default_popup`。
- `side-panel.html` 承载图片工作台；用户点击“重新扫描”后，`side-panel.js` 按需向当前活动标签页注入 `content-bridge.js`，通过 `PROJECT_012_SCAN_PAGE` 消息获取结果。
- 内容桥复用现有 core、平台识别、淘宝/天猫适配器、通用回退和 M2 分类；不读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
- 网页覆盖层、网页固定宿主和网页内 Shadow DOM 工作台不再是当前入口；Side Panel 页面内保留图片卡片、预览、选择、分类、筛选和本地下载能力。
- MAIN、DETAIL、OTHER 三组卡片均可拖拽到三组目标，支持六方向双向分类；分类写入 `classificationSource: "MANUAL"`，不改变 URL、来源、尺寸、格式、域名和选择状态。
- 标签页切换和当前标签页 URL 变化会清理旧候选；通信失败必须结束 busy 状态并显示错误通知。

## NOT_RUN：人工验证边界

- 新版 Chrome Side Panel 的打开、网页缩小、Chrome 宽度调节、关闭恢复、拖拽、预览、通知、扫描和下载仍为 `NOT_RUN`。
- 本地 Fixture 的实际 Side Panel 交互、真实 `item.taobao.com`/`detail.tmall.com` 分类准确性、动态懒加载和其他网站兼容性仍为 `NOT_RUN`；真实淘宝分类沿用 `FAILED/NOT_RUN`，不得宣布通过。
