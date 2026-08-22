---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R3-3"
status: "completed-internal-local-backup-restore"
date: "2026-08-22"
---

# M6-Release-R3-3 本机数据备份与恢复

## 结论

KNOWN：R3-3 已完成客户可见的“立即备份、备份列表、恢复备份、导出备份”和技术详情。备份与恢复由同一个 PyInstaller sidecar 维护入口执行，Tauri 负责停止/重启其拥有的 FastAPI sidecar、维护互斥和退出保护；没有新增可被浏览器调用的备份 HTTP API。

KNOWN：恢复不是直接覆盖。所选归档先复制到数据目录同卷的随机暂存目录并完整验证，暂存数据库先升级到当前 Alembic head；随后自动创建当前数据的 `pre_restore` 备份，再以恢复日志和同卷 rename 交换 SQLite 与商品图片。提交前失败会恢复原文件并复核原数据库和图片树 SHA-256；中断日志会在下次 sidecar 启动时完成回滚或已提交清理。

## 备份格式

- Schema：`shanghaiguanlan-local-backup.v1`。
- 文件后缀：`.guanlan-backup`。
- 包含：`data/database.sqlite3`、`data/product-images/**`、`manifest.json`。
- 排除：日志、缓存、插件程序、临时文件和数据目录内其他支持文件。
- 清单：格式/App/数据布局版本、UTC 创建时间、备份类型、商品/历史/图片/监控目标/任务/近期调整计数、完整表计数、Alembic revision、数据库和逐图片大小/SHA-256。
- 校验：拒绝路径穿越、重复/大小写冲突成员、链接文件、清单外成员、大小/哈希不一致、SQLite integrity/table-count/revision 不一致，以及 internal/formal 或数据布局版本不兼容。

## 桌面编排

- 创建和恢复在 sidecar 停止后执行，插件在此期间无法写入 `127.0.0.1:18012`。
- 列表、外部文件验证和导出不停止运行中的业务 sidecar，只读取备份归档。
- Tauri 维护锁阻止并发备份/恢复；应用进入退出状态后不能开始新维护，维护进行中则阻止正常退出并重新显示窗口。
- 无论维护成功或失败，Tauri 都尝试重启 sidecar并重新完成 token 健康检查；重启错误不隐藏维护结果。
- Tauri Dialog 权限仅为 `dialog:allow-open` 与 `dialog:allow-save`，路径作为进程参数传递，不经过 shell 拼接。

## 客户界面

- 顶栏和运行状态页提供“数据备份”入口。
- 备份页默认展示备份时间、类型、商品数、历史数、图片数、大小和校验状态。
- 哈希、内部路径、数据库版本、监控目标/任务/近期调整计数和错误详情只在“备份技术详情”中展示。
- 本机备份可导出到用户选择的其他目录或磁盘；外部 `.guanlan-backup` 必须先验证，才会进入恢复确认。
- 恢复确认明确说明暂停写入、恢复前自动备份和失败回滚，不会单击即覆盖。

## 验证

```text
PLUGIN_NODE = 332/332 PASS
BACKEND_PYTEST = 113 passed
FRONTEND_VITEST = 66/66 PASS
TAURI_RUST_INTERNAL = 11/11 PASS
TAURI_RUST_FORMAL = 11/11 PASS
INTERNAL_DESKTOP_BUILD = PASS
PACKAGED_BACKUP_CREATE_LIST = PASS
PACKAGED_BACKUP_EXPORT = PASS
PACKAGED_BACKUP_EXTERNAL_RESTORE = PASS
DESKTOP_SINGLE_INSTANCE = PASS
TRAY_EXIT_STOPS_SIDECAR = PASS
BACKUP_DESKTOP_VISUAL_1440x1000 = PASS
BACKUP_MOBILE_VISUAL_390x844 = PASS
PROJECT_BRAIN_GRAPH = PASS
REAL_DATABASE_SHA256 = AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0
```

全量 `scripts/test-all.ps1` 使用随机 `system/.cache/test-all-*` 数据通过。打包后 smoke 使用随机 `system/.cache/r3-3-packaged-backup-*` 数据，实际调用 artifact 内的 `guanlan-backend.exe` 完成建库、创建、列出、导出、外部恢复和恢复前安全备份，并确认恢复移除备份后新增的图片文件。

视觉证据位于：

- `system/docs/previews/m6-release-r3-3-backups-desktop.png`
- `system/docs/previews/m6-release-r3-3-backups-mobile.png`
- `system/docs/previews/m6-release-r3-3-backups-verification.json`

两种 viewport 均无页面横向溢出、控件文字溢出、不可见行操作、技术详情对话框横向溢出、console error 或失败请求；恢复确认警告可见。

## 内部产物

```text
DESKTOP_EXE = system/desktop/artifacts/m6-release-r3-3-internal/商海观澜.exe
DESKTOP_SIZE = 10535424
DESKTOP_SHA256 = 3D2EDA586BA7A84AA1392590457FEE550BEDFA1877A7A77018AEE615D7F1C9F5
SIDECAR_SIZE = 21992788
SIDECAR_SHA256 = 6BC7FA8432F16F100A14E61F7A90C495AC06559F011C10FD4741ED47B89E59AB
```

该产物继续使用隔离 internal 数据，不是客户正式安装包。

## 数据保护

- KNOWN：最终验证后 `%LOCALAPPDATA%/Shanghaiguanlan/data` 仍不存在，没有创建或迁移正式数据目录。
- KNOWN：`D:/work/012/system/data/012-system.db` SHA-256 保持为 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN：旧 `D:/work/012-system` 未修改、未清理。

## 后续边界

- UNKNOWN：正式客户模式 EXE 尚未人工验收。
- UNKNOWN：真实 Chrome 插件加载、心跳、版本和淘宝任务状态尚未完成人工全流程。
- UNKNOWN：真实数据迁移尚未执行。
- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST` 与 `M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST` 仍为 `NOT_RUN`。
- NEXT：[[NEXT|M6-Release-R4 Windows 安装包、升级/卸载数据保护与干净电脑全流程验收]]。
