---
type: project-brain-report
project: "012"
status: "m4-a5r-taobao-candidate-resolution-repair-pass"
---

# M4-A.5R Taobao Candidate Resolution Repair Verification

## Scope

- Task: `M4-A.5R：修复淘宝候选解析，并在插件内显示只读诊断效果`.
- Starting branch accepted in this run: `codex/m4-a5-taobao-candidate-resolution-repair`.
- Starting HEAD: `5910027152b7d564361ce80ca3cd8e7fdd9440a3`.
- Boundary: no real Chrome or real website access by Codex; no selector freeze; no M4-B; no push or PR.

## Read-only real evidence

- `product-data-calibration-20260812091812.json`: size `176548`, SHA-256 `B2DA6F2DF594D78C7452F14C1DAE8B220BEEBD16C691AA9BAEC9B29AF42D0F6D`, product `1055488863462`, platform `TAOBAO`, schema `product-data-calibration-evidence.v3`.
- `product-data-calibration-20260812092813.json`: size `160884`, SHA-256 `5787323592CFA5837D0F9CF9A6065422192BF3D79E2DA5386EF4EFEC03789AC6`, product `939060516605`, platform `TAOBAO`, schema `product-data-calibration-evidence.v3`.
- Current validator result: the first old report is now rejected for `privacy_excluded_exported` and `privacy_excluded_fingerprint`; the second report remains privacy-valid.
- The source JSON files were not modified, copied into the repository, or committed.

## Root causes fixed

- `PRODUCT_ROOT`: nested `rightWrap--*` / `block1--*` style roots could tie mechanically; resolution now only uses a bounded nested structural tie-break when candidate containers are ancestor/descendant-related and one has closer title/price structural evidence. Unrelated close-score roots remain `AMBIGUOUS`.
- `PRODUCT_TITLE`: title class families `ItemTitle--`, `MainTitle--`, and `mainTitle--` can now qualify inside a supported product root without relying on full dynamic class suffixes. Inherited store text no longer acts as an unconditional title negative signal.
- `PRODUCT_PRICE`: stable price families `normalPrice--`, `priceWrap--`, and `priceText--` are recognized as price evidence. Store evidence is evaluated as own-node evidence instead of allowing ancestor store markers to overwrite price nodes as `STORE_FIELD`.
- `PARAMS_ROOT`: nested params roots use the same conservative structural proximity tie-break around repeated param-item children.
- `PARAM_ITEM` / `PARAM_NAME` / `PARAM_VALUE`: child roles are gated by supported parent roles; names and values must be paired under the same supported param item. Parent failure keeps child roles fail-closed instead of becoming supported.
- `REVIEWS_EMPTY_STATE`: when supported review items exist, empty state is rejected with `REVIEW_ITEMS_PRESENT`; when empty state is supported, review items/content stay unsupported.
- `PRIVACY_EXCLUDED`: review identity candidates are excluded before scoring and export; the privacy validator actively rejects any report that still contains exported privacy-excluded candidates or fingerprints.

## Side Panel diagnostic UI

- The existing `商品数据` tab now includes read-only `淘宝候选定位诊断`.
- It displays only safe status fields: candidate plan version, product id, role statuses/counts/bounded reason enums, privacy status, selector frozen status, and trusted product-data fail-closed status.
- It does not display full product title, price value, param values, review text, identity, full class, CSS path, XPath, DOM, HTML, or text fingerprints.
- It adds no new scan button and does not change automatic scan or the existing `导出校准证据` behavior.

## Validation

- Focused product-data tests: `29/29 PASS`.
- Full Node test suite: `216/216 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts unchanged.
- Raw real calibration JSON tracked scan: PASS; the real JSON files are not tracked.
- Sensitive/remote boundary scan: reviewed hits were existing privacy-blocklist constants and synthetic tests; no new production Cookie, Token, Storage, telemetry, upload, or remote script behavior was added.

## Status

- `M4_A5R_TAOBAO_CANDIDATE_RESOLUTION_REPAIR = PASS`.
- `M4_A5R_VISIBLE_DIAGNOSTIC_UI = PASS`.
- `M4_A5R_CANDIDATE_PLAN_VERSION = taobao-selector-candidate-plan.v1`.
- `M4_A5R_REAL_CHROME_VALIDATION = NOT_RUN`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_REPAIRED_939060516605_VALIDATION_EXPORT`.