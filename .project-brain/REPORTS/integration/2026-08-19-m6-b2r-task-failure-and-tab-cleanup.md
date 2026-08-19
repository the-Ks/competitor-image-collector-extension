---
type: project-brain-integration-report
project: "012"
stage: "M6-B.2R"
status: "automated-verified-task-tab-cleanup-real-retest-passed"
---

# M6-B.2R 任务失败状态与标签页清理

## 结论

KNOWN：用户真实测试反馈过一次“数据抓取失败，但监控任务显示执行完成，系统最新监控显示没变化”，并指出多个商品执行时打开的任务页会累积。本轮只修正插件任务执行器的状态语义和标签页生命周期，没有改商品采集字段、系统 API 或图片上传合同。

根因已通过代码审计和匿名异步回归确认：

1. `created=false` 是本机系统确认商品可见数据已接收、业务状态没有变化；执行器此前仍返回通用“监控任务已完成”，无法让用户区分“成功但无变化”和“抓取失败”。
2. `executeClaimedCollectionTask` 的 `finally` 只把 `openedTab` 置空，没有调用 `tabs.remove`；每个自动或手动任务都可能留下一个任务页。
3. 单任务异常原本已经通过 `/fail` 回传，但自动批处理汇总在包含失败任务时仍保持 `ok=true`，状态摘要不够准确。

## 修改

- 商品保存成功且 `created=false` 时返回 `status=NO_CHANGE`、`dataStatus=NO_CHANGE` 和“本次读取成功，商品数据没有变化”；仍向系统发送 `/complete`，因为这不是失败。
- 商品读取/保存异常继续只调用 `/fail`，不会调用 `/complete`；自动批处理包含失败任务时返回 `ok=false` 与 `PARTIAL_FAILURE`。
- 在任务执行器 `finally` 中关闭本次 `tabs.create` 得到的标签页；清理失败不会覆盖已经记录的任务结果。没有任务创建的 tab，或用户已有 tab，不会被关闭。
- 图片采集、商品字段、快照/变化引擎、系统任务状态合同和默认 MAIN+DETAIL 范围均未改变。

## 验证状态

```text
M6_B2R_FAILURE_PATH_NOT_COMPLETED = PASS
M6_B2R_NO_CHANGE_STATUS = PASS
M6_B2R_AUTOMATIC_FAILURE_SUMMARY = PASS
M6_B2R_TASK_TAB_CLEANUP = PASS
M6_B2R_PRODUCT_AND_IMAGE_PATH_REGRESSION = PASS
M6_B2R_TASK_TAB_CLEANUP_REAL_RETEST = PASS_USER_CONFIRMED
M6_B2R_NO_CHANGE_FAILURE_REAL_RETEST = NOT_RUN
M6_B2R_REAL_CHROME_RETEST = PARTIAL_PASS_USER_CONFIRMED
NEXT = WAITING_FOR_M6_B2R_NO_CHANGE_FAILURE_CONFIRMATION
```

用户于 2026-08-19 通过真实 Chrome 确认：监控完成后，本次任务创建的淘宝页面会自动关闭。本次反馈只覆盖页面生命周期，因此无变化提示和失败任务状态的真实确认仍保持 `NOT_RUN`，不扩展为整项稳定性闭环完全通过。

匿名聚焦测试 `tests/m6-b2-manual-link-task-execution.test.js` 与 `tests/m6-b2-daily-local-monitoring-automation.test.js` 共 `8/8 PASS`；插件全量 Node 测试为 `316/316 PASS`；系统 pytest `87 passed`；前端 Vitest `42/42 PASS`；lint、build、compileall、Alembic、Manifest 和第二大脑图谱均通过。统一脚本首次运行暴露一条与本轮无关的写死日期测试，在当前本机日期 `2026-08-19` 与生产行为同日冲突；已将该测试改为相对本机自然日的下一天后复跑通过。

## 真实复验步骤

1. 重新加载扩展并启动本机系统。
2. 准备一个已监控的淘宝商品，执行一次任务并确认任务页在保存/失败后自动关闭。
3. 对同一商品再次执行，若系统返回无变化，确认插件提示“本次读取成功，商品数据没有变化”，任务状态仍为已完成而不是失败。
4. 再用一个可控失败场景确认任务显示可重试失败，不能显示已完成；同时确认用户原有淘宝标签页没有被关闭。
5. 之后再做多个 ACTIVE 商品的每日自动任务真实验收。

## 边界

本轮未修改 `D:\work\012-system`、`system/` 生产后端、数据库、Alembic、Manifest、remote、任务 API、商品数据合同或图片上传逻辑；仅修正 `system/tests/test_collection_tasks.py` 的日期漂移测试。未进入 M6-B.3、店铺监控、AI 图生图或其他平台阶段。
