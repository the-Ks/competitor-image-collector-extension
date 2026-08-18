---
type: project-brain-scope
project: "012"
status: "m6-b2-plugin-manual-link-task-execution"
---

# 当前范围

## KNOWN：当前产品范围

- 项目 012 是本地优先的电商商品采集与分析工具。
- 当前 canonical repository 是 `D:\work\012`。
- `extension/` 负责 Chrome MV3 插件、淘宝商品页可见数据读取、图片选择、本地下载和手动保存到本机系统。
- `system/` 负责 FastAPI 本机 API、SQLite、图片文件库、商品列表、详情、图库和历史快照展示。
- 根 `.project-brain/` 是唯一活动第二大脑。
- 本机系统固定使用 `127.0.0.1:18012`。
- 当前已完成淘宝手动本机闭环和统一仓库目录下的真实 Chrome 闭环复验。
- `UNIFIED_REPOSITORY_REAL_CHROME_RETEST = PASS`。
- `M5_UNIFIED_LOCAL_LOOP = CLOSED`。
- M6-A 已实现淘宝商品变化监控：同一商品新快照可与监控基线/上一已比较快照对比并生成本机变化事件。
- 当前系统已包含真实变化中心和商品详情变化记录，数据来源为本机 API，不使用 demo 变化。
- M6-A.R 已增加淘宝快照比较上下文的向后兼容合同和 fail-closed 变化比较；无法可靠确认规格上下文时不生成确定性价格/优惠涨跌事件。
- M6-A.R1 已增加淘宝 canonical URL identity、页面 readiness 有界重试、统一 UTC/本地时间显示、详情刷新/稳定链接复制和语义状态快照去重；既有 raw 接收行保留。
- M6-A.R2 已增加完整成功页 raw URL 独立保存、简化页面 fail-closed、同商品 URL 变体去重和详情 raw URL 复制/打开；canonical identity 与语义 hash 规则不变。
- M6-A.R2R 已将图片导入默认范围固定为 `MAIN + DETAIL`；`SKU`、`OTHER` 不默认选中，其他既有显式范围继续可选。
- M6-UI-R1 已完成 `system/frontend` 的桌面平铺式工作台改造：固定侧边栏、纯色背景、连续内容区、桌面商品宽行、商品详情标签页和移动端卡片回退。
- M6-UI-R1 不改变插件、后端、数据库、商品合同、Manifest、本机 API 或业务数据；Silk 生产 Canvas 已移除。
- M6-B.1 已把 `system/` 纳入本机监控任务队列范围：已监控淘宝商品可通过详情页“立即检查”创建一次性任务，`/tasks` 展示真实状态，插件通过版本化本机 claim/complete/fail 合同领取和回传。
- M6-B.1 的任务范围固定为淘宝商品快照、商品数据和 MAIN/DETAIL 图片；完整来源链接必须来自 `last_successful_page_url`，缺失时不能创建任务。
- M6-B.2 在 M6-B.1 任务合同上实现单个完整淘宝商品链接的手动添加、活动任务去重、未绑定任务首次采集绑定，以及插件用户点击后的单任务执行；商品先保存，图片再按 MAIN+DETAIL 上传。
- M6-B.2 只复用用户当前浏览器登录状态和现有精确权限，不自动登录、不读取 Cookie/Token/Storage/Profile，不关闭用户原标签页；任务 lease token 只保存在插件内存。
- M6-B.2 不实现自动同步、定时调度、后台轮询、批量链接、店铺监控、通知、天猫/JD 执行或云端同步。
- M6-UI-R2 已将客户品牌统一为“商海观澜 / 电商情报工作台”，Logo 原样作为 `system/frontend/src/assets/brand/guanlan-logo.png` 本地构建资产接入。
- M6-UI-R2 只调整 `system/frontend` 的客户展示、文案、品牌资产、前端测试和验证证据；商品详情使用“概览、参数、图片、历史、近期调整”，变化中心使用“近期调整”。
- M6-UI-R2 隐藏开发合同、来源和实现信息，但不删除后端字段、API、数据库、迁移、插件合同、任务队列语义或历史数据。
- M6-UI-R2 已完成 1920/1440/1024/390 视口的核心页面验证；页面级横向溢出、console error 和外部 Logo 请求均为 0。

## KNOWN：当前不属于已实现范围

- Tauri 桌面 App。
- 云端同步。
- MySQL。
- 多租户和账号系统。
- SaaS 商业化。
- 自动同步、定时同步或后台轮询。
- 天猫/JD 推送和图片上传。
- 拼多多网页采集。
- 自动登录、账号池、验证码或风控绕过。
- 库存、上下架和图片删除变化检测；这些变化当前不在冻结合同的可靠字段中。
- 真实 Chrome 的 M6-A.R2R 默认范围下拉框显示 `MAIN + DETAIL` 仍待一次 UI 复验。
- M6-B.3 首发稳定性、失败恢复和客户验收尚未开始。
- M6-B.2 真实淘宝链接任务闭环复验尚未完成。

## SUPERSEDED：旧范围

- 历史文档中“项目 012 只开发 Chrome 插件前端、不包含后端”的边界已被 M5 统一仓库决策取代。
- 历史报告保留原文作为当时证据，不改写为当前事实。

## UNKNOWN

- 旧 `D:\work\012-system` 的归档或删除方式尚未获得授权。
- Tauri、本机数据目录迁移到用户数据目录、云同步、租户模型和商业化方案尚未进入实现。
