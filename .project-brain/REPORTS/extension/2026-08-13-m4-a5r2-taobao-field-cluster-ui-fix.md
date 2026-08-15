---
type: project-brain-report
project: "012"
status: "m4-a5r2-taobao-field-cluster-ui-fix-pass"
---

# M4-A.5R2 Taobao Field Cluster and Automatic Diagnostics Verification

## Scope

- Task: `M4-A.5R2：修复淘宝标题/价格嵌套候选归组，并让诊断 UI 自动显示`.
- Starting branch: `codex/m4-a5-taobao-candidate-resolution-repair`.
- Starting HEAD: `7a2689f2a9c945b68f7a04ae4c63acb83b36c54c`.
- New branch: `codex/m4-a5r2-taobao-field-cluster-ui-fix`.
- Boundary: no push, PR, merge main, selector freeze, M4-B, backend integration, real browser control, real website access, storage permission, or raw DOM/text export.

## Read-only real evidence

- Read-only file found: `product-data-calibration-20260813014510.json`.
- Location checked: current browser download diagnostics path outside the repository.
- Size: `162565`.
- SHA-256: `F3FF461A652DACA79B48C959E7B81B20DA52D707850F44199E5841F481A42383`.
- Platform/product: `TAOBAO` / `939060516605`.
- Safe facts checked: schema v3, candidate plan `taobao-selector-candidate-plan.v1`, product root supported, title/price ambiguous from nested physical candidates, params and reviews supported, review empty state rejected, privacy validation ok, frozen flags false.
- The source JSON was not modified, copied into Git, or committed.
- Full recompute replay from the JSON is not claimed: the privacy-safe report does not include executable DOM references needed to rebuild the exact live DOM candidate graph.

## Root causes fixed

- `PRODUCT_TITLE`: three physical DOM candidates can represent one nested title content chain (`ItemTitle--` wrapper, `MainTitle--` container, `mainTitle--` text node). Treating them as separate business titles produced same-score ambiguity.
- `PRODUCT_PRICE`: two physical DOM candidates can represent one current-price chain (`priceWrap--` wrapper and `normalPrice--` text node). Treating them as separate prices produced same-score ambiguity.
- Side Panel diagnostics: the UI previously stored the calibration report only inside the export flow, so automatic scan completion still showed `未知` / waiting text until the user clicked `导出校准证据`.

## Implementation

- Added logical field clustering before final title/price ambiguity judgment.
- Clustering requires same supported `PRODUCT_ROOT`, ancestor/descendant containment, role-specific stable prefix families, positive role evidence, safe text-shape/fingerprint consistency, and no params/reviews/store/recommendation/detail/navigation context.
- Fingerprint equality alone cannot merge two unrelated sibling candidates.
- Title canonical selection prefers the specific text-bearing descendant and penalizes broad wrappers that contain a more specific title candidate or extra non-title content.
- Price canonical selection is independent from title logic and rejects original-price, independent SKU, price-range, and multi-price candidates.
- Candidate result summaries now expose safe counts/reason codes: logical candidate count, collapsed candidate count, and bounded cluster reason such as `NESTED_SAME_FIELD_CLUSTER_COLLAPSED` or `DISTINCT_FIELD_CLUSTERS_REMAIN`.
- Automatic scan now requests a product-data calibration summary and renders it in `商品数据 -> 淘宝候选定位诊断` without requiring export first.
- Side Panel caches only a safe summary object, not full evidence arrays or raw content. Export still uses the existing `导出校准证据` button and existing download path.
- Summary updates are isolated by scan generation, tab id, platform, and product id; stale tab/product diagnostics are ignored.

## Validation

- Baseline full suite was rerun after one transient animation-file failure; focused rerun and second full run confirmed baseline `216/216 PASS`.
- Focused M4-A.5 tests after implementation: `35/35 PASS`.
- Full Node suite after implementation: `222/222 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts unchanged.
- Privacy/security scans: PASS for no production Cookie/Token/Storage reads, no remote script/CDN, no telemetry/upload, no raw JSON tracked in Git, and no new scan button.
- Image module and JD regression are covered by full suite and remained PASS.

## Status

- `M4_A5R2_FIELD_CLUSTER_RESOLUTION = PASS`.
- `M4_A5R2_TITLE_CLUSTER_COLLAPSE = PASS`.
- `M4_A5R2_PRICE_CLUSTER_COLLAPSE = PASS`.
- `M4_A5R2_AUTOMATIC_DIAGNOSTIC_UI = PASS`.
- `M4_A5R2_REAL_SAMPLE_OFFLINE_REPLAY = NOT_RUN_FULL_RECOMPUTE`.
- `M4_A5R2_REAL_CHROME_RETEST = NOT_RUN`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_REPAIRED_939060516605_VALIDATION`.
