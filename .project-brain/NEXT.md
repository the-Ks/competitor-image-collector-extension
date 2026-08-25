---
type: project-brain-next
project: "012"
status: "m6-release-r4-final-release-gates"
---

# 下一步

```text
  NEXT = M6_RELEASE_R4_FINAL_RELEASE_GATES
```

## 当前下一步

## M6-Release-R4 RC3 ASCII 路径规范化完成（2026-08-25）

- KNOWN: RC3 已将内部主程序、最终安装包、sidecar 和开始菜单目录规范化为 ASCII：`guanlan.exe`、`Guanlan-Setup-0.1.0-rc.3.exe`、`guanlan-backend.exe`、`Guanlan`；客户品牌和正式数据路径保持不变。
- KNOWN: RC3 安装包 SHA-256 为 `9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`；RC2 GitHub tag/资产不变，RC3 尚未上传。
- KNOWN: 完整自动化、内部构建、托盘烟测、隔离升级/ACL 和 M6-B.3 自动门槛已通过。
- UNKNOWN: 当前已有正式数据目录使安装 smoke 按设计停止，因此 RC3 的完整安装/卸载/重装人工证据仍未新增。
- NEXT: 在不触碰当前正式数据的前提下，使用独立安装生命周期或另一组隔离 Windows 用户完成 RC3 安装、覆盖升级、卸载保留和重装恢复；随后再决定内部 GitHub 资产发布。
- FROZEN: 不移动/覆盖 `v0.1.0-rc.2` tag，不把 RC3 当作客户正式包；不删除或改名 `%LOCALAPPDATA%\\Shanghaiguanlan`。

## M6-Release-R4 RC3 安装生命周期复验结果（2026-08-25）

- KNOWN: RC3 安装、覆盖升级、升级自动备份、默认保留数据卸载和重装恢复核心字段均已通过；外部导出备份仍存在且哈希未变。
- KNOWN: 长流程 JSON 在最终退出端口等待处为 `FAILED`，不能标记为完整脚本通过；独立正式安装目录托盘自动测试已通过，退出耗时 `1.43` 秒。
- NEXT: 如需发布材料中的单一 `COMPLETE` 长流程 JSON，从无残留实例状态重新执行一次验收脚本；否则保留当前“核心生命周期 PASS + 长脚本最终检查失败”的双证据结论，不掩盖失败记录。
- NEXT: 继续保留 `R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN`，因为本轮不是无开发依赖的独立 Windows；随后处理签名和 Chrome 扩展内测/正式分发状态。
- FROZEN: 当前 RC3 安装和正式数据目录保持不动；不删除数据、不移动 RC2 tag、不上传 RC3。

## M6-Release-R4 RC1 到 RC2 本机功能闭环已完成（2026-08-25）

- KNOWN: RC1 安装、真实业务流程、四项 M6-B.3、RC2 覆盖升级、升级备份、卸载保留数据、重装恢复和托盘/退出均已通过；证据 JSON 为 `COMPLETE`。
- KNOWN: 当前 RC2 包 SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`；打包 sidecar 与 `127.0.0.1:18012` 端口所有者判定 `dependency_isolation = PASS`，主机开发工具存在不改变该结论。
- KNOWN: 本轮验收数据已写入本机正式数据目录并保留；后续清理必须由用户明确授权，不能把它当作“真实数据未触碰”。
- NEXT: 当前只剩最终发布门槛：需要时补独立干净 Windows 证据、取得 Windows 代码签名、明确 Chrome Web Store/内测分发状态；全部明确前继续标记为内部 RC，不生成客户正式 `v0.1.0`。
- FROZEN: 不启用在线自动更新，不静默安装或修改 Chrome，不读取 Cookie/Token/Storage/Profile，不迁移仓库真实数据。

## M6-Release-R4 RC2 GitHub 内部版本已冻结（2026-08-25）

- KNOWN: 私有仓库已发布 `v0.1.0-rc.2` Pre-release，安装器、manifest 和验收说明均已上传；安装器 SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`。
- FROZEN: 不移动或覆盖当前 RC2 tag，不把未签名 Pre-release 作为客户正式包；release URL 见集成报告。
- NEXT: 继续处理 Windows 代码签名、插件正式/内测分发和最终客户包；完成前不生成 `v0.1.0`。

