---
type: project-brain-home
project: "012"
status: "m6-release-r4-rc2-awaiting-clean-windows-release-gates"
---

# 项目 012 第二大脑

这是项目 012 的唯一活动第二大脑。M5 之后，`D:\work\012` 是 canonical repository，`extension/` 和 `system/` 在同一仓库内协作。

## 当前主方向

- KNOWN：项目 012 是本地优先的电商商品采集与分析工具。
- KNOWN：淘宝本机闭环已经完成：插件读取可见商品数据和图片，用户手动保存到本机系统，系统保存商品、快照和图片并展示列表/详情/图库。
- KNOWN：用户已从统一目录完成真实 Chrome 闭环复验，`UNIFIED_REPOSITORY_REAL_CHROME_RETEST = PASS`。
- KNOWN：当前数据位于本机 SQLite 和本机图片目录。
- KNOWN：M6-Release-R2 已完成 Tauri 内部桌面启动闭环：`商海观澜.exe` 启动隔离 FastAPI sidecar、打开商品监控工作台，并继续通过 `127.0.0.1:18012` 与插件协作。
- KNOWN：M6-Release-R3-1 已定义正式本机数据目录 `%LOCALAPPDATA%/Shanghaiguanlan/data`，并实现显式迁移、备份和校验工具；真实 `system/data` 尚未迁移。
- KNOWN：M6-Release-R3-2 已完成首次启动与插件连接引导、扩展稳定目录释放、插件心跳/版本检查和工作台运行状态入口；内部测试构建和隔离验证通过。
- KNOWN：M6-Release-R3-3 已完成本机备份列表、立即备份、外部导出、完整性校验、恢复前自动备份、失败回滚和 sidecar 安全重启；打包后隔离烟测与桌面/移动视觉验证通过。
- KNOWN：M6-Release-R4 已生成 `0.1.0-rc.2` 当前用户级 Windows 候选安装包，修复监控任务图片断链和真实任务状态被重启心跳清空，并完成程序/数据分离、跨版本备份与原子升级、默认保留数据的卸载语义、隔离自动化和真实 Chrome 定向复验；Chrome 扩展客户名称与图标已统一为“观澜”。该产物仍是内部 RC。
- KNOWN：独立干净 Windows 全流程、Windows 代码签名和 Chrome Web Store 发布仍是正式发布门槛；在线自动更新、云同步、MySQL、多租户 SaaS 和其他平台扩展仍未实施，真实正式数据迁移尚未执行。
- KNOWN：旧“012 只包含插件前端、不包含后端”的边界已被 M5 仓库合并决策取代；历史报告不改写。

## 活动入口

- [[CURRENT|当前事实]]
- [[NEXT|下一步]]
- [[ROADMAP|总路线]]
- [[SCOPE|当前范围]]
- [[FROZEN|冻结边界]]
- [[DECISIONS|统一决策]]
- [[ARCHITECTURE|架构方向]]
- [[WRITE_POLICY|写入规则]]

## 报告与资料入口

- [[REPORTS/README|报告总索引]]
- [[REPORTS/extension/README|插件报告索引]]
- [[REPORTS/system/README|系统报告索引]]
- [[REPORTS/integration/README|集成报告索引]]
- [[SOURCES/README|来源索引]]
- [[ARCHIVE/README|归档索引]]
