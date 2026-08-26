---
type: project-brain-current
project: "012"
status: "m6-release-r4-rc3-github-prerelease-frozen"
---

# 当前事实

## KNOWN: M5 仓库、运行数据、第二大脑与总路线统一（2026-08-15）

- KNOWN: 用户已明确授权把 `D:\work\012` 与 `D:\work\012-system` 合并为一个 canonical repository；旧 `D:\work\012-system` 暂时保留为安全副本，不删除。
- KNOWN: M5 分支为 `codex/m5-unified-local-application-repository`。
- KNOWN: 插件基线为 `89a976de6d37ba89b02bfb52720be771a6750729`；系统基线为 `05e27b6cd493fe37aa2feafb422176246e6b0797`。
- KNOWN: 系统历史通过双父非 squash 提交导入到 `system/`，不复制嵌套 `.git`，不增加永久 remote。
- KNOWN: `system/alembic/` 是统一仓库内的 Alembic 目录；`system/data/` 是 Git 忽略的本机运行数据目录。
- KNOWN: 根 `.project-brain` 是唯一活动第二大脑；系统历史第二大脑内容已迁入 `.project-brain/REPORTS/system/`。
- KNOWN: 淘宝商品与图片本机闭环已完成；插件页面识别连续三轮真实复验通过；商品、快照和图库进入本机系统。
- KNOWN: 商品卡片、内部详情、淘宝原页跳转和主图浅色主题已通过系统端验收。
- KNOWN: 当前业务数据位于本机 SQLite 和本机图片库；云同步、Tauri、多租户、MySQL、SaaS 和其他平台扩展尚未实施。
- KNOWN: M5 数据迁移使用 SQLite backup API 复制数据库，图片和既有备份按文件 SHA 防覆盖复制；源 `D:\work\012-system\data` 未删除。
- KNOWN: M5 自动化验证结果以 `.project-brain/REPORTS/integration/2026-08-15-m5-unified-local-application-repository.md` 为准；插件 Node 测试 `300/300 PASS`，后端 pytest `31 PASS`，前端 Vitest `28 PASS`，统一本机 health/product/detail/image content/frontend probes 均通过。
- KNOWN: 用户已从统一目录完成真实 Chrome 闭环复验，证据来源为用户真实操作确认，不是自动化浏览器验证。
- KNOWN: 真实闭环链路 `D:\work\012\extension` → `127.0.0.1:18012` → `D:\work\012\system\data` → 商品列表 → 商品详情 → 本机图库 已通过。
- KNOWN: `UNIFIED_REPOSITORY_REAL_CHROME_RETEST = PASS`。
- KNOWN: `M5_UNIFIED_LOCAL_LOOP = CLOSED`。
- KNOWN: M5-R1 已定位第二大脑图谱散点根因为报告迁入 `REPORTS/extension`、`REPORTS/system`、`REPORTS/integration` 后分类索引未递归覆盖全部 Markdown 节点；当前任务正在通过 HOME、总索引、分类索引和图谱验证脚本收口。
- KNOWN: 旧 `D:\work\012-system` 仍作为安全副本保留，未删除、未归档。

## KNOWN: 当前本机数据快照

- SQLite 运行数据路径：`D:\work\012\system\data\012-system.db`。
- Alembic revision：`20260818_0009`。
- 商品记录：`5`。
- 快照记录：`22`。
- 图片记录：`163`。
- 变化事件记录：`1`。
- 监控目标记录：`2`。
- 本机图片文件：`163`。
- 本机采集任务记录：`2`（真实 UI/API 验证产生 1 条 `PENDING` 和 1 条 `SUCCEEDED` 任务）。
- 已确认真实商品 ID：`1055488863462`、`810424495799`、`1071228420344`、`985295301531`。
- 测试商品 `1000123`：未出现在目标数据库。

## KNOWN: M6-A 淘宝商品变化引擎（2026-08-17）

- KNOWN: M6-A 在统一仓库 `D:\work\012` 的 `system/` 内新增淘宝商品变化监控能力，报告为 [[REPORTS/integration/2026-08-17-m6-a-taobao-product-change-engine|M6-A 淘宝商品变化引擎]]。
- KNOWN: `product_monitoring_targets` 用于记录商品监控状态、基线快照、已比较快照和图片观察基线；第一次加入监控只建立基线，不回放旧快照制造事件。
- KNOWN: `product_change_events` 用于记录快照变化和图片新增变化，事件通过 fingerprint 幂等，避免同一 snapshot pair、同一字段或重复图片生成重复事件。
- KNOWN: 本轮新增 API：`POST/PATCH/GET /api/v1/products/{product_id}/monitoring`、`GET /api/v1/products/{product_id}/changes`、`GET /api/v1/changes`。
- KNOWN: 快照比较已支持当前价、原价、优惠、销量、标题、参数新增/删除/修改、评论状态/可见数量变化；图片上传只可靠支持 `IMAGE_ADDED`。
- KNOWN: 库存、上下架和图片删除不在当前合同可靠字段内，记录为 `NOT_AVAILABLE_IN_CURRENT_CONTRACT`，不得伪造变化。
- KNOWN: 本机真实数据迁移前备份路径为 `D:\work\012\system\data\backups\m5-m6-a-pre-change-engine-20260817-103615`。
- KNOWN: M6-A 迁移后真实 SQLite 计数保持：商品 `4`、快照 `18`、图片 `153`，新增监控目标表和变化事件表初始未制造假变化。
- KNOWN: 已用真实本机商品数据/API 验证加入监控基线：商品 `2` 最新快照 `21` 成为基线，变化事件为 `0`；相同 canonical payload 再保存命中幂等快照且仍为 `0` 变化。
- KNOWN: UI 已接入真实变化 API：Dashboard 今日变化、商品详情变化记录、变化中心均来自本机 API，不使用 demo 变化数据。
- KNOWN: M6-A 自动化验证完成：插件 Node 测试 `300/300 PASS`，后端变化测试 `27 PASS`，系统后端 pytest `58 PASS`，前端 Vitest `31 PASS`，前端 lint/build/audit 通过，UI 截图验证通过。
- KNOWN: `M6_A_MONITORING_TARGET_MODEL = PASS`。
- KNOWN: `M6_A_BASELINE_NO_EVENT = PASS`。
- KNOWN: `M6_A_SNAPSHOT_DIFF_ENGINE = PASS`。
- KNOWN: `M6_A_PRICE_CHANGE = PASS`。
- KNOWN: `M6_A_PROMOTION_CHANGE = PASS`。
- KNOWN: `M6_A_SALES_CHANGE = PASS`。
- KNOWN: `M6_A_PARAMETER_CHANGE = PASS`。
- KNOWN: `M6_A_REVIEW_STATE_CHANGE = PASS`。
- KNOWN: `M6_A_IMAGE_ADDED_CHANGE = PASS`。
- KNOWN: `M6_A_CHANGE_EVENT_IDEMPOTENCY = PASS`。
- KNOWN: `M6_A_REAL_CHANGE_API = PASS`。
- KNOWN: `M6_A_PRODUCT_TIMELINE = PASS`。
- KNOWN: `M6_A_REAL_CHANGE_CENTER = PASS`。
- KNOWN: `M6_A_EXISTING_DATA_PRESERVATION = PASS`。
- KNOWN: `M6_A_REAL_TAOBAO_BASELINE_RETEST = PASS_REAL_LOCAL_DATA_API`。
- KNOWN: `M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: M6-A.R 已确认旧的 `taobao-visible-product.v1` 导出没有可靠的已选规格上下文；不能从价格、DOM 顺序、动态 class、活动名称或商品 ID 推断。
- KNOWN: M6-A.R 为淘宝可见商品合同增加向后兼容的 `capture_context`；当前冻结导出在无法可靠确认已选规格时返回 `status = UNKNOWN` 和空选项，不伪造 KNOWN。
- KNOWN: M6-A.R 系统为每个快照持久化比较上下文合同版本、上下文状态、规范化选项对和上下文签名；旧快照迁移为 UNKNOWN，不回填猜测上下文。
- KNOWN: M6-A.R 上下文一致时才比较当前价、原价、优惠和销量；上下文不同只生成 `CONTEXT_CHANGED`；上下文未知的敏感可见文本变化只生成 `VISIBLE_TEXT_CHANGED`，不判断涨跌。
- KNOWN: M6-A.R 标题、参数、评论状态/可见数量和图片新增仍按商品级规则比较；变化中心、Dashboard 和商品详情对新事件显示“未判断涨跌”安全文案。
- KNOWN: M6-A.R 迁移前备份路径为 `D:\work\012\system\data\backups\m5-m6-ar-pre-context-comparability-20260817-124805`；备份包含 `154` 个文件，总大小 `33529094` 字节。
- KNOWN: M6-A.R 迁移后真实 SQLite 计数保持：商品 `4`、快照 `18`、图片 `153`、变化事件 `0`、监控目标 `1`；Alembic revision 为 `20260817_0005`。
- KNOWN: `M6_A_AUTOMATED_VALIDATION = PASS`。
- KNOWN: `M6_AR_CONTEXT_MODEL = PASS`。
- KNOWN: `M6_AR_CONTEXT_SIGNATURE = PASS`。
- KNOWN: `M6_AR_CONTEXT_SENSITIVE_COMPARISON = PASS`。
- KNOWN: `M6_AR_CONTEXT_CHANGED_FAIL_CLOSED = PASS`。
- KNOWN: `M6_AR_UNKNOWN_CONTEXT_FAIL_CLOSED = PASS`。
- KNOWN: `M6_AR_LEGACY_SNAPSHOT_HANDLING = PASS`。
- KNOWN: `M6_AR_CHANGE_EVENT_IDEMPOTENCY = PASS`。
- KNOWN: `M6_AR_PRODUCT_LEVEL_REGRESSION = PASS`。
- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`，用户真实 Chrome 复验暴露 URL 变体、页面 readiness、时间显示和快照历史一致性问题。
- KNOWN: 本阶段当时的 `TAURI_APP = NOT_IMPLEMENTED` 已被 2026-08-21 的 M6-Release-R2 内部桌面实现取代；历史报告保留原始阶段事实。
- KNOWN: `AUTO_COLLECTION = NOT_IMPLEMENTED`。
- KNOWN: `CLOUD_SYNC = NOT_IMPLEMENTED`。
- KNOWN: `TMALL_JD = NOT_IMPLEMENTED`。

## KNOWN: M6-A.R1 淘宝 URL、读取时序、时间与快照一致性（2026-08-17）