## SUPERSEDED: M6-Release-R4 干净 Windows与真实 Chrome 发布验收待办

本节以下原有条目保留为过程记录；本机 RC1→RC2 功能闭环已由上方新节和 2026-08-25 集成报告覆盖。严格干净 Windows、签名和发布渠道仍是独立发布门槛。

## M6-Release-R4 RC.2 真实 Chrome 定向复验已完成

- KNOWN: `RC2_REAL_CHROME_IMAGE_LOOP = PASS`；真实商品在 App 显示正常封面和 `9` 张图库图片（`MAIN=4`、`DETAIL=5`），幂等重试没有新增快照、图片或重复任务。
- KNOWN: `M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS`；成功状态、登录失效、扩展重新加载后的状态保持、原任务重新入队和恢复成功均已确认，RC.1 租约过期回收证据继续有效。
- KNOWN: 手动执行会在 claim 前由同一次用户点击请求淘宝页面与图片 CDN 权限；拒绝图片权限时不领取任务，部分图片失败按任务完成警告显示精确数量。
- KNOWN: Chrome 扩展客户名称、短名称、工具栏提示和 Side Panel 标题统一为“观澜”，四档图标使用桌面 App 的观澜 Logo。
- KNOWN: 当前同版本修订 `0.1.0-rc.2` 内部候选安装包 SHA-256 为 `FA91EE4F9985745E310B86C16A868C03E5696720BE8A6B6233C63AA51CC244D4`，仍未签名且不是客户正式包；旧哈希不再作为验收输入。
- KNOWN: Windows PowerShell 5.1 的 UTF-8 BOM、空白升级路径和验收阶段性 checkpoint 均已覆盖；失败演练会写出 `status=FAILED` 和最后 checkpoint，不再因中途错误丢失已完成步骤记录。Tauri 维护响应也已覆盖非 UTF-8 前置噪声。
- EVIDENCE: `system/.cache/m6-r4-rc2-real-chrome-retest/20260824-095227/final-summary.json`。
- FROZEN: 继续使用隔离数据；不迁移真实数据库，不读取 Cookie/Token/Storage/Profile，不静默修改 Chrome。

## M6-Release-R4 干净 Windows 与真实 Chrome 发布验收

