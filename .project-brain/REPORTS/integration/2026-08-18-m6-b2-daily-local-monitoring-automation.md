---
type: project-brain-integration-report
project: "012"
stage: "M6-B.2"
status: "automated-verified-real-retest-pending"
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
M6_B2_REAL_MULTI_PRODUCT_DAILY_RETEST = NOT_RUN
M6_B3 = NOT_ENTERED
NEXT = WAITING_FOR_MULTI_PRODUCT_REAL_DAILY_RETEST
```

已通过的自动化检查包括：插件完整 Node 测试、每日调度/自然日幂等/自动领取与失败释放聚焦测试、后端任务调度/API 聚焦测试、JavaScript/Python 语法检查、Manifest 权限边界、前端与后端回归以及第二大脑图谱检查。最终数量以本轮终端报告为准。

## 边界与下一步

真实 Chrome 的多商品每日任务尚未由用户验收，不能把自动化测试写成真实闭环通过。下一步只做一次真实验收：启动本机系统，保持 Chrome 与扩展运行并登录淘宝，准备来自两种既有入口的多个 `ACTIVE` 商品，触发/等待当天调度，确认各商品独立完成商品数据、MAIN+DETAIL 图片、历史和近期调整；再人为制造一个无权限或页面失败商品，确认其失败不阻塞其他商品。验收完成前不进入 M6-B.3。

店铺监控、AI 图生图、通知、云端备份、天猫/JD 和其他平台扩展不属于本轮。
