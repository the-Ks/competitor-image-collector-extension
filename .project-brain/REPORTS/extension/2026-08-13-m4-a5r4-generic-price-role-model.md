---
type: project-brain-report
project: "012"
status: "m4-a5r4-generic-price-role-model-pass"
---

# M4-A.5R4 Generic Price Role Model Verification

## Scope

- Task: `M4-A.5R4：实现通用多价格原子识别与价格角色配对`.
- Starting branch: `codex/m4-a5r3-taobao-promotional-price-roles`.
- Starting HEAD: `b332073077929025e49bdc540b9aacbaffe01deb`.
- New branch: `codex/m4-a5r4-generic-price-role-model`.
- Boundary: no push, PR, merge main, rebase, reset, stash, selector freeze, M4-B, backend integration, `012-system`, `014`, real browser control, real website access, storage permission, raw DOM/text export, or activity-specific parser.

## Read-only real evidence

- Sample 1: `product-data-calibration-20260813023731.json`.
  - Location checked read-only outside the repository: current browser download diagnostics path.
  - Size: `162906`.
  - SHA-256: `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7`.
  - Platform/product: `TAOBAO` / `939060516605`.
  - Safe facts: product root/title/current price supported; original price insufficient; params supported; reviews empty rejected; privacy validation ok; selector frozen flags false.
- Sample 2: `product-data-calibration-20260813034425.json`.
  - Location checked read-only outside the repository: current browser download diagnostics path.
  - Size: `180150`.
  - SHA-256: `67BB7F1E763B34BC31DDCF77B971F545640B1B36312853682AA25C5AECCAA8F9`.
  - Platform/product: `TAOBAO` / `1057961452815`.
  - Safe facts: product root/title/current price/original price supported; current and original price evidence are distinct in the existing R3 regression; params supported; reviews empty rejected; privacy validation ok; selector frozen flags false.
- Sample 3: `product-data-calibration-20260813035627.json`.
  - Location checked read-only outside the repository: current browser download diagnostics path.
  - Size: `143491`.
  - SHA-256: `677AF2B8EAC2303B7CCF0E442538BED74F86B0EC6D07DB3552E11F4394050EA8`.
  - Platform/product: `TAOBAO` / `1069676659644`.
  - Safe pre-repair facts: product root/title/current price supported; original price insufficient because an original-price semantic label was not paired to the nearby price atom; params supported; reviews empty state supported; privacy validation ok; selector frozen flags false.
- The source JSON files were not modified, copied into Git, or committed.
- `REAL_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`: the privacy-safe reports do not include executable live DOM references needed to rebuild the exact candidate graph. The R4 regression uses minimal anonymized fixtures derived from structure, status, counts, and bounded reason codes.

## Product decision

- Activity pages can change after a festival or promotion ends, and future promotions cannot be assumed to reuse the same DOM structure.
- R4 therefore does not implement a festival-specific parser, activity-name branch, product-id exception, numeric-size role inference, DOM-order role inference, or one-off selector freeze.
- Observed class prefixes are allowed only as low-weight auxiliary structure evidence, never as the sole role decision.

## Implementation

- Added a bounded generic price-role model: `PRICE_GROUP`, `PRICE_ATOM`, current price, original price, promotion context, other/unknown price, and a safe `priceStructureType`.
- Separated price wrappers from minimal price atoms. A wrapper containing multiple price atoms, original-price markers, or promotion/current-price descendants is downgraded to group context; it does not become the scalar product price.
- Current-price selection now requires a visible current-product scalar price atom, product-root membership, price context, no forbidden params/reviews/freight/store-rating/recommendation/SKU/range context, and a unique logical candidate.
- Original-price selection keeps the existing scalar original-price path and adds a generic label/value pairing path. An original/pre-discount label must share a compact container and price group with exactly one non-current price atom and the selected current price.
- Pairing fails closed for label without atom, multiple atoms near the label, cross-container pairing, role conflict, missing current price, or unknown future multi-price variants.
- The selected current-price and original-price evidence ids must be distinct.
- Activity names and product ids are not read for role classification. Promotion wording is only promotion context, not a role selector.
- Existing page-generation, tab/product identity, and stale-result isolation keep old price summaries from surviving page refreshes, product changes, or late scan results.
- Side Panel `商品数据 -> 淘宝候选定位诊断` now renders a safe `价格结构` row with bounded Chinese labels only. No new button, export flow, real price display, real activity text, full class suffix, DOM, XPath, fingerprint, or raw evidence cache was added.

## Validation

- Baseline before R4 branch: `node --test tests\*.js` produced `225/225 PASS`.
- Focused product-data calibration tests after R4: `42/42 PASS`.
- Full Node suite after R4: `229/229 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts remain only `*://*.taobao.com/*`, `*://*.tmall.com/*`, and `https://item.jd.com/*`.
- Privacy/security scans: PASS after classifying expected privacy-rule strings and test redaction sentinels as allowed; no production Cookie/Token/Storage reads, no remote script/CDN, no telemetry/upload, no raw calibration JSON tracked in Git, no activity-name/product-id production special case, and no DOM/HTML/XPath export path added.
- Image module and JD regression are covered by the full suite and remained PASS.

## Status

- `M4_A5R4_GENERIC_PRICE_ATOM_MODEL = PASS`.
- `M4_A5R4_CURRENT_PRICE_ROLE = PASS`.
- `M4_A5R4_ORIGINAL_PRICE_PAIRING = PASS`.
- `M4_A5R4_ACTIVITY_NAME_INDEPENDENCE = PASS`.
- `M4_A5R4_UNKNOWN_VARIANT_FAIL_CLOSED = PASS`.
- `M4_A5R4_DIAGNOSTIC_UI = PASS`.
- `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`.
- `SECOND_TAOBAO_SAMPLE_REGRESSION = PASS`.
- `THIRD_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`.
- `THIRD_TAOBAO_SAMPLE_ANON_FIXTURE_ORIGINAL_PRICE_PAIRING = PASS`.
- `THIRD_TAOBAO_SAMPLE_EMPTY_REVIEWS = PASS`.
- `M4_A5R4_REAL_CHROME_RETEST = NOT_RUN`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_1069676659644_GENERIC_PRICE_RETEST`.

## Next user check

1. Open `chrome://extensions`.
2. Reload the 012 extension.
3. Open or refresh Taobao product `1069676659644`.
4. Wait for automatic scan completion.
5. Open Side Panel -> `商品数据`.
6. Before exporting, capture the full `淘宝候选定位诊断` screenshot.
7. Confirm `商品价格`, `商品原价`, and `价格结构`.
8. Click the existing `导出校准证据` button.
9. Send back the screenshot and new JSON.