- KNOWN: `0.1.0-rc.2` 当前用户级 NSIS 候选安装包、WebView2 bootstrapper、运行资源、桌面/开始菜单入口、跨版本备份/原子升级、默认保留数据的卸载语义和隔离自动化验证已经实现；验收工具已改为失败可留证。
- KNOWN: 当前修订候选安装包 SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`，sidecar SHA-256 为 `F346F593EF21A49234474A7DE11BE14812FE6CF01FA471B5DD84C1AAA269646A`，Authenticode 为 `NotSigned`；它是内部 RC，不是客户正式 `v0.1.0`。
- NEXT: 使用新包完成 ACL 修订后的“创建备份 -> 恢复 -> 重启 -> 普通用户读写 -> 版本准备/覆盖升级”人工复验；验收脚本会按打包运行链记录 `dependency_isolation = PASS`，不要求先卸载主机 Python、Node 或 Rust。
- NEXT: 独立 Windows 仍可用于验证安装、WebView2、普通用户权限、覆盖升级和卸载重装体验；它不再是证明 sidecar 自带运行环境的必要条件。
- KNOWN: 当前外部电脑的人工功能链路有用户确认和六张截图证据；旧证据中的 `dependency_isolation=NOT_PROVEN` 是旧脚本口径，已由新的打包运行链判定规则取代。
- KNOWN: 用户在中间卸载主动选择删除数据，外部 `.guanlan-backup` 清理后按原路径已不存在，验收 JSON 未生成；本轮不能补写或推断默认保留卸载/重装通过。证据摘要位于 `system/.cache/m6-r4-external-functional-acceptance/20260824/summary.json`。
- NEXT: 若要单独补齐数据保护门槛，使用新建的一组测试数据重新执行“创建并导出备份 -> 中间卸载保持删除复选框未勾选 -> 重装核对商品和图片 -> 确认外部备份哈希未变”，JSON 生成后再做最终清理。
- NEXT: 在没有 Python、Node、Rust 和源码的独立 Windows 环境完成安装到重装全流程，确认没有数据丢失；这是 `R4_CLEAN_WINDOWS_FULL_WORKFLOW` 的最终证据，当前外部功能截图不能替代。
- NEXT: 记录 Chrome Web Store 非公开发布状态和 Windows 代码签名方案；未发布或未签名时只能继续作为内测包，并如实提示可能出现 SmartScreen 警告。
- FROZEN: 不执行真实数据迁移，不静默修改 Chrome，不读取 Cookie/Token/Storage/Profile，不增加在线自动更新、云端、手机端、账号系统或新业务功能。
- UNKNOWN: `R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_RUN`；借用干净 Windows 的全流程不能由当前本机自动化替代。

## M6-Release-R4 本机 RC.2 功能验收证据（2026-08-25）

- KNOWN: 用户提供的验收 JSON 已完成本机功能闭环：`status = COMPLETE`；商品 `4`、历史 `4`、图片 `59`、任务 `3`；插件 `connected`、版本 `0.2.0`、淘宝状态 `AVAILABLE`。
- KNOWN: 本机已通过打包资源、桌面/开始菜单入口、托盘退出、默认保留数据卸载、重装计数恢复、外部备份哈希记录和四项 M6-B.3 功能场景。
- KNOWN: 当前本机存在 Python、Node、Cargo、Rust；这些工具仅记录为主机环境信息，不再阻断安装包运行独立性。基于 App、内置 sidecar、18012 监听者和父子进程链证据，`dependency_isolation = PASS`，依据为 `packaged_sidecar_and_port_owner`。
- KNOWN: `overlay_upgrade = NOT_RUN`；覆盖升级和升级前自动备份仍待单独执行。验收脚本只有在传入 `-UpgradeInstallerPath` 时才会进入覆盖升级检查。
- KNOWN: `process-after.csv` 已包含 App、sidecar 父子进程和 WebView2 运行记录；结合退出后的端口关闭结果，调用路径证据足以支持打包运行链判定。
- NEXT: 先准备单独的升级安装包并以 `-UpgradeInstallerPath` 重新执行覆盖升级段，确认商品/图片不变且新增 automatic 备份；然后再捕获运行期间进程和端口证据。
- NEXT: 不再为“安装包自带运行环境独立性”单独借用电脑；后续只需继续完成新 ACL 修订包的恢复/升级人工复验。独立 Windows 仍可用于安装、WebView2、普通用户权限和卸载重装体验验收，但不再承担运行环境独立性判定。

## M6-Release-R4 数据目录 ACL 修复后的下一步

- KNOWN: 本机退出复验已通过：退出后 `127.0.0.1:18012` 无监听，桌面和 sidecar 进程均已结束。
- KNOWN: 旧修订 RC.2 的本机功能验收 JSON 仍然有效，但本机曾需要管理员手工修复数据库/图片 ACL；该事实不能被旧包的 `status=COMPLETE` 覆盖。
- KNOWN: 源码修复已让恢复事务在正式数据根目录内创建替换对象，并补齐失败/中断清理；后端、Rust、统一脚本和隔离正式升级烟测已通过。
- KNOWN: 使用修订包 sidecar 在隔离 formal 数据完成“恢复 -> 重启 -> 普通用户读写 -> 版本准备/幂等”验证；当前非管理员账户可读写恢复后的数据库和图片目录，自动备份与恢复前安全备份均生成，重复准备没有新增备份。
- EVIDENCE: `system/.cache/latest-packaged-formal-acl.json`；脚本为 `system/desktop/test-packaged-formal-acl.ps1`，正式数据目录未创建或修改。
- NEXT: ACL 修订包的隔离验证已通过；继续完成覆盖升级的真实人工体验和独立 Windows 全流程。`R4_CLEAN_WINDOWS_FULL_WORKFLOW`、代码签名和 Chrome Web Store 发布仍未通过。
- FROZEN: 不使用或修改 `%LOCALAPPDATA%\Shanghaiguanlan\data` 中的正式数据，不迁移真实数据库，不把管理员 `icacls` 作为客户运行前置条件。

## M6-Release-R3-3 备份与恢复界面

- KNOWN: `.guanlan-backup` 只包含 SQLite、商品图片和版本化清单；备份列表、立即备份、外部导出、完整校验、恢复前安全备份、失败回滚与 sidecar 重启已经完成。
- KNOWN: 内部产物、打包后 sidecar 备份恢复烟测、全量自动化、Rust internal/formal、托盘生命周期和 1440/390 视觉验证均通过；真实数据未迁移，正式数据目录仍未创建。
- KNOWN: 内部测试产物为 `system/desktop/artifacts/m6-release-r3-3-internal/商海观澜.exe`，不是正式客户安装包。

## M6-Release-R3-2 首次启动与插件连接引导

- KNOWN: 正式模式由构建配置决定，客户界面不展示测试模式；正式目录未就绪时只进入引导，不启动 sidecar，且不会自动迁移旧数据。
- KNOWN: 名为“观澜”的 Chrome 扩展释放到 `%LOCALAPPDATA%/Shanghaiguanlan/browser-extension`；App 只提供打开 Chrome 扩展页/目录，扩展通过 `local-connector-heartbeat.v1` 报告连接、版本和真实任务驱动的淘宝状态。
- KNOWN: 引导可中断、恢复、重新打开；完成后进入工作台，并保留运行状态和重新配置入口。
- KNOWN: 内部测试产物为 `system/desktop/artifacts/m6-release-r3-2-internal/商海观澜.exe`，不是正式客户安装包。

## M6-Release-R2 Tauri 桌面 App 基础闭环

- KNOWN: R2 内部桌面版本已完成：`商海观澜.exe` 启动 PyInstaller FastAPI sidecar、等待带随机 token 的健康检查、直接打开商品监控工作台，并保持插件到 `127.0.0.1:18012` 的既有连接。
- KNOWN: 最终内部产物已通过端口冲突 fail-closed 和隔离数据目录验证；跟踪生命周期脚本连续 3 次从全新进程通过单实例、窗口关闭转托盘、托盘恢复及原生退出，并确认桌面进程、sidecar 和 `18012` 一同停止。内部 EXE 不读写 `system/data`。
- KNOWN: `FINAL_ARTIFACT_MANUAL_TRAY_EXIT_RETEST = PASS_USER_CONFIRMED`；用户已在加固后的最终产物上手动点击“退出应用”，确认桌面进程、sidecar、`18012` 和托盘图标均正常退出/消失。
- INFERRED: R3 应在 R2 的启动闭环上处理正式用户数据目录、首次启动引导和插件安装流程，不能把 R2 的 `r2-internal-test` 目录或内部 EXE 当作客户正式交付。
- KNOWN: 后续 RC.1/RC.2 真实 Chrome 证据已收口失败恢复和租约恢复；`M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN` 继续作为非阻塞跨日证据缺口。
- SUPERSEDED: 本节当时的 R3 下一步已由 R3-1/R3-2/R3-3 和 R4 实现取代。

## M6-Release-R1 首发版客户界面收口

- KNOWN: 首发客户界面已收口为数据总览、监控商品、近期调整和采集任务四个模块。
- KNOWN: 导航与禁用路由由同一发布能力清单驱动；店铺、通知、设置、账户和演示登录旧路径安全返回数据总览。
- KNOWN: 本机 UI 验证和前端自动化验证通过，证据位于 `system/docs/previews/m6-release-r1-verification.json`；数据总览变化图片已固定在紧凑缩略图框内，桌面/移动视口均无溢出。
- UNKNOWN: 本地版 v0.1 尚不能标记为整版发布通过，当前仍缺独立干净 Windows、代码签名和 Chrome Web Store 发布门槛。
- KNOWN: 用户已明确授权并完成后续 R2-R4 与 RC.2 真实 Chrome 定向复验；R1 的 UI 收口本身不替代这些后续证据。

## M6-B.3 任务租约恢复与执行状态收口

- KNOWN: 任务列表、任务详情和商品详情读取会先回收过期 `LEASED` 租约；插件执行中的任务通过现有本机任务通道每 5 分钟续租。
- KNOWN: 客户状态已区分“检查队列中”和“正在执行”，不会再把 `LEASED` 伪装成排队状态。
- KNOWN: 本轮自动化验证为插件 `325/325 PASS`、后端 `95 passed`、前端 `48/48 PASS`，统一检查通过。
- KNOWN: `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = RC1_PASS`；任务 11 在 Chrome 关闭后租约过期回到待执行，重启 Chrome 后重新领取并成功完成，未产生重复活动任务。
- SUPERSEDED: 本节真实 Chrome 租约复验下一步已经完成。

## M6-B.3 首发稳定性收口

- KNOWN: M6-B.2 多商品每日监控已由用户接受为阶段性通过，`M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED`，不再阻塞后续路线。
- UNKNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`；尚未独立观察完整跨本地自然日的自动执行，这一证据缺口保留但不作为当前阻塞项。
- KNOWN: 登录失效、验证/风控、权限、不支持页面、页面未就绪和字段不完整现在返回稳定、可操作的失败原因。
- KNOWN: 失败任务已按 error_code 收口为 RETRYABLE_FAILED 或 BLOCKED，支持明确手动重试；真实失败不进入 /complete，读取成功但无变化继续按成功完成。
- KNOWN: bridge 失效、页面切换、标签页关闭、超时、本机系统不可用和非法响应均有受控分类；任务标签页和 in-flight 锁保持释放。
- KNOWN: 多商品继续逐个执行并隔离失败；旧 tab、旧商品和迟到响应不能覆盖当前任务。
- KNOWN: 匿名确定性测试已补齐，统一验证为插件 324/324 PASS、后端 92 passed、前端 47/47 PASS。
- KNOWN: `M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS`；登录失效、权限拒绝、任务恢复和状态保持已与 RC.1 证据组合收口。
- SUPERSEDED: 本节真实 Chrome 失败路径下一步已经完成；当前进入独立干净 Windows 发布验收。
- FROZEN: 本阶段不增加店铺监控、AI 图生图、通知、云同步、天猫/JD、批量链接或无点击自动导入。

