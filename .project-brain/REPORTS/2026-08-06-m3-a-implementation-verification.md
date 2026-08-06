---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "implementation-verification"
---

# M3-A 电商侧边浮窗基础架构实现与本地自动化验证报告

## 报告状态

M3-A 首轮代码和本地自动化验证已完成，但 Chrome、Fixture、普通商品页、受限页面和真实下载人工验证均为 `NOT_RUN`，因此 M3-A 尚未关闭。M2 仍开放。

## 验证基线

- 项目：012
- 分支：`codex/m2-image-quality-hardening`
- 实现前 HEAD：`2af76c692eadd658d11184389f385d5bf57ac8e0`
- `origin/main`：`bc5d0efd8232a91a9ca65cfe10277bb40cbf2ceb`
- 本次未运行 Chrome，不访问真实电商网站，不读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## PASS：实现与离线验证

- Manifest 仍为 Manifest V3；实际权限仍只有 `activeTab`、`scripting`、`downloads`。
- Popup 仍可作为旧入口；新增按钮通过用户点击按需注入本地 `core.js`、`platform.js`、`adapters.js` 和 `sidebar.js`。
- 共享 `core.js` 保留 M1 图片发现、绝对 URL 去重、来源和尺寸字段、M2 分类及下载文件命名语义。
- `platform.js` 使用 hostname 边界匹配识别 DEC-005 记录的平台域名；未知域名和非 HTTP/HTTPS 页面返回 `UNKNOWN`，不读取登录态。
- `adapters.js` 提供最小注册表；本次没有真实平台专属适配器。未命中、拒绝或异常时进入 `GENERIC_FALLBACK` 并保留 warning，不删除候选或伪造主图/详情图分类。
- `sidebar.js` 创建唯一稳定宿主 `project-012-ecommerce-sidebar-host`，使用 `open` Shadow DOM，支持展开/收起、扫描、疑似图片显示开关、选择和状态展示；重复注入复用已有实例。
- `service-worker.js` 承载浮窗下载消息边界，校验来源、协议和文件名，并逐项返回 `success`、`failed` 或 `unconfirmed`；浮窗本身不直接调用 `chrome.downloads`。
- JavaScript 语法检查通过：`extension/core.js`、`popup.js`、`platform.js`、`adapters.js`、`sidebar.js`、`service-worker.js` 和两个测试文件。
- Manifest JSON 解析、权限范围、远程脚本/上传逻辑和敏感值形态离线检查通过；`git diff --check` 通过。

## PASS：自动化测试

执行命令：

```text
node --test tests/m2-image-quality.test.js tests/m3-a-foundation.test.js
```

- 总计 `29/29 PASS`。
- 原有 `tests/m2-image-quality.test.js`：`18/18 PASS`，未删除、跳过或减少。
- 新增 `tests/m3-a-foundation.test.js`：`11/11 PASS`，覆盖共享入口一致性、平台识别边界、适配器注册和回退、浮窗状态/唯一宿主、Shadow DOM选择、下载消息校验、最终状态和无页面来源拒绝。
- 测试使用 Node 内置 `node:test`、`assert/strict` 和可控 Chrome API mock；没有真实下载或网络请求。

## NOT_RUN：等待用户人工验证

- 在 Chrome 中加载/重新加载扩展，确认旧 Popup 仍可发现、选择和下载图片。
- 在本地 Fixture 中通过 Popup 打开页面侧边浮窗，验证展开、收起和重复注入不产生第二个浮窗。
- 在本地 Fixture 中验证通用兜底图片发现、M2 疑似装饰图标记、单张/批量下载和逐项反馈。
- 在用户控制的普通商品页面验证一次浮窗、通用发现、正常图片筛选选择和下载结果。
- 在受限页面验证浮窗不能注入时的明确错误提示。
- M2 原有 Popup 人工复验、真实商品页小尺寸装饰图标记和 3 张图片下载逐项确认。

## UNKNOWN：尚未决定或证据不足

- 第一优先平台、平台专属选择器、真实平台适配器和接入顺序。
- Chrome 具体版本、Windows 具体版本、真实商品页 URL 和真实人工验证结果。
- 页面 CSP、跨域 iframe、closed Shadow DOM、宿主被页面删除和大图片页面性能的实际表现。

## 用户人工验收清单（本报告不代表已执行）

1. 在 `chrome://extensions` 开启开发者模式，加载 `D:\work\012\extension` 并确认没有 Manifest 错误。
2. 打开本地 Fixture，确认旧 Popup 仍能扫描、显示候选、勾选并保存图片。
3. 在同一 Fixture 打开 Popup，点击“打开页面侧边浮窗”。
4. 确认浮窗显示“图片采集”、平台信息和“当前使用通用发现模式”，并验证展开/收起。
5. 再次点击入口，确认已有浮窗被复用，不出现第二个浮窗。
6. 点击浮窗“扫描当前页面”，确认候选展示、疑似标记、显示/隐藏疑似图片和选择数量变化。
7. 选择单张和多张图片，点击“保存选中图片”，记录成功、失败和状态未确认数量。
8. 在用户控制的普通商品页重复一次扫描、筛选、选择和至少 3 张下载验证；不记录账号、Cookie、Token 或商品 URL。
9. 在受限页面尝试打开浮窗，记录实际错误提示；不得把 Popup 失败写成扩展整体失败。
10. 完成后记录截图和实际结果，再决定是否授权关闭 M3-A；在此之前不得进入第一平台适配器开发。
