---
type: project-brain-frozen
project: "012"
status: "m6-release-r4-rc3-frozen-boundaries"
---

# 冻结边界

## M5 后当前冻结项

- `D:\work\012` 是唯一 canonical repository。
- `extension/` 和 `system/` 同仓库协作，但模块边界继续保留。
- 根 `.project-brain/` 是唯一活动第二大脑。
- `system/.project-brain` 不得恢复为活动规划源。
- 本机 API 固定为 `127.0.0.1:18012`。
- `taobao-visible-product.v1` 冻结。
- `taobao-selector-contract.v1` 冻结。
- 商品与图片接收合同冻结。
- multipart 图片字段冻结。
- SQLite 快照幂等规则冻结。
- 图片 SHA-256 去重规则冻结。
- M6-A 商品变化事件只基于冻结的本机商品快照、图片上传结果和监控状态生成；不得为好看或演示写入假变化。
- `taobao-visible-product.v1` 当前不含库存、上下架可靠字段，也不提交完整图片清单；因此库存/上下架和图片删除不得被推断为变化。
- 变化事件不得展示或保存 raw JSON、完整 payload、DOM、XPath、完整动态 class、本机绝对图片路径、Cookie、Token、Storage、Profile 或浏览器指纹。
- 快照比较上下文合同为 `taobao-snapshot-context.v1`；只允许页面明确处于选中状态的可见规格名称和值，无法可靠确认时必须是 `UNKNOWN`。
- 上下文签名只使用平台、商品 ID、payload/schema/source/selector 版本、上下文状态和排序后的规范化选项对；不得写入 DOM、HTML、XPath、动态 class、账号身份或浏览器指纹。
- 淘宝商品身份只使用 `item.taobao.com/item.htm` 和有效 `id`；query 顺序及跟踪参数不进入 canonical identity 或语义状态 hash，稳定链接固定为 `https://item.taobao.com/item.htm?id={product_id}`。JD identity 不随本轮改写。
- `skuId` 和选中规格只属于比较上下文，不属于商品身份；无法可靠确认时保持 UNKNOWN，不得由 URL 跟踪参数猜测。
- 上下文一致才允许比较当前价、原价、优惠和销量；上下文不同只记录 `CONTEXT_CHANGED`，上下文未知的敏感文本变化只记录 `VISIBLE_TEXT_CHANGED`，不得解释为涨跌。
- 旧快照迁移为 `UNKNOWN`，不得根据历史价格或页面内容回填猜测上下文，也不得为历史数据补造变化事件。
- `payload_sha256` 保留原始接收审计；`semantic_sha256` 只用于业务状态幂等和历史合并，排除采集/接收时间、raw tracking URL、传输元数据和字段序列化顺序。
- `last_received_at` 表示最近一次相同业务状态接收；`status_formed_at` 表示状态版本首次形成；API 输出带 `Z` 的 UTC，前端按浏览器本地时区显示，不能对 legacy naive UTC 二次加偏移。
- 商品详情可见时允许约 5 秒本机 API 刷新；hidden 时停止，focus/visible 和手动刷新可立即读取；不得新增 WebSocket、SSE、持久化缓存或全页 MutationObserver。
- `products.last_successful_page_url` 只保存完整成功淘宝页面的精确浏览器 URL；canonical product identity 仍只使用淘宝商品 ID，raw URL 不得进入 semantic hash、变化事件身份或上下文/价格比较。
- 缺少可靠参数或评价状态的淘宝简化页必须在插件导出和本机接收端 fail-closed，不得覆盖历史成功 raw URL；同商品 URL-only 变化只更新最近成功来源与接收时间，不新增语义快照或变化事件。
- 默认图片导入范围冻结为 `MAIN_AND_DETAIL`（MAIN、DETAIL）；`SKU` 与 `OTHER` 默认不选中。用户显式选择的 `MAIN_ONLY`、`MAIN_SKU`、`ALL_PRODUCT`、`MANUAL`、`NONE` 等导入模式继续有效。
- `created=false` 的重复图片必须按 `existing/success` 处理，不得计入失败；只有单张请求失败、超时、无效内容或不支持格式才进入失败队列，现有失败图片重试入口保持有效。
- 系统详情优先复制/打开 `last_successful_page_url`，旧数据回退 canonical 时必须明确标记历史回退；外部新标签页使用 `noopener noreferrer`。
- M6-A.R2 不改变时间或时区逻辑；0007 迁移只允许新增 nullable TEXT 来源链接列，迁移前必须完成本机数据备份并核对业务表计数。
- 插件不得上传 Cookie、Token、Storage、Profile、完整 DOM、XPath、完整动态 class 或浏览器指纹。
- 淘宝真实闭环已经通过的行为不得在后续阶段无授权改写。
- M6-UI-R1 只允许调整 `system/frontend` 的表现层结构、样式、前端测试和 UI 证据；不得改变插件、FastAPI、数据库、Alembic、商品/图片合同、Manifest、本机端口或真实业务数据。
- M6-UI-R1 生产页面使用稳定的纯色应用背景和实色面板；不得恢复 Silk Canvas、Three/R3F 动画、`backdrop-filter`、大面积半透明层、主页面厚重阴影或堆叠/吸附式 ScrollStack。
- M6-UI-R1 桌面商品列表使用单列宽行，移动端才回退为卡片；页面级 `scrollWidth` 必须不超过 `clientWidth`，长来源链接视觉上单行省略但复制/打开仍使用完整原始值。
- M6-UI-R1 主图取色只能用于细侧边线、状态点、小标签或轻微 hover 强调，不得染整行、整页或造成文字对比度风险。
- 拼多多不属于当前网页采集范围。
- M6-B.1 任务平台和类型冻结为 `TAOBAO` / `TAOBAO_PRODUCT_SNAPSHOT`；任务范围冻结为 `product_data=true` 与 `image_categories=[MAIN, DETAIL]`，不得由 claim 请求扩大到 SKU/OTHER 或其他平台。
- M6-B.1 任务只能由用户在系统商品详情点击“立即检查”创建；系统不自动打开标签页、不自动执行、不定时、不轮询、不告警，插件执行属于后续 M6-B.2。
- M6-B.1 创建任务必须复制完整 `products.last_successful_page_url`；缺失时必须 fail-closed，不得退回 canonical URL 或猜测完整来源。
- M6-B.1 活动任务按稳定 dedupe key 幂等；claim 必须使用 `local-collection-task-claim.v1`、`PROJECT_012_EXTENSION` 和原子状态更新，租约 token 只在 claim 响应返回，普通列表/详情不得返回。
- M6-B.1 任务状态冻结为 `PENDING`、`LEASED`、`SUCCEEDED`、`RETRYABLE_FAILED`、`BLOCKED`、`CANCELLED`；租约过期可回收到 PENDING，complete 重复提交幂等，失败必须按可重试/阻塞分类。
- M6-B.1 任务和 UI 不得保存或展示 Cookie、Token、Authorization、Storage、Profile、DOM、HTML、XPath、动态 class 或浏览器指纹；任务结果只保留安全摘要和快照关联。
- M6-B.2 链接入口只接受一个完整 HTTPS `item.taobao.com/item.htm` URL；用户提交的 raw URL 原样保存，商品身份只使用数字商品 ID，raw URL 不进入商品语义状态或变化事件身份。
- M6-B.2 未知商品只能先创建没有内部 `product_id` 的 PENDING 任务；首次成功可见商品接收后才绑定真实商品、监控目标和快照，禁止伪造商品字段。
- M6-B.2 插件手动执行入口只能由用户明确点击触发；首发自动路径由 Chrome 本地 alarm 有界唤醒，按本机自然日领取到期任务，一次只 claim 一个任务；两条路径共用现有 20 分钟 lease、complete/fail/retry 语义，lease token 只在插件内存中存在。
- M6-B.2 任务执行使用任务保存的完整 raw URL，复用用户已有淘宝登录态和既有精确 optional host permission；页面不完整、登录/验证、切换、超时或保存失败必须 fail-closed，不覆盖旧成功数据。
- M6-B.2 商品数据保存成功后才允许 complete；图片默认且唯一任务范围为 `MAIN + DETAIL`，SKU/OTHER 不进入任务上传；重复图片视为 existing/success，单张失败保持部分成功并可重试。
- M6-B.2 任务执行失败必须走 fail-closed `/fail` 而不是 `/complete`；`created=false` 是成功读取但无业务变化，任务保持成功完成并使用明确的 `NO_CHANGE` 状态；任务执行器只关闭本次创建的标签页，不关闭用户已有标签页。
- M6-B.2 首发允许且只允许增加本机自然日每日一次的商品任务触发；本地 alarm 周期只用于发现新到期任务，不构成商品级重复采集，也不增加后台网络轮询。不得增加批量链接、店铺监控、通知、天猫/JD 执行、云端接口或敏感浏览器数据读取。手动执行仍保留。
- M6-UI-R2 客户品牌文字冻结为“商海观澜 / 电商情报工作台”；`012` 只可继续出现在仓库、内部模块、接口、数据库、测试和开发文档等非客户品牌语境中。
- M6-UI-R2 Logo 必须使用用户确认的透明 PNG 原样作为本地构建资产 `system/frontend/src/assets/brand/guanlan-logo.png`；不得改绘、裁切、加效果或改为外部 URL。
- M6-UI-R2 客户界面不得显示 API 路径、SQLite、raw payload、DOM、XPath、selector contract、schema version、IMAGE_UPLOAD、hash 或内部 content path；开发合同和后端字段继续保留在内部实现中。
- M6-UI-R2 商品详情标签冻结为“概览、参数、图片、历史、近期调整”，变化中心客户标题冻结为“近期调整”；历史、调整和任务内容只能保留客户可理解的业务信息。
- M6-UI-R2 只允许修改 `system/frontend` 表现层、前端测试、品牌资产和 `system/docs/previews/` 验证证据；不得改变插件、FastAPI、Pydantic、数据库、Alembic、Manifest、本机端口、M6-B.1 任务语义或真实业务数据。
- M6-Release-R1 首发客户界面固定只暴露数据总览、监控商品、近期调整和采集任务；店铺、通知、设置和账户不得出现在生产导航、顶栏、按钮入口或可用客户路由中。
- M6-Release-R1 禁用客户路由必须由与导航相同的发布能力清单驱动，旧直达路径统一安全返回数据总览；不得重新引入演示登录作为本机启动前置。
- M6-Release-R1 可以保留未发布页面组件、内部合同和后端结构供后续复用；其 UI 收口边界不改变插件采集或后端任务语义。后续 R2 Tauri 实现由用户单独明确授权，不改写 R1 的历史范围。
- M6-Release-R2 桌面壳固定为 Tauri 2 + 当前 React/Vite + PyInstaller FastAPI sidecar；插件继续仅经 `127.0.0.1:18012` 协作，不读取 Cookie、Token、Storage、Profile 或浏览器登录态。
- R2 内部 EXE 只使用隔离应用数据目录，禁止读取、迁移、覆盖或删除 `system/data` 与旧 `D:\work\012-system` 数据；端口冲突必须 fail-closed。
- R2 不得扩展为正式安装包、自动更新、正式数据迁移、首次启动引导、插件安装向导、云端、手机端或新业务功能；这些需要 R3 或单独授权。
- M6-Release-R3-1 正式数据目录固定为 `%LOCALAPPDATA%/Shanghaiguanlan/data`；R2 默认仍只能使用隔离的 `r2-internal-test`，不得因 formal mode 实现而自动切换或读取 `system/data`。
- 真实数据迁移必须由用户显式执行；迁移前必须保证 `127.0.0.1:18012` 未监听并创建备份，目标目录必须不存在，源/目标/备份路径不得重叠，数据库完整性、表计数和图片清单校验失败时不得覆盖任何既有目录。
- R3-1 不实现首次启动引导、用户可见模式切换、插件安装流程、正式安装包或自动更新；这些留在后续 R3 阶段。
- M6-Release-R3-2 数据模式只能由编译期构建配置决定；客户正式界面不得展示 internal/formal 或测试模式切换。
- 正式目录未就绪时桌面壳只允许进入引导，不得启动 sidecar 或自动迁移 `system/data`；空白正式工作区必须由用户显式创建。
- `观澜` Chrome 扩展只释放到 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`；App 不得静默安装、启用或修改 Chrome，只能打开扩展管理页和插件目录。
- Chrome 扩展客户名称、短名称、工具栏提示和 Side Panel 标题冻结为“观澜”；16/32/48/128 图标必须由桌面 App 的观澜 Logo 生成，不得恢复通用图片图标或客户可见的 `Project 012`、`012-system`、`采集伴侣` 名称。
- 插件连接状态只来自短期内存心跳；无心跳不得断言插件未安装。淘宝状态只来自真实任务结果，不得读取 Cookie、Token、Storage、Profile 或浏览器登录态。
- R3-2 引导持久化状态不得包含敏感浏览器信息或淘宝登录态；重新配置入口不得绕过正式数据、Chrome、插件连接和版本前置条件。
- R3-3 自动化继续使用隔离数据；不得执行真实迁移。正式客户安装包、自动更新和发布签名留给 R4。
- R3-3 便携备份归档只允许包含 SQLite 数据库一致性副本、商品图片和版本化校验清单；日志、缓存、插件程序和临时文件不得进入备份。
- R3-3 恢复必须先完整校验并在暂存数据库上完成当前 schema 准备，再自动备份现有数据；恢复期间停止 owned sidecar，失败必须回滚并复核原数据库和图片树校验值，成功后才重启 sidecar。
- R3-3 客户主界面只展示商品数、历史数、图片数、备份时间、大小和状态；哈希、内部路径、数据库版本与错误技术细节只允许进入技术详情。
- R4 安装、升级和卸载流程不得静默删除或覆盖 `%LOCALAPPDATA%/Shanghaiguanlan/data`；真实迁移仍需用户显式确认，R3-3 内部 EXE 不得作为正式客户安装包发布。
- R4 正式候选包只能使用编译期 `formal` 模式和 `com.shanghaiguanlan.workbench` bundle identifier；不得向客户暴露 internal/formal 切换，也不得把 internal 产物改名为正式安装包。
- R4 覆盖升级必须在已有正式数据库跨版本启动前创建可恢复备份，并通过暂存升级、原子交换和失败回滚准备数据；升级失败不得推进 release marker 或留下半升级数据库/图片树。
- R4 卸载必须默认保留 `%LOCALAPPDATA%/Shanghaiguanlan`；永久删除商品、图片和备份必须由用户显式勾选，更新模式和静默卸载不得触发默认数据删除。
- R4 冻结为手动覆盖升级，不增加在线自动更新、云端更新服务或静默后台升级。
- `0.1.0-rc.2` 真实 Chrome 定向复验已经通过；在独立干净 Windows、Chrome Web Store 和代码签名门槛未完成前仍只允许作为内部候选包，不得称为客户正式 `v0.1.0`，不得提前生成正式客户操作手册。
- RC3 内部路径冻结为 ASCII：`guanlan.exe`、`guanlan-backend.exe`、`Guanlan-Setup-0.1.0-rc.3.exe` 和 `Guanlan` 开始菜单目录；客户可见品牌、Logo、正式数据目录和插件释放目录不因路径规范化改变。
- `v0.1.0-rc.2` tag 与 GitHub 资产不得移动或覆盖；RC3 未完成独立安装生命周期验收、签名和正式插件分发前，不得作为客户正式包发布。

## 本机数据冻结原则

- 本机数据库使用 SQLite。
- 本机图片保存到文件系统，不保存为 SQLite BLOB。
- `system/data/`、本机图片和备份必须保持 Git ignored。
- 删除或归档旧 `D:\work\012-system` 必须另行授权。

## 未来路线冻结为“规划而非实现”

- 桌面 App 方向采用 `Tauri + 当前 React 前端 + 本机 FastAPI/SQLite 服务`；R3-1/R3-2/R3-3 已完成正式数据基础、首次启动引导和本机备份恢复，R4 已实现正式安装、升级保护和真实 Chrome 定向复验，当前只剩独立干净 Windows 与外部发布门槛。
- 云端数据库规划使用 MySQL。
- 云端图片规划使用对象存储，不把图片二进制塞进 MySQL。
- 普通用户共享数据库和业务表，以 `tenant_id` / `user_id` 隔离。
- 企业客户才考虑独立数据库或独立服务器。
- 云同步采用增量同步加凌晨完整对账，不是只在凌晨同步一次。

## SUPERSEDED：旧边界

- 旧文档中“012 永远不包含后端 / 只做插件前端”的边界已被 M5 项目合并决策取代。
- 历史报告不改写；当前范围以 `SCOPE.md`、`FROZEN.md`、`DECISIONS.md` 和 `ROADMAP.md` 为准。
