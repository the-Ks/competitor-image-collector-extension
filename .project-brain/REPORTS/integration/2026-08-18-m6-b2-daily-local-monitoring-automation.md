---
type: project-brain-integration-report
project: "012"
stage: "M6-B.2"
status: "user-accepted-provisional"
---

# M6-B.2 首发版多商品每日自动监控

## 结论

本轮在统一仓库 `D:\work\012` 的 M6-B.2 手动任务闭环上，补齐了首发版所需的多商品每日自动执行路径。系统仍不自动导入浏览器当前页面；商品来源继续只有既有的两条路径：客户在系统手动添加完整淘宝链接，或客户在淘宝商品页明确点击插件的“保存到本机系统”。

自动化按客户本机的本地自然日运行。Chrome `alarms` 每 15 分钟只做本地唤醒，系统端根据本地日边界为每个 `ACTIVE` 淘宝商品幂等创建当天的一条任务；因此唤醒频率不是商品采集频率。插件自动逐个领取任务，单个商品失败不会阻塞其他商品。

自动任务打开任务中保存的完整淘宝来源链接，使用同一 Chrome 用户配置中的现有淘宝登录态。实现没有读取、保存或传输 Cookie、Token、Storage、Profile，也没有自动登录、验证码绕过或后台云端模拟浏览器。

## 确定的实现

- 新增本机系统 `POST /api/v1/local-connector/tasks/schedule-daily`。
- 调度按系统本地自然日转换为 UTC 边界，查询 `ACTIVE` 淘宝监控商品，并复用现有任务 dedupe、lease、claim、complete/fail 合同。
- 同一商品同一自然日已有任务时返回 existing，不创建重复任务；手动任务也参与当天去重。
- 插件只增加固定名称的 Chrome 本地 alarm、启动/安装唤醒和自动任务循环；每次只 claim 一个任务，完成后再领取下一条，最多 50 条/次。
- 自动路径检查既有精确淘宝页面权限但不弹权限请求；缺权限时按稳定失败路径释放租约，等待后续人工处理。
- 现有手动“执行监控任务”入口保留，自动路径与手动路径共用打开完整 URL、商品数据读取、MAIN+DETAIL 图片上传、部分失败和任务完成语义。
- 未新增数据库字段、表或 Alembic migration，因此本轮无需再次备份 `system/data`；M6-B.2 既有迁移前备份继续保留。

## 验证状态

```text
M6_B2_MULTI_PRODUCT_SCOPE = PASS
M6_B2_DUAL_PRODUCT_INGESTION_PATHS = PASS_EXISTING_PATHS_PRESERVED
M6_B2_LOCAL_CALENDAR_DAY_SCHEDULER = PASS
M6_B2_DAILY_IDEMPOTENCY = PASS
M6_B2_AUTOMATIC_PLUGIN_DISPATCH = PASS
M6_B2_LOGIN_STATE_REUSE_BOUNDARY = PASS
M6_B2_PRODUCT_IMAGE_HISTORY_CHAIN = PASS_AUTOMATED_REGRESSION
M6_B2_FAILURE_ISOLATION = PASS_AUTOMATED_REGRESSION
M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = NOT_RUN
M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = PASS_PROVISIONAL_USER_ACCEPTED
M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN
M6_B3 = NEXT
NEXT = M6-B.3_FAILURE_RECOVERY_STABILITY
```

已通过的自动化检查包括：插件完整 Node 测试、每日调度/自然日幂等/自动领取与失败释放聚焦测试、后端任务调度/API 聚焦测试、JavaScript/Python 语法检查、Manifest 权限边界、前端与后端回归以及第二大脑图谱检查。最终数量以本轮终端报告为准。

## 边界与下一步

用户明确同意把当前多商品每日监控验证作为阶段性通过处理，因此该项不再阻塞 M6-B.3。此结论是用户接受的阶段状态，不等同于已经独立观察了完整跨本地自然日的自动执行；后者继续记录为 `M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN`。

下一步进入 M6-B.3，只收口首发稳定性：登录失效、验证/风控页、简化或未就绪页面、本机系统不可用、超时和 bridge 失效的明确状态；`RETRYABLE_FAILED` / `BLOCKED` 分类与手动重试；lease、锁、失败 Promise 和任务标签页清理；以及多商品失败隔离。真实失败不得 complete，无变化继续按成功完成。

店铺监控、AI 图生图、通知、云端备份、天猫/JD 和其他平台扩展不属于本轮。
