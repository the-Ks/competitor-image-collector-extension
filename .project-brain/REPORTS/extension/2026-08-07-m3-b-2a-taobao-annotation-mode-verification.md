---
type: project-brain-report
project: "012"
date: "2026-08-07"
status: "implementation-verification"
---

# M3-B.2A 淘宝全量候选图片人工标注模式验证报告

## 报告结论

本轮新增“全部候选 / 标注模式”，用于在不继续猜测淘宝主图、详情图或噪声规则的前提下，把当前扫描结果中的全部唯一候选完整展示给用户人工标注，并导出脱敏 JSON 报告。Node 自动化回归为 `68/68 PASS`。

本轮没有修改淘宝主图分类规则、详情图分类规则、Logo/噪声过滤规则、activeTab 授权链路、PING → 注入 → PING → SCAN 顺序、Manifest 权限或现有图片下载协议。真实 Chrome 标注和 JSON 导出仍为 `NOT_RUN`。

## 验证基线

- 项目：012
- 分支：`codex/m3-b-1-workbench-ux-classification`
- 本轮开始 HEAD：`b2ca5a046ff05c5f466c55c70cf9fde487d904c8`
- 浏览器：未由 Codex 运行；真实 Chrome 反馈来自用户人工验收
- 操作系统：Windows，具体版本 `UNKNOWN`
- Node.js：`v24.15.0`
- 本轮未访问真实网站，未控制 Chrome，未产生真实图片下载，未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。

## 用户人工验收事实

- 用户已在真实 Chrome 中重新加载扩展，并在淘宝商品页完成扫描。
- Side Panel 显示：`当前平台：TAOBAO`。
- Side Panel 显示：`当前模式：淘宝页面适配`。
- 自动分类结果：主图 `0` 张，详情图 `0` 张，其他/未分类 `44` 张。
- 未再出现 `ACTIVE_TAB_ACCESS_MISSING`。
- 截图中已出现淘宝 Logo 等明显噪声图。

状态更新：

- activeTab 授权入口：`MANUAL PASS`
- 真实 Chrome 重新扫描：`MANUAL PASS`
- 真实淘宝分类：`MANUAL FAILED`
- 真实淘宝噪声过滤：`MANUAL FAILED`

证据来源为用户提供的人工验收截图和反馈；本轮没有将截图归档到仓库，也不记录真实商品 URL 或账号信息。

## 实现范围

- 在现有 Chrome 原生 Side Panel 图片工作台中新增“全部候选 / 标注模式”入口。
- 标注模式按当前扫描结果原始顺序显示 `state.candidates` 中全部唯一候选，不使用普通视图的 `MAIN` / `DETAIL` / `OTHER` 分组结果作为显示边界。
- 标注模式不受右侧普通筛选、低质量图片开关或当前选择状态过滤；因此自动分类为 `OTHER` 的 44 张候选仍可全部展示。
- 每张候选显示稳定编号 `#001`、`#002`、`#003`……，编号和 `candidateId` 仅在当前扫描结果内保持稳定。
- 每张候选卡片显示缩略图、自然尺寸或可用尺寸、自动分类、当前人工标注、来源域名和发现来源摘要。
- 人工标注为四选一：`MAIN` / 主图、`DETAIL` / 详情图、`NOISE` / 噪声/排除、`UNKNOWN` / 暂不确定；默认值为 `UNKNOWN`。
- 人工标注与原下载勾选状态独立；标注主图或详情图不会自动选择或下载图片。
- 新扫描、清空结果、标签页切换或页面 URL 变化清空旧候选时，同时清空旧人工标注，避免把旧商品页标注套到新页面。

## JSON 标注报告

新增导出消息类型：

```text
PROJECT_012_EXPORT_ANNOTATION_REPORT
```

导出流程：

```text
Side Panel 标注模式
→ buildAnnotationReport()
→ chrome.runtime.sendMessage()
→ Service Worker
→ chrome.downloads.download(data:application/json)
```

