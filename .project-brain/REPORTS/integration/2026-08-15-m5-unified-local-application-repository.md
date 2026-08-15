---
type: project-brain-report
project: "012"
stage: "M5"
status: "validated"
date: "2026-08-15"
---

# M5 仓库、运行数据、第二大脑与总路线统一

## 起始门禁

插件仓库：

- path: `D:\work\012`
- branch: `codex/m4-c3br2-taobao-page-readiness-reconnect`
- HEAD: `89a976de6d37ba89b02bfb52720be771a6750729`
- worktree: clean
- remote: `origin` existed and was not modified
- tracked inventory at baseline: `125` files

系统仓库：

- path: `D:\work\012-system`
- branch: `codex/m4-c3ar-product-list-interaction-palette-cleanup`
- HEAD: `05e27b6cd493fe37aa2feafb422176246e6b0797`
- worktree: clean
- remote: none
- tracked inventory at baseline: `192` files

## 历史保留导入

- Import method: local-path fetch + double-parent merge + `git read-tree --prefix=system/`.
- Squash: not used.
- Permanent remote: not added.
- Nested `.git`: not imported.
- Import commit: `85a351d5974b598c44d41e557ce332829bebac51`.
- Plugin ancestor verification: PASS (`89a976de6d37ba89b02bfb52720be771a6750729` is an ancestor of the final branch lineage).
- System ancestor verification: PASS (`05e27b6cd493fe37aa2feafb422176246e6b0797` is an ancestor of the final branch lineage).

## 运行数据迁移

SQLite source:

- path: `D:\work\012-system\data\012-system.db`
- size: `217088`
- SHA-256: `421A290F13C71A8AA69D41BCF96286D06008AB4A3697FDBD0173E0788594AACA`

SQLite target:

- path: `D:\work\012\system\data\012-system.db`
- size: `217088`
- SHA-256 after SQLite backup API copy: `EF7542E1E024602B451A8CE14C3911BA960DF0345807AB4CF1ED2B905C27FBDC`

Logical DB counts before and after migration:

- products: `4` -> `4`
- product_snapshots: `14` -> `14`
- product_images: `153` -> `153`
- alembic_version: `20260815_0003` -> `20260815_0003`

Real product IDs present after migration:

- `1055488863462`
- `810424495799`
- `1071228420344`
- `985295301531`

Negative check:

- test product `1000123`: `0`

Image and backup checks:

- image records: `153` -> `153`
- image files: `153` -> `153`
- image file bytes: `33225990` -> `33225990`
- image record missing files: `0`
- image SHA/size mismatches: `0`
- image signature failures: `0`
- backup files: `6` -> `6`
- backup bytes: `626688` -> `626688`

## 第二大脑合并

- Root `.project-brain` remains the only active project brain.
- Plugin reports moved to `.project-brain/REPORTS/extension/`.
- System reports and legacy system brain files moved to `.project-brain/REPORTS/system/`.
- Integration reports created under `.project-brain/REPORTS/integration/`.
- `system/.project-brain` removed from current active tree after migration.

## Unified scripts

- `scripts/start-local.ps1`
- `scripts/test-all.ps1`
- `scripts/backup-local-data.ps1`

## Validation

- M5_EXTENSION_REGRESSION = PASS (`node --test tests\*.js`: 300/300 PASS; JS syntax checks PASS)
- M5_BACKEND_REGRESSION = PASS (`pytest -q`: 31 PASS; compileall PASS; Alembic upgrade head PASS)
- M5_FRONTEND_REGRESSION = PASS (`npm run lint`, `npm run test:run`: 28 PASS, `npm run build`, `npm audit --omit=dev`: 0 vulnerabilities)
- M5_REAL_PRODUCT_DATA_PRESERVATION = PASS
- M5_UNIFIED_LOCAL_LOOP = PASS (started from `D:\work\012\system`; health/product/detail/image content/frontend probes PASS)
- M5_PROJECT_BRAIN_FORMAT = PASS (UTF-8, frontmatter and checked Wikilinks PASS)
- UNIFIED_REPOSITORY_REAL_CHROME_RETEST = NOT_RUN

## Final status

```text
M5_REPOSITORY_HISTORY_MERGE = PASS
M5_CANONICAL_REPOSITORY = PASS
M5_RUNTIME_DATA_MIGRATION = PASS
M5_SINGLE_PROJECT_BRAIN = PASS
M5_HISTORICAL_REPORT_PRESERVATION = PASS
M5_UNIFIED_ROADMAP = PASS
M5_UNIFIED_DECISIONS = PASS
M5_UNIFIED_START_SCRIPT = PASS
M5_UNIFIED_TEST_SCRIPT = PASS
M5_LOCAL_BACKUP_SCRIPT = PASS
M5_EXTENSION_REGRESSION = PASS
M5_BACKEND_REGRESSION = PASS
M5_FRONTEND_REGRESSION = PASS
M5_REAL_PRODUCT_DATA_PRESERVATION = PASS
M5_UNIFIED_LOCAL_LOOP = PASS
UNIFIED_REPOSITORY_REAL_CHROME_RETEST = NOT_RUN
OLD_012_SYSTEM_DELETION = NOT_AUTHORIZED
CLOUD_SYNC = NOT_IMPLEMENTED
TAURI_APP = NOT_IMPLEMENTED
TMALL_JD = NOT_IMPLEMENTED
NEXT = WAITING_FOR_UNIFIED_REPOSITORY_REAL_RETEST
```
