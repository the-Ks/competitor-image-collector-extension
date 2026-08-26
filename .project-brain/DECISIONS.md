---
type: project-brain-decisions
project: "012"
status: "m6-release-r4-rc3-freeze-decisions"
---

# 统一决策

## M5 仓库与第二大脑

1. `D:\work\012` 是唯一 canonical repository。
2. 插件和系统合并仓库，但模块边界继续保留。
3. 根 `.project-brain` 是唯一活动第二大脑。
4. 旧 `D:\work\012-system` 暂时保留为安全副本；删除或归档需要另行授权。
5. 历史 `.project-brain/DECISIONS/` 文件已归档到 `REPORTS/extension/decisions/`，当前活动决策写入本文件。

## 本机存储

6. 本机数据库使用 SQLite，不在本机安装 MySQL。
7. 本机图片保存到文件系统，不保存为 SQLite BLOB。
8. APP 删除不应默认删除用户数据。
9. SQLite、图片、备份、虚拟环境、依赖和缓存不提交到 Git。

## 云端规划

10. 云端数据库规划使用 MySQL。
11. 云端图片使用对象存储，不存入 MySQL。
12. 普通用户共享数据库和业务表，以 `tenant_id` / `user_id` 数据隔离。
13. 企业客户才考虑独立数据库或独立服务器。
14. 云同步采用增量同步加凌晨完整对账，不是只在凌晨同步一次。
15. 任何云端同步都不能上传 Cookie、Token、浏览器 Profile、Storage、完整 DOM 或 XPath。

## 桌面与平台路线

16. 桌面 APP 采用 Tauri 方向。
17. 先完成淘宝整个业务闭环，再扩天猫和京东。
18. 当前不做云端账号系统、多租户、自动上传或 SaaS。
19. 拼多多当前不进入网页采集范围。

## M6-A 商品变化引擎

20. 商品监控加入时以最新快照作为基线，不回放旧快照制造历史变化。
21. 暂停监控期间不生成变化；恢复监控时以恢复时最新快照作为新基线。
22. 快照变化事件只基于冻结合同中的可靠展示字段生成，不推算成交价、不猜测库存或上下架。
23. 图片变化当前只支持 `IMAGE_ADDED`，依据图片上传结果 `created=true`；不从缺失图片推断删除。
24. 变化中心和商品详情变化记录必须使用真实本机 API 数据，不混入 demo/mock 业务变化。
25. M6-A.R 采用独立的 `taobao-snapshot-context.v1` capture context 扩展，旧 payload 可继续接收；插件当前不能可靠确认已选规格时输出 UNKNOWN。
26. M6-A.R 只对 KNOWN 且签名相同的快照生成确定性当前价、原价、优惠和销量变化；签名不同只生成 `CONTEXT_CHANGED`，任一上下文未知且敏感展示文本变化只生成 `VISIBLE_TEXT_CHANGED`。
27. M6-A.R 将标题、参数、评论状态/可见数量和图片新增视为商品级比较；库存、上下架和其他未在合同中可靠表达的字段继续不推断。

## M6-A.R1 URL、时间与状态快照

28. 淘宝 page identity 规范化为平台、`item.taobao.com/item.htm` 和有效 `product_id`；跟踪/实验/query 顺序不改变商品身份，`skuId` 不改变商品身份。
29. 商品数据 bridge/readiness 只做立即读取加最多 4 次短时有界重试；bridge 未就绪或页面 hydration 未完成不得伪装成 unsupported，图片扫描保持独立快路径。
30. 后端时间统一按 timezone-aware UTC 存储/输出；历史 SQLite naive 值按 UTC 解读，前端统一按浏览器本地时区格式化。
31. `payload_sha256` 是原始接收审计 hash；`semantic_sha256` 是排除时间、tracking URL 和传输元数据的业务状态 hash。相同业务状态只更新 `last_received_at`，不新增状态版本，既有 raw 行不删除。
32. 商品详情以可见时有界刷新、focus/visible 立即刷新和手动刷新保证保存后可见；普通历史隐藏 raw 全局 ID/hash，区分“最近接收”和“当前状态形成于”，canonical URL 通过独立复制按钮提供。

