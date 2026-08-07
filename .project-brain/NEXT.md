---
type: project-brain-next
project: "012"
status: "m3-b-1-active-tab-grant-automated-pass-manual-acceptance-failed-m2-m3-a-m3-b-open"
---

# 下一步

## 当前状态

M1 已于 2026-08-05 按冻结标准关闭。M2 生产代码已实现，本地自动化测试 `18/18` 通过，但 M2 人工复验和真实误判边界仍为 `NOT_RUN`，M2 尚未关闭。

M3-A 基础代码已实现并通过本地自动化回归，但其本地 Fixture、普通商品页、受限页面和真实下载人工验收仍为 `NOT_RUN`，M3-A 尚未关闭。

M3-B 图片采集工作台和淘宝保守适配器代码已实现，本地自动化总计 `40/40` 通过，但新版本 Chrome、Fixture 和真实淘宝商品页人工验证尚未执行，M3-B 尚未关闭。

M3-B.1 已迁移到 Chrome 原生 Side Panel。用户真实 Chrome 人工验收确认原生 Side Panel 打开和网页并排为 `PASS`；第 4 轮后活动标签页识别和受限页面判断为 `PASS`，但 activeTab 临时授权入口为 `FAIL`，真实页面显示 `ACTIVE_TAB_ACCESS_MISSING`。本轮已将扫描入口绑定到 `chrome.action.onClicked(tab)` 的授权 tabId，并完成本地自动化回归 `64/64 PASS`。真实 Chrome 重新扫描仍为 `NOT_RUN`，M3-B.1 状态仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，尚未关闭。

## 下一阶段优先级

1. 由用户在本地 Chrome 重新加载扩展，保持淘宝商品页为当前活动标签页，点击扩展工具栏图标打开或聚焦原生 Side Panel，并点击“重新扫描”复验 activeTab 授权入口修复。
2. 若仍显示 `ACTIVE_TAB_ACCESS_MISSING` 或其他错误，记录顶部错误通知中的稳定错误码、中文原因和诊断信息；不得再让用户重复第 4 轮已经排除的普通操作步骤，也不得把普通淘宝页失败简单记录为“不支持扫描”。
3. 若扫描成功，再继续本地 Fixture 和真实淘宝商品页的 Side Panel 分组、低质量开关、筛选、选择、预览、六方向拖拽和通知行为人工复验。
4. 真实淘宝分类准确性和噪声过滤仍按 `FAILED/NOT_RUN` 记录，只有用户提供新的真实页面证据后才能更新。
5. 后续再验证 `detail.tmall.com`、标签页切换/URL 变化清空旧结果、受限页面错误、单张/批量下载反馈和 Chrome 多文件下载提示。
6. 用户完成人工验收并单独授权前，不关闭 M2、M3-A、M3-B 或 M3-B.1，不进入下一平台适配。

## 当前仍为 UNKNOWN

- 正式项目名称。
- 不同版本真实淘宝 DOM 与现有保守选择器的长期稳定性。
- 淘宝主图/详情图在真实页面中的完整准确率、动态懒加载完整率、跨域 iframe、CSP、防盗链和大量图片性能。
- 其他平台的首期接入顺序和专属分类规则。
- 旧 Popup 资产与原生 Side Panel 的长期状态共享方式；当前 Side Panel 页面已成为工作台入口，旧 Popup 不再是工具栏默认入口。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权方式和交互方式。

## M3-B.1 人工验收状态：FAILED / NOT_RUN

- Chrome 原生 Side Panel 的打开、网页缩小、Chrome 宽度调整、关闭恢复、暗色界面、原比例长图瀑布流、失败占位、卡片悬浮层、整图选择和预览的实际表现仍为 `NOT_RUN`。
- 真实淘宝/天猫主图、详情图、Logo、推荐和广告分类准确性记录为 `FAILED/NOT_RUN`；不得以本地 Fixture 或 Node 测试替代真实页面证据。
- MAIN/DETAIL/OTHER 六方向拖拽、卡片聚焦后的选择/预览、分类/筛选/选择/下载状态保留。
- Side Panel 顶部通知、空闲通知隐藏、错误关闭、扫描通信失败后的 busy 结束和受限页面错误可见性。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。

## 当前仍为 NOT_RUN

- 新版本工作台在 Chrome、本地 Fixture 和真实淘宝商品页中的人工交互。
- 真实淘宝主图、详情图、推荐图、Logo 和评价图分类准确性。
- 单张、批量、部分失败和状态未确认的真实下载表现。
- 动态懒加载、其他网站兼容性、跨域 iframe、CSP、防盗链和大量图片页面性能。
- Chrome 具体版本、Windows 具体版本、多文件下载提示和“下载前询问保存位置”设置。
- M2 的 Popup/真实商品页人工复验与 M3-A 的原有人工验收项目。

## 范围约束

- 不进入后端、数据库、服务端存储/分析、AI 服务、服务器部署或运维。
- 不实现云端上传、评论下载、AI 评论分析、页面整改建议或商品监控。
- 不实现淘宝之外的平台专属适配器，不访问真实电商页面，不操作用户浏览器，不读取敏感登录信息。
- 不再扩大 Manifest 权限；当前权限仅为 `activeTab`、`scripting`、`downloads`、`sidePanel`，不读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