- KNOWN: 根因区域为 `URL_VARIANT_PAGE_READINESS_TIMEZONE_SNAPSHOT_VISIBILITY`：淘宝完整 query 被用于 page identity；商品 reader 缺少 hydration 后有界重试；naive SQLite UTC 被前端当本地时间；详情页没有可见刷新且历史展示 raw 全库 ID/hash；`payload_sha256` 包含采集时间和跟踪 URL。
- KNOWN: `M6_AR1_ROOT_CAUSE_IDENTIFIED = PASS`。
- KNOWN: `M6_AR1_CANONICAL_PRODUCT_URL = PASS`；淘宝同一 product ID 的短链接、query 重排和跟踪参数统一到 canonical `item.htm?id=...`，缺失/非法 ID 和错误 host/path 继续 fail-closed。
- KNOWN: `M6_AR1_QUERY_VARIANT_IDENTITY = PASS`；`skuId` 不进入淘宝商品身份，也不进入未知 context 的猜测。
- KNOWN: `M6_AR1_SKU_CONTEXT_SEPARATION = PASS`；继续使用 `taobao-snapshot-context.v1`，无法可靠确认选中规格时保持 UNKNOWN。
- KNOWN: `M6_AR1_PAGE_READINESS_RETRY = PASS`；商品读取最多 4 次、默认 `0/250/500/1000ms`，图片快路径未改写。
- KNOWN: `M6_AR1_STALE_RESULT_ISOLATION = PASS`；重试通过现有 generation、tab、canonical page identity 和 product ID 隔离。
- KNOWN: `M6_AR1_TIMEZONE_CONSISTENCY = PASS`；后端统一输出带 `Z` 的 UTC，前端统一按浏览器本地时区显示旧 naive UTC 和新带时区时间。
- KNOWN: `M6_AR1_PRODUCT_DETAIL_REFRESH = PASS`；可见时约 5 秒刷新，hidden 停止，focus/visible 立即刷新，手动“刷新数据”可用，旧响应不能覆盖新状态。
- KNOWN: `M6_AR1_CANONICAL_URL_COPY = PASS`；详情页复制按钮只复制稳定淘宝 canonical URL。
- KNOWN: `M6_AR1_SEMANTIC_SNAPSHOT_HASH = PASS`；新增 `semantic_sha256`，业务语义 hash 与原始接收 `payload_sha256` 分离。
- KNOWN: `M6_AR1_DUPLICATE_STATE_SUPPRESSION = PASS`；同一业务状态重复接收只更新 `last_received_at`，不新增状态版本。
- KNOWN: `M6_AR1_RAW_SNAPSHOT_PRESERVATION = PASS`；迁移保留所有既有 raw 行和 payload，普通 UI 默认合并业务状态展示。
- KNOWN: `M6_AR1_CHANGE_ENGINE_REGRESSION = PASS`；M6-A/R 上下文 fail-closed 和商品级变化比较保持通过。
- KNOWN: 迁移前备份路径为 `D:\work\012\system\data\backups\m5-m6-ar1-pre-url-time-snapshot-consistency-20260817-155311`。
- KNOWN: 迁移后真实 SQLite 计数为商品 `4`、快照 `19`、图片 `153`，Alembic revision 为 `20260817_0006`。
- KNOWN: `M6_AR1_AUTOMATED_VALIDATION = PASS`；插件 `303/303`、后端 `67`、前端 `34/34`，前端 audit 无生产依赖漏洞。
- UNKNOWN: `M6_AR1_REAL_CHROME_RETEST = NOT_RUN`；用户还未复验短/长淘宝 URL、连续重复保存、详情刷新和切换 context。

## KNOWN: M6-A.R2 完整来源链接与简化页面保护（2026-08-17）

- KNOWN: `M6_AR2_ROOT_CAUSE_IDENTIFIED = PASS`；系统只保存 canonical URL，无法回到包含 query/hash 的最近一次成功浏览器页面；简化页面也缺少覆盖旧成功链接的 fail-closed guard；图片导入默认仍为 MAIN_ONLY。
- KNOWN: `M6_AR2_CANONICAL_PRODUCT_IDENTITY = TAOBAO_PRODUCT_ID`；同一淘宝商品的 query/hash 变体仍按商品 ID 去重，raw URL 不参与语义快照 hash、变化事件身份或上下文/价格比较。
- KNOWN: `M6_AR2_LAST_SUCCESSFUL_PAGE_URL = EXACT_BROWSER_URL`；完整成功 payload 的原始浏览器 URL 单独写入 `products.last_successful_page_url`，不排序 query、不删除 hash、不截断；只有完整成功页才能更新该字段和最近接收时间。
- KNOWN: `M6_AR2_URL_VARIANT_DEDUPLICATION = PASS`；同商品 URL-only 变化只更新 raw 来源链接和 `last_seen_at`/最近接收时间，不新增语义快照或变化事件。
- KNOWN: `M6_AR2_INCOMPLETE_PAGE_OVERWRITE = BLOCKED`；缺少可靠参数或评价状态的简化页在插件导出和本机接收端均 fail-closed，显示“当前淘宝页面信息不完整，请从系统打开上次成功采集链接”，不覆盖旧成功链接。
- KNOWN: `M6_AR2_DEFAULT_IMAGE_IMPORT = ALL_PRODUCT_IMAGES`；默认导入 MAIN、SKU、DETAIL、OTHER，显式 MAIN_ONLY、MAIN_SKU、MANUAL、NONE 等模式继续有效。
- KNOWN: `M6_AR2_DETAIL_LINK_OPERATIONS = PASS`；系统详情优先复制/打开最近一次完整 raw URL，旧数据没有该字段时回退 canonical 并标记“历史回退链接”；新标签页链接使用 `noopener noreferrer`。
- KNOWN: `M6_AR2_TIMEZONE_LOGIC_CHANGED = false`；本轮未修改时间或时区处理。
- KNOWN: 迁移前备份路径为 `D:\work\012\system\data\backups\m5-m6-ar2-pre-full-source-url-and-incomplete-page-guard-20260817-171705`；计数为 `products=4`、`product_snapshots=20`、`product_images=153`、`product_change_events=0`、`product_monitoring_targets=1`。
- KNOWN: 0007 迁移只新增 nullable TEXT 列 `products.last_successful_page_url`；迁移后上述计数未减少，旧记录该列保持 NULL，Alembic revision 为 `20260817_0007`。
- KNOWN: `M6_AR2_CHANGE_ENGINE_REGRESSION = PASS`、`M6_AR2_DATA_PRESERVATION = PASS`；插件、系统、前端自动化和迁移验证均通过。
- KNOWN: 用户真实 Chrome 复验确认完整 raw URL、简化页 fail-closed、多商品保存、部分图片失败隔离和时间/时区显示均通过；`M6_AR2_REAL_CHROME_RETEST = PASS`。

## KNOWN: M6-A.R2R 图片默认范围调整与真实复验收口（2026-08-18）

- KNOWN: 默认图片导入范围从全部商品图片收紧为 `MAIN + DETAIL`，新增显式 `MAIN_DETAIL` 模式；`SKU` 与 `OTHER` 默认不选中。
- KNOWN: 用户仍可选择仅主图、主图 + SKU 图、全部商品图片、手动选择和不导入图片；商品切换或新的扫描初始化恢复 `MAIN_DETAIL`，同一次扫描中的迟到结果不会覆盖用户主动修改。
- KNOWN: 既有图片发现、分类、去重、上传并发、失败重试和 multipart 合同未修改。
- KNOWN: 服务端 `created=false` 在插件侧按 `existing` 计入成功，不计入失败；单张图片失败保持商品保存和已成功图片，并保留“重试失败图片”。
- KNOWN: `M6_AR2_REAL_CHROME_RETEST = PASS`。
- KNOWN: `M6_AR2R_DEFAULT_IMAGE_SCOPE = MAIN_AND_DETAIL`。
- KNOWN: `M6_AR2R_SKU_DEFAULT_SELECTED = false`。
- KNOWN: `M6_AR2R_OTHER_DEFAULT_SELECTED = false`。
- KNOWN: `M6_AR2R_DUPLICATE_IMAGE_HANDLING = PASS`。
- KNOWN: `M6_AR2R_PARTIAL_FAILURE_REGRESSION = PASS`。
- UNKNOWN: `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN`；尚未让用户重新加载扩展并确认下拉框默认显示“主图 + 详情图”。
- INFERRED: 默认范围通过独立 `MAIN_DETAIL` 模式表达，既有 `ALL_PRODUCT` 作为明确的全量选择保留。

## KNOWN: M6-UI-R1 桌面平铺式工作台改造（2026-08-18）

- KNOWN: 本轮只修改统一仓库 `system/frontend` 与 UI 验证证据，没有修改 `extension/`、FastAPI、数据库、Alembic、Manifest、Vite proxy 或本机业务数据。
- KNOWN: 生产页面已移除 Silk Canvas、Silk 组件及其专用 Three/R3F 依赖；页面改为稳定的纯色浅蓝应用背景、实色面板和低对比度分隔线，不使用 `backdrop-filter`。
- KNOWN: Dashboard、商品、店铺、变化、任务、通知、设置和账户页面改为连续主工作区；未接入的店铺动态/店铺变化空模块已移除，不再用空占位填充页面。
- KNOWN: 桌面商品列表改为单列宽行，保留整行鼠标/键盘进入详情、独立淘宝外链、监控操作和主图细强调线；1440 视口真实本机数据展示 5 行宽列表。
- KNOWN: 商品详情改为摘要区加“概览/参数/图片/快照/变化”五个标签页；完整来源链接视觉上单行省略，复制和打开仍使用完整原始值。
- KNOWN: 真实本机浏览器验证覆盖 `/login`、`/`、`/products`、商品详情、`/stores`、`/changes`、`/tasks`、`/notifications`、`/settings`、`/account`，视口为 1920、1440、1024、390；页面和侧边栏均无横向溢出，Canvas 为 0，console error 为 0。
- KNOWN: M6-UI-R1 截图和结构化记录位于 `system/docs/previews/`，报告为 [[REPORTS/integration/2026-08-18-m6-ui-r1-desktop-flat-workspace|M6-UI-R1 桌面平铺式工作台改造]]。
- KNOWN: `M6_UI_R1_DESKTOP_FLAT_WORKSPACE = PASS`。
- KNOWN: `M6_UI_R1_SOLID_APP_BACKGROUND = PASS`。
- KNOWN: `M6_UI_R1_SILK_REMOVAL = PASS`。
- KNOWN: `M6_UI_R1_CONTINUOUS_CONTENT_LAYOUT = PASS`。
- KNOWN: `M6_UI_R1_DESKTOP_PRODUCT_ROWS = PASS`。
- KNOWN: `M6_UI_R1_PRODUCT_DETAIL_TABS = PASS`。
- KNOWN: `M6_UI_R1_SOURCE_URL_SINGLE_LINE = PASS`。
- KNOWN: `M6_UI_R1_SOURCE_URL_FULL_COPY_OPEN = PASS`。
- KNOWN: `M6_UI_R1_MAIN_IMAGE_ACCENT_ONLY = PASS`。
- KNOWN: `M6_UI_R1_MOBILE_CARD_FALLBACK = PASS`。
- KNOWN: `M6_UI_R1_HORIZONTAL_OVERFLOW = PASS`。
- KNOWN: `M6_UI_R1_REAL_UI_RETEST = PASS`。

## KNOWN: M6-UI-R1R 新增图片变化可视化（2026-08-18）

