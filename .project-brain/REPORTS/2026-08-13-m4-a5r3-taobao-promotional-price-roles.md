---
type: project-brain-report
project: "012"
status: "m4-a5r3-taobao-promotional-price-roles-pass"
---

# M4-A.5R3 Taobao Promotional Price Role Separation Verification

## Scope

- Task: `M4-A.5R3：修复淘宝促销价格结构，分离当前价、原价和价格包装层`.
- Starting branch: `codex/m4-a5r2-taobao-field-cluster-ui-fix`.
- Starting HEAD: `f267c11a7e7642c89359f742e41eeb6188c4846d`.
- New branch: `codex/m4-a5r3-taobao-promotional-price-roles`.
- Boundary: no push, PR, merge main, rebase, reset, stash, selector freeze, M4-B, backend integration, `012-system`, real browser control, real website access, storage permission, or raw DOM/text export.

## Read-only real evidence

- Passing sample: `product-data-calibration-20260813023731.json`.
  - Location checked read-only outside the repository: current browser download diagnostics path.
  - Size: `162906`.
  - SHA-256: `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7`.
  - Platform/product: `TAOBAO` / `939060516605`.
  - Safe facts: product root/title/price supported; title logical clustering and price logical clustering already pass; params and reviews supported; privacy validation ok; selector frozen flags false.
- Promotional failure sample: `product-data-calibration-20260813024351.json`.
  - Location checked read-only outside the repository: current browser download diagnostics path.
  - Size: `178434`.
  - SHA-256: `656AF8372F51FFC413E5F63D74D7CBDED12304588DED782ACCB52562382637A1`.
  - Platform/product: `TAOBAO` / `1057961452815`.
  - Safe facts before repair: product root/title supported; `PRODUCT_PRICE = AMBIGUOUS`; `PRODUCT_ORIGINAL_PRICE = INSUFFICIENT_EVIDENCE`; params/reviews supported; privacy validation ok; trusted product data fail-closed; selector frozen flags false.
- Both source JSON files were not modified, copied into Git, or committed.
- Full offline recompute from the JSON is not claimed: the privacy-safe report does not include executable live DOM references needed to rebuild the exact candidate graph.

## Root causes fixed

- The failing promotional price area had the structural chain `normalPrice-- -> priceWrap-- -> highlightPrice-- -> title--`.
- `normalPrice--` and `priceWrap--` could contain multiple price semantics: current price, pre-discount/original price, and promotion label. Treating those wrappers as scalar product price candidates kept two unresolved logical price clusters.
- `highlightPrice--` was the more specific promotional current-price carrier but was not allowed into the current-price candidate family with enough structural guards.
- The original/pre-discount price path had no independent `PRODUCT_ORIGINAL_PRICE` role selection.
- Store promotion wording polluted true store-field semantics, and generic `title--` inside price groups could pollute product-title selection.
- The Side Panel safe diagnostics showed `商品价格` but did not show an independent `商品原价` status row.

## Implementation

- Added price-role separation for `PRICE_GROUP`, scalar `PRODUCT_PRICE`, scalar `PRODUCT_ORIGINAL_PRICE`, store-promotion context, freight context, and price-role conflicts.
- `highlightPrice--` can now become a current-price candidate only when it is inside a supported product root and qualified price group, carries price evidence, is more specific than a wrapper, and lacks original-price/freight/SKU/range/params/reviews/store-rating/recommendation/multi-price conflict evidence.
- Multi-price wrappers are downgraded when they contain multiple price atoms, original-price descendants, or promotion-role conflict evidence. Ordinary single-price wrappers continue to pass the existing non-promotional sample.
- `PRODUCT_ORIGINAL_PRICE` now uses original/list/market/strike/delete class-prefix families, original/pre-discount semantic hints, line-through evidence, and same-price-group relation to the selected current-price candidate.
- Current price and original price cannot resolve to the same selected evidence id.
- Ambiguous price ranges, multi-SKU prices, deposit/balance structures, member/coupon conflicts, freight prices, params/review numbers, store ratings, and recommendation prices remain fail-closed.
- Store promotion wording is kept as price-promotion context, not a true store field. `title--` inside a price group is context-limited and no longer pollutes `PRODUCT_TITLE`.
- Safe diagnostic summaries now include price-group counts, current-price candidate counts, original-price candidate counts, wrapper downgrade counts, selected evidence ids, and bounded reason codes.
- Side Panel `商品数据 -> 淘宝候选定位诊断` now renders both `商品价格` and `商品原价` rows after automatic scan without adding buttons or changing export behavior.

## Validation

- Baseline before implementation: `node --test tests\*.js` produced `222/222 PASS`.
- Focused product-data calibration tests after implementation: `38/38 PASS`.
- Full Node suite after implementation: `225/225 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Privacy/security scans: PASS after classifying expected privacy-rule strings and test redaction sentinels as allowed; no production Cookie/Token/Storage reads, no remote script/CDN, no telemetry/upload, no raw calibration JSON tracked in Git, no real second promotional product id or raw report file name in changed code/tests, and no DOM/HTML/XPath export path added.
- Image module and JD regression are covered by the full suite and remained PASS.

## Status

- `M4_A5R3_PROMOTIONAL_PRICE_MODEL = PASS`.
- `M4_A5R3_CURRENT_PRICE_ROLE = PASS`.
- `M4_A5R3_ORIGINAL_PRICE_ROLE = PASS`.
- `M4_A5R3_MULTI_PRICE_WRAPPER_GUARD = PASS`.
- `M4_A5R3_STORE_PROMOTION_ISOLATION = PASS`.
- `M4_A5R3_DIAGNOSTIC_UI = PASS`.
- `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`.
- `SECOND_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`.
- `M4_A5R3_REAL_CHROME_RETEST = NOT_RUN`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_1057961452815_PROMOTIONAL_PRICE_RETEST`.
