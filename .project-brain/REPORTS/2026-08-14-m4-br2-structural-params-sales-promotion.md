---
type: project-brain-report
project: "012"
status: "m4-br2-structural-params-sales-promotion-implemented"
---

# M4-BR2 Structural Params, Sales, and Promotion Tightening

## Scope

- Task: `M4-BR2: fix mixed parameter structures and tighten sales/promotion text boundaries`.
- Starting branch: `codex/m4-br1-visible-export-mapping-fix`.
- Starting HEAD: `c8b8a53b786adeab585be84bc75b1eed9673416f`.
- Implementation branch: `codex/m4-br2-structural-params-sales-promotion`.
- Boundary kept: no selector contract change, no schema change, no price export change, no review export change, no calibration evidence export change, no Manifest permission change, no Tmall/JD/image classification change, no backend/upload/network request, no real website access, no real Chrome control, no push.

## Real Export Finding

The user reported that the BR1 real local Taobao JSON retest passed for current price display, original price display, review body de-duplication, canonical product URL, and privacy boundary.

Two defects remained:

1. Mixed parameter layouts could still produce reversed `name` and `value` in later rows.
2. `sales_display` and `promotion_texts` could capture oversized ancestor containers instead of minimal visible field text.

The named real export file `taobao-product-1056590237955-20260814022516.json` was not found in the allowed non-recursive search locations under Project 012 diagnostics and the current user's Downloads root. Codex did not broaden the search, copy any real product JSON into the repository, or commit raw product data.

## Implementation

- Parameter export now pairs each `PARAM_ITEM` independently instead of globally swapping all parameter name/value arrays.
- Ordinary and emphasis parameter families can appear on the same page; each row uses its own structural child relation.
- Parameter export preserves page order, does not cross parameter items, and skips an unpaired single item rather than exporting an unsafe reversed pair.
- Sales export now requires a current-product minimal sales node. If only a broad ancestor contains sales text plus title, price, promotion, purchase, shipping, or other field content, `sales_display` remains `null`.
- Promotion export now keeps complete promotion statements, collapses parent/child duplicate fragments, rejects oversized wrappers, and excludes title, price, sales, reviews, shipping, purchase/favorite/button text, and recommendation text.
- BR1 price and review behavior remains protected by regression tests.

## Validation

- Baseline full Node automation before BR2 edits: `250/250 PASS`.
- Focused M4-A.5/M4-B product-data test after fix: `66/66 PASS`.
- Full Node automation after fix: `253/253 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest JSON parse and permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Selector contract changed: `false`.
- Backend upload: `NOT_IMPLEMENTED`.
- Network upload / telemetry: `NOT_IMPLEMENTED`.

## Status

- `M4_BR2_MIXED_PARAMETER_MAPPING = PASS`.
- `M4_BR2_ITEM_LOCAL_PAIRING = PASS`.
- `M4_BR2_MINIMAL_SALES_TEXT = PASS`.
- `M4_BR2_PROMOTION_BOUNDARY = PASS`.
- `M4_BR2_PRICE_REGRESSION = PASS`.
- `M4_BR2_REVIEW_REGRESSION = PASS`.
- `SELECTOR_CONTRACT_CHANGED = false`.
- `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_SINGLE_PRODUCT_JSON_REEXPORT`.

## Next

The next validation is limited to one Taobao product JSON re-export: reload the 012 extension, refresh any one Taobao product page, wait for automatic scan, click `导出商品数据`, and provide the new `taobao-product-*.json`. Do not start selector changes, page recalibration, backend integration, upload, or multi-product validation before that JSON is reviewed.
