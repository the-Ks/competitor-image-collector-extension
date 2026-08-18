---
type: project-brain-integration-report
project: "012"
stage: "M6-A.R2R"
status: "automated-pass-real-default-scope-ui-pending"
---

# M6-A.R2R 图片默认范围调整与真实复验收口

## 结论

```text
M6_AR2_REAL_CHROME_RETEST = PASS
M6_AR2R_DEFAULT_IMAGE_SCOPE = MAIN_AND_DETAIL
M6_AR2R_SKU_DEFAULT_SELECTED = false
M6_AR2R_OTHER_DEFAULT_SELECTED = false
M6_AR2R_DUPLICATE_IMAGE_HANDLING = PASS
M6_AR2R_PARTIAL_FAILURE_REGRESSION = PASS
M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN
NEXT = WAITING_FOR_SINGLE_DEFAULT_SCOPE_UI_RETEST
```

## KNOWN

- 用户真实 Chrome 已确认完整淘宝来源链接、简化页面 fail-closed、多商品保存、部分图片失败隔离和时间/时区显示通过。
- 用户反馈的 85 张“主图 + 详情图”选择结果为 84 张成功、1 张失败；商品和成功图片未回滚，现有失败图片重试入口可用。
- 默认图片导入通过独立 `MAIN_DETAIL` 模式严格选择可靠 `MAIN` 与 `DETAIL`，不包含 `SKU` 或 `OTHER`。
- `ALL_PRODUCT`、`MAIN_ONLY`、`MAIN_SKU`、`MANUAL`、`NONE` 仍是可显式选择的既有能力；新扫描初始化和清空结果恢复 `MAIN_DETAIL`，扫描中的迟到结果不会重置用户主动选择。
- 现有 service worker 上传汇总将服务端 `created=false` 归类为 `existing`，计入 `successCount` 而不是 `failedCount`；单张失败进入既有失败队列。
- 本轮未修改图片发现/分类、去重、上传并发、失败重试、multipart 合同、Manifest、后端或数据库；不需要数据库备份或 migration。
- 聚焦商品数据/图片上传测试为 `112/112 PASS`。

## INFERRED

- 将默认范围表达为独立枚举值，比把 `ALL_PRODUCT` 改名或在上传后过滤更能保持用户显式选择语义和既有上传合同稳定。
- 默认范围的真实 UI 复验只需确认扩展重新加载后完整淘宝商品页的下拉框显示“主图 + 详情图”，不需要重新上传大批量图片。

## UNKNOWN

- `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN`；用户尚未重新加载扩展并确认默认下拉框显示。
- 下一阶段 `M6-UI-R1_DESKTOP_FLAT_WORKSPACE` 尚未开始。

## 边界

- 未访问或修改旧 `D:\work\012-system`，未修改 remote，未 push、PR 或 merge。
- 不进入 M6-B、自动采集、云同步、Tauri 或其他平台扩展。
