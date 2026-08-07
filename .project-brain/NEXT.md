---
type: project-brain-next
project: "012"
status: "m3-b-2c-tmall-first-calibration-implemented-awaiting-real-page-reverification"
---

# 下一步

## M3-B.2C 下一步（2026-08-07）

M3-B.2C 已完成本地实现和自动化验证：天猫 `detail.tmall.com` 继续保持独立 `TMALL_IMAGE_ADAPTER` 身份，但复用淘宝系同构结构分类器。当前只允许记录为：天猫分类 `FIRST CALIBRATION IMPLEMENTED / MANUAL NOT_RUN`，天猫推荐商品排除 `FIRST CALIBRATION IMPLEMENTED / MANUAL NOT_RUN`，天猫跨商品通用性 `NOT_VERIFIED`。

下一步由用户在原天猫商品页重新加载扩展并复验：预期 5 张轮播缩略图进入 MAIN，16 张详情图进入 DETAIL，`#039/#040` 对应跨商品推荐保持 OTHER/低质量隐藏但在标注模式可见。复验前不得宣布天猫分类 `MANUAL PASS`，也不得扩展到其他天猫商品页或新增平台规则。

## 当前状态

M3-B.2B 淘宝图片分类首次校准已实现并完成本地自动化验证 `76/76 PASS`。真实人工标注报告已被只读核验，61 条记录按安全 URL 精确去重后应为 60 个唯一候选；真实淘宝分类和噪声过滤仍记录为 `MANUAL FAILED`，本轮代码完成后等待原商品页复验。

M1 已于 2026-08-05 按冻结标准关闭。M2 生产代码已实现，本地自动化测试 `18/18` 通过，但 M2 人工复验和真实误判边界仍为 `NOT_RUN`，M2 尚未关闭。

M3-A 基础代码已实现并通过本地自动化回归，但其本地 Fixture、普通商品页、受限页面和真实下载人工验收仍为 `NOT_RUN`，M3-A 尚未关闭。

M3-B 图片采集工作台和淘宝保守适配器代码已实现，本地自动化总计 `40/40` 通过，但新版本 Chrome、Fixture 和真实淘宝商品页人工验证尚未执行，M3-B 尚未关闭。

M3-B.1 已迁移到 Chrome 原生 Side Panel。用户真实 Chrome 人工验收确认原生 Side Panel 打开和网页并排为 `PASS`；第 5 轮后 activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。当前真实淘宝页扫描结果为 `TAOBAO / 淘宝页面适配 / 主图0 / 详情图0 / 其他44`，因此真实淘宝分类为 `MANUAL FAILED`，真实淘宝噪声过滤为 `MANUAL FAILED`。

M3-B.2A 已实现“全部候选 / 标注模式”和 JSON 标注报告导出；用户已提供并完成真实 JSON 标注导出，状态为 `MANUAL PASS`。本轮首次分类校准已根据该报告的最小 DOM 证据样本实现，但不宣布真实淘宝分类通过。

## 下一阶段优先级

1. 用户在原商品页重新加载扩展，点击工具栏图标打开或聚焦原生 Side Panel，再点击“重新扫描”。
2. 核对首次校准结果：#009–#013 为 MAIN；#022–#034 为 DETAIL；#035、#014–#015、#036–#048 保持 OTHER；明确 UI 噪声在普通模式隐藏、在标注模式仍可见；#016/#017 不再重复展示。
3. 确认正常图片仍可筛选、选择和本地下载；本轮不修改下载协议或 activeTab 桥接。
4. 真实商品页复验后，再选择 2–3 个不同淘宝商品页验证跨商品通用性；若出现误判，继续以人工标注和脱敏 DOM 证据校准。
5. 后续再验证 `detail.tmall.com`、标签页切换/URL 变化清空旧结果、受限页面错误、单张/批量下载反馈和 Chrome 多文件下载提示。
6. 用户完成人工验收并单独授权前，不关闭 M2、M3-A、M3-B 或 M3-B.1，不进入下一平台适配。

## 当前仍为 UNKNOWN

- 正式项目名称。
- 不同版本真实淘宝 DOM 与现有保守选择器的长期稳定性。
- 淘宝首次校准在原商品页和跨商品页面的实际准确率；当前代码只完成本地自动化验证。
- 其他平台的首期接入顺序和专属分类规则。
- 旧 Popup 资产与原生 Side Panel 的长期状态共享方式；当前 Side Panel 页面已成为工作台入口，旧 Popup 不再是工具栏默认入口。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权方式和交互方式。

## M3-B.1 人工验收状态：FAILED / NOT_RUN

- Chrome 原生 Side Panel 的打开和网页并排已为 `MANUAL PASS`；activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。
- 真实淘宝主图、详情图、Logo、推荐和广告分类准确性记录为 `MANUAL FAILED`；不得以本地 Fixture 或 Node 测试替代真实页面证据。
- 真实淘宝噪声过滤记录为 `MANUAL FAILED`。
- M3-B.2A 标注模式在真实 Chrome 中的逐项标注和 JSON 导出已为 `MANUAL PASS`；本轮首次分类校准重新复验仍为 `NOT_RUN`。
- MAIN/DETAIL/OTHER 六方向拖拽、卡片聚焦后的选择/预览、分类/筛选/选择/下载状态保留。
- Side Panel 顶部通知、空闲通知隐藏、错误关闭、扫描通信失败后的 busy 结束和受限页面错误可见性。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。

## 当前仍为 NOT_RUN

- 淘宝首次校准在原真实商品页的重新扫描和分类复验。
- 淘宝跨商品通用性；需要 2–3 个不同淘宝商品页。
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
