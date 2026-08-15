---
type: project-brain-decision
project: "012"
id: "DEC-007"
status: "accepted"
date: "2026-08-06"
---

# DEC-007：M3-A 注入、界面隔离与消息边界实现

## 决策状态

这是 M3-A 首轮实现记录。它记录已授权实现的基础层方案，不代表 M3-A 已通过人工验收或关闭；M2 仍开放。

## KNOWN：已落地的实现

- 旧 Popup 保留为兼容和回退入口，并新增用户主动触发的“打开页面侧边浮窗”入口。
- 共享图片发现、URL 去重、M2 疑似极小装饰图分类、候选处理和下载文件名逻辑位于 `extension/core.js`，Popup 和侧边浮窗共用这些逻辑。
- 页面注入使用一个稳定 ID 为 `project-012-ecommerce-sidebar-host` 的普通 DOM 宿主节点；浮窗 DOM 和样式位于 `open` Shadow Root 内。重复注入复用已有实例并展开。
- 平台识别使用安全的 hostname 边界匹配，输出已识别平台或 `UNKNOWN`、hostname、匹配域名和非敏感原因；不读取登录态。
- 适配器注册表提供 `id`、`platforms`、`canHandle(context)` 和 `collect(context)` 最小契约。本次不注册任何真实平台专属图片适配器；未命中、拒绝或异常时回退到 `GENERIC_FALLBACK` 并保留 warning。
- 侧边浮窗不直接调用 `chrome.downloads`。固定消息 `PROJECT_012_DOWNLOAD_SELECTED` 经 `chrome.runtime` 发送到 Service Worker，由 Service Worker 校验页面来源、图片 URL、项目相对文件名并逐项返回成功、失败或未确认状态。
- Manifest 仍为 Manifest V3，权限仍只有 `activeTab`、`scripting`、`downloads`；未新增长期主机权限或远程脚本。

## INFERRED：本轮实现的适用边界

- 普通 DOM 宿主 + `open` Shadow DOM 可降低页面 CSS 和命名冲突，但不是安全边界；页面删除宿主、CSP、iframe 和页面生命周期仍需人工验证。
- M3-A 首轮浮窗维护自己的页面内存状态，不与 Popup 共享完整选择状态；长期状态共享方式仍需后续决定。

## UNKNOWN：仍需决定或验证

- 第一优先平台、平台专属选择器、真实适配器接入顺序和平台商品页语义。
- 长期最终界面隔离方案、Popup 与浮窗的完整状态共享方式。
- Chrome、Fixture、普通商品页、受限页面和真实下载的人工验证结果。

## 非目标

- 不实现平台专属图片选择器、云端/HTTP 上传、后端、评论、AI、商品监控、自动登录、风控绕过或任何敏感登录信息读取。
- 不关闭 M2 或 M3-A，不修改或合并 `main`，不因通用兜底结果伪造主图或详情图分类。
