---
type: project-brain-report
project: "012"
status: "m4-a5-product-data-calibration-ready"
---

# M4-A.5 Product Data Calibration Framework Verification

## Baseline and branch

- Starting branch: `main`.
- Starting HEAD: `49971faafa29c7d8beca025ddd9c193836eda61c`.
- Local development branch: `codex/m4-a5-product-data-calibration`.
- `origin/main` at start: `49971faafa29c7d8beca025ddd9c193836eda61c`.
- Initial worktree state: clean.
- `REMOTE_REFRESH = FAILED_NETWORK`; `git fetch origin` could not connect to GitHub over `github.com:443`, but local `main`, `origin/main`, HEAD, and worktree state matched the required baseline, so local-only development continued.
- No push, PR, `main` merge, rebase, reset, stash, clean, remote change, or proxy/auth change was performed.

## Baseline status

- PR #2 closed the image acquisition Workbench baseline.
- M4-A image workspace remains complete: homepage navigation, 900ms route animation, dark Product Page Workbench, Taobao/Tmall/JD page recognition, MAIN accordion, DETAIL/OTHER masonry, image classification, sorting, dedupe, selection, `已选`, preview, local image download, route focus transfer, and `aria-hidden`/`inert` repair remain preserved.
- Product-data module entering M4-A.5 was still uncalibrated: product info, product params, and reviews were placeholder/fail-closed, and trusted product-data export was not ready.
- Pre-edit automation was confirmed back to the stable baseline of `187/187 PASS` before M4-A.5 implementation continued. An earlier animation interpolation failure was treated as transient after the isolated file and full test suite passed.

## Architecture audit

- CONFIRMED_BY_CODE: Side Panel product-data UI lives in `extension/sidebar.js` under the Product Data tab.
- CONFIRMED_BY_CODE: the Side Panel host in `extension/side-panel.js` sends runtime messages to the Service Worker and does not directly access product-page DOM.
- CONFIRMED_BY_CODE: `extension/service-worker.js` owns authorized tab/window/page identity checks, downloads, and injection orchestration.
- CONFIRMED_BY_CODE: the image module already has platform adapters and scan bridges, but there was no trusted product-data selector freeze for Taobao, Tmall, or JD.
- PLACEHOLDER_ONLY: existing product info, params, and reviews states showed uncalibrated empty data and could not support trusted export.
- UNKNOWN: real product-data selectors for Taobao, Tmall, and JD remain unknown until user exports real calibration reports from multiple product pages.

## Implementation

- Added `extension/product-data-contract.js`.
- Added `extension/product-data-calibration.js`.
- Updated `extension/service-worker.js` to load the product-data contract and calibration bridge, route calibration requests, enforce tab/window/page identity, and perform privacy-gated downloads.
- Updated `extension/side-panel.html` to load `product-data-contract.js` before the Side Panel runtime.
- Updated `extension/side-panel.js` to provide product-data calibration/export message providers to the Sidebar.
- Updated `extension/sidebar.js` to render section-level product-data statuses, expose `导出校准证据`, and keep trusted `导出商品数据` fail-closed until real trusted data exists.
- Updated `tests/m3-b-1-workbench-ux-classification.test.js` only where existing M4-A product-data assertions needed to match the new fail-closed contract.
- Added `tests/m4-a5-product-data-calibration.test.js`.

## Unified data contract

- Schema version: `product-data.v1`.
- Report type: `PROJECT_012_PRODUCT_DATA_EXPORT`.
- Export message type: `PROJECT_012_EXPORT_PRODUCT_DATA_REPORT`.
- Top-level fields: `schemaVersion`, `scanId`, `scannedAt`, `platform`, `adapterVersion`, `pageUrl`, `canonicalUrl`, `productId`, `pageTitle`, `generation`, `availability`, `privacy`, and `sections`.
- Product info can represent `title`, `currentPrice`, `originalPrice`, `currency`, `promotion`, `salesText`, `stockStatus`, `storeName`, `storeUrl`, and `selectedSkuText`.
- Params are stored as an ordered array of `{ group, name, value, rawText, status }`, preserving page order and duplicate names.
- Reviews are limited to current visible summary/items and do not collect nickname, user ID, avatar, or full hidden review data.
- Section statuses are independent: `NOT_CALIBRATED`, `NOT_PRESENT`, `PARTIAL`, `READY`, `AMBIGUOUS`, `BLOCKED`, with compatibility values `NOT_VISIBLE` and `NOT_AVAILABLE`.

