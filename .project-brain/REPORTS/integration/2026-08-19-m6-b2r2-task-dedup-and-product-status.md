---
type: project-brain-integration-report
project: "012"
stage: "M6-B.2R2"
status: "closed-user-confirmed"
---

# M6-B.2R2 重复任务去重与商品检查状态

## 结论

KNOWN：同一淘宝商品从系统链接入口和商品详情“立即检查”入口重复入队的根因已经确定并修复。活动任务身份不再包含计划分钟；同一商品只保留一个待执行或执行中任务。商品详情现在展示真实队列/完成状态，不再用“监控中”掩盖正在检查的状态。

## 根因与修复

- 旧 `dedupe_key` 包含 `scheduled_for` 分钟桶；两个入口或跨分钟点击会为同一商品生成不同活动 key。
- 两个创建入口现在统一按平台、任务类型和淘宝商品 ID 查询活动任务；`PENDING/LEASED` 存在时直接复用。
- 每日自然日调度遇到上一日仍未完成的活动任务时同样复用，不继续堆积同商品任务；alarm 周期和本地自然日边界未改变。
- 既有数据库活动重复项在列表中只显示一个；领取第一项时，其余待执行重复项标记为已合并并停止再次领取，历史行仍保留。
- 商品接口增加不含租约凭据的任务摘要；详情页优先显示“检查队列中”“已完成（最后日期：...）”或失败状态。
- 重复点击“立即检查”显示“该商品已在检查队列中，无需重复添加”。
- 商品详情删除“最近接收”和“当前状态形成于”；商品历史、近期调整与采集数据未删除。

## 验证

```text
M6_B2R1_REAL_BATCH_RETEST = PASS_USER_CONFIRMED
M6_B2R2_CROSS_ENTRY_TASK_DEDUP = PASS
M6_B2R2_ACTIVE_TASK_SINGLETON = PASS
M6_B2R2_LEGACY_DUPLICATE_COLLAPSE = PASS
M6_B2R2_PRODUCT_QUEUE_STATUS = PASS
M6_B2R2_COMPLETED_STATUS = PASS
M6_B2R2_BATCH_EXECUTION_REGRESSION = PASS
M6_B2R2_REAL_UI_RETEST = PASS_USER_CONFIRMED
NEXT = WAITING_FOR_MULTI_PRODUCT_REAL_DAILY_RETEST
```

统一验证脚本通过：插件 Node 测试 `318/318 PASS`，后端 pytest `90 passed`，前端 Vitest `45/45 PASS`；JS 语法、Manifest 权限、项目图谱、后端 compileall、Alembic、前端 lint/build 和 `git diff --check` 均通过。

真实界面复验由用户确认：同一商品没有重复加入队列，商品详情状态展示正常。M6-B.2R2 据此收口。

## 范围

本轮只修改系统活动任务去重、商品任务摘要、商品详情状态文案和匿名测试。未修改插件生产代码、多个任务逐个打开/关闭与汇总流程、采集字段、图片上传合同、每日 alarm/自然日边界、数据库模型、Alembic、Manifest、remote 或登录态边界。
