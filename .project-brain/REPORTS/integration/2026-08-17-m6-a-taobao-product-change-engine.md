---
type: project-brain-report
project: "012"
scope: "integration"
stage: "M6-A"
status: "implemented"
date: "2026-08-17"
---

# M6-A 淘宝商品变化引擎

## 返回

- [[HOME|第二大脑首页]]
- [[REPORTS/README|报告总索引]]
- [[REPORTS/integration/README|集成报告索引]]
- [[CURRENT|当前事实]]
- [[NEXT|下一步]]

## KNOWN：本轮目标

- KNOWN: 把本机“商品档案库”升级为“商品变化监控系统”。
- KNOWN: 链路为同一商品再次保存 → 与上一份有效快照比较 → 生成变化事件 → 商品详情显示历史时间线 → 变化中心展示真实数据。
- KNOWN: 本轮不做 Tauri、自动采集、云端同步、MySQL、SaaS、多租户或其他平台扩展。

## KNOWN：数据保护

- KNOWN: 迁移前执行本机一致性备份：`D:\work\012\system\data\backups\m5-m6-a-pre-change-engine-20260817-103615`。
- KNOWN: 迁移前真实 SQLite 计数：商品 `4`，快照 `18`，图片 `153`，Alembic revision `20260815_0003`。
- KNOWN: 迁移后真实 SQLite 计数：商品 `4`，快照 `18`，图片 `153`，Alembic revision `20260817_0004`。
- KNOWN: 新增表 `product_monitoring_targets` 和 `product_change_events` 初始不会制造假变化。
- KNOWN: 现有图片文件未移动、未改名、未删除。

## KNOWN：实现结果

- KNOWN: `product_monitoring_targets` 记录监控状态、基线快照、上一已比较快照、图片观察基线和安全错误码。
- KNOWN: `product_change_events` 记录来源、快照 pair、变化类型、字段路径、修改前/后展示值、可选可靠数值差、检测时间和幂等 fingerprint。
- KNOWN: 新增 API：`POST /api/v1/products/{product_id}/monitoring`、`PATCH /api/v1/products/{product_id}/monitoring`、`GET /api/v1/products/{product_id}/monitoring`、`GET /api/v1/products/{product_id}/changes`、`GET /api/v1/changes`。
- KNOWN: 商品接收成功创建新快照时触发变化比较；图片上传 `created=true` 时触发 `IMAGE_ADDED` 判断。
- KNOWN: 商品列表和商品详情显示监控状态与加入/暂停/恢复操作。
- KNOWN: 商品详情新增真实变化记录；变化中心改为读取真实本机 API；Dashboard 今日变化不再使用假数字。

## KNOWN：比较规则

- KNOWN: 第一次加入监控只建立基线，不生成变化。
- KNOWN: 相同 canonical payload 再保存命中既有快照，不生成变化。
- KNOWN: 当前价与原价按页面展示文本比较；只有唯一、明确、非区间、非起售价金额才附加 `CNY` 数值差。
- KNOWN: 销量保留展示文本；只有兼容表达才附加展示销量差，`800+` 不被解释成精确值。
- KNOWN: 优惠按当前合同保存的优惠展示文本比较，不解析活动规则或最终成交价。
- KNOWN: 参数按规范化参数名形成键值映射，忽略顺序变化，支持新增、删除和修改。
- KNOWN: 评论只比较状态和可靠可见数量，不因可见评论正文轮换生成变化。
- KNOWN: 标题忽略无意义空白，真实文本变化生成事件。
- KNOWN: 图片只支持 `IMAGE_ADDED`，重复图片 `created=false` 不生成事件。

## KNOWN：未支持变化

- KNOWN: 库存/缺货、上下架不在 `taobao-visible-product.v1` 当前可靠字段中，状态为 `NOT_AVAILABLE_IN_CURRENT_CONTRACT`。
- KNOWN: 图片删除不在当前 multipart 图片上传合同中，不能从缺失图片推断删除。
- KNOWN: 本轮不修改插件合同、selector contract、图片上传合同或本机端口。

## KNOWN：验证

- KNOWN: 后端 M6-A 变化测试 `27 PASS`。
- KNOWN: 系统后端全量 pytest `58 PASS`。
- KNOWN: 前端 Vitest `31 PASS`、lint/build/audit 通过。
- KNOWN: 插件 Node 测试 `300/300 PASS`。
- KNOWN: UI 结构化验证和截图通过：`system/docs/previews/m6-a-change-engine-ui-verification.json`，截图包括 `m6-a-dashboard-*`、`m6-a-product-detail-*`、`m6-a-changes-*`。
- KNOWN: 真实本机数据/API 基线验证通过：已有真实商品加入监控后变化数量为 `0`，相同 payload 再保存仍为 `0`。
- KNOWN: 第二大脑图谱校验目标：`BROKEN_LINK_COUNT = 0`，`AMBIGUOUS_LINK_COUNT = 0`，`ORPHAN_NOTE_COUNT = 0`，`UNREACHABLE_FROM_HOME_COUNT = 0`，`CONNECTED_COMPONENT_COUNT = 1`。

## 状态

```text
M6_A_MONITORING_TARGET_MODEL = PASS
M6_A_BASELINE_NO_EVENT = PASS
M6_A_SNAPSHOT_DIFF_ENGINE = PASS
M6_A_PRICE_CHANGE = PASS
M6_A_PROMOTION_CHANGE = PASS
M6_A_SALES_CHANGE = PASS
M6_A_PARAMETER_CHANGE = PASS
M6_A_REVIEW_STATE_CHANGE = PASS
M6_A_IMAGE_ADDED_CHANGE = PASS
M6_A_CHANGE_EVENT_IDEMPOTENCY = PASS
M6_A_REAL_CHANGE_API = PASS
M6_A_PRODUCT_TIMELINE = PASS
M6_A_REAL_CHANGE_CENTER = PASS
M6_A_EXISTING_DATA_PRESERVATION = PASS
M6_A_REAL_TAOBAO_BASELINE_RETEST = PASS_REAL_LOCAL_DATA_API
M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN

TAURI_APP = NOT_IMPLEMENTED
AUTO_COLLECTION = NOT_IMPLEMENTED
CLOUD_SYNC = NOT_IMPLEMENTED
TMALL_JD = NOT_IMPLEMENTED
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_CHANGE_RETEST
```

## UNKNOWN

- UNKNOWN: 真实淘宝商品发生页面变化后的再次保存尚未复验，等待用户在真实变化出现后执行单商品复验。