## M6-B.2 首发版范围已确认

- KNOWN: 首发版支持多个淘宝商品，不是单商品；商品来源只有两种：系统手动添加完整链接，或客户在淘宝商品页通过现有插件入口点击“保存到本机系统”导入。
- KNOWN: 两种来源进入同一套商品存储、监控目标、每日任务、快照、历史和近期调整链路。
- KNOWN: 每个 ACTIVE 商品按客户本机本地自然日每天自动采集一次；采集时复用客户当前淘宝登录状态和既有精确权限，不读取或保存登录凭据。
- KNOWN: 手动“执行监控任务”继续保留为立即采集/排障入口，不等同于插件打开页面后无点击自动导入。
- INFERRED: 自动化应复用现有 M6-B.2 claim/lease/complete/fail 和 M6-A 变化引擎，按商品独立执行、幂等去重，避免一个商品失败阻塞其他商品。
- KNOWN: 每 15 分钟 Chrome 本地 alarm 只做唤醒；系统端以本机本地自然日的 UTC 边界查询 ACTIVE 商品并创建每日任务，重复唤醒不会重复创建。
- KNOWN: 插件自动领取任务后逐个打开保存的完整淘宝链接，复用用户已登录的 Chrome 配置；不读取 Cookie/Token/Storage/Profile，不在自动路径请求页面权限。
- KNOWN: 自动化实现与自动化验证已完成：插件 `314/314 PASS`，后端调度/API 聚焦测试 `26 passed`。
- KNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED`。
- UNKNOWN: `M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`。

- KNOWN: M6-A 已实现淘宝商品变化引擎，系统可加入/暂停/恢复监控，并在同一商品产生新快照时生成真实变化事件。
- KNOWN: 已用真实本机数据验证“加入监控即基线、相同快照不生成变化”。
- KNOWN: 真实商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`；用户真实 Chrome 暴露了 URL 变体、页面 readiness、时间显示和状态快照一致性问题。
- KNOWN: M6-A.R1 自动化、迁移和本地系统验证已通过；`M6_AR1_REAL_CHROME_RETEST = NOT_RUN`。
- KNOWN: M6-A.R2 自动化、迁移、数据计数保护和本地详情链接验证已通过；用户真实 Chrome 已确认完整来源 URL、简化页保护、多商品保存、部分失败隔离和时间/时区显示通过。
- KNOWN: `M6_AR2_LAST_SUCCESSFUL_PAGE_URL = EXACT_BROWSER_URL`，`M6_AR2_INCOMPLETE_PAGE_OVERWRITE = BLOCKED`，`M6_AR2_REAL_CHROME_RETEST = PASS`。
- KNOWN: M6-A.R2R 已将默认导入范围固定为 `MAIN + DETAIL`，`SKU`、`OTHER` 默认不选中；重复图片和部分失败处理保持通过。
- UNKNOWN: `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN`；仅待一次真实 UI 下拉框确认。
- KNOWN: M6-UI-R1R 已在商品详情变化和变化中心以本机安全缩略图展示 `IMAGE_ADDED`，复用已有图片预览 Modal，并对无效图片提供“图片暂不可用”回退；自动化和本机浏览器验证通过。
- KNOWN: `M6_UI_R1R_REAL_UI_RETEST = PASS`，`M6_UI_R1R_EXTERNAL_IMAGE_REQUESTS = 0`。
- KNOWN: M6-B.1 已完成本机手动采集任务队列、任务详情/取消/重试 UI、精确淘宝完整来源链接保护和插件领取合同；本轮未让插件自动领取或执行任务。
- KNOWN: `M6_B1_LOCAL_TASK_QUEUE = PASS`、`M6_B1_MANUAL_TASK_CREATION = PASS`、`M6_B1_TASK_DEDUPLICATION = PASS`、`M6_B1_ATOMIC_TASK_CLAIM = PASS`。
- KNOWN: `M6_B1_LEASE_EXPIRY = PASS`、`M6_B1_COMPLETE_IDEMPOTENCY = PASS`、`M6_B1_FAILURE_CLASSIFICATION = PASS`、`M6_B1_REAL_TASK_UI = PASS`、`M6_B1_REAL_LOCAL_API_RETEST = PASS`。
- KNOWN: 真实本机验证证据位于 `system/docs/previews/m6-b1-task-list.png`、`m6-b1-product-create-task.png` 和对应 JSON 记录；临时验证服务已停止。
- KNOWN: M6-B.2 已实现插件手动领取一个淘宝任务、打开完整 raw URL、读取可见商品数据、保存商品后上传 MAIN+DETAIL 图片并回传 complete/fail；该手动入口保留，后续只补每日自动触发。
- KNOWN: `M6_B2_MANUAL_LOCAL_TASK_QUEUE = PASS`、`M6_B2_FULL_URL_PRESERVATION = PASS`、`M6_B2_NEW_PRODUCT_UNBOUND_TASK = PASS`、`M6_B2_EXISTING_PRODUCT_DEDUPE = PASS`。
- KNOWN: `M6_B2_PLUGIN_MANUAL_EXECUTION = PASS`、`M6_B2_PRODUCT_FIRST_IMAGE_SECOND = PASS`、`M6_B2_PARTIAL_IMAGE_FAILURE = PASS`、`M6_B2_FAILURE_CLOSED = PASS`、`M6_B2_AUTOMATED_VALIDATION = PASS`。
- KNOWN: `M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = RC2_PASS`；真实 Chrome 已完成系统添加完整链接、插件执行、商品与 MAIN/DETAIL 图片保存及任务完成复验。