## M6-A.R2 完整来源链接与简化页面保护

33. 成功淘宝可见商品 payload 的 raw `product_url` 单独保存为 `last_successful_page_url`；canonical URL 只负责商品身份和去重，raw URL 不进入 semantic hash、变化事件身份或上下文比较。
34. 参数或评价状态不完整的淘宝页面不得写入商品、快照或覆盖上一条成功来源；插件和接收端都必须 fail-closed，并返回可操作的系统链接提示。
35. 同一淘宝商品仅发生 URL query/hash 变化时，更新最近成功 raw URL和接收时间，但不新增业务状态快照或变化事件；页面读取/保存期间的精确 raw URL变化视为 stale，拒绝迟到结果。
36. 图片导入默认使用 `ALL_PRODUCT_IMAGES`，显式 MAIN_ONLY、MAIN_SKU、MANUAL、NONE 等模式继续由用户选择；详情页复制和打开均使用最近成功 raw URL，旧记录回退 canonical 并明确标记。
37. M6-A.R2 不改变时间/时区逻辑，不进入 M6-B、自动采集或其他平台阶段；0007 迁移只新增 nullable TEXT 列且必须在备份后执行。
38. M6-A.R2R 将插件图片导入默认范围设为 `MAIN + DETAIL`；`SKU`、`OTHER` 只在用户显式选择对应范围时进入上传队列。
39. M6-A.R2R 通过独立 `MAIN_DETAIL` 模式保留 `ALL_PRODUCT` 全量图片能力；新商品/新页面扫描初始化恢复默认，扫描中的迟到结果不得重置用户主动选择。
40. M6-A.R2R 延续既有部分失败隔离：商品保存不因单张图片失败回滚，重复图片 `created=false` 视为已存在成功，失败图片由现有重试入口处理。
41. M6-UI-R1 只改统一仓库 `system/frontend` 表现层，不修改插件、FastAPI、数据库、Alembic、商品合同、Manifest、Vite proxy、本机端口或本机业务数据。
42. M6-UI-R1 采用固定实色侧边栏、纯色浅蓝应用背景、连续主工作区和轻量分隔线；主页面不使用 Silk、玻璃拟态、大面积渐变或厚重阴影。
43. M6-UI-R1 桌面商品列表使用单列宽行，主图取色只作为细侧边强调；小于 768px 时才回退为纵向卡片，行内淘宝外链和监控按钮不触发行导航。
44. M6-UI-R1 商品详情采用摘要加五个标签页；完整来源链接视觉上保持单行省略，复制/打开操作始终读取完整 raw URL，不修改数据库值。
45. M6-UI-R1 Dashboard 只保留真实业务支持的概览、今日变化、系统状态、采集端状态和最新接收；未接入的店铺动态/店铺变化空模块移除。
46. M6-UI-R1 真实 UI 验证覆盖 1920、1440、1024、390 视口及核心路由；自动化和本机浏览器验证通过后，下一步等待用户决定，不自动进入新业务阶段。
47. M6-B.1 先建立本机任务队列和版本化插件领取合同；系统的“立即检查”只创建任务，不在系统端自动执行或打开淘宝。
48. M6-B.1 任务范围固定为淘宝商品快照、商品数据和 MAIN/DETAIL 图片；任务创建只接受已监控商品的精确 `last_successful_page_url`，缺失时 fail-closed。
49. M6-B.1 通过活动任务 dedupe key 保证手动重复点击幂等；claim 采用条件更新原子领取与有限租约，过期回收，complete 重复提交幂等，fail 按 retryable/block 分类。
50. M6-B.1 普通任务列表和详情不返回 lease token；任务 UI 只展示安全产品字段、范围、状态、错误摘要和来源链接，不展示内部 selector 或敏感诊断。
51. M6-B.1 的插件实际领取、打开页面、可见采集、结果回传和失败重试执行留到 M6-B.2；定时调度、自动补偿、告警和店铺监控不因本轮提前实现。
52. M6-UI-R2 客户侧正式品牌统一为“商海观澜”，副标题统一为“电商情报工作台”；`012` 保留为内部仓库、模块、接口、数据库和开发代号，不作为客户品牌。
53. M6-UI-R2 使用用户确认的透明 PNG 原样复制到 `system/frontend/src/assets/brand/guanlan-logo.png`，通过共享 `BrandMark` 接入登录页、桌面侧栏、移动端导航和 favicon；禁止外部 Logo 请求。
54. M6-UI-R2 隐藏客户不可理解的 API、SQLite、合同、schema、DOM、XPath、hash、IMAGE_UPLOAD、内部路径和 raw payload 文案，但不删除后端字段、接口、数据库、历史数据或内部测试合同。
55. M6-UI-R2 商品详情标签采用“概览、参数、图片、历史、近期调整”，变化中心统一称“近期调整”；历史和调整页面保留客户可理解的价格、时间、商品、图片和业务内容。
56. M6-UI-R2 只修改 `system/frontend`、前端测试、品牌资产、UI 验证证据和根第二大脑；不修改插件采集、Manifest、商品/图片合同、FastAPI、Pydantic、数据库、Alembic、M6-B.1 任务语义或本机业务数据，M6-B.2 仍由下一阶段决定。
57. M6-B.2 先实现单个完整淘宝链接的手动监控闭环；链接校验只允许 HTTPS `item.taobao.com/item.htm` 和数字商品 ID，raw URL 原样保存，商品身份仍只由商品 ID 决定。
58. M6-B.2 对未知商品采用“任务先行、商品后建”：任务可以没有内部商品 ID，但首次成功接收真实 `taobao-visible-product.v1` 后才绑定 Product、监控目标和快照，禁止伪造业务数据。
59. M6-B.2 复用 M6-B.1 的任务队列、活动 dedupe、原子 claim、lease、complete、fail、retry 和幂等语义；插件一次只执行一个任务，lease token 不持久化。
60. M6-B.2 只有用户点击“执行监控任务”才启动；执行顺序固定为完整 raw URL 新开标签页、可见商品数据保存、MAIN+DETAIL 图片上传、任务完成。商品失败不得 complete，图片部分失败不回滚已保存商品。
61. M6-B.2 不改变 selector、商品数据合同、图片 multipart 合同、Manifest 权限和本机端口；不实现自动同步、定时/后台轮询、批量链接、店铺监控、通知、云端或其他平台执行。
62. 首发版不是单商品，而是支持客户提供的多个淘宝商品；商品来源固定为系统手动添加完整链接，或客户在淘宝页面通过现有插件按钮导入，禁止把“打开页面无点击自动导入”混入首发范围。
63. 首发版按客户本机本地自然日为每个 ACTIVE 淘宝监控商品每天自动采集一次；采集继续复用客户当前淘宝登录状态和精确页面权限，不读取、保存或传输 Cookie、Token、Storage、Profile。
64. M6-B.2 手动“执行监控任务”保留为立即采集和排障入口；自动路径只补每日到期任务触发、插件领取和多商品独立执行，继续复用现有任务队列、变化引擎和 MAIN+DETAIL 范围。
65. 首发版只包含商品级监控、历史和近期调整；店铺监控、AI 图生图、通知、云端同步、天猫/JD 和其他平台扩展后置到首发发布之后。
66. M6-B.2 每日自动化采用“Chrome 本地 alarm 有界唤醒 + 系统端本地自然日幂等建任务 + 插件逐个 claim 执行”：alarm 周期不等于采集周期，商品级每日一次由系统日边界保证；Chrome 关闭时不伪造采集，重启后由 `onStartup` 补做当日调度。
67. 自动任务只打开保存的完整淘宝链接，复用客户当前 Chrome 配置的登录状态；自动路径不请求 optional host permission，不读取 Cookie、Token、Storage 或 Profile，缺权限或页面不可用时按现有 fail-closed 任务语义回传。
68. M6-B.2R 将“读取失败”和“读取成功但无变化”分开：商品保存失败或页面读取失败只能 `/fail`，本机返回 `created=false` 时仍 `/complete`，插件以 `NO_CHANGE` 明确提示，不把无变化伪装成失败。
69. M6-B.2R 的任务标签页生命周期由执行器负责：每个任务只关闭自己通过 `tabs.create` 创建的页面，并在成功、失败、超时和 stale 路径的 `finally` 清理；用户原有标签页永不关闭。
70. M6-Release-R1 首发客户界面只暴露数据总览、监控商品、近期调整和采集任务；店铺、通知、设置和账户后置，不以隐藏导航代替路由保护。
71. M6-Release-R1 使用同一份发布能力清单驱动导航过滤和禁用路由模式，避免客户可见入口与直达 URL 形成两套配置。
72. M6-Release-R1 本机工作台直接启动，不再要求演示登录；`/login` 及其遗留子路径统一返回数据总览。
73. M6-Release-R1 对店铺、通知、设置和账户的旧路径统一 fail-safe 到数据总览；内部页面组件、后端合同和数据库结构保留，不在本轮删除。
74. M6-Release-R1 只修改 `system/frontend` 表现层、前端测试、发布能力注册表和 `system/docs/previews/` UI 证据，不修改插件采集链路、FastAPI、数据库、Alembic、Manifest、本机端口或真实业务数据。
75. M6-Release-R1 本机 UI 验证通过后仍保持 `M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN` 和 `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN`；UI 收口不等同于整版 v0.1 发布验收。
76. 数据总览近期变化中的商品封面必须由固定尺寸容器和图片自身尺寸约束共同控制，使用裁切缩略图展示；详情页图片预览继续保留独立的大图行为。
77. M6-Release-R2 在用户明确授权下采用 Tauri 2 作为内部 Windows 桌面壳，复用现有 React/Vite 和 PyInstaller 打包的 FastAPI sidecar；R2 产物只用于内部测试，不作为正式安装包。
78. R2 桌面壳以 `127.0.0.1:18012` 继续服务现有插件；桌面前端在 desktop build 中直连该地址，不依赖 Vite proxy。每次启动使用随机 token 校验 `/health/desktop`，端口被不匹配服务占用时 fail-closed。
79. R2 必须保持单实例、关闭窗口隐藏到托盘、仅通过“退出应用”停止 sidecar 和本机端口；第二实例恢复并聚焦原窗口。关键退出项使用 Tauri/Muda 原生预定义 Quit，不依赖自定义菜单事件桥；应用事件循环是 sidecar 清理的唯一所有者。
80. R2 只允许使用 `%LOCALAPPDATA%/com.shanghaiguanlan.workbench.internal/r2-internal-test` 隔离内部数据，不读取、迁移或修改 `system/data`。正式数据目录、迁移、首次启动引导、插件安装、正式安装包和自动更新留给 R3 或后续单独授权。
81. M6-Release-R3-1 正式用户数据目录固定为 `%LOCALAPPDATA%/Shanghaiguanlan/data`；目录布局包含 SQLite、商品图片、备份、日志和缓存，R2 默认隔离目录保持不变。
82. 数据迁移必须是用户显式操作，不在 R2 启动、构建或测试中自动执行；迁移先创建备份，再复制并校验数据库/图片，目标已存在、路径重叠、端口占用或校验失败时 fail-closed。
83. formal sidecar mode 只有在正式目录同时存在数据库和布局标记时才允许启动；internal mode 仍是默认值，避免把未迁移目录或真实 `system/data` 当作正式目录。
84. 正式模式的 sidecar 日志进入正式数据目录的 `logs` 支持目录；迁移完成时一并创建 `backups`、`logs` 和 `cache`，不把运行日志写到商品数据根目录。
85. R3-1 只收口数据目录和迁移基础，不提前实现首次启动引导、插件安装、正式安装包、自动更新、云同步或新业务功能；后续 R3 需在此基础上补可恢复用户流程。
86. R3-2 的 internal/formal 数据模式只能由编译期 `GUANLAN_DESKTOP_DATA_MODE` 决定；客户正式包不展示测试模式选择，内部构建继续使用隔离 internal 目录。
87. 正式数据目录未就绪时允许 Tauri 壳进入首次启动引导，但不启动 sidecar；只有用户显式创建空白正式工作区或完成 R3-1 迁移后才启动服务，禁止自动迁移 `system/data`。
88. 采集伴侣固定释放到 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`；App 只打开 Chrome 扩展管理页和插件目录，不静默安装、启用或修改 Chrome。
89. 插件连接使用 `local-connector-heartbeat.v1` 内存心跳；无有效心跳只表示“未检测到插件，可能未安装或 Chrome 未启动”。淘宝状态只能由真实任务结果更新为尚未验证、可用或登录失效，不读取 Cookie、Token、Storage 或 Profile。
90. R3-2 引导只持久化无敏感进度，可中断、恢复、重新打开；完成后直接进入工作台，并保留运行状态和重新配置插件入口。
91. R3-2 只交付隔离内部测试 EXE，不视为正式客户安装包；正式客户模式、真实 Chrome 插件流程、真实数据迁移和 M6-B.3 真实失败/租约恢复仍须在发布前分别验收。
92. R3-3 使用版本化 `.guanlan-backup` ZIP 容器；归档成员固定为 SQLite 一致性副本、商品图片和 `manifest.json`，清单记录 App/布局版本、UTC 时间、业务计数、完整表计数、Alembic revision 与逐文件 SHA-256，日志、缓存、插件和临时文件明确排除。
93. R3-3 恢复采用“外部归档复制与完整验证 → 暂存数据库升级到当前 Alembic head → 当前数据 `pre_restore` 自动备份 → 同卷 rename 交换 → 安装后校验 → 提交清理”的顺序；任何提交前失败都必须按恢复日志回滚并复核原数据库和图片树哈希。
94. R3-3 由 Tauri 独占维护锁管理 sidecar：创建和恢复前停止 owned sidecar，操作结束无论成功或失败都尝试重启；维护期间正常退出请求必须被阻止，避免用户退出中断恢复事务。
95. R3-3 备份列表和恢复确认只向客户展示时间、商品/历史/图片计数、大小和状态；哈希、内部路径、数据库版本与技术错误只在技术详情中显示。导出使用受限 Tauri 文件对话框，可保存到 App 数据目录以外的磁盘。
96. R3-3 只交付隔离内部测试 EXE，不执行真实迁移；R4 才处理正式 Windows 安装包、升级/卸载数据保护和干净电脑验收。正式模式、真实 Chrome 和 M6-B.3 人工证据不得由内部自动化替代。
97. R4 候选版本固定为 `0.1.0-rc.1`，正式 bundle identifier 固定为 `com.shanghaiguanlan.workbench`；使用 Tauri 2 NSIS `currentUser` 安装模式，内置前端、PyInstaller sidecar、运行依赖、插件文件和 WebView2 bootstrapper。
98. R4 只实现手动覆盖升级，不启用在线自动更新；没有代码签名或 Chrome Web Store 非公开发布未完成时，产物只能标记为内部 RC，不能伪装成客户正式 `v0.1.0`。
99. 程序安装目录与 `%LOCALAPPDATA%/Shanghaiguanlan/data` 永久分离。已有正式数据库跨 App 版本启动前必须先创建自动备份，再复用 R3-3 的暂存数据库升级、原子交换和失败回滚事务；同版本准备必须幂等。
100. 安装器升级前备份是附加保护，不是唯一保护；即使旧程序文件先被移除，新版本首次启动仍必须通过 sidecar `release-prepare` 完成数据级备份和原子升级。
101. 卸载默认保留 `%LOCALAPPDATA%/Shanghaiguanlan`；只有用户明确勾选中文数据删除复选框且当前不是更新模式时才允许删除商品、图片和备份。静默卸载不得默认删除客户数据。
102. R4 自动化安装、升级和 M6-B.3 回归继续只使用 `system/.cache` 下的隔离目录，不创建正式目录、不迁移或修改真实数据库；本机自动化不能替代干净 Windows 和真实 Chrome 人工证据。
103. 真正的 `v0.1.0` 客户包和客户操作手册只能在干净 Windows 全流程、真实 Chrome M6-B.3、发布渠道与签名状态均有明确证据后生成；未通过项必须在 `release-manifest.json` 中保持可见。
104. R4 当前候选版本提升为 `0.1.0-rc.2`；RC.1 保留为升级来源和历史证据，不再作为待验收候选。RC.2 仍是内部包，不能改名伪装成正式 `v0.1.0`。
105. 监控任务图片候选必须读取生产扫描合同 `collection.report.candidates`，默认范围继续严格过滤为 `MAIN + DETAIL`；不得用旧的不存在字段、假图片或宽松回退掩盖合同断链。
106. 淘宝可用性状态只由真实商品接收、任务成功或 `LOGIN_REQUIRED` 结果建立；FastAPI 在当前 App 会话内保留最近真实结果，MV3 Service Worker 重启后的 `NOT_VERIFIED` 心跳不得覆盖它。连接超时仍显示尚未验证，不持久化 Cookie、Token、Storage 或 Profile。
107. `INCOMPLETE_PAGE` 表示页面缺少必要商品信息并继续 fail-closed；只有真实临时读取失败才归类为可重试 `PAGE_NOT_READY`。无参数或简化链接本身造成的信息不足不能伪装成加载超时。
108. RC.2 图片发布门槛同时要求生产嵌套合同的插件回归和打包 sidecar 的隔离图片持久化/封面/图库内容 smoke；自动化通过后仍需至少一个真实商品在 App 中显示主图和详情图。
109. Side Panel 的手动“执行监控任务”必须在 claim 前由同一次用户点击检查并请求当前淘宝页面与 `https://*.alicdn.com/*` 图片权限；任何必要权限未授予时不得领取任务。自动调度不得绕过用户授权或静默申请权限。
110. 监控任务商品数据成功但部分图片失败时，任务保持完成并以 warning 展示精确成功/失败数量；`images.succeeded` 已包含 `images.existing`，汇总不得重复相加，也不得把部分图片失败渲染成整体任务失败。
111. Chrome 扩展客户显示名称、`short_name`、工具栏提示和 Side Panel 标题统一为“观澜”，心跳 `extension_name` 同步使用“观澜”；16/32/48/128 图标使用桌面 App 的观澜 Logo。内部 `PROJECT_012_*` 协议常量保持稳定，不因客户品牌改名而重写。
112. RC.2 真实 Chrome 定向门槛由 RC.1 的租约过期回收/重新领取证据与 RC.2 的图片、权限、登录失效、状态保持和同任务恢复证据组合判定；独立干净 Windows、代码签名和 Chrome Web Store 未完成前仍不得生成客户正式 `v0.1.0`。
113. KNOWN: 2026-08-25 RC1→RC2 本机功能验收脚本完成；覆盖升级、升级备份、卸载保留数据、重装恢复、托盘退出和四项 M6-B.3 均有证据。主机存在 Python/Node/Cargo/Rust 不阻断打包运行链判定，但严格无开发工具环境仍单独标记为未证明；未签名且未完成 Chrome Web Store 发布前，产物继续保持内部 RC。
114. KNOWN: 2026-08-25 RC2 已在私有 GitHub 仓库以 `v0.1.0-rc.2` Pre-release 冻结；tag 固定指向验收记录 commit，安装器远端 digest 与本地 SHA-256 一致。不得移动/覆盖该 tag，签名和正式插件分发完成前不得生成客户正式 `v0.1.0`。
115. KNOWN: 2026-08-25 RC3 内部路径统一使用 ASCII：主程序 `guanlan.exe`、sidecar `guanlan-backend.exe`、最终安装包 `Guanlan-Setup-0.1.0-rc.3.exe`、开始菜单目录 `Guanlan`。客户可见品牌、窗口标题、Logo、快捷方式显示名、`%LOCALAPPDATA%\\Shanghaiguanlan\\data` 和插件释放目录保持不变；RC2 tag 不得移动，RC3 在独立安装门槛完成前不作为客户正式包发布。
116. KNOWN: 2026-08-26 RC3 已以不可覆盖的 `v0.1.0-rc.3` GitHub Pre-release 冻结；冻结清单必须同时保留通过项和未通过项。RC3 冻结后不得用同一版本替换二进制或资产，任何签名、安装资源或程序变化都必须提升到新的 RC 版本并重新验收。
