---
type: project-brain-current
project: "012"
status: "m5-r1-graph-reconnected"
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

- SQLite 源路径：`D:\work\012-system\data\012-system.db`。
- SQLite 目标路径：`D:\work\012\system\data\012-system.db`。
- Alembic revision：`20260815_0003`。
- 商品记录：`4`。
- 快照记录：`14`。
- 图片记录：`153`。
- 本机图片文件：`153`。
- 已确认真实商品 ID：`1055488863462`、`810424495799`、`1071228420344`、`985295301531`。
- 测试商品 `1000123`：未出现在目标数据库。

## UNKNOWN

- 旧 `D:\work\012-system` 的归档或删除方式尚未获得授权。
- Tauri、本机数据目录迁移到用户数据目录、云同步、租户模型和商业化方案尚未进入实现。