- KNOWN: 本轮只修改 `system/frontend` 图片变化展示、现有 Modal 焦点处理、前端匿名测试和 `system/docs/previews/` 证据；未修改图片上传、去重、后端变化事件、数据库、插件或 Manifest。
- KNOWN: 商品详情“变化”标签中的 `IMAGE_ADDED` 事件复用已有变化事件和当前商品图片列表，以严格本机 `/api/v1/products/{product_id}/images/{image_id}/content` 路径渲染缩略图；内部 content path 不作为普通文本展示。
- KNOWN: 变化中心 `/changes` 复用同一 `ImageChangePreview`，非图片变化保持原有文字展示；分类和新增时间仍保留在商品详情事件行。
- KNOWN: 缩略图点击复用已有商品图片预览 Modal；Modal 打开时聚焦关闭按钮，Escape 关闭并恢复原焦点。
- KNOWN: 无效、外部或失败图片路径 fail-closed 为稳定的“图片暂不可用”，不会无限重试或产生外部图片请求；多张新增图片以紧凑列表展示。
- KNOWN: `M6_UI_R1R_IMAGE_CHANGE_THUMBNAIL = PASS`。
- KNOWN: `M6_UI_R1R_INTERNAL_PATH_HIDDEN = PASS`。
- KNOWN: `M6_UI_R1R_EXISTING_LIGHTBOX_REUSE = PASS`。
- KNOWN: `M6_UI_R1R_IMAGE_ERROR_FALLBACK = PASS`。
- KNOWN: `M6_UI_R1R_NON_IMAGE_CHANGE_REGRESSION = PASS`。
- KNOWN: `M6_UI_R1R_EXTERNAL_IMAGE_REQUESTS = 0`。
- KNOWN: 本机真实浏览器验证使用商品 ID `2` 的已有本机数据，覆盖详情页、变化中心和 `1920/1440/1024/390` 视口；页面无横向溢出、console error 为 0，缩略图、分类/时间和 Lightbox 关闭焦点均通过。
- KNOWN: 结构化验证与截图位于 `system/docs/previews/m6-ui-r1r-verification.json`、`m6-ui-r1r-image-change-preview.png` 和 `m6-ui-r1r-image-change-lightbox.png`。
- KNOWN: `M6_UI_R1R_REAL_UI_RETEST = PASS`。
- KNOWN: M6-UI-R1R 已完成；随后本轮实施并验证 M6-B.1，本轮仍未进入插件执行阶段 M6-B.2。

## KNOWN: M6-B.1 本机监控任务队列与插件领取合同（2026-08-18）

- KNOWN: M6-B.1 在统一仓库 `D:\work\012\system` 实现了本机手动采集任务队列；系统只创建任务，当前不由系统自动打开淘宝、自动执行、定时调度或发出告警。
- KNOWN: 当前任务范围严格固定为 `platform = TAOBAO`、`task_type = TAOBAO_PRODUCT_SNAPSHOT`、`product_data = true`、`image_categories = [MAIN, DETAIL]`。
- KNOWN: 只有已监控且存在 `last_successful_page_url` 的商品才能创建任务；目标 URL 原样复制，缺失时 fail-closed 并返回“缺少完整采集链接，请先通过插件成功保存一次商品”。
- KNOWN: 任务状态为 `PENDING`、`LEASED`、`SUCCEEDED`、`RETRYABLE_FAILED`、`BLOCKED`、`CANCELLED`；同一商品、范围和时间桶的活动任务幂等去重。
- KNOWN: `/api/v1/local-connector/tasks/claim` 使用 `local-collection-task-claim.v1` 和 `PROJECT_012_EXTENSION` 合同，通过单条条件更新原子领取；租约默认 20 分钟，过期租约可被后续领取回收。
- KNOWN: complete/fail、取消、手动重试和列表/详情 API 均只返回安全字段；普通查询不返回租约 token，完成重复提交幂等，失败按可重试/阻塞分类。
- KNOWN: 商品详情“立即检查”只创建任务并显示等待插件领取；`/tasks` 已展示真实任务列表、状态、范围、目标链接和安全操作，不执行插件采集。
- KNOWN: 迁移前已执行备份：`D:\work\012\system\data\backups\m5-m6-b1-pre-local-monitoring-task-queue-20260818-114656`；迁移 `20260818_0008` 后商品/快照/图片计数保持 `5/22/163`。
- KNOWN: 自动化验证通过：插件 `308/308 PASS`，后端 `81 passed`，前端 `41/41 PASS`，frontend lint/build/audit、compileall、Alembic、Manifest 和第二大脑图谱检查通过。
- KNOWN: 临时端口 `18112/18113` 的本机 API 与 Chrome UI 真实验证通过；任务经历 `PENDING → LEASED → SUCCEEDED`，重复完成幂等，任务列表和商品详情截图位于 `system/docs/previews/m6-b1-task-list.png`、`m6-b1-product-create-task.png`，结构化记录位于 `m6-b1-task-lifecycle-verification.json` 和 `m6-b1-browser-ui-verification.json`。
- KNOWN: `M6_B1_LOCAL_TASK_QUEUE = PASS`。
- KNOWN: `M6_B1_MANUAL_TASK_CREATION = PASS`。
- KNOWN: `M6_B1_TASK_DEDUPLICATION = PASS`。
- KNOWN: `M6_B1_ATOMIC_TASK_CLAIM = PASS`。
- KNOWN: `M6_B1_LEASE_EXPIRY = PASS`。
- KNOWN: `M6_B1_COMPLETE_IDEMPOTENCY = PASS`。
- KNOWN: `M6_B1_FAILURE_CLASSIFICATION = PASS`。
- KNOWN: `M6_B1_REAL_TASK_UI = PASS`。
- KNOWN: `M6_B1_REAL_LOCAL_API_RETEST = PASS`。
- NOT_IMPLEMENTED: `PLUGIN_TASK_CLAIM_EXECUTION`。
- NOT_IMPLEMENTED: `AUTO_TAB_OPEN`、`DAILY_SCHEDULER`、`MISSED_TASK_CATCHUP`、`STORE_MONITORING_EXECUTION`。
- INFERRED: M6-B.2 应在用户明确决定后实现插件手动领取、打开完整来源页面、读取并回传结果；本轮不实现。

## KNOWN: M6-UI-R2 商海观澜品牌接入与客户界面文案收口（2026-08-18）

- KNOWN: 本轮从 `codex/m6-b1-local-monitoring-task-queue` 的 `1dc278effabdee7165a8f7cf9ca8a95951fb2011` 创建 `codex/m6-ui-r2-shanghai-guanlan-brand`，只修改统一仓库 `system/frontend`、前端测试、品牌资产、UI 验证证据和根第二大脑文档。
- KNOWN: 客户侧正式品牌为“商海观澜”，副标题为“电商情报工作台”；`012` 仅继续作为仓库、内部模块和开发代号使用。
- KNOWN: 用户确认的透明 PNG 原样复制到 `system/frontend/src/assets/brand/guanlan-logo.png`；源文件与仓库文件 SHA-256 均为 `42C6B30084987BDD56E715AF6622E2DC6571C2A3F93E750FE38386143ADCDEDA`，未重绘、裁切或添加效果。
- KNOWN: 登录页、桌面侧栏、移动端品牌区域和 favicon 均通过本地构建资产接入；未增加外部 Logo 请求。
- KNOWN: 客户界面已移除旧品牌和 Mock/后台表述，隐藏 API、SQLite、合同、schema、DOM、XPath、hash、IMAGE_UPLOAD 等开发诊断文案；后端字段、接口和历史数据未删除。
- KNOWN: 商品详情标签统一为“概览、参数、图片、历史、近期调整”；历史与近期调整页面保留价格、时间、商品、图片和调整内容，去除 raw payload、来源接口和内部路径说明；`IMAGE_ADDED` 缩略图与既有预览能力保持。
- KNOWN: M6-B.1 任务页面继续可用，任务领取/租约/完成语义未修改；M6-B.2 仍未实现。
- KNOWN: 前端 `npm run test:run` 为 3 个测试文件、42/42 PASS；lint、build、`npm audit --omit=dev` 已通过。
- KNOWN: 统一 `scripts\test-all.ps1` 已通过：插件 308/308 PASS，后端 81 passed，前端 42/42 PASS，compileall、Alembic、Manifest、第二大脑图谱和 git diff 检查通过。
- KNOWN: 临时本机服务和真实浏览器验证覆盖 `/login`、`/`、`/products`、`/products/7`、`/changes`、`/tasks`、`/stores` 与 1920/1440/1024/390 视口，共 28 项；无页面横向溢出、console error 或外部 Logo 请求。
- KNOWN: 结构化验证记录为 `system/docs/previews/m6-ui-r2-brand-verification.json`，核心截图位于 `system/docs/previews/m6-ui-r2-*.png`。
- KNOWN: `M6_UI_R2_BRAND_IDENTITY = PASS`、`M6_UI_R2_LOGO_LOCAL_ASSET = PASS`、`M6_UI_R2_TECHNICAL_COPY_CLEANUP = PASS`、`M6_UI_R2_PRODUCT_HISTORY_COPY = PASS`、`M6_UI_R2_RECENT_ADJUSTMENTS_COPY = PASS`、`M6_UI_R2_REAL_UI_RETEST = PASS`。
- KNOWN: `M6_UI_R2_AUTOMATED_VALIDATION = PASS`。
- INFERRED: 客户侧品牌和展示文案已具备进入下一阶段的前置条件，但不改变 M6-B.2 尚待用户决定的执行边界。

## KNOWN: M6-B.2 淘宝商品链接手动监控闭环（2026-08-18）

