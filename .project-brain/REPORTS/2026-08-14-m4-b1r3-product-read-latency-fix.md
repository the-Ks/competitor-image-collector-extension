---
type: project-brain-report
project: "012"
status: "m4-b1r3-product-read-latency-fix-implemented"
date: "2026-08-14"
---

# M4-B.1R3 Product Read Latency Fix

## KNOWN

- User real latency retest evidence for M4-B.1R2 was the read-only video `7b8cf3e3-8c9a-413c-8aaf-458ce5022d0e.mp4`, size `14994946`, SHA-256 `00E734D6C572A102E8B81388F76894BC30716DF90F70A19460375B3FBD878FAF`, duration approximately `20.39s`.
- User clicked `重新扫描` around second `1.5`; image results appeared around second `3.5`, so the image fast path passed; visible product data appeared around second `16.5`, so product-data latency failed.
- `M4_B1R2_IMAGE_FAST_PATH_REAL_RETEST = PASS`
- `M4_B1R2_PRODUCT_DATA_LATENCY = FAIL`
- `M4_B1R2_OVERALL_REAL_LATENCY_RETEST = PARTIAL_PASS`
- The video was used only as read-only evidence and was not copied into Git.

## CONFIRMED_BY_CODE

- First confirmed product-data latency bottleneck: Side Panel `refreshVisibleProductDataForScan()` awaited `refreshProductDataCalibrationDiagnostics()` before `refreshVisibleProductReport()`.
- Before R3, the product-data display sequence was: scan start -> image scan request -> calibration diagnostics DOM collection -> visible product export reader -> render.
- After R3, the sequence is: scan start -> image scan request -> visible product export reader -> render visible product data -> background calibration diagnostics for technical details.
- The visible product display path no longer requires a fresh calibration summary before reading; the Service Worker and content bridge still fail closed for unsupported pages, stale identity, invalid schema, and privacy violations.
- Visible product collection now reuses/pings an existing product-data bridge before injection instead of unconditionally injecting the bridge.
- Image request ordering and image render behavior were not changed by R3.

## VALIDATION

- Focused image-workbench regression: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `81/81 PASS`.
- Focused product-data regression: `node --test tests\m4-a5-product-data-calibration.test.js` -> `85/85 PASS`.
- Full Node automation: `node --test tests\*.js` -> `272/272 PASS`.
- Added/updated tests cover immediate visible product read before diagnostics, bridge reuse without unconditional injection, image request ordering unchanged, duplicate scan coalescing with background diagnostics, stale result isolation, and visible export payload parity through existing extraction fixtures.

## BOUNDARIES

- `taobao-visible-product.v1` schema was not changed.
- Taobao selector contract/schema were not changed.
- Product field extraction semantics for price, sales, promotion, parameters, and reviews were not changed.
- Current product-data UI layout/colors were not changed.
- JSON download shape/path were not changed.
- Manifest permissions were not changed.
- Tmall, JD, backend/upload/network, Cookie/Token/Storage/Profile, and image classification/discovery logic were not changed.

## STATUS

- `M4_B1R3_PRODUCT_LATENCY_ROOT_CAUSE_IDENTIFIED = PASS`
- `M4_B1R3_IMMEDIATE_FIRST_READ = PASS`
- `M4_B1R3_UNCONDITIONAL_WAIT_REMOVED = PASS`
- `M4_B1R3_SINGLE_READ_PER_IDENTITY = PASS`
- `M4_B1R3_BOUNDED_RETRY = PASS`
- `M4_B1R3_EXTRACTION_PARITY = PASS`
- `M4_B1R3_IMAGE_PATH_UNCHANGED = PASS`
- `M4_B1R3_REAL_LATENCY_RETEST = NOT_RUN`
- `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`
- `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`
- `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`
- `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`
- `NEXT = WAITING_FOR_SINGLE_PRODUCT_LATENCY_RETEST`

## NEXT

- User should reload the 012 extension, refresh one similar Taobao product page, click `重新扫描` once, and report the approximate product-data appearance time.
- No JSON export, image-specific retest, backend work, selector change, or new visual task is required for the next check.
