---
type: project-brain-next
project: "012"
status: "m6-b2-plugin-manual-task-execution"
---

# 下一步

```text
NEXT = M6_B2_PLUGIN_MANUAL_TASK_EXECUTION
```

## 当前下一步

- KNOWN: M6-A 已实现淘宝商品变化引擎，系统可加入/暂停/恢复监控，并在同一商品产生新快照时生成真实变化事件。
- KNOWN: 已用真实本机数据验证“加入监控即基线、相同快照不生成变化”。
- KNOWN: 真实商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`；用户真实 Chrome 暴露了 URL 变体、页面 readiness、时间显示和状态快照一致性问题。
- KNOWN: M6-A.R1 自动化、迁移和本地系统验证已通过；`M6_AR1_REAL_CHROME_RETEST = NOT_RUN`。
- KNOWN: M6-A.R2 自动化、迁移、数据计数保护和本地详情链接验证已通过；用户真实 Chrome 已确认完整来源 URL、简化页保护、多商品保存、部分失败隔离和时间/时区显示通过。
- KNOWN: `M6_AR2_LAST_SUCCESSFUL_PAGE_URL = EXACT_BROWSER_URL`，`M6_AR2_INCOMPLETE_PAGE_OVERWRITE = BLOCKED`，`M6_AR2_REAL_CHROME_RETEST = PASS`。
- KNOWN: M6-A.R2R 已将默认导入范围固定为 `MAIN + DETAIL`，`SKU`、`OTHER` 默认不选中；重复图片和部分失败处理保持通过。
- UNKNOWN: `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN`；仅待一次真实 UI 下拉框确认。
- KNOWN: M6-UI-R1R 已在商品详情变化和变化中心以本机安全缩略图展示 `IMAGE_ADDED`，复用已有图片预览 Modal，并对无效图片提供“图片暂不可用”回退；自动化和本机浏览器验证通过。
- KNOWN: `M6_UI_R1R_REAL_UI_RETEST = PASS`，`M6_UI_R1R_EXTERNAL_IMAGE_REQUESTS = 0`。
- KNOWN: M6-B.1 已完成本机手动采集任务队列、任务详情/取消/重试 UI、精确淘宝完整来源链接保护和插件领取合同；本轮未让插件自动领取或执行任务。
- KNOWN: `M6_B1_LOCAL_TASK_QUEUE = PASS`、`M6_B1_MANUAL_TASK_CREATION = PASS`、`M6_B1_TASK_DEDUPLICATION = PASS`、`M6_B1_ATOMIC_TASK_CLAIM = PASS`。
- KNOWN: `M6_B1_LEASE_EXPIRY = PASS`、`M6_B1_COMPLETE_IDEMPOTENCY = PASS`、`M6_B1_FAILURE_CLASSIFICATION = PASS`、`M6_B1_REAL_TASK_UI = PASS`、`M6_B1_REAL_LOCAL_API_RETEST = PASS`。
- KNOWN: 真实本机验证证据位于 `system/docs/previews/m6-b1-task-list.png`、`m6-b1-product-create-task.png` 和对应 JSON 记录；临时验证服务已停止。
- NOT_IMPLEMENTED: `PLUGIN_TASK_CLAIM_EXECUTION`、`AUTO_TAB_OPEN`、`DAILY_SCHEDULER`、`MISSED_TASK_CATCHUP`、`STORE_MONITORING_EXECUTION`。

M6-B.1 已完成本机任务队列与领取合同，但不执行插件采集。下一阶段为插件手动领取任务并在用户可见淘宝页面完成一次回传；`M6_AR2R_DEFAULT_SCOPE_REAL_RETEST` 仍是独立的 UNKNOWN 事实，不在本轮补做。

```text
NEXT = M6_B2_PLUGIN_MANUAL_TASK_EXECUTION
```

## 当前不得执行

- 不进入 Tauri、本机桌面 App、云同步、MySQL、多租户、SaaS、自动采集或其他平台扩展，除非用户另行明确授权。
- 不自动访问真实电商网站，不实现账号池、验证码绕过或平台风控绕过。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
- 不在 M6-B.2 完成前实现定时调度、自动补偿、店铺级监控、自动告警或其他平台执行。