- KNOWN: 本轮从 `codex/m6-ui-r2-shanghai-guanlan-brand` 的 `7c90533574de7b30bed75a6af4f1f5ef47661ad9` 创建 `codex/m6-b2-plugin-manual-link-task-execution`；未修改旧 `D:\work\012-system`，未修改 remote。
- KNOWN: 系统“添加监控商品”现接受单个完整 HTTPS `item.taobao.com/item.htm` 链接，按淘宝商品 ID 去重，同时原样保存用户提交的 raw URL；未知商品只创建无内部商品记录的 PENDING 任务，不伪造标题、价格、店铺或图片。
- KNOWN: 已有商品链接复用商品并恢复 ACTIVE 监控；同商品 PENDING/LEASED 活动任务通过现有 dedupe key 返回已有任务，不创建重复任务。
- KNOWN: `collection_tasks.product_id` 已扩为可空，并新增 `target_external_product_id`；0009 Alembic 迁移前已完成本机数据备份，迁移后商品 `5`、快照 `22`、图片 `163`、变化事件 `1`、监控目标 `2`、任务 `2` 均保持不减少，revision 为 `20260818_0009`。
- KNOWN: 首次成功淘宝商品接收后，未绑定任务按外部商品 ID 绑定真实 Product 和监控目标；商品保存失败不会完成任务。
- KNOWN: 插件只在用户明确点击“执行监控任务”时检查本机 health、claim 一个任务、打开任务中保存的完整 raw URL、复用用户已有淘宝登录状态读取可见商品数据，再先保存商品、后上传 MAIN+DETAIL 图片并 complete；不关闭用户已有标签页。
- KNOWN: 插件任务执行保留独立 task/tab/product identity、有限页面 readiness 重试、stale fail-closed、内存 lease token、单任务 in-flight 锁和既有图片并发/重复图/失败重试语义；SKU/OTHER 不进入默认任务范围。
- KNOWN: 商品保存成功后即使部分图片失败也 complete 任务并保留成功图片及可重试警告；图片 `created=false` 按 existing/success 计数，不计入失败。
- KNOWN: 客户 UI 增加“执行监控任务”入口、可用的淘宝链接添加弹窗和安全任务状态展示；未暴露 lease token、payload、DOM、XPath、Cookie、Token、Storage、Profile 或内部诊断。
- KNOWN: M6-B.2 自动化验证：插件 Node 测试 `311/311 PASS`，后端 pytest `85 passed`，前端 Vitest `42/42 PASS`，frontend lint/build/audit、compileall、Alembic、Manifest 和第二大脑图谱检查通过。
- KNOWN: 迁移前备份路径为 `D:\work\012\system\data\backups\m5-m6-b2-before-manual-link-task-migration-20260818-154555`，包含 `164` 个文件、`36104207` 字节。
- UNKNOWN: `M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = NOT_RUN`；尚未由用户在真实 Chrome 手动点击执行任务并确认商品、MAIN+DETAIL 图片和任务完成闭环。
- KNOWN: M6-B.2 首发版每日自动化已实现：Chrome `alarms` 每 15 分钟只负责本地唤醒，系统端按客户本机本地自然日为每个 ACTIVE 淘宝商品幂等创建一条任务；插件随后自动 claim 并逐个执行，商品之间互不阻塞。
- KNOWN: 自动路径只打开任务保存的完整淘宝 raw URL，复用当前 Chrome 用户配置中的已有淘宝登录态和精确页面权限；未授权时任务 fail-closed，不在后台弹权限窗口。
- KNOWN: 商品数据保存成功后继续先保存快照、再上传 MAIN+DETAIL 图片并 complete；既有部分图片失败、重复图片和失败回传语义未改动。此次未新增数据库列或迁移，因此无需新的数据备份。
- KNOWN: M6-B.2 自动化验证：插件 `314/314 PASS`，每日调度/本地日幂等/自动 claim 与故障释放聚焦测试通过，后端调度/API 聚焦测试 `26 passed`。
- KNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED`；用户明确同意把当前多商品每日监控验证作为阶段性通过处理，不再阻塞首发稳定性路线。
- UNKNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`；尚未独立观察完整跨本地自然日的自动执行过程，不得把该项写成真实计时复验通过。
- NEXT: `M6-B.3_FAILURE_RECOVERY_STABILITY`，只处理登录失效、页面异常、失败分类、重试和任务生命周期收口。
- NOT_IMPLEMENTED: 批量链接、店铺监控、通知推送、天猫/JD 执行、云端同步和发布打包。

## KNOWN: M6-B.2R 任务失败状态与执行标签页清理（2026-08-19）

- KNOWN: 用户真实测试反馈过一次“数据抓取失败，但监控任务显示执行完成，系统最新监控显示没变化”，并指出多个商品执行时任务标签页不应长期累积；该反馈是本轮修复的真实触发证据。
- INFERRED: `created=false` 本身表示商品可见数据已成功读取且业务状态没有变化，不应被当作抓取失败；此前插件执行器返回通用“监控任务已完成”，没有把“读取成功、无变化”明确告知用户。
- KNOWN: 实际标签页泄漏根因为 `executeClaimedCollectionTask` 的 `finally` 只清空内存引用，没有调用 `tabs.remove`；现已在成功、失败、超时和 stale 路径统一关闭本次任务创建的标签页，用户原有标签页不受影响。
- KNOWN: 商品读取/保存失败仍只回传 `/fail`，不会回传 `/complete`；自动批处理汇总在存在失败任务时返回 `ok=false` 与 `PARTIAL_FAILURE`。
- KNOWN: `created=false` 的有效读取现在返回 `NO_CHANGE`、`dataStatus=NO_CHANGE` 和“本次读取成功，商品数据没有变化”；系统任务仍按成功完成保存，避免把无变化误判为失败。
- KNOWN: 新增匿名回归覆盖任务失败不完成、任务页清理、无变化状态和自动失败汇总；插件全量 Node 测试为 `316/316 PASS`。
- KNOWN: 本轮未修改 `system/` 生产代码、任务状态 API 合同、商品字段、图片上传合同、Manifest 权限或 remote；仅将一条写死日期的调度测试改为相对本机自然日，未新增数据库迁移和备份要求。
- KNOWN: 用户真实 Chrome 复验已确认：监控任务完成后，本次任务创建的淘宝页面会自动关闭；该结果补记为 `M6_B2R_TASK_TAB_CLEANUP_REAL_RETEST = PASS_USER_CONFIRMED`。
- KNOWN: 用户截图中的绿色“本次读取成功，商品数据没有变化”是任务执行结果，不是当前活动标签页的商品数据；任务页关闭后 Side Panel 会重新绑定当前活动页，因此顶部 `UNKNOWN` 与任务结果可以同时出现。
- KNOWN: `M6_B2R_NO_CHANGE_DISPLAY_REAL_RETEST = PASS_USER_SCREENSHOT`；失败任务状态的真实复验仍未单独确认。
- INFERRED: 任务页自动关闭真实复验已通过，M6-B.2R 的页面生命周期问题可以收口；在补齐无变化/失败路径的真实确认前，不把整项稳定性复验扩大为完全通过。
- NEXT = M6-B.3_FAILURE_RECOVERY_STABILITY

## KNOWN: M6-B.2R1 手动队列批处理与任务结果展示（2026-08-19）

- KNOWN: 手动“执行监控任务”入口已改为一次按队列顺序处理待执行任务，单次最多 50 条；不会并发打开多个淘宝页面。
- KNOWN: 每个任务仍独立 claim、读取、保存、complete/fail，并在该任务结束后关闭本次创建的淘宝页面，再进入下一个任务。
- KNOWN: 单个任务失败只计入汇总，不阻塞后续任务；最终返回成功数、无变化数、部分图片失败数和失败数对应的安全摘要。
- KNOWN: Side Panel 将任务结果标记为“最近一次监控任务”，不再让任务结果看起来像当前活动页面的商品数据；当前页状态仍按 tab/page identity 独立显示。
- KNOWN: 新增匿名批处理和任务结果展示回归；插件全量 `318/318 PASS`，后端 `87 passed`，前端 `42/42 PASS`，统一验证脚本通过。
- KNOWN: 用户真实复验已确认多个待执行任务会逐个打开、逐个关闭并显示完整汇总；`M6_B2R1_REAL_BATCH_RETEST = PASS_USER_CONFIRMED`。
- NEXT = M6-B.3_FAILURE_RECOVERY_STABILITY

## KNOWN: M6-B.2R2 重复任务去重与商品检查状态（2026-08-19）

- KNOWN: 重复任务根因是“添加监控链接”和商品详情“立即检查”使用了包含计划分钟桶的活动 `dedupe_key`；同一淘宝商品跨入口或跨分钟会得到不同 key。
- KNOWN: 同一平台、任务类型和淘宝商品 ID 现在最多保留一个 `PENDING/LEASED` 活动任务；计划时间不再拆分活动队列，两个创建入口统一复用同一任务。
- KNOWN: 数据库中既有的活动重复项在任务列表中只展示一个；领取时其余待执行重复项以稳定合并原因取消并从客户任务列表隐藏，数据库历史行不删除，也不会再次采集。
- KNOWN: 商品接口返回安全的最新任务摘要；商品详情优先显示“检查队列中”“已完成（最后日期：...）”或失败状态，不再用监控目标状态掩盖队列状态。
- KNOWN: 商品详情已删除“最近接收”和“当前状态形成于”；历史与近期调整数据未删除。
- KNOWN: 每日 alarm、本地自然日边界和自动领取流程未改；若上一日任务仍为活动状态，次日调度先复用该任务而不堆积重复项，任务结束后仍可为当前自然日创建下一次检查。
- KNOWN: 本轮未修改插件生产代码、批量顺序执行、采集字段、图片上传、数据库模型、Alembic 或 Manifest；统一验证为插件 `318/318 PASS`、后端 `90 passed`、前端 `45/45 PASS`。
- KNOWN: 用户真实界面复验确认队列没有重复添加，商品详情状态正常；`M6_B2R2_REAL_UI_RETEST = PASS_USER_CONFIRMED`。
- NEXT = M6-B.3_FAILURE_RECOVERY_STABILITY

## KNOWN: M6-B.2 首发版多商品每日自动监控路线已确认（2026-08-18）

- KNOWN: 首发版面向多个淘宝商品；客户可以从系统手动添加完整商品链接，也可以在淘宝商品页通过现有插件“保存到本机系统”入口导入，两个来源统一进入同一套商品、监控目标、任务、快照和变化链路。
- KNOWN: 首发版的自动化口径为每个 ACTIVE 淘宝监控商品按客户本机本地自然日每天执行一次，不是单商品、不要求打开页面后无点击自动导入，也不做店铺级监控。
- KNOWN: 采集继续复用客户当前浏览器中的淘宝登录状态和既有精确页面权限；不得读取、保存或传输 Cookie、Token、Storage、Profile，不自动登录或绕过验证/风控。
- KNOWN: 现有手动“执行监控任务”保留为立即采集和故障排查入口；本轮只在现有 M6-B.2 任务队列上补每日自动触发和领取执行。
- INFERRED: 每个监控商品的每日任务必须独立幂等，单商品失败不得阻塞其他商品；成功采集继续先保存商品数据、再保存 MAIN+DETAIL 图片，并由既有快照/变化引擎生成历史和近期调整。
- KNOWN: 每 15 分钟 Chrome 本地 alarm 只负责唤醒，系统端按本地自然日幂等建立任务，插件自动逐个领取执行；自动化测试已通过，未改变两条既有商品导入入口。
- KNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED`；该阶段不再阻塞 M6-B.3。
- UNKNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`；完整跨自然日观察仍是未执行证据项。
- KNOWN: 店铺监控、AI 图生图、通知、云端、天猫/JD 和其他扩展继续后置。
- NEXT = M6-B.3_FAILURE_RECOVERY_STABILITY

## KNOWN: M6-B.3 首发失败恢复与任务稳定性（2026-08-19）

