---
type: project-brain-scope
project: "012"
status: "m6-release-r4-rc2-awaiting-clean-windows-release-gates"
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
- M6-B.2 在 M6-B.1 任务合同上支持多个淘宝商品：系统手动添加完整链接，或客户通过现有插件“保存到本机系统”入口导入；两个来源统一进入监控、快照和变化链路。
- M6-B.2 首发自动化按本机自然日为每个 ACTIVE 淘宝商品每天执行一次；Chrome 本地 alarm 只负责有界唤醒，系统端负责日边界幂等；手动“执行监控任务”继续作为立即采集和排障入口，插件打开页面后无点击自动导入不属于范围。
- M6-B.2 只复用用户当前浏览器登录状态和现有精确权限，不自动登录、不读取 Cookie/Token/Storage/Profile，不关闭用户原标签页；插件任务完成后只关闭本次任务创建的标签页，lease token 只保存在插件内存。
- M6-B.2 不实现云端同步、店铺监控、通知、天猫/JD 执行、AI 图生图或其他平台扩展；每日自动采集是首发主流程的一部分。
- M6-UI-R2 已将客户品牌统一为“商海观澜 / 电商情报工作台”，Logo 原样作为 `system/frontend/src/assets/brand/guanlan-logo.png` 本地构建资产接入。
- M6-UI-R2 只调整 `system/frontend` 的客户展示、文案、品牌资产、前端测试和验证证据；商品详情使用“概览、参数、图片、历史、近期调整”，变化中心使用“近期调整”。
- M6-UI-R2 隐藏开发合同、来源和实现信息，但不删除后端字段、API、数据库、迁移、插件合同、任务队列语义或历史数据。
- M6-UI-R2 已完成 1920/1440/1024/390 视口的核心页面验证；页面级横向溢出、console error 和外部 Logo 请求均为 0。
- M6-Release-R1 首发客户界面只暴露数据总览、监控商品、近期调整和采集任务；演示登录不再是本机工作台启动前置。
- M6-Release-R1 使用同一份发布能力清单同时驱动客户导航和禁用路由保护；店铺、通知、设置和账户的旧直达路径统一返回数据总览。
- M6-Release-R1 未删除后端合同、数据库结构或内部页面组件；本轮只修改 `system/frontend` 表现层、前端测试和 UI 验证证据，并修复总览近期变化图片的固定缩略图布局。
- M6-Release-R2 已完成 Tauri 2 内部桌面启动闭环：内部 `商海观澜.exe` 启动 PyInstaller FastAPI sidecar、通过 token 健康检查后打开工作台，插件继续连接 `127.0.0.1:18012`。
- M6-Release-R2 实现单实例、托盘隐藏/明确退出、安全 sidecar 停止、桌面前端直连本机 API 和端口冲突 fail-closed；内部测试数据与 `system/data` 隔离。
- M6-Release-R3-1 已实现正式目录 `%LOCALAPPDATA%/Shanghaiguanlan/data`、internal/formal/legacy 布局、显式迁移前备份、SQLite/图片校验和 formal sidecar mode；真实数据尚未迁移。
- M6-Release-R3-2 已实现编译期数据模式、可恢复首次启动引导、Chrome 检测、扩展稳定目录释放、插件心跳/版本检查、真实任务驱动的淘宝状态和工作台运行状态入口；内部 EXE 与隔离验证已通过。
- M6-Release-R3-3 已实现版本化本机备份格式、客户可见备份列表、立即备份、外部导出、恢复前完整校验与自动安全备份、暂停 sidecar 写入、原子替换、失败回滚和成功后 sidecar 重启；日志、缓存、插件和临时文件不进入归档。
- M6-Release-R4 已实现 `0.1.0-rc.2` 当前用户级 Windows NSIS 候选安装包、WebView2 bootstrapper、桌面/开始菜单入口、正式程序与数据分离、跨版本自动备份/原子升级、默认保留数据的卸载语义和干净机验收工具；RC.2 已修复监控任务图片断链和真实任务状态被重启心跳清空，并通过真实 Chrome 图片、权限、状态与失败恢复定向复验，当前产物仍是内部 RC。
- Chrome 扩展客户名称、短名称、工具栏提示和 Side Panel 标题统一为“观澜”，图标使用桌面 App 的观澜 Logo；内部 `PROJECT_012_*` 协议标识保持不变。

## KNOWN：当前不属于已实现范围

- R4 独立干净 Windows 全流程和正式客户模式人工桌面验收。
- 用户明确执行前的真实数据迁移。
- 真正的 `v0.1.0` 客户包、客户操作手册、Windows 代码签名、Chrome Web Store 发布和在线自动更新。
- 云端同步。
- MySQL。
- 多租户和账号系统。
- SaaS 商业化。
- 店铺级自动监控、云端同步、通知和其他平台自动执行。
- 天猫/JD 推送和图片上传。
- 拼多多网页采集。
- 自动登录、账号池、验证码或风控绕过。
- 库存、上下架和图片删除变化检测；这些变化当前不在冻结合同的可靠字段中。
- 真实 Chrome 的 M6-A.R2R 默认范围下拉框显示 `MAIN + DETAIL` 仍待一次 UI 复验。
- M6-B.3 自动化稳定性收口已完成；RC.1 真实 Chrome 租约恢复证据与 RC.2 图片、权限、状态、登录失效和同任务恢复定向复验组合通过。
- M6-B.2 多商品每日自动任务自动化验证已完成，但真实 Chrome 跨日验收尚未完成。
- M6-Release-R1 代码和本机 UI 验证已完成；整版 v0.1 仍受独立干净 Windows、代码签名和 Chrome Web Store 发布门槛约束。

## SUPERSEDED：旧范围

- 历史文档中“项目 012 只开发 Chrome 插件前端、不包含后端”的边界已被 M5 统一仓库决策取代。
- 历史报告保留原文作为当时证据，不改写为当前事实。

## UNKNOWN

- 旧 `D:\work\012-system` 的归档或删除方式尚未获得授权。
- 真实数据迁移、R4 独立干净电脑发布验收、代码签名、Chrome Web Store 和在线自动更新，以及云同步、租户模型和商业化方案尚未进入执行或实现。