## M6-B.2R 当前稳定性修复

- KNOWN: 任务创建的淘宝标签页在任务成功、失败、超时或 stale 后由插件执行器统一关闭；用户原有标签页不关闭。
- KNOWN: 商品保存返回 `created=false` 时，任务仍是成功读取但无业务变化，插件显示 `NO_CHANGE` 和“本次读取成功，商品数据没有变化”，不再使用含糊的完成文案。
- KNOWN: 商品读取或保存失败只走 `/fail`，不走 `/complete`；自动批处理存在失败任务时返回 `ok=false`/`PARTIAL_FAILURE`。
- KNOWN: 自动化回归已通过，插件 `316/316 PASS`；后端、前端和图谱检查待本轮最终验证。
- KNOWN: 用户已确认真实 Chrome 中监控完成后任务创建的淘宝页面自动关闭；`M6_B2R_TASK_TAB_CLEANUP_REAL_RETEST = PASS_USER_CONFIRMED`。
- KNOWN: 用户截图确认无变化任务结果在插件中显示为“本次读取成功，商品数据没有变化”；该结果属于最近一次监控任务，不代表当前活动标签页已读取到商品数据。
- UNKNOWN: `M6_B2R_FAILURE_STATUS_REAL_RETEST = NOT_RUN`；尚未单独确认失败任务保持可重试失败状态。

