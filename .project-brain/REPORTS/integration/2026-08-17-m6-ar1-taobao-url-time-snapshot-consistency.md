---
type: project-brain-report
project: "012"
stage: "M6-A.R1"
status: "automated-validation-passed-real-retest-pending"
date: "2026-08-17"
---

# M6-A.R1 淘宝 URL、读取时序、时间与快照一致性修复

## 结论

- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`，来自用户真实 Chrome 复验：同一淘宝商品在长链接/页面 readiness 场景下偶发读不到，系统时间显示相差 8 小时，详情页和历史状态不可及时区分。
- KNOWN: `ROOT_CAUSE_AREA = URL_VARIANT_PAGE_READINESS_TIMEZONE_SNAPSHOT_VISIBILITY`。
- KNOWN: `M6_AR1_ROOT_CAUSE_IDENTIFIED = PASS`。
- KNOWN: `M6_AR1_CANONICAL_PRODUCT_URL = PASS`。
- KNOWN: `M6_AR1_QUERY_VARIANT_IDENTITY = PASS`。
- KNOWN: `M6_AR1_SKU_CONTEXT_SEPARATION = PASS`。
- KNOWN: `M6_AR1_PAGE_READINESS_RETRY = PASS`。
- KNOWN: `M6_AR1_STALE_RESULT_ISOLATION = PASS`。
- KNOWN: `M6_AR1_TIMEZONE_CONSISTENCY = PASS`。
- KNOWN: `M6_AR1_PRODUCT_DETAIL_REFRESH = PASS`。
- KNOWN: `M6_AR1_CANONICAL_URL_COPY = PASS`。
- KNOWN: `M6_AR1_SEMANTIC_SNAPSHOT_HASH = PASS`。
- KNOWN: `M6_AR1_DUPLICATE_STATE_SUPPRESSION = PASS`。
- KNOWN: `M6_AR1_RAW_SNAPSHOT_PRESERVATION = PASS`。
- KNOWN: `M6_AR1_CHANGE_ENGINE_REGRESSION = PASS`。
- UNKNOWN: `M6_AR1_REAL_CHROME_RETEST = NOT_RUN`。
- UNKNOWN: `M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。

## 已确认根因

- KNOWN: 插件原有 page identity 使用完整 query；`abbucket`、`spm`、`mi_id`、`skuId` 等变化会把同一 `product_id` 分裂成不同扫描身份，影响合并和迟到结果判断。
- KNOWN: 商品可见数据读取此前只尝试一次；bridge 尚未完成连接或页面 hydration 尚未完成时，会把暂时未就绪误当成最终读取失败。
- KNOWN: `payload_sha256` 对完整接收 payload 做审计哈希，因此会包含 `captured_at`、带跟踪参数的原始 URL 等非业务变化；同一业务状态可能产生重复状态快照。
- KNOWN: SQLite 既有时间以 naive 字符串保存，后端直接序列化、前端直接解析，导致旧 UTC 值被当成本地时间显示。
- KNOWN: 商品详情只做首次请求，未在可见状态下刷新；历史默认展示全库自增 ID 和 raw hash，不能表达业务状态首次形成与最近接收的区别。

## 修复合同

