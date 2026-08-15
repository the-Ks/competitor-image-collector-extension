---
type: project-brain-report
project: "012"
status: "m4-b1r2-scan-performance-regression-fix-implemented"
---

# M4-B.1R2 Scan Performance Regression Fix

## Scope

- Task: `M4-B.1R2 扫描性能回退修复`.
- Starting branch: `codex/m4-b1r1-product-first-scan-performance`.
- Starting HEAD: `367cd8e507426a9657ebb0fedaa2969c21c09379`.
- Known-good performance reference: `330253c29b140058d71d727f952952828b27a0cf`.
- Implementation branch: `codex/m4-b1r2-scan-performance-regression-fix`.
- Boundary kept: no UI/layout/color change, no `taobao-visible-product.v1` change, no selector contract/schema change, no product field extraction or mapping change, no image discovery/classification rule change, no JSON shape/download path change, no Manifest permission change, no Tmall/JD change, no backend, no upload, no network request, no Cookie/Token/Storage/Profile access, no push.

## Real Retest Failure Entering R2

- User-provided real video evidence: `afa92e5a-3071-4dc2-a2ba-19c65575387a.mp4`, size `14233014`, SHA-256 `226CCBD8FF90845B763BB61B05EEA7C3E713886EA9802EE1185199A3DED43ADF`, duration approximately `19.97s`.
- Observed timeline: after clicking `重新扫描`, image results appeared around video second `9`; visible product data appeared around `16-17`.
- User-visible conclusion: image scan was slower than the known-good `330253c29b140058d71d727f952952828b27a0cf` version, and the R1 `商品数据优先` scheduling did not produce visible benefit.
- Evidence handling: the video was used only as read-only evidence and was not copied, modified, or committed.
- Status recorded: `M4_B1R1_REAL_LATENCY_RETEST = FAIL`; `M4_B1R1_IMAGE_SCAN_PERFORMANCE = REGRESSION`.

## Root Cause

- Read-only comparison of `330253c29b140058d71d727f952952828b27a0cf..367cd8e507426a9657ebb0fedaa2969c21c09379` identified the first deterministic regression point in Side Panel scan scheduling.
- The known-good order was effectively `PAGE_STATUS -> SCAN_AUTHORIZED_TAB -> PRODUCT_DATA_CALIBRATION`.
- R1 changed the order to `PAGE_STATUS -> PRODUCT_DATA_CALIBRATION -> SCAN_AUTHORIZED_TAB`.
- On real Taobao pages the visible product-data calibration/export path is heavier DOM work. Starting it before the image scan queued the image fast path behind product-data bridge work.
- R1 also used one scan-level in-flight gate for the whole scan, which coalesced same-page scans but did not keep image and visible-product work independently scheduled.

## Implementation

- Restored the image fast path: after page status, image scanning is sent first and does not wait for visible product data.
- Added independent in-flight state for image scanning and visible product-data reading instead of one shared scan-level lock.
- Kept same-page duplicate automatic triggers coalesced while page-status precheck is still pending.
- Kept manual `重新扫描` as the only force-refresh path; it starts one new image read and one new visible product read.
- Rendered image results immediately when the image task returns, without waiting for product data.
- Rendered visible product data immediately when the product task returns, without waiting for image results.
- Kept image failure and product-data failure isolated so one side cannot block the other side's display.
- Preserved scan generation, tab identity, page identity, and product id guards so stale image or product results cannot overwrite the current page.

## Validation

- Focused M3-B.1 image-workbench test: `81/81 PASS`.
- Focused M4-A.5/M4-B product-data test: `84/84 PASS`.
- Full Node automation: `271/271 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Sensitive field, upload, and new-network-request diff scan: PASS.
- Changed-document frontmatter, UTF-8, and Wikilink checks: PASS.
- `git diff --check`: PASS.

## Status

- `M4_B1R1_REAL_LATENCY_RETEST = FAIL`.
- `M4_B1R1_IMAGE_SCAN_PERFORMANCE = REGRESSION`.
- `M4_B1R2_ROOT_CAUSE_IDENTIFIED = PASS`.
- `M4_B1R2_IMAGE_FAST_PATH_RESTORED = PASS`.
- `M4_B1R2_PRODUCT_IMAGE_LOCK_SEPARATION = PASS`.
- `M4_B1R2_DUPLICATE_SCAN_CONTROL = PASS`.
- `M4_B1R2_NO_UNCONDITIONAL_LONG_DELAY = PASS`.
- `M4_B1R2_STALE_RESULT_ISOLATION = PASS`.
- `M4_B1R2_REAL_LATENCY_RETEST = NOT_RUN`.
- `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`.
- `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`.
- `NEXT = WAITING_FOR_SINGLE_REAL_LATENCY_RETEST`.

## Next

The next validation is one real latency retest only: reload the 012 extension, refresh one similar Taobao product page, click `重新扫描` once, and report the approximate image-result and product-data appearance times. No JSON export is required.