## M6-B.2R1 手动队列批处理

- KNOWN: 手动“执行监控任务”现在一次顺序处理最多 50 条待执行任务；每条任务完成或失败后立即关闭任务页，再领取下一条。
- KNOWN: 单个失败不会中断后续任务，Side Panel 显示成功、无变化、图片部分失败和失败数量摘要；当前页状态和最近任务结果分开显示。
- KNOWN: 自动化验证 `318/318 PASS`，后端 `87 passed`，前端 `42/42 PASS`，统一脚本、语法、Manifest、构建和图谱检查通过。
- KNOWN: 用户真实复验已确认多个任务会逐个打开、逐个关闭并显示完整汇总；`M6_B2R1_REAL_BATCH_RETEST = PASS_USER_CONFIRMED`。

## M6-B.2R2 重复任务与商品详情状态

- KNOWN: 系统添加链接与商品详情“立即检查”现在按同一淘宝商品身份复用唯一活动任务，不再由计划分钟或入口差异重复入队。
- KNOWN: 商品详情有活动任务时显示“检查队列中”；重复点击显示“该商品已在检查队列中，无需重复添加”；完成后显示最后完成日期。
- KNOWN: 商品详情已删除“最近接收”和“当前状态形成于”，参数、图片、历史和近期调整保持。
- KNOWN: 旧活动重复项不会被插件重复领取；客户任务列表只展示一条，数据库历史记录不删除。
- KNOWN: 自动化验证通过：插件 `318/318 PASS`、后端 `90 passed`、前端 `45/45 PASS`，其余统一检查通过。
- KNOWN: 用户真实复验确认队列没有重复添加，商品详情状态正常；`M6_B2R2_REAL_UI_RETEST = PASS_USER_CONFIRMED`。