- KNOWN: 淘宝身份只使用 `https://item.taobao.com/item.htm`、有效 query `id` 和平台；query 顺序及跟踪参数不改变身份，稳定链接统一为 `https://item.taobao.com/item.htm?id={product_id}`。缺失/非法 ID、错误 host/path 继续 fail-closed。JD identity 未改写。
- KNOWN: `skuId` 和页面明确选中的可见规格只属于 `taobao-snapshot-context.v1`；当前冻结读取无法可靠确认规格时继续输出 `UNKNOWN`，不从价格、DOM 顺序、动态 class、活动名称或商品 ID 猜测。
- KNOWN: 商品数据读取增加最多 4 次的现有 bridge/readiness 有界重试，默认延迟为 `0/250/500/1000ms`；成功、确定失败、stale、页面切换和异常分支都会结束读取，图片快路径保持独立。
- KNOWN: 后端通过 `as_utc`/`utc_iso` 统一 timezone-aware UTC；API 时间带 `Z`，既有 naive SQLite 时间按 UTC 解释；前端共享 `formatLocalDateTime`，先把无时区旧值按 UTC 解析，再显示浏览器本地时间。
- KNOWN: 商品详情在可见时约 5 秒刷新，hidden 时清除定时器，focus/visible 立即刷新，卸载清理 timer、AbortController 和 generation；手动“刷新数据”复用同一实时请求并拒绝旧响应。
- KNOWN: 商品详情增加“复制商品链接”，只复制 canonical URL；普通历史展示业务状态版本、状态形成时间、最近接收时间和页面采集时间，不显示 raw 全库 ID/hash。
- KNOWN: 新增 `semantic_sha256`。语义 hash 包含规范化商品身份、合同、比较上下文和 M6-A 参与比较的业务字段；排除采集/接收/创建/更新时间、原始跟踪 URL 和传输元数据。原始 `payload_sha256` 与 payload 保留为审计信息。
- KNOWN: 同一商品、上下文和业务状态重复接收时更新 `last_received_at` 而不新增状态行；上下文或业务字段变化仍产生新状态并交给 M6-A.R fail-closed 规则。

## 数据保护与迁移

- KNOWN: 迁移前使用现有脚本完成备份：`D:\work\012\system\data\backups\m5-m6-ar1-pre-url-time-snapshot-consistency-20260817-155311`，共 154 个文件，总大小 33545478 字节。
- KNOWN: Alembic 已从 `20260817_0005` 升级到 `20260817_0006`，新增 `last_received_at` 和 `semantic_sha256`，旧行只计算语义 hash，不改写原始 payload、不删除快照。
- KNOWN: 迁移前只读计数为 `products=4`、`product_snapshots=19`、`product_images=153`；迁移后计数保持不变，19/19 快照已填充新增字段，目标真实商品仍存在。
- KNOWN: 系统未新增云端上传、WebSocket、SSE、后台自动采集、宽泛 host permission、Cookie、Token、Storage、Profile、完整 DOM、XPath、动态 class 或浏览器指纹读取。

## 验证

- KNOWN: `scripts/test-all.ps1` 全部通过；插件 Node 全量测试 `303/303 PASS`，插件 JavaScript syntax、Manifest 权限和图谱检查通过。
- KNOWN: 后端 pytest `67 PASS`，compileall 通过，Alembic upgrade head 通过；新增 URL 变体、语义重复接收、最近接收时间、状态形成时间和旧行迁移测试通过。
- KNOWN: 前端 lint 通过，Vitest `34/34 PASS`，TypeScript/Vite build 通过，`npm audit --omit=dev` 报告 `0 vulnerabilities`。
- KNOWN: 项目图谱检查 `114` 个 Markdown 文件，断链、歧义、孤立节点和不可达节点均为 `0`；`git diff --check` 通过。
- UNKNOWN: 未控制真实 Chrome，本轮没有把自动化测试冒充真实淘宝复验。

## 状态与下一步

```text
M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL
M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN
M6_AR1_REAL_CHROME_RETEST = NOT_RUN
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_URL_AND_SNAPSHOT_RETEST
```

真实复验只需：启动统一系统，重新加载扩展，分别打开短链接与带 `abbucket/skuId` 的同一淘宝商品链接，等待商品数据读取，连续保存相同状态两次，等待详情自动刷新，确认最近接收/状态形成时间、无重复业务状态快照和 canonical 复制链接；再切换一次规格，确认只出现上下文变化或可见文本变化，不显示涨跌。

本轮不进入 M6-B、批量/定时采集、店铺监控、Tauri、云同步、AI 商品图工坊或其他平台阶段。