- KNOWN: 本轮首个确定根因是失败分类链路不一致：插件曾无条件发送 retryable=true，登录/风控/权限/不支持页面被错误标成临时失败；登录或验证重定向又在商品身份校验前被误报为 STALE_TARGET；旧正则还把 NOT_READY 归入 INCOMPLETE_PAGE；后端曾信任客户端 retryable 布尔值。
- KNOWN: 现在由显式 error_code 闭集驱动失败策略。LOGIN_REQUIRED、RISK_CONTROL、PERMISSION_DENIED、UNSUPPORTED_PAGE、INCOMPLETE_PAGE 首次进入 BLOCKED；PAGE_NOT_READY、BRIDGE_UNREACHABLE、TASK_TIMEOUT、STALE_TARGET、SYSTEM_UNAVAILABLE、NETWORK_ERROR、PRODUCT_SAVE_FAILED、UNKNOWN_FAILURE 进入 RETRYABLE_FAILED，达到最大尝试次数后转 BLOCKED。
- KNOWN: 淘宝登录和验证/风控重定向在商品身份判断前识别为稳定原因；reader、bridge、本机系统响应和 stale 错误均映射到受控合同码。真实失败不走 complete；有效读取但无变化继续按成功完成。
- KNOWN: 任务页和商品详情区分“暂时失败”和“需要处理”，显示登录、验证、权限、完整页面等可操作原因；任务标签页 finally 清理、失败 Promise/in-flight 释放、多商品顺序执行和旧商品隔离保持。
- KNOWN: 本轮新增插件、后端和前端匿名回归；插件 Node 测试 324/324 PASS，后端 pytest 92 passed，前端 Vitest 47/47 PASS，语法、Manifest、图谱、compileall、Alembic、lint、build 和 diff 检查通过。
- SUPERSEDED: 本阶段当时的 `M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN` 已由 2026-08-22 的 RC.1 预验收与 2026-08-24 的 RC.2 定向复验组合收口。
- UNKNOWN: M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN；该证据缺口保留，不阻塞本轮代码收口。
- NEXT: 完成一次真实 Chrome 失败路径验收；通过后再进入本地版 v0.1 的启动、插件安装、首次配置、升级和备份流程。

## KNOWN: M6-B.3 任务租约恢复与执行状态收口（2026-08-19）

- KNOWN: 首个确定回退点是任务领取后设置 20 分钟 `LEASED` 租约，但任务列表、任务详情和商品详情读取不会回收过期租约；只有下一次 claim 才会触发回收。
- KNOWN: 插件执行期间现在每 5 分钟通过现有本机任务通道续租；成功、失败、超时、stale 和异常都在 finally 中停止续租。
- KNOWN: 过期租约在任务列表、任务详情、商品列表和商品详情读取前回收到 `PENDING`；`PENDING` 显示“检查队列中”，`LEASED` 显示“正在执行”。
- KNOWN: 新增 `TASK_LEASE_LOST` 受控失败码和续租接口；失去租约不会进入 `/complete`，也不会被误报为成功。
- KNOWN: 本轮未修改淘宝字段提取、商品/图片读取顺序、图片上传合同、Manifest、本机端口或敏感字段边界。
- KNOWN: 自动化验证为插件 `325/325 PASS`、后端 `95 passed`、前端 `48/48 PASS`，语法、Manifest、图谱、compileall、Alembic、lint、build 和 `git diff --check` 均通过。
- SUPERSEDED: 本阶段当时的 `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN` 已由 RC.1 任务 11 的租约过期回收、Chrome 重启后重新领取和无重复活动任务证据取代。
- NEXT: 完成一次真实 Chrome 失败路径与租约恢复验收，通过后进入本地版 v0.1 启动、插件安装、首次配置、升级和备份流程。

## KNOWN: M6-Release-R1 首发版客户界面收口（2026-08-20）

- KNOWN: 首发客户界面只暴露数据总览、监控商品、近期调整和采集任务；店铺、通知、设置和账户不出现在生产导航、顶栏或客户按钮入口。
- KNOWN: `/login`、`/stores`、`/notifications`、`/settings`、`/account` 及已覆盖的遗留子路径由统一发布能力清单驱动，安全返回数据总览；同一清单也驱动导航过滤。
- KNOWN: 本机工作台直接进入数据总览，演示登录不再是启动前置；顶部语义为“商品监控工作台”，侧栏状态说明只描述商品与近期调整。
- KNOWN: 未发布页面组件、后端合同和数据库结构保留供后续版本复用；本轮未进入 Tauri、Windows 桌面壳、插件采集或后端任务语义改造。
- KNOWN: 本轮及后续图片修复只修改 `system/frontend` 表现层、前端测试和 `system/docs/previews/` 证据；未修改 `extension/`、FastAPI、数据库、Alembic、Manifest、本机端口或真实业务数据。
- KNOWN: 数据总览“今日焦点变化”主图现在由独立固定缩略图框约束为 `42x42` CSS px，图片自身为 `40x40` 内容区并使用 `object-fit: cover`；桌面与窄视口均不再被原始图片比例撑开。
- KNOWN: 前端 `npm run lint` 通过，Vitest `49/49 PASS`，production build 通过；本机 Playwright 临时浏览器验证四个首发路由在 1440/390 视口共 `8` 项、旧直达路径 `10` 项，横向溢出 `0`、console error `0`、外部请求 `0`；图片缩略图桌面/移动补充验证通过。
- UNKNOWN: M6-B.3 真实 Chrome 失败路径和租约恢复验收仍为 `NOT_RUN`；本轮 UI 证据不替代用户对淘宝登录、验证/风控、续租和过期回收的真实复验。

## KNOWN: M6-Release-R2 Tauri 桌面 App 基础闭环（2026-08-21）

- KNOWN: 已在 `codex/m6-release-r2-tauri-desktop-loop` 实现 Tauri 2 内部桌面壳，复用现有 React/Vite 工作台和 FastAPI 服务；内部构建产物为 `system/desktop/artifacts/m6-release-r2-internal/商海观澜.exe`，不作为正式客户安装包。
- KNOWN: 双击内部 EXE 会启动同目录 PyInstaller FastAPI sidecar，在 `127.0.0.1:18012` 通过每次启动随机 token 的 `/health/desktop` 完成健康检查；已有端口服务不匹配 token 时启动 fail-closed，不接管该服务。
- KNOWN: 桌面版前端构建直接访问 `http://127.0.0.1:18012`，不依赖 Vite proxy；现有 Chrome 插件继续使用固定 loopback 地址。
- KNOWN: 已实现单实例恢复/聚焦、关闭窗口隐藏到托盘；托盘“退出应用”使用 Tauri/Muda 原生预定义 Quit，由应用事件循环统一停止 sidecar，退出后 `18012` 不再监听。窗口标题、托盘与应用图标使用“商海观澜”品牌资产。
- KNOWN: R2 sidecar 只使用 `%LOCALAPPDATA%/com.shanghaiguanlan.workbench.internal/r2-internal-test` 隔离测试目录；未读取、迁移或修改 `system/data/012-system.db`，其 SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN: `scripts/test-all.ps1` 现在为后端/Alembic 验证自动创建隔离 SQLite 与图片目录；本轮全量验证为插件 `325/325 PASS`、后端 `97 passed`、前端 `51/51 PASS`，并通过 lint、production/desktop build、compileall、Alembic、第二大脑图谱、`cargo check`、Rust `2 passed` 和 `git diff --check`。
- KNOWN: 重新构建后的 sidecar smoke、端口冲突 smoke 均通过；跟踪脚本 `system/desktop/test-tray-exit.ps1` 对最终内部产物连续 3 次从全新进程验证单实例、关闭隐藏、托盘恢复、原生退出、sidecar 与端口共同停止，均通过。
- KNOWN: 收口期间用户曾在一个已被多轮 Win32 菜单探针操作的旧运行实例上点击“退出应用”但未退出；该实例不满足干净验证前提，因此不作为最终产物的通过或失败证据。退出路径随后已加固为原生预定义 Quit。
- KNOWN: `FINAL_ARTIFACT_MANUAL_TRAY_EXIT_RETEST = PASS_USER_CONFIRMED`；用户已在加固后的最终内部产物上手动点击“退出应用”，确认桌面进程、sidecar、`18012` 和托盘图标均正常退出/消失。
- UNKNOWN: R2 不包含正式安装包、自动更新、用户正式数据目录/迁移、首次启动引导、插件安装流程、云端或手机端；这些属于 R3 或后续单独授权范围。

## KNOWN: M6-Release-R3-1 正式数据目录与显式迁移（2026-08-22）

- KNOWN: 正式本机数据目录固定为 `%LOCALAPPDATA%/Shanghaiguanlan/data`，包含 `012-system.db`、`product-images`、`backups`、`logs` 和 `cache`；R2 仍默认使用 `%LOCALAPPDATA%/com.shanghaiguanlan.workbench.internal/r2-internal-test`。
- KNOWN: `system/src/app/core/data_layout.py` 定义 internal/formal/legacy 三种目录布局和版本标记；正式模式要求目录标记与数据库同时存在，sidecar 默认仍是 internal，避免误读正式或真实旧目录。
- KNOWN: `system/src/app/core/data_migration.py` 与 `scripts/migrate-local-data.ps1` 提供用户显式执行的迁移合同：要求 `127.0.0.1:18012` 未监听，先做 SQLite backup API 和图片 SHA-256 备份，再迁移到不存在的目标目录，并校验完整性、表计数和图片清单；目标已存在、路径重叠或校验失败时不覆盖源/目标。
- KNOWN: 正式 sidecar 模式使用正式目录的 SQLite、图片库和 `data\logs\sidecar.log`；迁移后的正式目录立即包含支持目录。
- KNOWN: 本轮没有执行真实数据迁移，没有修改 `system/data/012-system.db`，也没有修改或清理旧 `D:\work\012-system`。
- KNOWN: R3-1 只完成数据目录、迁移工具和 formal sidecar mode；首次启动引导、用户模式切换、插件安装流程、正式安装包和自动更新尚未实现。
- UNKNOWN: 正式模式尚未完成人工桌面验收；真实数据迁移仍需后续用户明确执行并保留迁移前备份证据。

## KNOWN: M6-Release-R3-2 首次启动与插件连接引导（2026-08-22）

