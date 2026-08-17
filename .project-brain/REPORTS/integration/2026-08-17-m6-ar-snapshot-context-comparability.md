---
type: project-brain-report
project: "012"
stage: "M6-A.R"
status: "automated-validation-passed-real-retest-pending"
date: "2026-08-17"
---

# M6-A.R 淘宝快照上下文可比性修复

## 结论

- KNOWN: `M6_A_AUTOMATED_VALIDATION = PASS`。
- KNOWN: `M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: `M6_AR_CONTEXT_MODEL = PASS`。
- KNOWN: `M6_AR_CONTEXT_SIGNATURE = PASS`。
- KNOWN: `M6_AR_CONTEXT_SENSITIVE_COMPARISON = PASS`。
- KNOWN: `M6_AR_CONTEXT_CHANGED_FAIL_CLOSED = PASS`。
- KNOWN: `M6_AR_UNKNOWN_CONTEXT_FAIL_CLOSED = PASS`。
- KNOWN: `M6_AR_LEGACY_SNAPSHOT_HANDLING = PASS`。
- KNOWN: `M6_AR_CHANGE_EVENT_IDEMPOTENCY = PASS`。
- KNOWN: `M6_AR_PRODUCT_LEVEL_REGRESSION = PASS`。
- UNKNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = NOT_RUN`。

## 根因与合同

- KNOWN: 既有 `taobao-visible-product.v1` 没有可靠的已选规格/选项上下文；变化引擎此前直接比较价格、原价、优惠和销量文本。
- KNOWN: 该行为可能把不同 SKU、地区、账号优惠或页面选择状态造成的可见差异误判为商品涨跌或优惠变化。
- KNOWN: 新增向后兼容的 `capture_context`，版本为 `taobao-snapshot-context.v1`，状态为 `KNOWN` 或 `UNKNOWN`，KNOWN 只包含页面明确已选且可见的名称和值对。
- KNOWN: 当前冻结淘宝导出没有可靠规格选中角色，因此插件默认输出 `UNKNOWN`；不得用价格、DOM 顺序、动态 class、活动名称或商品 ID 推断。

## 比较规则

- KNOWN: 两个快照都是 KNOWN 且上下文签名相同时，继续比较当前价、原价、优惠和销量。
- KNOWN: KNOWN 签名不同只生成一次 `CONTEXT_CHANGED`，不生成确定性价格、原价、优惠或销量变化。
- KNOWN: 任一快照上下文未知且敏感展示文本变化时只生成 `VISIBLE_TEXT_CHANGED`，UI 明确显示“未判断涨跌”。
- KNOWN: 标题、参数、评论状态/可见数量和图片新增继续按商品级规则比较。
- KNOWN: 同一选项集合仅改变名称和值对顺序时签名一致；变化事件仍通过 fingerprint 幂等。

## 数据保护与迁移

- KNOWN: 新增 `product_snapshots` 上下文合同版本、状态、规范化选项 JSON 和签名字段；`snapshot_to_safe_dict` 不暴露签名或完整选项 JSON。
- KNOWN: Alembic 从 `20260817_0004` 升级到 `20260817_0005`；旧行使用 UNKNOWN、空选项和空签名，不回填猜测上下文。
- KNOWN: 迁移前备份为 `D:\work\012\system\data\backups\m5-m6-ar-pre-context-comparability-20260817-124805`，共 154 个文件，33529094 字节。
- KNOWN: 迁移后商品/快照/图片/变化事件/监控目标数量为 `4/18/153/0/1`，未减少既有业务数据。
- KNOWN: 没有新增外部上传、云同步、宽泛 host permission、Cookie/Token/Storage/Profile/DOM/XPath/动态 class读取。

## 验证

- KNOWN: 插件 Node 全量测试 `300/300 PASS`，插件 JS 语法检查通过。
- KNOWN: 后端 pytest `66 PASS`，compileall 通过，Alembic upgrade head 通过。
- KNOWN: 前端 lint 通过，Vitest `32/32 PASS`，TypeScript/Vite build 通过。
- KNOWN: Manifest JSON 和权限边界检查通过，第二大脑图谱 `113/113` 文件可达且无断链。
- KNOWN: `git diff --check` 通过。
- UNKNOWN: 尚未进行真实淘宝同一上下文、切换规格和未知上下文的 Chrome 复验。

## 下一步

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_CONTEXT_RETEST
```

真实复验建议：重新加载扩展，在同一商品同一可见上下文保存一次，再切换规格后保存一次，确认后者只产生上下文变化；如当前插件仍无法可靠识别规格，相关快照应保持 UNKNOWN 并只产生可见文本变化，不得显示涨跌。
