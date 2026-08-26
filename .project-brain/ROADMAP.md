---
type: project-brain-roadmap
project: "012"
status: "m6-release-r4-rc3-frozen-distribution-signing-gates"
---

# 总路线

## 阶段 0：淘宝本机闭环——已完成

```text
淘宝商品页
→ 插件读取可见商品数据和图片
→ 用户选择图片范围
→ 保存到 127.0.0.1:18012
→ SQLite 保存商品和快照
→ 本机图片库保存二进制
→ 系统展示列表、详情、图库和历史
```

当前特点：

- 本地单用户。
- 手动保存。
- 数据和图片完全在本机。
- 系统断网仍能查看已经保存的数据。
- 不依赖云端才能运行。

## 阶段 1：统一仓库与统一第二大脑——已完成，旧仓库归档待授权

目标：

- KNOWN: 一个 canonical repository：`D:\work\012`。
- KNOWN: 一个活动第二大脑：根 `.project-brain/`。
- KNOWN: 一个启动入口：`scripts/start-local.ps1`。
- KNOWN: 一个测试入口：`scripts/test-all.ps1`。
- KNOWN: 一套本机数据目录：`system/data/`。
- KNOWN: 插件和系统仍保持模块边界。
- KNOWN: 统一目录真实 Chrome 闭环已通过，`M5_UNIFIED_LOCAL_LOOP = CLOSED`。
- KNOWN: M5-R1 已将 HOME、报告总索引、插件/系统/集成分类索引接成单一 Obsidian 图谱。
- UNKNOWN: 旧 `D:\work\012-system` 的归档或删除尚未授权。
- KNOWN: M6-Release-R2 已完成 Tauri 2 内部桌面启动闭环；R3-1 正式数据目录和 R3-2 首次启动/插件引导已完成，备份恢复界面与正式安装包仍待后续阶段。

## 阶段 2：本机数据耐久性与桌面 APP

桌面端方向：

```text
Tauri + 当前 React 前端 + 本机 FastAPI/SQLite 服务
```

M6-Release-R2 已完成的内部基础闭环：

- Tauri 2 复用当前 React/Vite，PyInstaller sidecar 复用 FastAPI；内部 EXE 为 `system/desktop/artifacts/m6-release-r2-internal/商海观澜.exe`，sidecar 与 EXE 同目录部署。
- 双击 EXE 启动本机服务，按 `/health/desktop` 的启动 token 健康检查后显示“商品监控工作台”；桌面前端直连 `127.0.0.1:18012`，不依赖 Vite proxy。
- 已实现单实例、窗口关闭到托盘、明确“退出应用”才关闭 sidecar、端口冲突 fail-closed、品牌标题/图标和安全退出。
- R2 只使用隔离的 `r2-internal-test` 应用数据目录，未读取、迁移或修改 `system/data`；已有插件继续经固定 `127.0.0.1:18012` 协作。

R3 总体范围：

- 已定义正式用户数据目录、迁移和保留策略，没有沿用内部测试目录或修改现有真实数据。
- 已完成首次启动引导和插件安装/连接检查流程；插件仍通过固定本机 loopback API 推送数据。
- 已完成备份/恢复界面和 sidecar 维护生命周期；正式候选安装包在 R4 实施。
- R4 只支持手动覆盖升级；在线自动更新继续后置。

M6-Release-R3-1 已完成的正式数据目录基础：

- 正式数据目录固定为 `%LOCALAPPDATA%/Shanghaiguanlan/data`，与 R2 的 `r2-internal-test` 隔离。
- 显式迁移工具先备份 SQLite/图片，再将旧 `system/data` 复制到不存在的正式目录，并验证数据库完整性、表计数和图片 SHA-256 清单；不会自动执行真实迁移。
- sidecar 支持 `internal` 和已迁移的 `formal` 模式，R2 默认保持 `internal`；正式日志进入 `data/logs`。

M6-Release-R3-2 已完成的首次启动与插件连接引导：