- KNOWN: 数据模式改为编译期 `GUANLAN_DESKTOP_DATA_MODE` 决定，客户界面不提供 internal/formal 切换；R3-2 内部构建仍使用隔离 internal 数据。
- KNOWN: 正式目录未就绪时桌面壳可进入首次启动引导，但不会启动 sidecar；用户只能显式创建空白正式工作区，或先使用 R3-1 工具完成迁移，不会从 `system/data` 自动迁移。
- KNOWN: 首次启动引导覆盖本机服务、正式数据目录、Chrome、扩展释放、插件连接/版本、淘宝任务状态和第一个监控商品；状态可中断、恢复和重新打开，完成后进入工作台。
- KNOWN: 扩展稳定释放目录为 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`；App 只打开 Chrome 扩展管理页和插件目录，不静默修改 Chrome。
- KNOWN: `观澜` Chrome 扩展版本为 `0.2.0`，使用 `local-connector-heartbeat.v1` 每分钟发送内存心跳；90 秒内没有有效心跳时只显示“未检测到插件，可能未安装或 Chrome 未启动”。
- KNOWN: 淘宝状态只由插件真实任务结果更新为 `NOT_VERIFIED`、`AVAILABLE` 或 `LOGIN_EXPIRED`；实现不读取 Cookie、Token、Storage 或 Profile，引导持久化状态也不包含登录态。
- KNOWN: 工作台新增“运行状态”入口，可查看本机服务、Chrome、插件连接/版本和淘宝状态，并通过“重新配置插件”回到引导；取消重新配置会恢复原进度。
- KNOWN: 全量验证通过：插件 `328/328 PASS`、后端 `103 passed`、前端 `59/59 PASS`、Rust internal/formal 各 `8/8 PASS`；内部桌面构建、单实例、托盘退出停止 sidecar 及 1440/390 视觉验证均通过。
- KNOWN: R3-2 内部测试 EXE 为 `system/desktop/artifacts/m6-release-r3-2-internal/商海观澜.exe`，SHA-256 为 `AC1A3431F7E0682AF06874F160C6482A5E1BD24AED87BE0840A56ABE5559128D`；该产物不是客户正式安装包。
- KNOWN: 最终验证后正式目录 `%LOCALAPPDATA%/Shanghaiguanlan/data` 仍不存在，真实 `system/data/012-system.db` SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- UNKNOWN: 正式客户模式 EXE、真实 Chrome 插件加载/心跳/淘宝任务状态和真实数据迁移尚未人工执行；M6-B.3 真实 Chrome 失败恢复与租约恢复仍是正式发布门槛。

## KNOWN: M6-Release-R3-3 本机数据备份与恢复界面（2026-08-22）

- KNOWN: 本机备份格式为 `shanghaiguanlan-local-backup.v1` / `.guanlan-backup`；归档只包含 SQLite 一致性副本、商品图片和 `manifest.json`，不包含日志、缓存、插件程序或临时文件。
- KNOWN: 备份清单记录格式/App/数据布局版本、UTC 时间、商品/历史/图片/监控目标/任务/近期调整计数、数据库完整表计数与 Alembic revision，以及数据库和逐图片文件的 SHA-256/大小清单；读取、导出和恢复前都会完整复验。
- KNOWN: 恢复先把所选归档复制到同卷随机暂存目录并验证，在暂存数据库上执行当前 Alembic upgrade，再把当前数据创建为 `pre_restore` 自动备份；只有全部前置校验通过后才交换业务数据库和商品图片目录。
- KNOWN: 恢复期间 Tauri 停止其拥有的 sidecar 以暂停写入；交换使用同卷 rename 和原子恢复日志，失败时按原数据库与图片树 SHA-256 回滚，异常中断由下次 sidecar 启动恢复，成功后清理旧文件并重启 sidecar。
- KNOWN: Tauri 对备份维护实行进程内互斥；正常托盘退出在维护期间被阻止并重新显示窗口，避免用户退出中断恢复。文件对话框权限只开放选择备份和导出位置，不通过 shell 拼接路径。
- KNOWN: 工作台新增“数据备份”入口和客户可见备份列表，普通界面展示备份时间、类型、商品数、历史数、图片数、大小和校验状态；哈希、数据库版本和本机路径只在技术详情中展示。
- KNOWN: R3-3 全量验证为插件 Node `332/332 PASS`、后端 pytest `113 passed`、前端 Vitest `66/66 PASS`、Rust internal/formal 各 `11/11 PASS`；打包后 sidecar 创建/列出/导出/外部恢复烟测、单实例、托盘退出停止 sidecar 和 1440/390 视觉验证均通过。
- KNOWN: 内部测试 EXE 为 `system/desktop/artifacts/m6-release-r3-3-internal/商海观澜.exe`，SHA-256 为 `3D2EDA586BA7A84AA1392590457FEE550BEDFA1877A7A77018AEE615D7F1C9F5`；sidecar SHA-256 为 `6BC7FA8432F16F100A14E61F7A90C495AC06559F011C10FD4741ED47B89E59AB`。该产物继续使用隔离 internal 数据，不是正式客户安装包。
- KNOWN: 最终验证后 `%LOCALAPPDATA%/Shanghaiguanlan/data` 仍不存在；真实 `system/data/012-system.db` SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`，没有执行真实迁移，也没有修改旧 `D:\work\012-system`。
- UNKNOWN: 正式客户模式、真实数据迁移、真实 Chrome 插件加载/心跳和 M6-B.3 真实失败/租约恢复仍未人工验收，继续作为 R4 发布门槛。
- NEXT: `M6_RELEASE_R4_WINDOWS_INSTALLER_UPGRADE_PROTECTION`，实现正式 Windows 安装包、升级/卸载数据保护和干净电脑全流程验收，不在 R3-3 提前实现云端或新业务功能。

## KNOWN: M6-Release-R4 RC.1 Windows 安装包与升级保护（2026-08-22）

