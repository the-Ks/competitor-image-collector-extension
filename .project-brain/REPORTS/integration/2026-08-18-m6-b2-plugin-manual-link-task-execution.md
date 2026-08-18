---
type: project-brain-integration-report
project: "012"
stage: "M6-B.2"
status: "automated-validation-complete-real-retest-pending"
---

# M6-B.2 淘宝商品链接手动监控闭环

## 结论

KNOWN：本轮已将系统添加淘宝完整链接、复用 M6-B.1 任务队列、插件用户点击执行、保存商品与 MAIN+DETAIL 图片、complete/fail 回传接成一个本地手动闭环。自动化验证通过；真实 Chrome 尚未执行，因此不宣称真实闭环通过。

```text
M6_B2_MANUAL_LOCAL_TASK_QUEUE = PASS
M6_B2_FULL_URL_PRESERVATION = PASS
M6_B2_NEW_PRODUCT_UNBOUND_TASK = PASS
M6_B2_EXISTING_PRODUCT_DEDUPE = PASS
M6_B2_PLUGIN_MANUAL_EXECUTION = PASS
M6_B2_PRODUCT_FIRST_IMAGE_SECOND = PASS
M6_B2_PARTIAL_IMAGE_FAILURE = PASS
M6_B2_FAILURE_CLOSED = PASS
M6_B2_AUTOMATED_VALIDATION = PASS
M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = NOT_RUN
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_LINK_TASK_RETEST
```

## KNOWN：系统端

- “添加监控商品”每次只接受一个完整 HTTPS `item.taobao.com/item.htm` 链接，协议、host、path、数字商品 ID、空白和长度均校验。
- 用户提交的 raw URL 原样保存；商品 identity 和任务 dedupe 只使用淘宝商品 ID，不按 URL 查询参数新建商品。
- 已有商品复用现有 Product，缺少或暂停的监控目标会恢复为 ACTIVE；同商品 PENDING/LEASED 活动任务返回已有任务。
- 未知商品只创建 `product_id = null` 的任务和外部商品 ID，不伪造标题、价格、店铺、快照或图片；首次成功接收后按外部 ID绑定真实商品和监控目标。
- 新增接口：`POST /api/v1/products/monitoring-links`。
- `collection_tasks.product_id` 改为可空，新增 `target_external_product_id`；0009 迁移只扩展任务承载能力。

## KNOWN：插件端

- Side Panel 的“执行监控任务”是唯一新增执行入口，只有用户明确点击才 claim，不使用轮询、`chrome.alarms` 或自动同步。
- 执行顺序为本机 health → 原子 claim → 用任务保存的完整 raw URL 新开淘宝标签页 → 有界 readiness/bridge 检查 → 读取 `taobao-visible-product.v1` → 先保存商品 → 上传 MAIN+DETAIL → complete。
- 新标签页不覆盖、不关闭用户原有标签页；任务 tab、商品 ID 和页面 identity 变化会触发 stale fail-closed。
- lease token 仅保存在插件内存；Service Worker 单任务 in-flight 锁防止重复执行，成功、失败、超时、stale 和标签页关闭都会释放。
- 图片使用既有下载/上传、并发和重试链路；`created=false` 计为 existing/success，单张失败不回滚商品，任务带部分失败结果完成。
- 权限、登录和风控仍遵守既有合同；不读取或发送 Cookie、Token、Authorization、Storage、Profile、DOM、XPath、动态 class 或指纹。

## KNOWN：数据保护

- 迁移前备份：`D:\work\012\system\data\backups\m5-m6-b2-before-manual-link-task-migration-20260818-154555`。
- 备份包含 `164` 个文件，总大小 `36104207` 字节。
- 迁移前后业务计数保持：`products=5`、`product_snapshots=22`、`product_images=163`、`product_change_events=1`、`product_monitoring_targets=2`、`collection_tasks=2`。
- 当前 Alembic revision：`20260818_0009`。

## KNOWN：自动化验证

- 插件：`node --test tests\*.js`，`311/311 PASS`。
- 后端：`scripts\test-all.ps1`，`85 passed`；compileall、Alembic upgrade head 通过。
- 前端：Vitest `42/42 PASS`；lint、build、`npm audit --omit=dev` 通过。
- Manifest 仅保留既有权限边界；未新增宽泛 host、Cookie、Storage 或 identity 权限。
- 第二大脑图谱：`PROJECT_BRAIN_GRAPH = PASS`。
- `git diff --check = PASS`。

## UNKNOWN：真实复验

- `M6_B2_REAL_TAOBAO_LINK_TASK_RETEST = NOT_RUN`。
- 用户下一步应启动商海观澜本机系统，进入“监控商品”添加一个完整淘宝链接，重新加载插件并点击“执行监控任务”，确认原始完整链接打开、商品先保存、MAIN+DETAIL 图片上传、任务完成和系统商品详情可见；再重复同一链接确认活动任务去重。

## NOT_IMPLEMENTED：明确不在本轮

- 自动同步、定时执行、后台轮询、批量链接、店铺监控、通知推送、天猫/JD 执行、云端接口、Tauri、M6-B.3 首发稳定性收口和客户安装包。
