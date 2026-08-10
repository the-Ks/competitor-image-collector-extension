---
type: project-brain-home
project: "012"
status: "m3-b-1-implemented-awaiting-manual-frontend-only"
---

# 项目 012 第二大脑

这是项目 012 的独立知识库和 Obsidian 入口。这里只记录项目 012 的事实、边界、正式决策和可验证资料，不得引入其他项目的技术细节。

## 当前主方向

- KNOWN：项目 012 的正式产品方向是面向国内及跨境主流电商平台的运营侧边栏插件。
- KNOWN：长期架构方向是“通用核心 + 平台适配器 + 通用兜底”。
- KNOWN：长期界面形态是网页内注入的侧边浮窗，不等同于 Chrome 原生 Side Panel API。
- KNOWN：第一个核心模块是图片采集。
- KNOWN：平台按优先级逐步接入，不要求第一版同时支持全部平台。
- KNOWN：项目仍只开发 Google Chrome 浏览器插件前端；不开发后端、数据库、服务端存储或分析、AI 服务、服务器部署或运维。
- KNOWN：现有通用图片发现能力作为通用兜底保留，M1/M2 历史成果和验证记录不被本次方向迁移改写。

详细架构边界见 [[ARCHITECTURE|架构方向]]，产品方向决策见 [[DECISIONS/005-ecommerce-platform-product-direction|DEC-005]]。

## 入口

- [[CURRENT|当前事实]]
- [[SCOPE|当前范围]]
- [[FROZEN|冻结边界]]
- [[NEXT|下一步]]
- [[ARCHITECTURE|架构方向]]
- [[WRITE_POLICY|写入规则]]
- [[DECISIONS/README|正式决策]]
- [[DECISIONS/001-browser-extension-architecture|DEC-001：历史产品概念架构]]
- [[DECISIONS/002-generic-image-discovery-mvp|DEC-002：通用网页图片发现与本地保存 M1]]
- [[DECISIONS/003-frontend-only-project-boundary|DEC-003：纯 Chrome 插件前端范围]]
- [[DECISIONS/004-image-quality-hardening|DEC-004：M2 通用图片候选质量加固]]
- [[DECISIONS/005-ecommerce-platform-product-direction|DEC-005：电商平台运营侧边栏产品方向]]
- [[DECISIONS/009-m3-b-1-workbench-ux-classification|DEC-009：M3-B.1 真实商品分类与图片工作台交互修正]]
- [[DECISIONS/011-m3-c1-jd-readonly-calibration|DEC-011：M3-C.1A 京东只读 DOM 校准与权限组隔离]]
- [[REPORTS/README|报告]]
- [[SOURCES/README|来源]]
- [[ARCHIVE/README|归档]]
