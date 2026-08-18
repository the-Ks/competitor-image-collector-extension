---
type: project-brain-report
project: "012"
stage: "M6-B.1"
status: "pass"
date: "2026-08-18"
---

# M6-B.1 本机监控任务队列与插件领取合同

## 范围

本轮在统一仓库 `D:\work\012` 实现本机手动采集任务队列和插件领取合同。系统可以为已监控淘宝商品创建一次性任务，后续插件可按合同领取；本轮不实现插件实际执行、自动打开淘宝、定时调度、后台轮询、漏采补偿、告警或其他平台。

## KNOWN：合同与行为

- 只接受 `TAOBAO` / `TAOBAO_PRODUCT_SNAPSHOT`。
- 任务范围固定为 `product_data=true`、`image_categories=[MAIN, DETAIL]`。
- 只从 `products.last_successful_page_url` 复制完整来源链接；缺失时返回 `missing_last_successful_page_url`，不回退 canonical URL。
- 活动任务以稳定 dedupe key 幂等；用户重复点击“立即检查”不会创建重复活动任务。
- 任务状态为 `PENDING`、`LEASED`、`SUCCEEDED`、`RETRYABLE_FAILED`、`BLOCKED`、`CANCELLED`。
- claim 合同为 `local-collection-task-claim.v1`，执行器为 `PROJECT_012_EXTENSION`；领取通过带状态条件的原子更新完成，租约默认 20 分钟，过期租约可回收。
- complete/fail 只接受有效租约和匹配的商品/快照；重复 complete 幂等；失败按 retryable/block 分类；取消和 retry 仅通过系统人工操作。
- 普通任务列表/详情隐藏 `lease_token`、dedupe key 和内部诊断；任务结果只保存安全摘要。

## KNOWN：实现文件

- `system/src/app/models/product.py`：新增 `CollectionTask` 及商品/监控目标关联。
- `system/alembic/versions/20260818_0008_collection_tasks.py`：新增 `collection_tasks` 表、外键、唯一去重键和领取/排序索引。
- `system/src/app/schemas/collection_tasks.py`：冻结任务创建、claim、complete、fail 和范围/错误码校验。
- `system/src/app/services/collection_tasks.py`：创建、去重、租约、过期回收、完成、失败、取消、重试和安全序列化。
- `system/src/app/api/local_connector.py`：claim、complete、fail 接口。
- `system/src/app/api/collection_tasks.py`：任务列表、详情、取消、重试接口。
- `system/src/app/api/products.py`：商品详情“立即检查”创建任务接口。
- `system/frontend/src/pages/TasksPage.tsx`：真实任务列表和状态操作。
- `system/frontend/src/pages/ProductDetailPage.tsx`：只创建任务的“立即检查”入口。

## KNOWN：备份、迁移与数据保护

- 迁移前备份：`D:\work\012\system\data\backups\m5-m6-b1-pre-local-monitoring-task-queue-20260818-114656`。
- 迁移前 revision：`20260817_0007`；迁移后 revision：`20260818_0008`。
- 迁移前后商品/快照/图片计数均为 `5/22/163`；新增任务表初始为空，验证后只产生本轮手动 UI/API 验证任务。
- 本轮未修改 `extension/`、Manifest 权限、淘宝商品数据合同、图片上传合同、`D:\work\012-system` 或 remote。

## KNOWN：自动化验证

- `scripts/test-all.ps1`：通过。
- 插件 Node 测试：`308/308 PASS`。
- 后端 pytest：`81 passed`，含任务队列、原子 claim、过期租约、去重、失败分类、API 路由和迁移检查。
- 前端 Vitest：`41/41 PASS`。
- frontend lint、build、`npm audit --omit=dev`：通过，生产依赖 `0 vulnerabilities`。
- backend compileall、Alembic upgrade、Manifest 权限边界、项目第二大脑图谱、`git diff --check`：通过。

## KNOWN：真实本机 API/UI 验证

使用临时本机端口 `18112`（API）和 `18113`（前端）启动当前代码，验证完成后已停止进程并释放端口。Chrome headless CDP 验证了登录、商品详情“立即检查”只创建任务、真实任务列表展示、普通 UI 不显示租约 token、1440 视口无横向溢出且 Console 错误为空。

任务生命周期通过本机 API 验证为：

```text
PENDING → LEASED → SUCCEEDED
```

重复 complete 返回 `idempotent=true`，普通任务详情的 `lease_token` 为 null。证据文件：

- `system/docs/previews/m6-b1-task-list.png`
- `system/docs/previews/m6-b1-product-create-task.png`
- `system/docs/previews/m6-b1-task-lifecycle-verification.json`
- `system/docs/previews/m6-b1-browser-ui-verification.json`

## 状态

```text
M6_B1_LOCAL_TASK_QUEUE = PASS
M6_B1_MANUAL_TASK_CREATION = PASS
M6_B1_TASK_DEDUPLICATION = PASS
M6_B1_ATOMIC_TASK_CLAIM = PASS
M6_B1_LEASE_EXPIRY = PASS
M6_B1_COMPLETE_IDEMPOTENCY = PASS
M6_B1_FAILURE_CLASSIFICATION = PASS
M6_B1_REAL_TASK_UI = PASS
M6_B1_REAL_LOCAL_API_RETEST = PASS
PLUGIN_TASK_CLAIM_EXECUTION = NOT_IMPLEMENTED
AUTO_TAB_OPEN = NOT_IMPLEMENTED
DAILY_SCHEDULER = NOT_IMPLEMENTED
MISSED_TASK_CATCHUP = NOT_IMPLEMENTED
STORE_MONITORING_EXECUTION = NOT_IMPLEMENTED
NEXT = M6_B2_PLUGIN_MANUAL_TASK_EXECUTION
```

## UNKNOWN / 未授权范围

- UNKNOWN：插件在真实淘宝可见页面领取任务、打开完整来源 URL、读取商品和图片并回传结果，留待 M6-B.2；本轮没有把自动化测试当成插件闭环证据。
- NOT_AUTHORIZED_THIS_ROUND：定时或批量采集、自动补偿、告警、店铺级监控、天猫/JD 执行、云同步、Tauri 和后台服务。