下一步进行多商品每日自动任务真实验收；不进入店铺监控、AI 图生图或其他扩展。

## M6-UI-R2 客户界面收口

- KNOWN: 客户品牌已统一为“商海观澜 / 电商情报工作台”，用户确认的透明 Logo 已作为本地构建资产接入登录页、桌面侧栏、移动端导航和 favicon。
- KNOWN: 客户界面不再展示 `012后台系统`、`012系统`、`后台系统`、`Mock-only` 或 API、SQLite、合同、schema、DOM、XPath、hash、IMAGE_UPLOAD 等内部技术文案。
- KNOWN: 商品详情和变化中心已统一使用“历史”“近期调整”等客户可理解文案，图片变化缩略图、预览、商品详情、任务页和商品列表回归通过。
- KNOWN: 前端自动化 42/42 PASS，lint、build、audit 通过；本机浏览器多路由多视口验证 28 项通过，无页面横向溢出、console error 或外部 Logo 请求。
- KNOWN: 统一 `scripts\test-all.ps1` 通过：插件 308/308 PASS、后端 81 passed、前端 42/42 PASS，compileall、Alembic、Manifest 和第二大脑图谱检查通过。
- KNOWN: M6-UI-R2 未修改插件、FastAPI、Pydantic、数据库、迁移、Manifest、本机端口、M6-B.1 任务语义或真实业务数据。

M6-B.3 自动化与真实 Chrome 定向证据已收口；当前进入独立干净 Windows、代码签名和 Chrome Web Store 发布准备。

M6-B.1 的本机任务队列与领取合同已由 M6-B.2 接上手动插件执行；`M6_AR2R_DEFAULT_SCOPE_REAL_RETEST` 仍是独立的 UNKNOWN 事实，不在本轮补做。

```text
  NEXT = M6_RELEASE_R4_CLEAN_WINDOWS_ACCEPTANCE
```

## 当前不得执行

- R4 当前只完成干净电脑与真实 Chrome 发布验收；不借此实现在线自动更新、云同步、MySQL、多租户、SaaS、手机端或其他平台扩展。
- 不自动访问真实电商网站，不实现账号池、验证码绕过或平台风控绕过。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
- M6-B.3 只收口首发失败恢复与任务稳定性；不借此实现自动无限补偿、店铺级监控、自动告警或其他平台执行。