- 数据模式由编译期配置决定，客户界面不显示测试/正式模式切换；正式目录未就绪时只进入可恢复引导，不启动 sidecar，也不自动迁移旧数据。
- 引导覆盖服务、数据目录、Chrome、扩展释放、插件心跳/版本、真实任务驱动的淘宝状态和第一个监控商品；完成后保留运行状态/重新配置入口。
- 扩展释放到 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`，App 不静默修改 Chrome，只打开扩展管理页和插件目录。
- 自动化、internal/formal Rust 测试、内部 EXE、托盘生命周期和桌面/移动视觉验证已通过；正式客户模式和真实 Chrome 人工验收仍待执行。

M6-Release-R3-3 已完成：

- 客户可见的备份列表、创建、外部导出、恢复确认、完整校验、恢复前安全备份和失败回滚界面已实现。
- Tauri 在维护期间暂停/重启 sidecar 并阻止并发退出；自动化使用隔离目录，没有创建或修改正式数据目录。

M6-Release-R4 当前状态：

- `0.1.0-rc.2` 当前用户级 NSIS 候选安装包、WebView2 bootstrapper、桌面/开始菜单入口和内置运行资源已实现；RC.1 真实 Chrome 发现的任务图片断链和状态同步问题已修复，并通过隔离打包与 RC.2 真实 Chrome 定向复验。
- RC.3 已将内部主程序、sidecar、最终安装包和开始菜单目录规范化为 ASCII，同时保留“商海观澜”客户品牌和 `%LOCALAPPDATA%/Shanghaiguanlan` 数据/插件目录；安装包 SHA-256 为 `9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`。
- Chrome 扩展客户名称和图标已统一为“观澜”；直接手动执行在 claim 前检查淘宝页面与图片 CDN 权限，部分图片失败按完成警告展示精确数量。
- 程序与正式数据分离；跨版本启动先自动备份，再通过暂存升级、原子交换和失败回滚准备数据；卸载默认保留数据。
- 隔离安装/覆盖/卸载、打包 sidecar 正式工作区与升级事务、全量自动化均通过，真实数据未迁移。
- 下一步到借用的干净 Windows 完成安装、升级、备份恢复、卸载和重装全流程；代码签名和 Chrome Web Store 状态继续作为发布门槛。

本阶段不把浏览器插件强行塞进 Tauri；插件与 APP 通过本机 API 协作。

## 阶段 3：淘宝监控闭环

先把淘宝完整业务跑通，再扩其他平台。

已实现：

- M6-A 商品监控目标：加入、暂停、恢复。
- M6-A 新快照变化事件：当前价、原价、优惠、销量、标题、参数、评论状态。
- M6-A 图片新增事件：基于图片上传 `created=true`。
- M6-A 商品详情变化记录和真实变化中心。
- M6-A Dashboard 今日变化使用真实变化 API。
- M6-A.R 已完成淘宝快照上下文可比性保护：同一已知上下文才比较上下文敏感展示字段，不同或未知上下文 fail-closed。
- M6-A.R1 已完成淘宝 URL canonical identity、商品 page readiness 有界重试、UTC 时间输出/本地显示、详情可见刷新、canonical URL 复制和语义快照去重。
- M6-A.R1 已完成本地迁移与数据保护验证；真实 Chrome URL/重复保存/切换上下文复验仍为 `NOT_RUN`，本轮 M6-B.1 只建立本机任务队列，不依赖插件实际执行闭环。
- M6-A.R2 已完成完整成功淘宝 raw URL 独立持久化、URL-only 语义去重、简化页面 fail-closed 保护、默认全商品图片导入和详情复制/打开 raw URL。
- M6-A.R2 已完成本地备份、0007 nullable TEXT 迁移、数据计数保持和自动化回归；用户真实 Chrome 已确认完整 raw URL、简化页保护、多商品保存、部分失败隔离和时间/时区显示通过。
- M6-A.R2R 已将图片默认导入范围调整为 `MAIN + DETAIL`，保留全量、主图、SKU、手动和不导入等显式模式；自动化回归通过，默认下拉框真实 UI 复验仍待执行。
- M6-UI-R1 已完成本机系统前端桌面平铺式工作台：固定侧边栏、纯色应用背景、连续主工作区、桌面商品宽行、详情标签页和移动端卡片回退。
- M6-UI-R1 已移除生产 Silk Canvas 与专用 Three/R3F 依赖；商品主图取色只保留为细侧边强调，不染整行背景。
- M6-UI-R1 已通过本机真实浏览器的多路由、多视口验证；无页面横向溢出、无 Canvas、无 console error，长来源链接保持单行视觉省略和完整复制/打开能力。
- M6-UI-R1R 已将 `IMAGE_ADDED` 变化事件改为安全本机缩略图展示，详情页和变化中心复用同一图片预览组件与既有 Lightbox；分类、时间和非图片变化信息保持可见。
- M6-UI-R1R 已对无效图片路径提供稳定“图片暂不可用”回退；本机浏览器验证无外部图片请求，缩略图、Escape 关闭和焦点恢复均通过。
- M6-B.1 已完成本机手动采集任务队列：系统从已监控商品创建 `PENDING` 任务，保存精确 `last_successful_page_url`，只允许 TAOBAO 商品快照和 MAIN/DETAIL 图片范围。
- M6-B.1 已完成原子 claim、20 分钟租约、过期回收、complete/fail 幂等/分类、取消/手动重试以及真实 `/tasks` 任务列表和商品详情“立即检查”入口。
- M6-B.1 未实现插件自动领取、淘宝标签页打开、页面读取回传、定时调度、漏采补偿、告警或店铺级执行。
- M6-B.1 自动化验证和临时端口真实本机 API/UI 验证通过；截图和结构化记录位于 `system/docs/previews/`。
- M6-UI-R2 已完成“商海观澜 / 电商情报工作台”品牌接入，用户确认 Logo 以原始透明 PNG 作为本地构建资产使用。
- M6-UI-R2 已清理客户界面的旧品牌、Mock/后台表述和 API、SQLite、合同、schema、DOM、XPath、hash、IMAGE_UPLOAD 等开发文案；商品详情统一为“历史/近期调整”，图片变化预览与任务页保持可用。
- M6-UI-R2 仅修改 `system/frontend`、前端测试、品牌资产、UI 证据和根第二大脑；未修改插件、后端、数据库、合同、Manifest、M6-B.1 任务语义或本机数据。
- M6-UI-R2 插件 308/308、后端 81 passed、前端 42/42，lint、build、audit、compileall、Alembic、Manifest、第二大脑图谱和 28 项真实本机浏览器多路由多视口检查均通过；验证记录和截图位于 `system/docs/previews/`。
- M6-Release-R1 已完成首发客户界面收口：生产导航和路由只暴露数据总览、监控商品、近期调整和采集任务；演示登录不再是本机启动前置。
- M6-Release-R1 通过同一发布能力清单同时驱动导航与禁用路由；旧的店铺、通知、设置、账户和登录直达路径统一返回数据总览，未发布组件与内部合同保留。
- M6-Release-R1 本机 UI 验证覆盖四个首发路由的 1440/390 视口和 10 条旧直达路径；横向溢出、console error、外部请求均为 0。验证记录与截图位于 `system/docs/previews/m6-release-r1-verification.json` 和同名前缀图片。
- M6-Release-R1 后续修复数据总览“今日焦点变化”图片尺寸失控：变化商品封面固定为 `42x42` CSS px，图片内容区为 `40x40` 并裁切适配；1440 与 390 视口真实浏览器验证均通过。
- M6-B.2 已接通“系统添加完整淘宝链接 → 创建/去重任务 → 插件用户点击领取 → 打开原始 raw URL → 保存商品 → 上传 MAIN+DETAIL 图片 → complete/fail”的单任务手动闭环；未知商品在首次采集前不伪造商品记录。
- M6-B.2 已通过本地链接校验、原始 URL 保存、已有商品复用、未绑定任务首次接收绑定、任务 claim/lease/complete/fail、图片重复与部分失败隔离的自动化验证。
- M6-B.2 迁移前备份为 `D:\work\012\system\data\backups\m5-m6-b2-before-manual-link-task-migration-20260818-154555`；迁移后业务计数保持 `products=5`、`snapshots=22`、`images=163`、`change_events=1`、`monitoring_targets=2`、`tasks=2`，revision 为 `20260818_0009`。
- M6-B.2 手动执行闭环已完成；用户已确认首发版应支持多个淘宝商品，每个 ACTIVE 商品按本地自然日每天自动采集一次，继续复用当前淘宝登录状态。
- M6-B.2 已补每日自然日自动触发、插件自动领取和多商品独立执行；Chrome `alarms` 每 15 分钟仅作本地唤醒，系统端按自然日幂等建任务，不新增无点击页面导入，不改变现有插件导入入口。
- M6-B.2 手动“执行监控任务”继续保留为立即采集/排障入口；M6-B.3 仅处理失败重试、登录失效、页面异常和任务状态收口。
- M6-B.2R 已修正任务失败与无变化状态提示：有效读取且 `created=false` 返回 `NO_CHANGE`，真实读取/保存失败不会 complete；任务执行结束后关闭插件本次创建的标签页，不关闭用户已有页面。
- M6-B.2 多商品每日监控由用户接受为阶段性通过，`M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED`；完整跨本地自然日观察仍为 `NOT_RUN`，但不再阻塞 M6-B.3。

## M6-B.3 首发失败恢复与任务稳定性

- KNOWN: 失败分类链路已统一为显式 error_code 策略；用户动作必需的登录、风控、权限、不支持页面和不完整页面首轮 BLOCKED，暂时性 bridge、页面、超时、stale、本机系统、网络和商品保存错误按有限重试处理。
- KNOWN: 登录/验证重定向在商品身份校验前识别，真实失败不进入 complete；服务端不再信任客户端 retryable 布尔值；任务页和商品详情显示可操作失败原因。
- KNOWN: 自动化验证已通过：插件 324/324 PASS、后端 92 passed、前端 47/47 PASS，语法、Manifest、图谱、compileall、Alembic、lint/build 和 diff 检查通过。
- KNOWN: `M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS`；登录失效、权限拒绝、同任务重试和状态保持已通过，RC.1 租约回收证据保留。
- UNKNOWN: M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN；作为非阻塞证据缺口保留。
- NEXT: 在独立干净 Windows 验证本地版启动、插件安装、首次配置、升级、备份恢复、卸载和重装流程。
- FROZEN: 不增加店铺监控、AI 图生图、通知、云同步、天猫/JD、批量链接、无限重试或自动登录。

待实现或待复验：

- 商品监控列表。
- 多商品按本地自然日每日一次的完整跨日观察（证据补充项，不阻塞 M6-B.3）。
- 缺货与补货。
- 商品上下架状态。
- 通知与人工确认。
- 独立干净 Windows 的安装、首次启动、插件、业务、备份恢复、覆盖升级、卸载和重装全流程。
- 真实淘宝商品发生变化后的再次保存复验。
- M6-A.R 真实淘宝同一上下文与切换上下文复验。
- M6-A.R1 真实淘宝短/长 URL、页面 readiness、时间和状态快照复验。
- M6-A.R2R 真实淘宝默认下拉框 `MAIN + DETAIL` 单次 UI 复验。
- M6-B.3 自动化、RC.1 租约恢复和 RC.2 真实失败路径定向复验已完成。
- M6-B.2 多商品每日自动任务完整跨自然日观察（非阻塞证据项）。
- M6-B.2R 修复后的真实任务失败/无变化状态与标签页关闭复验。

当前 UI 收口状态：

```text
M6_UI_R1_REAL_UI_RETEST = PASS
M6_UI_R1R_IMAGE_CHANGE_THUMBNAIL = PASS
M6_UI_R1R_EXISTING_LIGHTBOX_REUSE = PASS
M6_UI_R1R_REAL_UI_RETEST = PASS
M6_B1_LOCAL_TASK_QUEUE = PASS
M6_B1_REAL_LOCAL_API_RETEST = PASS
M6_UI_R2_BRAND_IDENTITY = PASS
M6_UI_R2_REAL_UI_RETEST = PASS
M6_UI_R2_AUTOMATED_VALIDATION = PASS
M6_B2_MANUAL_LOCAL_TASK_QUEUE = PASS
M6_B2_PLUGIN_MANUAL_EXECUTION = PASS
M6_B2_AUTOMATED_VALIDATION = PASS
M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = RC2_PASS
M6_B2_MULTI_PRODUCT_SCOPE = PASS
M6_B2_LOCAL_CALENDAR_DAY_SCHEDULER = PASS
M6_B2_DAILY_IDEMPOTENCY = PASS
M6_B2_AUTOMATIC_PLUGIN_DISPATCH = PASS
M6_B2_LOGIN_STATE_REUSE_BOUNDARY = PASS
M6_B2_FAILURE_ISOLATION = PASS
M6_B2_DAILY_LOCAL_AUTOMATION = PASS_AUTOMATED
M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED
M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN
M6_B3_FAILURE_CLASSIFICATION = PASS
M6_B3_RETRY_POLICY_SERVER_AUTHORITATIVE = PASS
M6_B3_AUTOMATED_VALIDATION = PASS
M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS
M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = RC1_PASS_RETAINED
M6_RELEASE_R3_3_LOCAL_BACKUP_RESTORE = PASS_INTERNAL_ISOLATED
M6_RELEASE_R3_3_PACKAGED_SIDECAR_SMOKE = PASS
M6_RELEASE_R3_3_REAL_DATA_UNCHANGED = PASS
M6_RELEASE_R4_RC1_INSTALLER = PASS_INTERNAL_CANDIDATE
M6_RELEASE_R4_RC2_INSTALLER = PASS_INTERNAL_CANDIDATE
M6_RELEASE_R4_RC3_ASCII_PATHS = PASS
M6_RELEASE_R4_RC3_INSTALLER = PASS_INTERNAL_CANDIDATE
M6_RELEASE_R4_RC3_GITHUB_PRERELEASE = FROZEN
M6_RELEASE_R4_PACKAGED_RUNTIME = PASS_PACKAGED_PROCESS_CHAIN
M6_RELEASE_R4_LOCAL_LIFECYCLE_CORE = PASS
M6_RELEASE_R4_RC3_LONG_SCRIPT = FAILED_FINAL_EXIT_CHECK
M6_RELEASE_R4_RC2_REAL_CHROME_TARGETED = PASS
M6_RELEASE_R4_UPGRADE_PROTECTION = PASS_ISOLATED
M6_RELEASE_R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN
M6_RELEASE_R4_WINDOWS_CODE_SIGNING = NOT_AVAILABLE
M6_RELEASE_R4_CHROME_WEB_STORE = NOT_PUBLISHED
NEXT = M6_RELEASE_R4_DISTRIBUTION_AND_SIGNING_GATES
```

当前首发客户界面、R2 内部桌面启动闭环、R3 正式数据/引导/备份恢复、R4 候选安装包与升级保护，以及 M6-B.3 真实 Chrome 定向复验均已实现；RC3 已作为内部 GitHub Pre-release 冻结。下一步是独立 Windows 全流程、代码签名和 Chrome 扩展分发；全部门槛通过后才生成客户正式 `v0.1.0` 与操作手册。

定时采集必须依赖用户本机可见浏览器和已授权页面，不实现账号池、云端模拟登录或绕过平台风控。

## 阶段 4：平台扩展

顺序：

```text
淘宝稳定
→ 天猫
→ 京东
→ 其他平台单独评估和授权
```

要求：

- 平台合同隔离。
- 不用淘宝 selector 直接兼容其他平台。
- 每个平台单独校准、冻结、真实复验。
- 拼多多当前不进入网页采集范围。
- 不因扩平台破坏淘宝现有闭环。

## 阶段 5：本地优先的云端备份与同步

本机继续使用：

```text
SQLite + 本机图片目录
```

云端规划使用：

```text
MySQL + 对象存储
```

同步路线：

- 本机是可独立运行的工作副本。
- 有网络时，新商品、新快照和新图片做增量同步。
- 推荐增量同步间隔为 1～5 分钟，可配置。
- 每天凌晨执行一次完整对账、补偿和云端备份。
- 断网时继续写本机，恢复网络后续传。
- 商品快照和图片采用追加式、内容哈希幂等。
- 删除使用 tombstone，不靠直接物理删除传播。
- 同步失败可重试，不阻塞本机采集。
- 云端不可用不能导致本机数据不可读。

## 阶段 6：账号和多租户 SaaS

普通用户采用：

```text
共享云服务器
+ 共享 MySQL 数据库
+ 共享业务表
+ tenant_id / user_id 数据隔离
```

不要：

- 每个用户建一套相同表。
- 每个用户默认单独建数据库。
- 每个普通用户部署独立服务器。

所有业务表、索引、唯一约束和查询都必须带租户边界。

图片进入对象存储，并按租户命名空间隔离。

只有以下场景再考虑独立数据库或独立服务器：

- 大型企业客户。
- 强合规要求。
- 私有化部署。
- 特殊数据隔离协议。
- 独立性能与容量要求。

## 阶段 7：团队协作与商业化

未来能力：

- 账号与组织。
- 成员和角色。
- 商品监控配额。
- 多设备同步。
- 云端恢复。
- 团队共享商品库。
- 审计日志。
- 套餐与计费。
- 企业独立部署。

这些只写入路线，不在本轮实现。
