---
type: project-brain-report
project: "012"
stage: "M5-R1"
status: "pass"
date: "2026-08-15"
---

# M5-R1 统一第二大脑图谱重连与真实闭环收口

## 结论

```text
M5_UNIFIED_REPOSITORY_REAL_CHROME_RETEST = PASS
M5_UNIFIED_LOCAL_LOOP = CLOSED

M5_R1_GRAPH_ROOT_HOME = PASS
M5_R1_ACTIVE_BRAIN_SINGLE_ENTRY = PASS
M5_R1_EXTENSION_REPORT_INDEX = PASS
M5_R1_SYSTEM_REPORT_INDEX = PASS
M5_R1_INTEGRATION_REPORT_INDEX = PASS
M5_R1_LEGACY_BRAIN_CONNECTED = PASS
M5_R1_BROKEN_LINKS = PASS
M5_R1_AMBIGUOUS_LINKS = PASS
M5_R1_ORPHAN_NOTES = PASS
M5_R1_HOME_REACHABILITY = PASS
M5_R1_CONNECTED_COMPONENT = PASS
M5_R1_PROJECT_BRAIN_GRAPH = PASS

OLD_012_SYSTEM_DELETION = NOT_AUTHORIZED
OLD_012_SYSTEM_ARCHIVE = NOT_STARTED
TAURI_APP = NOT_IMPLEMENTED
NEXT = WAITING_FOR_OLD_012_SYSTEM_ARCHIVE_AUTHORIZATION
```

## 真实闭环

- KNOWN: 用户已经从统一目录完成真实 Chrome 闭环复验。
- KNOWN: 复验链路为 `D:\work\012\extension` → `127.0.0.1:18012` → `D:\work\012\system\data` → 商品列表 → 商品详情 → 本机图库。
- KNOWN: 复验结果由用户真实操作确认，不能记为自动化浏览器验证。
- KNOWN: 旧 `D:\work\012-system` 仍保留为安全副本，本轮没有删除、归档或修改。

## 图谱散点根因

- KNOWN: M5 将报告迁入 `.project-brain/REPORTS/extension`、`.project-brain/REPORTS/system`、`.project-brain/REPORTS/integration` 后，部分分类索引没有递归覆盖迁入的 Markdown 文件。
- KNOWN: 旧 Wikilink 检查只证明链接目标存在，不能证明所有笔记可从 `HOME.md` 到达，也不能证明图谱只有一个连通分量。
- KNOWN: 修复前没有发现报告文件或 Git 历史丢失；散点来自索引结构未重连。

## 修复前基线

```text
MARKDOWN_FILE_COUNT = 111
BROKEN_LINK_COUNT = 0
AMBIGUOUS_LINK_COUNT = 0
ORPHAN_NOTE_COUNT = 76
UNREACHABLE_FROM_HOME_COUNT = 90
CONNECTED_COMPONENT_COUNT = 79
```

## 本轮修复

- 将 `HOME.md` 作为唯一入口，显式连接当前状态、路线、范围、冻结边界、决策、来源、归档和报告总索引。
- 将 `REPORTS/README.md` 作为报告总索引，连接插件、系统和集成三类索引。
- 将 `REPORTS/extension/README.md` 递归接入插件报告和历史插件决策索引。
- 将 `REPORTS/system/README.md` 接入系统阶段报告、历史系统索引和 legacy 系统第二大脑快照，并明确 legacy 文件不是当前入口。
- 将 `REPORTS/integration/README.md` 接入 M5 仓库合并报告和本 M5-R1 图谱收口报告。
- 新增 `scripts/validate-project-brain-graph.js`，验证 UTF-8/frontmatter、Wikilink 目标、同名歧义、HOME 可达性、孤立节点、连通分量和分类索引覆盖。
- 将图谱验证接入 `scripts/test-all.ps1`，不改变产品测试顺序和业务测试语义。

## 修复后验证结果

```text
MARKDOWN_FILE_COUNT = 112
BROKEN_LINK_COUNT = 0
AMBIGUOUS_LINK_COUNT = 0
ORPHAN_NOTE_COUNT = 0
UNREACHABLE_FROM_HOME_COUNT = 0
REPORT_INDEX_MISSING_COUNT = 0
CONNECTED_COMPONENT_COUNT = 1
HOME_REACHABLE_FILE_COUNT = 112
PROJECT_BRAIN_GRAPH = PASS
```

HOME 可达率为 `112 / 112 = 100%`。

## 下一步

```text
NEXT = WAITING_FOR_OLD_012_SYSTEM_ARCHIVE_AUTHORIZATION
```

本轮不进入 Tauri、本机桌面 App、云同步、MySQL、多租户、SaaS 或其他平台扩展。

---

归属：[[REPORTS/integration/README|集成报告索引]]
