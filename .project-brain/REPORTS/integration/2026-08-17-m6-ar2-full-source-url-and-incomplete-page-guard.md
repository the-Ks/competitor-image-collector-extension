---
type: project-brain-integration-report
project: "012"
stage: "M6-A.R2"
status: "automated-pass-real-chrome-pending"
---

# M6-A.R2 完整来源链接与简化页面保护

## 结论

KNOWN: M6-A.R2 已在统一仓库 `D:\work\012` 完成实现和自动化验证。本轮没有操作真实 Chrome，没有进入 M6-B，也没有修改 `D:\work\012-system`。

```text
M6_AR2_ROOT_CAUSE_IDENTIFIED = PASS
M6_AR2_FULL_SOURCE_URL_PERSISTENCE = PASS
M6_AR2_URL_VARIANT_DEDUPLICATION = PASS
M6_AR2_INCOMPLETE_PAGE_FAIL_CLOSED = PASS
M6_AR2_PREVIOUS_URL_PRESERVED = PASS
M6_AR2_DEFAULT_IMAGE_IMPORT = PASS
M6_AR2_DETAIL_LINK_OPERATIONS = PASS
M6_AR2_TIMEZONE_UNCHANGED = PASS
M6_AR2_CHANGE_ENGINE_REGRESSION = PASS
M6_AR2_DATA_PRESERVATION = PASS
M6_AR2_REAL_CHROME_RETEST = NOT_RUN
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_FULL_SOURCE_URL_RETEST
```

## KNOWN：根因与修复

- 旧链路把成功商品页来源收敛为 canonical URL，详情页无法回到包含 query/hash 的最近一次成功浏览器页面。
- 旧接收链路没有把“参数为空或评价状态不完整”的简化页作为写入前置条件，存在覆盖上一条成功来源的风险。
- 默认图片导入模式仍是 `MAIN_ONLY`，不符合本轮要求的默认全商品图片范围。
- 淘宝商品身份仍只由 `item.taobao.com/item.htm` 和有效 `product_id` 定义；query/hash 变体不改变商品身份。
- 新增 `products.last_successful_page_url` nullable TEXT 列，成功且完整的 payload 才写入原始浏览器 URL；不对 raw URL 排序、删 query/hash、截断或写入 semantic hash。
- 同一商品仅 URL 变化时，业务状态使用既有 semantic hash 合并，只更新最近成功来源和接收时间，不新增语义快照或变化事件。
- 插件导出和本机接收端都检查参数与评价完整性。简化页 fail-closed，旧成功 URL 不被覆盖，并使用用户要求的提示：`当前淘宝页面信息不完整，请从系统打开上次成功采集链接`。
- 读取/保存过程中精确 raw URL 变化会被视为 stale；canonical identity 仍用于同商品去重，不被这条迟到保护替代。
- 默认图片导入改为 `ALL_PRODUCT_IMAGES`，显式 MAIN_ONLY、MAIN_SKU、MANUAL、NONE 等模式保持有效。
- 系统详情优先复制和打开 `last_successful_page_url`；旧记录没有该字段时回退 `canonical_url` 并显示“历史回退链接”。外部链接使用 `target="_blank"` 与 `rel="noopener noreferrer"`。
- 时间和时区逻辑未修改。

## KNOWN：迁移与数据保护

- 迁移文件：`system/alembic/versions/20260817_0007_successful_source_url.py`。
- 迁移只新增 `products.last_successful_page_url` nullable TEXT 列，没有重写或删除历史业务行。
- 迁移前备份：`D:\work\012\system\data\backups\m5-m6-ar2-pre-full-source-url-and-incomplete-page-guard-20260817-171705`。
- 备份结果：`file_count=154`，`total_size=33561862`。
- 迁移前计数：`products=4`、`product_snapshots=20`、`product_images=153`、`product_change_events=0`、`product_monitoring_targets=1`，Alembic `20260817_0006`。
- 迁移后计数完全一致，新列存在、旧记录的 `last_successful_page_url` 全部保持 NULL，Alembic 为 `20260817_0007`。

## KNOWN：验证

- 插件聚焦测试：`node --test tests\\m4-a5-product-data-calibration.test.js`，`111/111 PASS`。
- 插件全量测试：`node --test tests\\*.js`，`307/307 PASS`。
- 后端聚焦测试：`test_product_changes.py` + `test_migrations.py`，`38 passed`。
- 后端全量测试：`pytest -q`，`68 passed`，仅保留既有 Starlette/httpx deprecation warning。
- 后端 `compileall`、Alembic upgrade head：PASS。
- 前端商品详情聚焦测试：`13/13 PASS`；前端全量 Vitest：`35/35 PASS`。
- 前端 lint、build、`npm audit --omit=dev`：PASS，生产依赖 `0 vulnerabilities`。
- extension/tests JavaScript syntax、Manifest 权限边界、项目脑图、`git diff --check`：PASS；未新增宽泛权限、上传目标或敏感字段读取。

## KNOWN：边界

- `SELECTOR_CONTRACT_CHANGED = false`。
- `TAOBAO_VISIBLE_PRODUCT_SCHEMA_SEMANTICS_CHANGED = false`；仅保留原始来源链接并增加接收完整性保护。
- `TIMEZONE_LOGIC_CHANGED = false`。
- `M6_B = NOT_STARTED`。
- `AUTO_COLLECTION = NOT_IMPLEMENTED`。
- `CLOUD_SYNC = NOT_IMPLEMENTED`。
- `TAURI_APP = NOT_IMPLEMENTED`。
- `D:\work\012-system` 未修改、未删除、未清理。
- 本轮未 push、未创建 PR、未 merge、未修改 remote。

## INFERRED：下一步验收路径

用户应在真实 Chrome 中使用一条完整淘宝商品链接完成一次成功读取和手动保存，确认默认选择全部商品图片；在系统详情复制并打开同一条完整 raw URL；再用同商品 query/hash 变体保存，确认只更新最近成功来源/接收时间，不增加语义状态快照或变化事件；最后打开缺少参数或评价的简化页面，确认 fail-closed 提示且旧成功链接保持不变。

## UNKNOWN：尚未验证

- `M6_AR2_REAL_CHROME_RETEST = NOT_RUN`。
- 真实淘宝页面的完整来源 URL、简化页面保护、URL-only 去重、详情链接、默认全商品图片和切换行为仍需用户完成一次真实复验。
