---
type: project-brain-integration-report
project: "012"
stage: "M6-B.3"
status: "automated-verified-real-failure-retest-pending"
---

# M6-B.3 首发失败恢复与任务稳定性

## 结论

KNOWN：本轮修复了淘宝商品监控任务的失败分类、登录/验证重定向识别和客户侧状态文案。真实失败不再进入 /complete，读取成功但没有业务变化仍按成功任务保存并显示无变化。

KNOWN：用户动作必需的失败现在首轮进入 BLOCKED：LOGIN_REQUIRED、RISK_CONTROL、PERMISSION_DENIED、UNSUPPORTED_PAGE、INCOMPLETE_PAGE。页面未就绪、桥接不可达、超时、stale、本机系统不可用、网络错误和商品保存失败按 RETRYABLE_FAILED 处理，达到最大尝试次数后转为 BLOCKED。

## 首个确定根因

- 插件 failManualCollectionTask 原先无条件发送 retryable=true，登录、风控、权限和不支持页面因此被错误标成临时失败。
- assertManualTaskTabStillCurrent 原先先比较商品身份；淘宝登录或验证重定向没有商品 ID 时被误报为 STALE_TARGET。
- 插件旧的宽泛正则把 NOT_READY 错误归入 INCOMPLETE_PAGE，页面尚未完成渲染时给出错误处理建议。
- 本机系统后端原先信任客户端的 retryable 布尔值；现在由服务端 error_code 闭集决定状态，客户端布尔值不再改变策略。
- 任务页和商品详情原先把 RETRYABLE_FAILED、BLOCKED 都显示为“执行失败，可重试”；现在区分“暂时失败”和需要用户处理的具体原因。

## 修复范围

- 插件保留任务标签页的 finally 清理、失败 Promise/in-flight 释放、商品/标签页隔离和既有多商品顺序执行。
- 增加淘宝登录、验证/风控重定向的稳定失败码；映射 reader、bridge、本机系统响应和 stale 错误到受控失败闭集。
- 后端增加 BRIDGE_UNREACHABLE 合同值，并由服务端统一执行失败可重试策略。
- 前端任务列表和商品详情显示具体的登录、验证、权限、完整页面和临时失败状态；不展示敏感诊断。
- 未修改 selector、商品字段、图片上传、Manifest、数据库模型、Alembic、端口、网络目标、Cookie/Token/Storage/用户资料读取。

## 验证

~~~text
M6_B3_FAILURE_CLASSIFICATION = PASS
M6_B3_LOGIN_REDIRECT_GUARD = PASS
M6_B3_RISK_REDIRECT_GUARD = PASS
M6_B3_RETRY_POLICY_SERVER_AUTHORITATIVE = PASS
M6_B3_FAILURE_PROMISE_RELEASE = PASS
M6_B3_TASK_TAB_CLEANUP_REGRESSION = PASS
M6_B3_MULTI_TASK_FAILURE_ISOLATION = PASS
M6_B3_NO_CHANGE_REGRESSION = PASS
M6_B3_AUTOMATED_VALIDATION = PASS
M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN
M6_B2_REAL_MULTI_PRODUCT_DAILY_CROSS_DAY_OBSERVATION = NOT_RUN
NEXT = WAITING_FOR_M6_B3_REAL_CHROME_FAILURE_RETEST
~~~

当前统一验证结果：插件 Node 测试 324/324 PASS，后端 pytest 92 passed，前端 Vitest 47/47 PASS；插件/测试 JavaScript 语法、Manifest 权限边界、第二大脑图谱、后端 compileall、Alembic、前端 lint/build 和 git diff --check 通过。真实 Chrome 失败路径尚未由用户执行，不能由自动化测试替代。

## 真实验收待办

用户下一步需要在已登录或未登录状态分别验证：淘宝登录重定向、验证/风控页、缺少页面权限、页面未就绪和正常无变化读取。确认任务状态、手动重新入队、任务标签页关闭及多个商品失败隔离。通过后再进入本地版 v0.1 的启动、插件安装、首次配置、升级和备份流程。

FROZEN：本阶段不增加店铺监控、AI 图生图、通知、云同步、天猫/JD、批量链接、无限重试或自动登录。
