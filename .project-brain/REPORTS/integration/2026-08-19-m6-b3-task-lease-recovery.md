---
type: project-brain-integration-report
project: "012"
stage: "M6-B.3"
status: "automated-verified-real-chrome-retest-pending"
---

# M6-B.3 任务租约恢复与执行状态收口

## 结论

KNOWN：本轮修复了监控任务长时间显示“执行中/检查队列中”、但实际没有待执行任务的问题。过期 `LEASED` 任务现在会在任务列表、任务详情和商品详情读取前回收到 `PENDING`，不再必须等待下一次 claim 才清理。

KNOWN：插件领取任务后每 5 分钟通过现有本机任务通道续租；任务成功、失败、超时、stale 或异常时在 `finally` 中停止续租。续租失败按 `TASK_LEASE_LOST` 处理，不会把失去租约的任务误报为成功。

KNOWN：客户界面区分 `PENDING` 的“检查队列中”和 `LEASED` 的“正在执行”；任务回收后不再把过期执行任务显示成仍在队列中。

## 首个确定根因

- 领取任务时设置 20 分钟租约，但原实现只有下一次 `claim` 才调用 `recover_expired_leases`。
- 任务列表、任务详情和商品详情读取路径没有回收过期租约，因此旧 `LEASED` 状态会持续出现在用户界面。
- 插件执行期间没有续租请求，商品读取或图片处理超过租约时，任务可能在执行者仍工作时失去租约。

## 修复范围

- 系统任务列表、任务详情、商品列表和商品详情读取前回收过期租约。
- 新增 `POST /api/v1/local-connector/tasks/{task_id}/renew`，只接受当前内存中的租约令牌。
- 插件执行任务时启动有界 5 分钟续租，完成或任何失败分支统一停止。
- 新增 `TASK_LEASE_LOST` 失败分类，服务端仍按错误码决定可重试策略。
- `LEASED` 与 `PENDING` 使用不同客户状态文案。

未修改淘宝字段提取、商品和图片上传顺序、图片分类、任务 claim/complete/fail 合同、Manifest 权限、网络目标、数据库模型或真实业务数据。

## 验证

```text
M6_B3_TASK_LEASE_ROOT_CAUSE_IDENTIFIED = PASS
M6_B3_EXPIRED_LEASE_RECLAIM_ON_READ = PASS
M6_B3_ACTIVE_LEASE_RENEWAL = PASS
M6_B3_TASK_STATUS_SEPARATION = PASS
M6_B3_TASK_LEASE_RECOVERY_AUTOMATED_VALIDATION = PASS
M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN
```

本轮自动化结果：插件 Node 测试 `325/325 PASS`，后端 pytest `95 passed`，前端 Vitest `48/48 PASS`；JavaScript 语法、Manifest 权限边界、第二大脑图谱、后端 compileall、Alembic、前端 lint/build 和 `git diff --check` 均通过。

真实 Chrome 尚未由用户复验，自动化结果不能替代真实浏览器中的长任务、异常退出和过期租约观察。

## 真实复验待办

1. 启动本机系统并重新加载插件。
2. 放入至少一个监控任务，点击一次“执行监控任务”。
3. 确认执行期间商品详情显示“正在执行”，而不是“检查队列中”。
4. 任务结束后确认页面关闭、任务变为“已完成”或明确失败。
5. 在任务执行过程中关闭插件服务工作线程或让任务超过一次续租窗口，重新打开任务页确认不会永久停留在 `LEASED`；回收后应回到“待执行/检查队列中”，可再次执行。

下一步：完成一次真实 Chrome 失败/租约恢复验收；通过后进入本地版 v0.1 的启动、插件安装、首次配置、升级和备份流程。
