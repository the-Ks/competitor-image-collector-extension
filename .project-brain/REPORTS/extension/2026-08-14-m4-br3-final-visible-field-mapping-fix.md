---
type: project-brain-report
project: "012"
status: "m4-br3-final-visible-field-mapping-fix-implemented"
---

# M4-BR3 Final Taobao Visible Field Mapping Fix

## Scope

- Task: `M4-BR3: finalize Taobao visible field mappings`.
- Starting branch: `codex/m4-br2-structural-params-sales-promotion`.
- Starting HEAD: `b14a91bb236cef4f4542ea06764a2e100f9996fd`.
- Implementation branch: `codex/m4-br3-final-visible-field-mapping-fix`.
- Boundary kept: no selector contract change, no schema change, no current/original price export change, no review export change, no Side Panel or download-flow change, no Manifest permission change, no Tmall/JD/image-classification change, no backend/upload/network request, no real website access, no real Chrome control, no push.

## Real Export Finding

The user reported that the BR2 real local Taobao JSON retest still had three narrow mapping defects:

1. Parameters were reversed in the exported `name` and `value`.
2. `sales_display` was `null` even though the current product page displayed sales.
3. `promotion_texts` could include a pure price-role label that belongs to price display, not a promotion statement.

The user also confirmed price display, original price display, comments, canonical product link, and privacy boundary were correct and must not regress.

The named real export file `taobao-product-1056590237955-20260814030952.json` was not found in the allowed non-recursive search locations under Project 012 diagnostics and the current user's Downloads root. Codex did not broaden the search, copy any real product JSON into the repository, or commit raw product data.

## Implementation

- Parameter export now uses fixed structural family direction inside each `PARAM_ITEM`.
- Ordinary parameter rows map `generalParamsInfoItemTitle--` to `name` and `generalParamsInfoItemSubTitle--` to `value`.
- Emphasis parameter cards map `emphasisParamsInfoItemSubTitle--` to `name` and `emphasisParamsInfoItemTitle--` to `value`.
- Unpaired parameter items are skipped rather than guessed, globally swapped, or paired across items.
- Sales export now extracts a bounded sales phrase anchored by visible sales wording from the current product root, even when the candidate node is a larger container.
- Sales extraction does not export title, price, promotion, shipping, review count, add-to-cart interest, or button text.
- Promotion export keeps true activity and store-promotion statements while excluding pure price-role labels that are already represented by current/original price display fields.
- BR1/BR2 price and review behavior remains protected by regression tests.

## Validation

- Baseline focused M4-A.5/M4-B product-data test before BR3 edits: `66/66 PASS`.
- Focused M4-A.5/M4-B product-data test after fix: `69/69 PASS`.
- Full Node automation after fix: `256/256 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest JSON parse and permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Sensitive field, upload, and new-network-request diff scan: PASS.
- Changed-document frontmatter, UTF-8, and Wikilink checks: PASS.
- `git diff --check`: PASS.
- Selector contract changed: `false`.
- Backend upload: `NOT_IMPLEMENTED`.
- Network upload / telemetry: `NOT_IMPLEMENTED`.

## Status

- `M4_BR3_EMPHASIS_PARAMETER_MAPPING = PASS`.
- `M4_BR3_GENERAL_PARAMETER_MAPPING = PASS`.
- `M4_BR3_MINIMAL_SALES_EXTRACTION = PASS`.
- `M4_BR3_PRICE_LABEL_PROMOTION_EXCLUSION = PASS`.
- `M4_BR3_PRICE_REGRESSION = PASS`.
- `M4_BR3_REVIEW_REGRESSION = PASS`.
- `SELECTOR_CONTRACT_CHANGED = false`.
- `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_SINGLE_PRODUCT_JSON_REEXPORT`.

## Next

The next validation is limited to one Taobao product JSON re-export: reload the 012 extension, refresh any one Taobao product page, wait for automatic scan, click `导出商品数据`, and provide the new `taobao-product-*.json`. No screenshot or multi-product sample is required.
