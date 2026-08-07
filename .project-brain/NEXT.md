---
type: project-brain-next
project: "012"
status: "m3-b-2a-annotation-mode-implemented-awaiting-user-label-report"
---

# 下一步

## 当前状态

M1 已于 2026-08-05 按冻结标准关闭。M2 生产代码已实现，本地自动化测试 `18/18` 通过，但 M2 人工复验和真实误判边界仍为 `NOT_RUN`，M2 尚未关闭。

M3-A 基础代码已实现并通过本地自动化回归，但其本地 Fixture、普通商品页、受限页面和真实下载人工验收仍为 `NOT_RUN`，M3-A 尚未关闭。

M3-B 图片采集工作台和淘宝保守适配器代码已实现，本地自动化总计 `40/40` 通过，但新版本 Chrome、Fixture 和真实淘宝商品页人工验证尚未执行，M3-B 尚未关闭。

M3-B.1 已迁移到 Chrome 原生 Side Panel。用户真实 Chrome 人工验收确认原生 Side Panel 打开和网页并排为 `PASS`；第 5 轮后 activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。当前真实淘宝页扫描结果为 `TAOBAO / 淘宝页面适配 / 主图0 / 详情图0 / 其他44`，因此真实淘宝分类为 `MANUAL FAILED`，真实淘宝噪声过滤为 `MANUAL FAILED`。

M3-B.2A 已实现“全部候选 / 标注模式”和 JSON 标注报告导出，本地自动化回归 `68/68 PASS`。真实 Chrome 中打开标注模式、人工标记 44 张候选并导出 JSON 报告仍为 `NOT_RUN`；必须等待用户提供标注报告后，才能开始下一轮淘宝分类规则校准。

## 下一阶段优先级

1. 用户在 Chrome 扩展管理页重新加载当前扩展，保持当前淘宝商品页为活动标签页，点击扩展工具栏图标打开或聚焦原生 Side Panel。
2. 点击“重新扫描”，确认仍显示 `当前平台：TAOBAO`、`当前模式：淘宝页面适配`，并产生当前商品页候选列表。
3. 点击“全部候选 / 标注模式”，逐项查看全部候选编号 `#001`、`#002`、`#003`……，将候选标为“主图”“详情图”“噪声/排除”或“暂不确定”。
4. 点击“导出标注报告”，保存 `taobao-image-labels-{timestamp}.json`；将该 JSON 报告提供给下一轮任务。
5. 下一轮只能根据用户导出的标注结果和脱敏 DOM 证据校准淘宝分类规则；在此之前，不修改淘宝主图/详情图规则，不新增 Logo 或噪声过滤规则。
6. 后续再验证 `detail.tmall.com`、标签页切换/URL 变化清空旧结果、受限页面错误、单张/批量下载反馈和 Chrome 多文件下载提示。
7. 用户完成人工验收并单独授权前，不关闭 M2、M3-A、M3-B 或 M3-B.1，不进入下一平台适配。

## 当前仍为 UNKNOWN

- 正式项目名称。
- 不同版本真实淘宝 DOM 与现有保守选择器的长期稳定性。
- 淘宝主图/详情图在真实页面中的完整准确率；当前一页已确认自动分类失败，具体可修正规则必须等待标注报告归纳。
- 其他平台的首期接入顺序和专属分类规则。
- 旧 Popup 资产与原生 Side Panel 的长期状态共享方式；当前 Side Panel 页面已成为工作台入口，旧 Popup 不再是工具栏默认入口。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权方式和交互方式。

## M3-B.1 人工验收状态：FAILED / NOT_RUN

- Chrome 原生 Side Panel 的打开和网页并排已为 `MANUAL PASS`；activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。
- 真实淘宝主图、详情图、Logo、推荐和广告分类准确性记录为 `MANUAL FAILED`；不得以本地 Fixture 或 Node 测试替代真实页面证据。
- 真实淘宝噪声过滤记录为 `MANUAL FAILED`。
- M3-B.2A 标注模式在真实 Chrome 中的逐项标注和 JSON 导出为 `NOT_RUN`。
- MAIN/DETAIL/OTHER 六方向拖拽、卡片聚焦后的选择/预览、分类/筛选/选择/下载状态保留。
- Side Panel 顶部通知、空闲通知隐藏、错误关闭、扫描通信失败后的 busy 结束和受限页面错误可见性。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。

## 当前仍为 NOT_RUN

- M3-B.2A 标注模式在真实 Chrome 中的打开、逐项标注和 JSON 导出。
- 本地 Fixture、天猫真实页和其他商品页的人工交互。
- 单张、批量、部分失败和状态未确认的真实下载表现。
- 动态懒加载、其他网站兼容性、跨域 iframe、CSP、防盗链和大量图片页面性能。
- Chrome 具体版本、Windows 具体版本、多文件下载提示和“下载前询问保存位置”设置。
- M2 的 Popup/真实商品页人工复验与 M3-A 的原有人工验收项目。

## 范围约束

- 不进入后端、数据库、服务端存储/分析、AI 服务、服务器部署或运维。
- 不实现云端上传、评论下载、AI 评论分析、页面整改建议或商品监控。
- 不实现淘宝之外的平台专属适配器，不访问真实电商页面，不操作用户浏览器，不读取敏感登录信息。
- 不再扩大 Manifest 权限；当前权限仅为 `activeTab`、`scripting`、`downloads`、`sidePanel`，不读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