- KNOWN: 已生成 `0.1.0-rc.1` 当前用户级 NSIS 候选安装包，正式 bundle identifier 为 `com.shanghaiguanlan.workbench`；安装包内置 React/Vite 前端、PyInstaller FastAPI sidecar、运行依赖、Chrome 扩展和 WebView2 bootstrapper，并创建桌面与开始菜单入口。
- KNOWN: 正式程序与 `%LOCALAPPDATA%/Shanghaiguanlan/data` 分离；已有正式数据库跨 App 版本启动前先创建 `automatic` 备份，再通过 R3-3 的暂存升级、`pre_restore` 安全备份、原子交换和失败回滚完成 schema 准备。同版本重复启动不重复备份，失败不推进 `app-release.json`。
- KNOWN: 覆盖安装不复制、覆盖或删除正式数据；卸载默认保留数据，只有用户明确勾选“同时永久删除商品、图片和备份（默认保留）”才删除 `%LOCALAPPDATA%/Shanghaiguanlan`。R4 未启用在线自动更新。
- KNOWN: 最终 RC 产物为 `system/desktop/artifacts/m6-release-r4-0.1.0-rc.1/商海观澜-Setup-0.1.0-rc.1.exe`，大小 `26520790` 字节，SHA-256 为 `677F98DA8B26C76C96DC9E96C8E6D598784966EB9E5190B432C9413BF49895B0`，Authenticode 状态为 `NotSigned`。
- KNOWN: 全量验证为插件 Node `336/336 PASS`、后端 pytest `116 passed`、前端 Vitest `66/66 PASS`、Rust internal/formal 各 `12/12 PASS`；安装资源、同版本覆盖、静默卸载、打包 sidecar 正式工作区、跨版本自动备份/原子升级/幂等和 M6-B.3 自动化门槛均通过。
- KNOWN: 隔离验证后 `%LOCALAPPDATA%/Shanghaiguanlan` 仍不存在；真实 `system/data/012-system.db` SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`，没有执行真实迁移，也没有修改旧 `D:\work\012-system`。
- KNOWN: 当前候选包没有代码签名证书，Chrome Web Store 尚未发布，因此只能标记为内部 RC，不是客户正式 `v0.1.0`。
- KNOWN: `M6_B3_REAL_CHROME_FAILURE_RETEST = RC1_PARTIAL_WITH_FINDINGS`；登录失效、权限拒绝、stale 目标和页面保护已实机观察，但连接状态、图片链路和页面错误分类仍有发现。
- KNOWN: `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = RC1_PASS`；任务 11 在 Chrome 被关闭后租约过期回到待执行，重启 Chrome 后被重新领取并成功完成，未产生重复活动任务。
- SUPERSEDED: `M6_RELEASE_R4_RC2_TARGETED_FIXES` 已由 2026-08-23 的代码与隔离自动化以及 2026-08-24 的真实 Chrome 定向复验和品牌收口完整取代。

## KNOWN: M6-B.3 RC.1 真实 Chrome 隔离预验收（2026-08-22）

- KNOWN: 本轮真实 Chrome 隔离预验收已结束；应用、sidecar、`127.0.0.1:18012` 和隔离 Chrome 已关闭，正式数据目录仍不存在，真实数据库 SHA-256 未变化。
- KNOWN: 多商品执行、任务页自动关闭、登录失效恢复、权限拒绝恢复、stale 目标保护、租约释放/过期回收和托盘退出均已形成证据。
- KNOWN: 用户确认所有测试商品页面在插件端已经采集到图片，但 App 商品图库没有对应图片；任务证据中的图片结果均为 `0`，因此图片从插件到 App 的链路是已确认的端到端缺陷，不是“尚未验证”。
- KNOWN: RC.1 连接心跳为已连接且插件版本正确，但任务成功或登录失败后淘宝状态仍停留在 `NOT_VERIFIED`。
- KNOWN: 当时被描述为“页面未就绪”的场景实际使用了无参数简化链接；用户随后明确该类页面可能缺少商品信息，因此返回 `INCOMPLETE_PAGE` 并阻止写入是正确的 fail-closed 行为，不是已确认的错误分类缺陷。
- KNOWN: 真正的临时读取失败 `TAOBAO_VISIBLE_EXPORT_TRAVERSAL_TRUNCATED` 已映射为可重试 `PAGE_NOT_READY`；RC.2 只补强该边界回归，没有把信息不完整页面错误改成可重试。
- SUPERSEDED: 图片断链位置和淘宝状态根因已在 RC.2 定位并修复，见下一节。
- EVIDENCE: `system/.cache/m6-b3-real-chrome-acceptance/20260822-162204/m6b3-final-real-chrome-summary.json`。

## KNOWN: M6-Release-R4 RC.2 定向修复与候选包（2026-08-23）

- KNOWN: RC.1 图片断链根因位于插件监控任务执行器：生产扫描返回 `collection.report.candidates`，任务路径却读取不存在的 `collection.candidates`，所以插件界面能看到图片而任务结果稳定为 `0/0/0`。RC.2 直接按生产合同读取，并继续只上传冻结范围 `MAIN + DETAIL`。
- KNOWN: 新增回归使用真实生产嵌套结构，同时提供 `MAIN`、`DETAIL`、`OTHER` 候选；修复前稳定复现 0 次上传，修复后只上传前两类并把 `2/0/0` 写入任务完成结果。
- KNOWN: 淘宝状态根因为 MV3 Service Worker 重启后内存状态回到 `NOT_VERIFIED`，周期心跳会覆盖刚由真实任务产生的结果。RC.2 由 FastAPI 在当前 App 会话内记录真实接收/完成的 `AVAILABLE` 和 `LOGIN_REQUIRED` 的 `LOGIN_EXPIRED`；后续 `NOT_VERIFIED` 心跳不能清空真实结果，断开连接时仍只显示尚未验证。
- KNOWN: 打包后二进制图片烟测在 `system/.cache` 随机隔离目录实际启动 PyInstaller sidecar，写入匿名商品和 `MAIN/DETAIL` 两图，并验证商品 `image_count=2`、主图封面、图库顺序、文件持久化和内容 SHA-256 回读全部通过。
- KNOWN: 统一验证为插件 Node `338/338 PASS`、后端 pytest `118 passed`、前端 Vitest `66/66 PASS`、Rust `12/12 PASS`；前端 lint/build、Alembic、第二大脑图谱、打包备份恢复、RC.1→RC.2 自动备份/原子升级、M6-B.3 自动恢复门槛、单实例/托盘退出和正式安装器隔离 smoke 均通过。
- SUPERSEDED: 2026-08-23 首次生成的 RC.2 安装包已由 2026-08-24 完成真实 Chrome 复验和扩展品牌收口后的最终内部候选包取代；历史哈希保留在当日报告。
- KNOWN: 最终隔离验证后 `%LOCALAPPDATA%/Shanghaiguanlan` 仍不存在，`127.0.0.1:18012` 无监听，桌面/sidecar 无残留进程；真实 `system/data/012-system.db` SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN: `RC2_REAL_CHROME_IMAGE_LOOP = PASS`；用户已确认真实商品在 App 数据总览显示正常封面，商品图库正常显示 `9` 张图片。
- KNOWN: `M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS`；图片权限、成功状态、登录失效、同任务恢复和无重复数据已通过，RC.1 租约回收证据保留。
- UNKNOWN: `R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_RUN`；RC.2 定向复验通过后，再到借用的无开发依赖电脑完成安装到卸载重装全流程。
- KNOWN: Chrome Web Store 仍未发布且 Windows 代码签名仍不可用，因此 RC.2 继续是内部候选包，不是客户正式 `v0.1.0`。
- NEXT: `M6_RELEASE_R4_CLEAN_WINDOWS_ACCEPTANCE`。

## KNOWN: M6-Release-R4 RC.2 真实 Chrome 定向复验与观澜扩展品牌收口（2026-08-24）

- KNOWN: Side Panel 的手动监控入口此前只请求淘宝页面权限，没有在同一用户点击链路请求 `https://*.alicdn.com/*`，因此插件能扫描图片但后台任务无法读取图片二进制。当前实现会在 claim 前一次性检查并请求淘宝页面与图片 CDN 权限；图片权限被拒绝时不领取任务。
- KNOWN: 授权后的真实任务保存 `9` 张图片（`MAIN=4`、`DETAIL=5`），所有本机内容接口返回 HTTP 200 且内容非空；用户确认数据总览封面尺寸正常、商品图库 `9` 张图片全部正常显示。首次授权执行另有 `1` 张候选图片下载失败，后续幂等重试为 `succeeded=9`、`existing=9`、`failed=0`，快照数与图片数均未增加。
- KNOWN: 部分图片失败现在是任务完成警告并显示精确成功/失败数量，不再用红色整体失败误导；`images.succeeded` 已包含 `images.existing`，汇总不会重复相加。
- KNOWN: 真实任务成功后的 `AVAILABLE` 能跨扩展重新加载和新心跳保持；退出淘宝后的同一任务以 `LOGIN_REQUIRED` / `BLOCKED` 释放租约并显示 `LOGIN_EXPIRED`，该状态同样能跨重新加载保持。重新登录后重新入队的是原任务，任务总数未增加，最终成功并恢复 `AVAILABLE`。
- KNOWN: `M6_B3_REAL_CHROME_TARGETED = PASS_COMBINED_RC1_RC2`；RC.1 已确认 Chrome 关闭后的租约过期回收、重新领取和无重复活动任务，RC.2 已确认图片、权限、登录失效和同任务恢复。完整证据位于 `system/.cache/m6-r4-rc2-real-chrome-retest/20260824-095227/final-summary.json`。
- KNOWN: Chrome 扩展 Manifest `name`、`short_name`、工具栏标题、Side Panel 与旧 Popup 标题统一为“观澜”，心跳 `extension_name` 同步为“观澜”；16/32/48/128 图标由桌面 App 的观澜 Logo 生成，打包产物与源码逐项哈希一致，旧通用图片图标及客户可见 `Project 012`、`012-system`、`采集伴侣` 文案未进入产物。内部 `PROJECT_012_*` 协议标识未改。
- KNOWN: 最终全量验证为插件 Node `344/344 PASS`、后端 pytest `118 passed`、前端 Vitest `66/66 PASS`；前端 lint/build、compileall、Alembic、Manifest 权限边界、第二大脑图谱、打包图片上传/封面/图库、安装器结构、单实例和托盘退出均通过。
- SUPERSEDED: 2026-08-24 生成的 RC.2 安装包哈希仅保留作历史证据，不再作为后续验收输入。
- KNOWN: 2026-08-25 重建了同版本修订 RC.2：Tauri 维护命令现在能从非 UTF-8 前置噪声中提取有效 JSON；验收脚本会在各阶段写 checkpoint，失败也会留下 `status=FAILED` 的部分证据。修订候选安装包大小为 `26530603` 字节，SHA-256 为 `FA91EE4F9985745E310B86C16A868C03E5696720BE8A6B6233C63AA51CC244D4`，正式 sidecar SHA-256 为 `2F7A6F853DDB029A20F3DBDF4B9C962598F424A1D67DADC053B3CCF8BCBD8453`，桌面 EXE SHA-256 为 `0C62ED1C8AC2DA7576EAAE64E278F5E88B852B4AE24FA286AB941320E2185C09`，验收脚本 SHA-256 为 `D0E81088DE2EA445E5216FC313E108D273D211CEF5F2A442C187FCC807DEC36A`，Authenticode 为 `NotSigned`，仍是内部候选包。
- KNOWN: App、sidecar、`127.0.0.1:18012` 和隔离 Chrome 均已关闭。原 internal 数据已恢复为 `193` 个文件、`37825624` 字节，数据库 SHA-256 为 `E8AA7A37F424B2EBF18FC16A6FBB5BE421338BAA950864A9D077A2F5752BE04A`；RC.2 测试数据另存档且未删除。正式目录仍不存在，真实数据库 SHA-256 仍为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN: 首次外部 Windows 运行验收脚本时，Windows PowerShell 5.1 暴露 UTF-8 无 BOM 中文解析失败；验收脚本已改为 UTF-8 BOM，构建阶段新增 BOM 门禁，并通过真实 Windows PowerShell `5.1.26100.8875` 解析。纯空白升级参数也会先被 trim，不再误判为升级安装包路径。
- KNOWN: 外部测试电脑终端显示 `(base)`，表明 Conda/Python 环境处于活动状态；该电脑可继续人工功能测试，但在确认无开发依赖前不能作为最终干净 Windows 证据。
- SUPERSEDED: 当时用户决定继续使用当前外部电脑验收；旧脚本通过显式 `-AllowDeveloperTools` 记录工具路径，并把 `dependency_isolation` 写为 `NOT_PROVEN`。该主机清洁度口径已由当前打包运行链判定规则取代，历史证据仍保留。
- KNOWN: 外部功能验收已完成人工首次引导、商品采集、图片、任务失败/重试、备份创建/恢复和四项 M6-B.3 输入确认；六张用户截图已保存到 `system/.cache/m6-r4-external-functional-acceptance/20260824`，哈希与判定见其中 `summary.json`。
- KNOWN: 在“默认保留数据”的中间卸载步骤，用户为清理借用电脑主动勾选永久删除；复选框原本默认未勾选，卸载器按用户明确选择删除数据，脚本因此在重装验证前正确停止。本次不是默认删除缺陷，借用电脑最终清理已完成。
- KNOWN: 外部 `.guanlan-backup` 在脚本接收路径并继续执行时存在，但清理后按原路径复查为不存在；最终验收 JSON 未生成。因此本轮不能证明外部备份在清理后留存，也不能证明默认保留数据后的卸载重装恢复。
- KNOWN: 代码复核确认导出通过临时文件复制并原子替换目标，恢复先把来源复制到临时目录，卸载删除范围只限 `%LOCALAPPDATA%/Shanghaiguanlan`；没有移动或删除 OneDrive 外部备份的实现路径。该外部文件后来不存在的原因保持 UNKNOWN，不能归因于 App，也不能作为留存通过证据。
- KNOWN: 截图中曾出现一次“数据维护返回了无法读取的结果”，后续截图显示恢复成功、恢复前自动备份已校验且包含商品 `2`、历史 `2`、图片 `47`；当前记录为可恢复的瞬时提示观察项，没有数据丢失证据，但应在最终干净 Windows 流程中关注是否复现。
- KNOWN: 验收脚本已将中间卸载与最终清理明确分开；启动中间卸载前必须输入 `KEEP`，并明确要求保持删除复选框未勾选，JSON 生成后才单独执行最终清理。
- KNOWN: 2026-08-25 已修复维护响应解析对任意非 UTF-8 stdout 字节过度敏感的问题；Rust 桌面单元测试 `15/15 PASS`，Windows PowerShell 5.1 脚本解析和失败 checkpoint 演练通过。真实干净 Windows 仍需关注该提示是否复现。
- KNOWN: 修订 RC.2 安装器 smoke 通过，隔离 formal sidecar 的跨版本备份/原子升级与幂等检查通过；全量自动化为插件 `344/344`、后端 `118 passed`、前端 `66/66`。
- KNOWN: 剩余正式发布门槛只有独立干净 Windows 安装/升级/卸载重装全流程、Windows 代码签名和 Chrome Web Store 发布；通过前不得生成客户正式 `v0.1.0`。

## KNOWN: M6-Release-R4 本机 RC.2 功能验收（2026-08-25）

- KNOWN: 用户提供的 `r4-clean-windows-acceptance.json` 使用修订 RC.2 安装包，`status = COMPLETE`、`last_checkpoint = complete`、`failure = null`；安装包 SHA-256 与当前候选 `FA91EE4F9985745E310B86C16A868C03E5696720BE8A6B6233C63AA51CC244D4` 一致。
- KNOWN: 本机功能链路已完成并记录：商品 `4`、历史 `4`、图片 `59`、任务 `3`，插件连接为 `connected`，插件版本为 `0.2.0`，淘宝状态为 `AVAILABLE`。
- KNOWN: 本机验收确认打包资源、桌面快捷方式、开始菜单入口、托盘关闭/退出、默认保留数据卸载、重装后计数恢复和四项 M6-B.3 场景均通过；导出备份 SHA-256 已记录为 `D19C276009F1DFC177EA0EEE9D321176C5208F00D2B677A17E945557B91E5F44`。
- KNOWN: 本机 WebView2 版本为 `151.0.4129.101`；安装包 Authenticode 仍为 `NotSigned`。
- KNOWN: 本机检测到 `python.exe`、`node.exe`、`cargo.exe` 和 `rustc.exe`，因此 `development_tools_absent = false`；这只是主机环境事实，不代表 App 运行时调用了这些工具。
- KNOWN: 用户已决定将主机开发工具存在从依赖独立性阻断项改为非阻断信息。已捕获的运行链显示桌面 EXE、安装目录内 `guanlan-backend.exe` 及 `127.0.0.1:18012` 监听者均来自打包运行链，未发现 Python、Node、Cargo 或 Rust 进程；当前 `dependency_isolation = PASS`，判定依据为 `packaged_sidecar_and_port_owner`。
- KNOWN: 本机验收字段 `overlay_upgrade = NOT_RUN`，不是覆盖升级通过；`overlay_upgrade_backup_delta = 0` 也不能解释为升级备份通过。
- KNOWN: 用户提供的 `process-after.csv` 已包含 App、sidecar 父子进程和 WebView2 运行记录；结合退出后的端口关闭结果，本机运行时调用路径已足以支持打包运行链判定。`process-before.csv` 仍只作为启动前基线，不单独承担该结论。