建议保存文件名：

```text
competitor-images/{date}/taobao-image-labels-{timestamp}.json
```

每个候选包含：

- `candidateId`
- `displayIndex`
- `manualLabel`
- `automaticCategory`
- `naturalWidth`
- `naturalHeight`
- `sourceDomain`
- `safeImageUrl`
- `discoverySource`
- `domEvidence`

脱敏边界：

- `safeImageUrl` 移除用户名、密码、query 和 fragment。
- 页面 URL 同样移除 query 和 fragment。
- `domEvidence` 只保留结构证据：标签名、发现属性名、必要 class/id/role/context 摘要、scope、occurrenceCount、自然尺寸、渲染尺寸和有效尺寸。
- 不导出完整 HTML、完整页面文本、`rawValue`、Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。
- 不上传报告，不加入遥测或远程接口，不新增 `storage` 或剪贴板权限。

## PASS：自动化验证

执行命令：

```text
node --test tests\m2-image-quality.test.js tests\m3-a-foundation.test.js tests\m3-b-image-workbench.test.js tests\m3-b-1-workbench-ux-classification.test.js
```

结果：`68/68 PASS`，`0` 个失败。

- M2：`18/18 PASS`
- M3-A：`11/11 PASS`
- M3-B：`11/11 PASS`
- M3-B.1 / M3-B.2A：`28/28 PASS`

新增测试覆盖：

- 标注模式显示扫描结果中的全部唯一候选。
- 自动分类为 `OTHER` 的 44 张图片仍能全部展示。
- 普通筛选不会减少标注模式候选数量。
- 编号和 `candidateId` 在当前扫描结果内稳定。
- 四种人工标记互斥。
- 人工标记不改变下载选择状态。
- 统计数量正确。
- 导出报告包含全部候选。
- 导出报告中的人工标记准确。
- URL 导出前移除 query 和 fragment。
- 报告不包含敏感查询参数、完整 HTML、完整页面文本或被识别为敏感的 DOM 证据。
- 页面或授权 tabId 变化后旧标注随旧候选清除。
- 原生 Side Panel 布局、六方向拖拽、activeTab 授权和扫描桥接测试不回归。
- Manifest 权限保持不变。

## PASS：安全和范围

- Manifest 实际权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- 未新增 `tabs`、`cookies`、`storage`、`host_permissions`、`optional_host_permissions`、`webRequest`、`history` 或 `identity`。
- 未修改 `manifest.json`。
- 未修改淘宝/天猫适配器分类规则。
- 未新增 Logo、广告、推荐图或其他噪声过滤规则。
- 未修改 `scan-bridge.js`、activeTab 授权上下文、PING/注入/PING/SCAN 顺序或内容桥协议。
- 未恢复网页覆盖式工作台。
- 未实现上传、后端、AI、评论、商品监控或新平台适配。

## NOT_RUN / FAILED 边界

- 真实 Chrome 中进入“全部候选 / 标注模式”：`NOT_RUN`
- 真实 Chrome 中对 44 张候选逐项标注：`NOT_RUN`
- 真实 Chrome 中导出 JSON 标注报告：`NOT_RUN`
- 真实淘宝主图、详情图、Logo、推荐图和广告分类准确性：`MANUAL FAILED`
- 真实淘宝噪声过滤：`MANUAL FAILED`
- 真实天猫页面分类准确性：`UNKNOWN/NOT_RUN`
- 真实下载、动态懒加载、跨域 iframe、CSP、防盗链、大量图片性能和其他网站兼容性：`NOT_RUN`

## 当前状态

M3-B.2A 已完成本地实现和自动化验证，等待用户在真实 Chrome 中重新加载扩展、扫描当前淘宝链接、进入标注模式、完成人工标注并导出 JSON 报告。下一轮应基于该报告和脱敏 DOM 证据校准淘宝分类规则；在报告提供前不得修改淘宝分类或噪声规则。
