---
type: project-brain-report
project: "012"
status: "m4-a5r4-1-compound-original-price-atom-pass"
---

# M4-A.5R4.1 Compound Original Price Atom Verification

## Scope

- Task: `M4-A.5R4.1：修复原价复合文本的价格原子拆分、标签配对与价格结构误判`.
- Baseline branch from the original task: `codex/m4-a5r4-generic-price-role-model`.
- Baseline HEAD: `3107ca5bc3a736655a14bfc7139a20911c66375b`.
- Repair branch: `codex/m4-a5r4-1-original-price-compound-atom`.
- Boundary: no push, PR, merge, rebase, reset, stash, selector freeze, M4-B, `012-system`, `014`, real browser control, real website access, activity-specific parser, product-id exception, real-price fixture, or trusted product-data export.

## Read-only real evidence

- Real report checked read-only outside the repository: `product-data-calibration-20260813055238.json`.
- Location checked: current browser download diagnostics path for 2026-08-13.
- Size: `143614`.
- SHA-256: `294FE878D202C9EB261C8EBF14FF0D756477381F68A268AAD19F7AD4B818F80F`.
- Product: `1069676659644`.
- The source JSON was not modified, copied into Git, or committed.
- `REAL_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`: the report is privacy-safe evidence and does not contain executable live-DOM references needed to exactly recompute the live candidate graph.

## R4 failure recorded

- `M4_A5R4_REAL_CHROME_RETEST = FAIL`.
- `CURRENT_PRICE_ROLE = PASS`.
- `ORIGINAL_PRICE_PAIRING = FAIL`.
- `PRICE_STRUCTURE_CLASSIFICATION = FAIL`.
- `REVIEWS_EMPTY_STATE = PASS`.
- `PRIVACY = PASS`.
- Safe failing facts: product root/title/current price were supported; original price had `PRICE_LABEL_WITHOUT_ATOM`; original-price logical candidates were `0`; the structure was incorrectly classified as `SINGLE_CURRENT_PRICE`.
- Non-regressed safe facts: traversal was not truncated, params remained supported with 16 item/name/value pairs, reviews empty state remained `PRESENT_EMPTY`, privacy validation remained ok, and selector frozen flags remained false.

## Implementation

- Added a bounded compound original-price text path behind the existing generic price-role model.
- Original-price label detection now requires actual label semantics in the text. Pure original-price scalar nodes, line-through nodes, and original-price class evidence remain scalar candidates; they do not become labels merely because of class or decoration.
- The repair finds the compact container for a confirmed original-price label, verifies product-root and price-group membership, excludes the label text, and accepts only one reliable residual price expression.
- Direct sibling value nodes, direct text after the label, mixed inline label/value text, and compact nested fragments can form one anonymous logical original-price atom.
- Logical atoms do not export the price value, full text, DOM path, XPath, or full dynamic class. They remain diagnostics and do not open trusted product-data export.
- Multi-amount, coupon/discount/freight/service/sales/rating/stock/date, price-range, multi-SKU, recommendation, cross-container, and cross-price-group cases fail closed.
- `PRICE_LABEL_WITHOUT_ATOM` no longer allows `priceStructureType = SINGLE_CURRENT_PRICE`; unresolved second-price evidence downgrades the structure to unknown or ambiguous.
- `CURRENT_AND_ORIGINAL_PRICE` requires current and original roles both supported, distinct evidence ids, and successful current/original separation in the same price group.

## Non-dependencies

- No activity-name branch was added.
- No product-id exception was added.
- No role inference from numeric value size was added.
- No role inference from DOM order was added.
- No dependency on `subPrice--`, `title--`, or festival/promotion-specific class families was added.
- Observed class families remain auxiliary structure evidence only.

## Validation

- Focused product-data calibration suite: `46/46 PASS`.
- Full Node automation: `233/233 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts remain only `*://*.taobao.com/*`, `*://*.tmall.com/*`, and `https://item.jd.com/*`.
- Privacy/security scan: PASS after classifying expected guard regexes and redaction tests as allowed. No Cookie/Token/Storage read path, remote script/CDN, telemetry/upload, raw report tracking, activity-name special case, product-id special case, DOM/HTML/XPath export, or Manifest permission expansion was introduced.
- Regression coverage remained PASS for prior Taobao samples, reviews empty state, params pairing, Side Panel safe diagnostics, image module, service worker product calibration bridge, JD tests, and stale tab/product isolation.

## Status

- `M4_A5R4_1_COMPOUND_PRICE_ATOM = PASS`.
- `M4_A5R4_1_ORIGINAL_PRICE_PAIRING = PASS`.
- `M4_A5R4_1_PRICE_STRUCTURE_INVARIANT = PASS`.
- `M4_A5R4_1_ACTIVITY_INDEPENDENCE = PASS`.
- `M4_A5R4_1_UNKNOWN_STRUCTURE_FAIL_CLOSED = PASS`.
- `M4_A5R4_1_DIAGNOSTIC_UI = PASS`.
- `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`.
- `SECOND_TAOBAO_SAMPLE_REGRESSION = PASS`.
- `THIRD_TAOBAO_ANON_FIXTURE_REGRESSION = PASS`.
- `REAL_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`.
- `M4_A5R4_1_REAL_CHROME_RETEST = NOT_RUN`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_1069676659644_R4_1_RETEST`.

## Next user check

1. Open `chrome://extensions`.
2. Reload the 012 extension.
3. Refresh Taobao product `1069676659644`.
4. Wait for automatic scan completion.
5. Open Side Panel -> `商品数据`.
6. Capture the complete `淘宝候选定位诊断` screenshot.
7. Confirm `商品价格`, `商品原价`, `价格结构`, `评论空状态`, and `隐私检查`.
8. Click the existing `导出校准证据` button.
9. Send back the screenshot and new JSON.