## KNOWN: M6-Release-R4 本机退出复验与数据目录权限风险（2026-08-25）

- KNOWN: 本机启动期间 `127.0.0.1:18012` 由安装目录中的 `guanlan-backend.exe` 监听；退出 App 后再次查询端口和 `商海观澜`/`guanlan-backend` 进程均无输出，sidecar 已停止，退出复验通过。
- KNOWN: 运行时进程链包含桌面 EXE 和 PyInstaller sidecar；同名的两个 sidecar 进程是 one-file bootloader 的父子进程，监听端口的是其实际子进程；未发现该运行链调用外部 Python、Node、Cargo 或 Rust。
- KNOWN: 本机曾因正式数据库和 `product-images` 的 ACL 不包含当前用户而出现 `sqlite3.OperationalError: unable to open database file`；管理员仅对本机验收数据目录补授当前用户 Modify 后，sidecar 恢复启动。该手工修复不是客户交付方案；它属于数据恢复后的 ACL 风险，不再与主机开发工具存在与否混为一谈。
- INFERRED: 备份恢复/版本准备原先直接把暂存数据库和图片目录 rename 到正式名称，可能把暂存对象的 Windows ACL 带入正式目录；这是当前权限风险的主要代码路径，尚待修订安装包在 Windows 上复验确认。
- KNOWN: 当前工作区已改为在正式数据根目录下创建新的替换数据库和图片目录，再执行最终 rename；恢复日志会在中断/失败时清理新临时对象并回滚旧数据，迁移/备份图片复制不再携带源文件元数据。
- KNOWN: 修复后数据备份/迁移聚焦测试 `13/13 PASS`、中断恢复测试 `10/10 PASS`、完整后端 `120 passed`、桌面 Rust `15/15 PASS`、统一检查插件 `344/344`、前端 `66/66`、隔离正式升级烟测均通过。
- KNOWN: 已重建修订 RC.2 安装包：大小 `26536843` 字节，SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`，sidecar SHA-256 为 `F346F593EF21A49234474A7DE11BE14812FE6CF01FA471B5DD84C1AAA269646A`，Authenticode 为 `NotSigned`；历史前 ACL 修复包仍保留在 `system/desktop/artifacts/m6-release-r4-0.1.0-rc.2-pre-acl-fix/`。
- SUPERSEDED: 在 ACL 定向复验完成前，新包尚未在当前已有正式数据目录上自动安装；该前置状态已由下方隔离 formal 复验结果取代，旧 RC.2 的功能验收证据仍不自动覆盖该修复。
- KNOWN: 新增 `system/desktop/test-packaged-formal-acl.ps1` 并用当前非管理员账户完成隔离 formal 复验：恢复后的 `012-system.db` 和 `product-images` 均可读写，sidecar 重启健康检查通过，版本准备生成 automatic/pre-restore 两份备份，重复准备保持 `current` 且备份数仍为 `2`。
- EVIDENCE: `system/.cache/latest-packaged-formal-acl.json`；测试只使用 `system/.cache` 随机目录，未触碰 `%LOCALAPPDATA%/Shanghaiguanlan/data`。
- SUPERSEDED: ACL 修订包隔离验证后的“覆盖升级真实人工体验”已由 2026-08-25 RC1→RC2 验收通过；剩余 R4 门槛改为独立干净 Windows（如需独立证明）、代码签名和 Chrome Web Store/内测分发状态记录。

## KNOWN: M6-Release-R4 RC1 到 RC2 本机功能验收完成（2026-08-25）

- KNOWN: RC1 到 RC2 的安装、业务流程、M6-B.3 四项失败恢复、RC2 覆盖升级、备份增量、卸载保留数据、重装计数恢复和最终退出均已完成；权威证据见 `REPORTS/integration/2026-08-25-m6-release-r4-rc1-rc2-functional-acceptance.md`。
- KNOWN: 验收 JSON 为 `status = COMPLETE`、`last_checkpoint = complete`、`failure = null`；RC2 当前候选 SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`。
- KNOWN: 打包 sidecar 运行链和端口所有者判定 `dependency_isolation = PASS`；主机存在开发工具只作为环境事实记录，不再阻断该判定。
- KNOWN: 本轮确实使用并改变了 `%LOCALAPPDATA%/Shanghaiguanlan/data` 的本机验收数据；不得把本轮写成“正式数据未触碰”。仓库 `system/data` 和旧 `D:\work\012-system` 未被验收流程修改。
- SUPERSEDED: 本文件此前关于 `overlay_upgrade = NOT_RUN`、RC2 本机功能仅有 4/4/59/3 摘要和“干净 Windows 全流程尚未开始”的表述，只适用于前一阶段或旧候选包；本节与上述新报告是当前权威状态。

## KNOWN: M6-Release-R4 RC2 GitHub 内部版本已冻结（2026-08-25）

- KNOWN: 私有仓库已创建 `v0.1.0-rc.2` GitHub Pre-release；安装器、release manifest 和 RC2 验收说明已上传，安装器远端 digest 与本地 SHA-256 一致。
- KNOWN: tag 固定指向验收记录 commit `56cfab5dc9e5b1f463ed1ff4556a35330d2c24a0`；RC2 不标记为正式版本或 Latest。
- FROZEN: 不移动或覆盖 `v0.1.0-rc.2` tag，不把未签名 RC2 当作客户正式包；正式包使用新版本号生成。
- EVIDENCE: `REPORTS/integration/2026-08-25-m6-release-r4-rc2-github-freeze.md`。

## KNOWN: M6-Release-R4 RC3 ASCII 路径规范化完成（2026-08-25）

- KNOWN: 在 `codex/m6-release-r4-rc3-ascii-paths` 分支、提交 `87967c0d65c0113aa1a3ed9c84367083609e5482` 完成 RC3 路径规范化；RC2 的 `v0.1.0-rc.2` tag 和 GitHub 资产保持冻结。
- KNOWN: RC3 版本为 `0.1.0-rc.3`，最终安装包为 `Guanlan-Setup-0.1.0-rc.3.exe`，SHA-256 为 `9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`，Authenticode 为 `NotSigned`。
- KNOWN: 内部主程序为 `guanlan.exe`，sidecar 为 `guanlan-backend.exe`，开始菜单目录为 `Guanlan`；客户可见产品名、窗口标题、Logo、快捷方式显示名和数据/插件目录继续使用既有中文品牌与 `Shanghaiguanlan` 路径。
- KNOWN: 完整回归、RC3 静态发布合同、内部构建、托盘单实例/退出、隔离 RC2→RC3 升级、formal ACL 和 M6-B.3 自动化门槛均通过。
- KNOWN: `test-release-installer.ps1` 因本机已有正式数据根目录而按设计 fail-closed；本轮没有删除、改名或覆盖 `%LOCALAPPDATA%\\Shanghaiguanlan` 来绕过保护。
- UNKNOWN: RC3 在独立安装生命周期中的安装、覆盖升级、卸载保留和重装恢复仍未形成新的完整证据；干净 Windows、代码签名和 Chrome Web Store/正式分发门槛仍未通过。
- EVIDENCE: `REPORTS/integration/2026-08-25-m6-release-r4-rc3-ascii-path-normalization.md`。

## KNOWN: M6-Release-R4 RC3 安装生命周期验收（2026-08-25）

- KNOWN: RC3 当前用户生命周期已完成安装资源检查、RC2→RC3 覆盖安装、再次覆盖安装、卸载默认保留数据和同版本重装恢复；验收脚本记录的四项核心字段分别为 `PASS`，升级自动备份增量为 `1`。
- KNOWN: 长流程证据位于 `C:\Users\25308\Desktop\Guanlan-RC3-Lifecycle-Evidence\r4-clean-windows-acceptance.json`；业务摘要为商品 `5`、历史 `6`、图片 `85`、任务 `14`，插件 `connected`、版本 `0.2.0`。
- KNOWN: 长流程 JSON 在最后一次 20 秒端口等待处为 `FAILED`，不能直接当作完整验收；独立正式安装目录托盘自动复验通过，退出请求后 `1.43` 秒内停止桌面、sidecar 和 `18012`，正式数据库哈希未变化。
- KNOWN: `system/desktop/test-tray-exit.ps1` 现支持指定安装目录、正式数据库路径和退出超时；默认 internal 烟测仍通过，当前无 App/sidecar 残留。
- INFERRED: 长流程失败更可能是多阶段实例/监听编排竞态，尚不能写成产品退出泄漏已修复或已完全排除；如需 `COMPLETE` 长流程 JSON，仍应从干净状态重跑。
- EVIDENCE: `REPORTS/integration/2026-08-25-m6-release-r4-rc3-lifecycle-acceptance.md`。

## KNOWN: M6-Release-R4 RC3 GitHub 内部版本已冻结（2026-08-26）

- KNOWN: 私有仓库已创建 `v0.1.0-rc.3` GitHub Pre-release；tag 固定指向验收说明提交 `e0f179d4568fb90255384a925abf44a6b4e048e5`。
- KNOWN: 安装器、冻结清单和 RC3 验收说明三个远端资产的大小及 SHA-256 与本地逐项一致；安装器保持 `9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`，没有重建。
- KNOWN: 冻结清单如实记录打包进程链、本机生命周期核心步骤和定向托盘退出通过，同时保留长流程最终退出检查失败、干净 Windows 未证明、未签名和 Chrome Web Store 未发布状态。
- FROZEN: 不移动、覆盖或替换 `v0.1.0-rc.3` tag 和资产；任何二进制或安装资源变化必须使用新的 RC 版本号。
- EVIDENCE: `REPORTS/integration/2026-08-26-m6-release-r4-rc3-github-freeze.md`。

## UNKNOWN

- 旧 `D:\work\012-system` 的归档或删除方式尚未获得授权。
- R4 本机 RC1 到 RC3 功能与安装生命周期核心步骤已完成，RC2/RC3 内部 GitHub release 已冻结；独立干净 Windows 全流程、代码签名和 Chrome Web Store/正式插件分发尚未通过。真实数据迁移、在线自动更新、云同步、租户模型和商业化方案仍未执行或实现。
- 真实淘宝商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- M6-A.R 尚未在真实淘宝页面完成同一上下文、切换规格和未知上下文的真实复验。
- M6-A.R1 尚未在真实 Chrome 完成 URL 变体、page readiness、时间和语义快照合并复验。
- M6-A.R2R 尚未在真实 Chrome 完成默认下拉框显示 `MAIN + DETAIL` 的单次 UI 复验。