## Calibration evidence

- Calibration report type: `PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT`.
- Calibration stage: `M4-A.5_PRODUCT_DATA_CALIBRATION`.
- Calibration injection files: `platform.js`, `product-data-contract.js`, `product-data-calibration.js`.
- Platforms are routed separately for Taobao, Tmall, and JD; no shared real selector is frozen across all three platforms.
- Evidence is intentionally structural and anonymous: host, safe canonical URL, pathname pattern, product ID if safely derivable, page title length/fingerprint, candidate counts, visible counts, stable tag/class/id/role/attribute names, and section signal counts.
- Evidence does not include Cookie, Token, Authorization, request headers, LocalStorage, SessionStorage, browser Profile, full DOM, `innerHTML`, `outerHTML`, full page text, hidden field text, review author identity, telemetry, or remote upload.

## Export boundary

- `导出校准证据` is enabled for manual calibration and uses local `downloads`.
- `导出商品数据` remains blocked until the current snapshot is trusted.
- Trusted product-data export requires a trusted product identity (`productId` or canonical URL), `availability = READY`, privacy validation pass, and at least one `READY` or `PARTIAL` calibrated section.
- All URL exports strip username, password, query, and fragment.
- Product-data export remains local JSON only; no CSV, Excel, backend sync, cloud upload, AI, or telemetry was added.

## Selector freeze status

- `M4_A5_PRODUCT_SELECTOR_FROZEN = false`.
- `M4_A5_PARAMS_SELECTOR_FROZEN = false`.
- `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- Taobao real product-data calibration: `NOT_RUN`.
- Tmall real product-data calibration: `NOT_RUN`.
- JD real product-data calibration: `NOT_RUN`.
- Real samples reviewed in this M4-A.5 product-data round: `0` for Taobao, `0` for Tmall, `0` for JD.
- Synthetic fixtures validate framework behavior only and are not treated as real selector evidence.

## Validation

- Focused M4-A.5 tests: `node --test tests\m4-a5-product-data-calibration.test.js` -> `9/9 PASS`.
- Focused Workbench regression: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `81/81 PASS`.
- Focused JD regression: `node --test tests\m3-c1-jd-dom-calibration.test.js tests\m3-c1b-jd-selector-freeze-classification.test.js` -> `29/29 PASS`.
- Full automation: `node --test tests\*.js` -> `196/196 PASS`.
- JavaScript syntax: all `extension/*.js` and `tests/*.js` passed `node --check`.
- Manifest JSON parse and permission contract: PASS.
- Final permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`.
- `host_permissions = []`.
- Existing optional hosts remain Taobao/Tmall/JD item origins only.
- Sensitive API / privacy boundary scan: PASS after reviewing expected hits in privacy-filter regexes and historical documentation text.
- Remote script / telemetry scan: PASS; no remote script, CDN runtime, telemetry upload, or remote AI was added.
- `git diff --check`: PASS.
- Changed-document frontmatter, UTF-8, and wikilink checks: PASS.

## Final status

- `M4_A5_DATA_CONTRACT = PASS`.
- `M4_A5_CALIBRATION_PIPELINE = READY`.
- `M4_A5_TAOBAO_REAL_CALIBRATION = NOT_RUN`.
- `M4_A5_TMALL_REAL_CALIBRATION = NOT_RUN`.
- `M4_A5_JD_REAL_CALIBRATION = NOT_RUN`.
- `M4_A5_PRODUCT_SELECTOR_FROZEN = false`.
- `M4_A5_PARAMS_SELECTOR_FROZEN = false`.
- `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- `M4_A5_EXPORT = BLOCKED_UNTIL_TRUSTED_DATA`.
- `M4_A5_OVERALL = WAITING_FOR_MANUAL_CALIBRATION`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_MANUAL_CALIBRATION_EXPORTS`.

## User next steps

1. Reload the unpacked extension from the current branch.
2. Open two Taobao product pages, scan manually, open the Product Data tab, and click `导出校准证据`.
3. Repeat for two Tmall product pages.
4. Repeat for two JD product pages.
5. Send the exported JSON calibration reports back for selector analysis.
6. Do not treat the current product-data export as production-ready until real reports are reviewed and selectors are frozen.
