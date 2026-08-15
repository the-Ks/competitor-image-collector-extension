---
type: project-brain-report
project: "012"
status: "m4-br1-visible-export-mapping-fix-implemented"
---

# M4-BR1 Visible Taobao Export Mapping Fix

## Scope

- Task: `M4-BR1：修正淘宝商品 JSON 的可见数据映射`.
- Starting branch: `codex/m4-b-taobao-local-product-export`.
- Starting HEAD: `5cbe4bf32ac50712d1a4fa09d7b5045d02f93483`.
- Implementation branch: `codex/m4-br1-visible-export-mapping-fix`.
- Product rule: “页面展示什么，就按页面原样导出什么.”
- Boundary kept: no selector contract changes, no page recalibration, no backend integration, no upload, no telemetry, no new network request, no Manifest permission change, no Tmall/JD/image classification change, no push, no PR, no merge, no rebase, no reset, no stash, and no real website or real Chrome access by Codex.

## Real Export Finding

The first real local Taobao product JSON export was reported by the user as successful, but it exposed four mapping issues:

1. Parameter `name` and `value` were reversed.
2. The same visible review body could be exported multiple times.
3. Original price display lost the visible role/currency text while current price preserved display text.
4. Visible sales and promotion information were not exported.

The named real export file `taobao-product-1055488863462-20260814014159.json` was not found in the allowed non-recursive search locations (`D:\work\012\diagnostics`, `D:\work\012\.diagnostics`, `D:\work\_diagnostics\012`, and `C:\Users\25308\Downloads`). Codex did not broaden the search, copy any real product JSON into the repository, or commit raw product data.

## Implementation

- Parameter export now pairs within each parameter item, preserves page order, and maps page-visible label/value direction without crossing rows or depending on specific parameter text.
- Review export now groups content by review item, chooses the most specific review body node when parent/child nodes repeat text, performs stable final text de-duplication, and keeps first-seen order.
- Review identity remains excluded: no username, avatar, user id, profile text, DOM evidence, class tokens, or candidate diagnostics are exported.
- Current and original price display fields now preserve their independent visible display text. The exporter does not convert prices to numbers, does not infer a final transaction price, and keeps missing original price as `null`.
- Visible sales export now uses the current product sales node when available.
- Promotion export now collects public visible promotion text from the current product price/product area, de-duplicates in page order, and excludes recommendation-product text.
- `taobao-selector-contract.v1` was not changed. The fix is limited to the visible product JSON export mapping layer.

## Validation

- Baseline full Node automation before BR1 edits: `246/246 PASS`.
- Focused M4-A.5/M4-B product-data test after fix: `63/63 PASS`.
- Full Node automation after fix: `250/250 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest JSON parse and permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Selector contract changed: `false`.
- Backend upload: `NOT_IMPLEMENTED`.
- Network upload / telemetry: `NOT_IMPLEMENTED`.

## Status

- `M4_BR1_PARAMETER_MAPPING = PASS`.
- `M4_BR1_REVIEW_DEDUPLICATION = PASS`.
- `M4_BR1_PRICE_DISPLAY_PRESERVATION = PASS`.
- `M4_BR1_SALES_EXPORT = PASS`.
- `M4_BR1_PROMOTION_EXPORT = PASS`.
- `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- `SELECTOR_CONTRACT_CHANGED = false`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_SAME_PRODUCT_JSON_REEXPORT`.

## Next

The next validation is limited to the same product: reload the 012 extension, refresh product `1055488863462`, wait for automatic scan, click `导出商品数据`, and provide the new `taobao-product-*.json`. Do not start selector changes, page recalibration, backend integration, upload, or additional product validation until that same-product JSON is reviewed.
