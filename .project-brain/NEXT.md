---
type: project-brain-next
project: "012"
status: "waiting-for-three-round-real-chrome-reconnect-retest"
---

# 下一步

## M4-C.3BR2 Taobao page readiness reconnect: waiting for three-round real Chrome reconnect retest (2026-08-15)

- Current real finding: `M4_C3BR_REAL_PAGE_DETECTION = FAIL`; a valid `item.taobao.com/item.htm` product page could occasionally show `UNKNOWN`, `等待扫描`, `尚未连接当前页面`, image count `0`, and unsupported-page copy before the actual selector chain was reached.
- Root cause area: `ROOT_CAUSE_AREA = TAB_PERMISSION_BRIDGE_READINESS_RACE`. The first confirmed failure point was page-readiness classification: unreadable tab URL, missing optional permission, and content-bridge unavailable states were previously able to collapse into unsupported-page UI.
- Fix status: `M4_C3BR2_ROOT_CAUSE_IDENTIFIED = PASS`, `M4_C3BR2_SUPPORTED_URL_CLASSIFICATION = PASS`, `M4_C3BR2_CONTENT_BRIDGE_RECONNECT = PASS`, `M4_C3BR2_BOUNDED_RETRY = PASS`, `M4_C3BR2_SCAN_LOCK_RELEASE = PASS`, `M4_C3BR2_MANUAL_FORCE_RESCAN = PASS`, `M4_C3BR2_STALE_RESULT_ISOLATION = PASS`, `M4_C3BR2_IMAGE_PATH_REGRESSION = PASS`, `M4_C3BR2_PRODUCT_PATH_REGRESSION = PASS`, `M4_C3BR2_UPLOAD_REGRESSION = PASS`, `M4_C3BR2_REAL_CHROME_RETEST = NOT_RUN`.
- Validation status: focused M4-A.5/M4-B/M4-C product-data tests `107/107 PASS`; full Node automation `300/300 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permissions were not changed; static boundary scan found no new broad permissions, Cookie/Token/Storage/Profile reads, upload target, or cloud/network path.
- Connection flow: supported Taobao/Tmall URLs are classified independently from bridge readiness; Side Panel shows connection/retry states while the bridge pings, reinjects if necessary, and retries with bounded delays. Final failure clears locks and remains actionable.
- User next action: reload the extension, open the same Taobao product page, wait for automatic recognition, refresh or switch product and confirm recognition again, then click `保存商品与图片` and confirm the local system receives product and images. Repeat for 3 rounds.
- Do not push, create PR, merge, modify remote, modify `D:\work\012-system`, change selectors/schema/classification, start auto sync/cloud sync, or claim real Chrome pass before the three-round retest is reviewed.

## M4-C.3BR image permission and message port fix: waiting for one real Chrome image upload retest (2026-08-15)

- Current real finding: `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = FAIL`; product save succeeded, 5 default main images were selected, image upload returned `0/5`, local image download still worked, no `alicdn.com` permission prompt appeared, and Chrome showed `The message port closed before a response was received`.
- Root cause: `chrome.permissions.request()` for image CDN access was previously called inside Service Worker after runtime messaging, live product read, and local product save, so the direct user gesture was lost. The image-upload progress/message path also lacked stable `runtime.lastError` handling for closed ports.
- Fix status: `M4_C3BR_PERMISSION_USER_GESTURE = PASS`, `M4_C3BR_MESSAGE_PORT_LIFECYCLE = PASS`, `M4_C3BR_RUNTIME_LAST_ERROR_HANDLING = PASS`, `M4_C3BR_EXISTING_UPLOAD_CONTRACT = PASS`, `M4_C3BR_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`.
- Validation status: focused M4-A.5/M4-B/M4-C image-upload tests `106/106 PASS`; full Node automation `293/293 PASS`.
- Permission boundary: Side Panel now requests only `https://*.alicdn.com/*` directly from the save/retry click path when selected alicdn images exist. Service Worker only checks permission with `contains()` and never opens the permission prompt.
- Upload boundary: receiver address remains `http://127.0.0.1:18012`; multipart fields remain `file`, `category`, `sort_order`, `source_url`; image binary fetch, concurrency `2`, partial failure, retry, and `created=false` behavior remain unchanged.
- User next action: reload the extension, open the same Taobao product, wait for product and image completion, click `保存商品与图片`, confirm the `alicdn.com` permission prompt appears, choose allow, confirm image upload succeeds, confirm system cover/gallery, then save again once to confirm duplicate image handling.
- Do not push, create PR, merge, modify remote, modify `D:\work\012-system`, change selectors/schema/classification, start auto sync/cloud sync, or claim real Chrome pass before this retest is reviewed.

## M4-C.3B Taobao selected image upload: waiting for one real Chrome image upload retest (2026-08-15)

- Current status: `M4_C3B_DEFAULT_MAIN_SELECTION = PASS`, `M4_C3B_IMAGE_SCOPE_SELECTION = PASS`, `M4_C3B_BINARY_IMAGE_FETCH = PASS`, `M4_C3B_MULTIPART_UPLOAD = PASS`, `M4_C3B_BOUNDED_CONCURRENCY = PASS`, `M4_C3B_SERVER_DEDUP_RESPONSE = PASS`, `M4_C3B_PARTIAL_FAILURE = PASS`, `M4_C3B_FAILED_IMAGE_RETRY = PASS`, `M4_C3B_TAB_PRODUCT_ISOLATION = PASS`, `M4_C3B_IMAGE_SCAN_REGRESSION = PASS`, `M4_C3B_LOCAL_DOWNLOAD_REGRESSION = PASS`, `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`.
- Validation status: focused M4-A.5/M4-B/M4-C.2/M4-C.3B product-data tests `98/98 PASS`; full Node automation `285/285 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; `git diff --check` passed before documentation closeout.
- Local receiver contract: `D:\work\012-system` commit `774d4dd9b7c0cf4204f7e32adfc36e3f2475a251` exposes `POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images` with multipart fields `file`, `category`, `sort_order`, and `source_url`; this repository was read only.
- Permission boundary: Manifest adds only the optional image CDN permission `https://*.alicdn.com/*`; actual local receiver requests remain locked to `http://127.0.0.1:18012`.
- Upload boundary: product save happens first, image upload runs manually after the user clicks save, image concurrency is bounded, duplicate `created=false` image responses are treated as existing, and partial image failures do not roll back saved product data.
- Safety boundary: `AUTO_SYNC = NOT_IMPLEMENTED`; `CLOUD_SYNC = NOT_IMPLEMENTED`; `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`; no Cookie/Token/Storage/Profile reads, no DOM/HTML/XPath/class/evidence export, no cloud upload, and no automatic background sync are implemented.
- User next action: start `012-system`, reload the 012 extension, open a Taobao product page, wait for image and product data completion, confirm default main-image selection, click `保存商品与图片`, check progress, confirm cover/gallery in the system, then save the same product again once to confirm duplicate images are not added.
- Do not push, create PR, merge, implement automatic sync, modify `D:\work\012-system`, change selectors, alter image scanning/classification, start Tmall/JD upload, or claim real Chrome pass before this retest is reviewed.

## M4-C.2 Taobao manual local system send: waiting for one real end-to-end retest (2026-08-15)

- Current status: `M4_C2_MANUAL_LOCAL_SEND = PASS`, `M4_C2_LIVE_PAYLOAD_REUSE = PASS`, `M4_C2_LOOPBACK_PERMISSION = PASS`, `M4_C2_IDEMPOTENT_RESPONSE = PASS`, `M4_C2_FAILURE_CLOSED = PASS`, `M4_C2_TAB_PRODUCT_ISOLATION = PASS`, `M4_C2_EXPORT_REGRESSION = PASS`, `M4_C2_IMAGE_SCAN_REGRESSION = PASS`, `M4_C2_REAL_CHROME_END_TO_END = NOT_RUN`.
- Validation status: focused M4-A.5/M4-B/M4-C.2 product-data tests `92/92 PASS`; Manifest/image/JD/Tmall regression focus `115/115 PASS`; full Node automation `279/279 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest and static boundary checks passed.
- Local receiver contract: `D:\work\012-system` commit `c926ab74c1dfcae1aa65b38bc8de2cad53aff3be` exposes `GET /api/v1/local-connector/health` and `POST /api/v1/local-connector/taobao/products`; the extension sends the bare `taobao-visible-product.v1` JSON body and interprets `created` as accepted vs unchanged.
- Manual-only boundary: `AUTO_SYNC = NOT_IMPLEMENTED`; `BACKGROUND_POLLING = NOT_IMPLEMENTED`; `TAURI_APP = NOT_IMPLEMENTED`; `TMALL_JD_SEND = NOT_AUTHORIZED`; no backend/cloud upload, login/auth, image upload, price-change calculation, polling, or automatic page-change send is implemented.
- Permission boundary: Manifest adds only `http://127.0.0.1/*`; actual Service Worker request remains locked to `http://127.0.0.1:18012/api/v1/local-connector/taobao/products`.
- User next action: start `012-system`, reload the 012 extension, open a Taobao product page, wait for product data to appear, click `保存到本机系统`, then open the system product list/detail to confirm the product and snapshot exist.
- Do not push, create PR, merge, implement automatic sync, modify `D:\work\012-system`, change selectors, modify JSON schema, alter image scanning, or start Tmall/JD/system follow-up work before this manual local-system save retest is reviewed.

## M4-B.1R3 product read latency fix: waiting for one product latency retest (2026-08-14)

- Current status: `M4_B1R2_IMAGE_FAST_PATH_REAL_RETEST = PASS`, `M4_B1R2_PRODUCT_DATA_LATENCY = FAIL`, `M4_B1R2_OVERALL_REAL_LATENCY_RETEST = PARTIAL_PASS`, `M4_B1R3_PRODUCT_LATENCY_ROOT_CAUSE_IDENTIFIED = PASS`, `M4_B1R3_IMMEDIATE_FIRST_READ = PASS`, `M4_B1R3_UNCONDITIONAL_WAIT_REMOVED = PASS`, `M4_B1R3_SINGLE_READ_PER_IDENTITY = PASS`, `M4_B1R3_BOUNDED_RETRY = PASS`, `M4_B1R3_EXTRACTION_PARITY = PASS`, `M4_B1R3_IMAGE_PATH_UNCHANGED = PASS`, `M4_B1R3_REAL_LATENCY_RETEST = NOT_RUN`.
- Validation status: focused M3-B.1 image-workbench tests `81/81 PASS`; focused M4-A.5/M4-B product-data tests `85/85 PASS`; full Node automation `272/272 PASS`.
- Root cause: Side Panel visible product display waited for the calibration diagnostics request before calling the live visible export reader. On real Taobao pages this placed a heavier diagnostics DOM collection before the actual display payload.
- Scheduling boundary: image scanning still starts first and is not changed by R3. Visible product data now starts immediately and renders as soon as the live `taobao-visible-product.v1` report returns. Calibration diagnostics remain background-only for technical details.
- Bridge boundary: visible product collection now pings/reuses the existing content bridge before injection, avoiding unconditional bridge reinjection when a bridge is already present.
- Backend boundary: `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`; `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`. No backend/upload/network work is implemented in this task.
- User next action: reload the 012 extension, refresh one similar Taobao product page, click `重新扫描` once, and report the approximate product-data appearance time. No JSON export or image-specific retest is required.
- Do not start backend implementation, change selectors, recalibrate pages, implement uploads, modify image scanning, or add new visual/interaction tasks before that product latency retest is reviewed.

## M4-B.1R2 scan performance regression fix: waiting for one real latency retest (2026-08-14)

- Current status: `M4_B1R1_REAL_LATENCY_RETEST = FAIL`, `M4_B1R1_IMAGE_SCAN_PERFORMANCE = REGRESSION`, `M4_B1R2_ROOT_CAUSE_IDENTIFIED = PASS`, `M4_B1R2_IMAGE_FAST_PATH_RESTORED = PASS`, `M4_B1R2_PRODUCT_IMAGE_LOCK_SEPARATION = PASS`, `M4_B1R2_DUPLICATE_SCAN_CONTROL = PASS`, `M4_B1R2_NO_UNCONDITIONAL_LONG_DELAY = PASS`, `M4_B1R2_STALE_RESULT_ISOLATION = PASS`, `M4_B1R2_REAL_LATENCY_RETEST = NOT_RUN`.
- Validation status: focused M3-B.1 image-workbench tests `81/81 PASS`; focused M4-A.5/M4-B product-data tests `84/84 PASS`; full Node automation `271/271 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permission contract remains unchanged.
- Root cause: R1 reordered the Side Panel flow so visible product-data calibration/read ran before image scanning. On real Taobao pages that heavier DOM read queued ahead of the image fast path, and the single scan-level in-flight gate made image/product scheduling less independent.
- Scheduling boundary: image scanning now starts immediately after page status and before visible product-data reads. Image and product reads have separate in-flight states, render independently, and fail independently.
- Coalescing boundary: same-page automatic triggers coalesce while page-status precheck is pending, but image and visible product tasks are not locked behind one shared completion gate. Only the existing `重新扫描` action forces one new image read and one new visible product read.
- Product status copy: `商品数据未校准` remains unused for the visible product-data state. The product-data surface still shows `正在读取商品数据…`, `商品数据已读取`, or `当前页面未读取到商品数据`.
- Backend boundary: `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`; `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`. No backend/upload/network work is implemented in this task.
- User next action: reload the 012 extension, refresh one similar Taobao product page, click `重新扫描` once, and report the approximate image-result and product-data appearance times.
- Do not re-export JSON, test multiple products, start backend implementation, change selectors, recalibrate pages, implement uploads, or add new visual/interaction tasks before that latency retest is reviewed.

## M4-B.1R1 product-first scan performance: real latency retest failed, superseded by B.1R2 (2026-08-14)

- Historical R1 status: `M4_B1R_REAL_UI_RETEST = PASS`, `M4_B1R_SCAN_PERFORMANCE_FOLLOWUP = REQUIRED`, `M4_B1R1_PRODUCT_FIRST_RENDER = PASS`, `M4_B1R1_IMAGE_SCAN_NON_BLOCKING = PASS`, `M4_B1R1_DUPLICATE_SCAN_COALESCING = PASS`, `M4_B1R1_MANUAL_RESCAN_FORCE_REFRESH = PASS`, `M4_B1R1_STALE_RESULT_ISOLATION = PASS`, `M4_B1R1_PRODUCT_STATUS_COPY = PASS`.
- Real latency retest status: `M4_B1R1_REAL_LATENCY_RETEST = FAIL`; `M4_B1R1_IMAGE_SCAN_PERFORMANCE = REGRESSION`.
- Superseding fix: M4-B.1R2 restores image-first fast-path scheduling while keeping visible product data independently rendered.

## M4-B.1R product data UI cleanup: passed by user real UI retest, superseded by B.1R1 performance closeout (2026-08-14)

- Historical status: `M4_B1R_LEGACY_MODULE_REMOVAL = PASS`, `M4_B1R_DIAGNOSTICS_MOVED_TO_TECH_DETAILS = PASS`, `M4_B1R_PRODUCT_VISUAL_HIERARCHY = PASS`, `M4_B1R_DATA_DISPLAY_REGRESSION = PASS`, `M4_B1R_PRODUCT_EXPORT_REGRESSION = PASS`, `M4_B1R_REAL_UI_RETEST = PASS`.
- User confirmed the product-data display was complete, the visual hierarchy passed, legacy modules were removed, and diagnostics were no longer on the main panel; the remaining follow-up is scan latency only.

## M4-B.1 Taobao product data visualization: superseded by B.1R UI cleanup (2026-08-14)

- Historical status: `M4_BR3_REAL_PRODUCT_JSON_RETEST = PASS`, `M4_B_LOCAL_PRODUCT_EXPORT = PASS`, `M4_B_LOCAL_EXPORT_CLOSED = true`.
- Historical implementation status: `M4_B1_VISIBLE_PRODUCT_PANEL = PASS`, `M4_B1_DISPLAY_EXPORT_SHARED_PAYLOAD = PASS`, `M4_B1_NULL_STATE_DISPLAY = PASS`, `M4_B1_TAB_AND_PRODUCT_ISOLATION = PASS`, `M4_B1_REAL_UI_RETEST = NOT_RUN`.
- B.1R keeps the same shared payload/export path and only cleans the presentation layer.

## M4-BR3 final visible field mapping fix: waiting for one-product re-export (2026-08-14)

- Current status: `M4_BR3_EMPHASIS_PARAMETER_MAPPING = PASS`, `M4_BR3_GENERAL_PARAMETER_MAPPING = PASS`, `M4_BR3_MINIMAL_SALES_EXTRACTION = PASS`, `M4_BR3_PRICE_LABEL_PROMOTION_EXCLUSION = PASS`, `M4_BR3_PRICE_REGRESSION = PASS`, `M4_BR3_REVIEW_REGRESSION = PASS`.
- Validation status: focused M4-A.5/M4-B product-data tests `69/69 PASS`; full Node automation `256/256 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permission contract remains unchanged.
- Export boundary: `schema_version = taobao-visible-product.v1`, `source = VISIBLE_PAGE`, local JSON download only. `SELECTOR_CONTRACT_CHANGED = false`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- What changed: ordinary and emphasis parameter families now use explicit in-item structural directions; sales export extracts only a bounded sales phrase from current-product evidence; promotion export excludes pure price-role labels while preserving real promotion statements.
- What did not change: current price export, original price export, review export/de-duplication, selector contract, Manifest permissions, Tmall/JD/image classification, download architecture, backend/upload behavior, and calibration evidence export.
- User next action: reload the 012 extension, refresh any one Taobao product page, wait for automatic scan to finish, click `导出商品数据`, then provide the new `taobao-product-*.json`.
- Do not test multiple products, start M4-C backend integration, change selectors, recalibrate pages, implement uploads, or add new visual/interaction tasks before the returned JSON is reviewed.

## M4-BR2 structural params, sales, and promotion tightening: waiting for one-product re-export (2026-08-14)

- Current status: `M4_BR2_MIXED_PARAMETER_MAPPING = PASS`, `M4_BR2_ITEM_LOCAL_PAIRING = PASS`, `M4_BR2_MINIMAL_SALES_TEXT = PASS`, `M4_BR2_PROMOTION_BOUNDARY = PASS`, `M4_BR2_PRICE_REGRESSION = PASS`, `M4_BR2_REVIEW_REGRESSION = PASS`.
- Validation status: focused M4-A.5/M4-B product-data tests `66/66 PASS`; full Node automation `253/253 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permission contract remains unchanged.
- Export boundary: `schema_version = taobao-visible-product.v1`, `source = VISIBLE_PAGE`, local JSON download only. `SELECTOR_CONTRACT_CHANGED = false`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- What changed: mixed parameter rows are paired item-locally instead of globally swapped; sales export now requires a minimal sales node; promotion export now keeps complete promotion statements and rejects large wrappers, buttons, title, price, sales, shipping, reviews, and recommendation text.
- What did not change: price export, review export, selector contract, Manifest permissions, Tmall/JD/image classification, download architecture, backend/upload behavior, and calibration evidence export.
- User next action: reload the 012 extension, refresh any one Taobao product page, wait for automatic scan to finish, click `导出商品数据`, then provide the new `taobao-product-*.json`.
- Do not test multiple products, start M4-C backend integration, change selectors, recalibrate pages, implement uploads, or add new visual/interaction tasks before the returned JSON is reviewed.

## M4-BR1 Taobao visible product export mapping fix: waiting for same-product re-export (2026-08-14)

- Current status: `M4_BR1_PARAMETER_MAPPING = PASS`, `M4_BR1_REVIEW_DEDUPLICATION = PASS`, `M4_BR1_PRICE_DISPLAY_PRESERVATION = PASS`, `M4_BR1_SALES_EXPORT = PASS`, `M4_BR1_PROMOTION_EXPORT = PASS`, `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- Validation status: focused M4-A.5/M4-B product-data tests `63/63 PASS`; full Node automation `250/250 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permission contract remains unchanged.
- Export boundary: `schema_version = taobao-visible-product.v1`, `source = VISIBLE_PAGE`, local JSON download only. `SELECTOR_CONTRACT_CHANGED = false`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- What changed: parameter direction, review body de-duplication, current/original price display preservation, current-product sales display export, and current-product promotion text export.
- Safety boundary: no backend, no upload, no remote request, no `D:\work\012-system`, no Cookie/Token/Storage/Profile reads, no raw DOM/HTML/XPath/class/evidence/fingerprint export, and no Manifest permission expansion.
- User next action: reload the 012 extension, refresh current product `1055488863462`, wait for automatic scan to finish, click `导出商品数据`, then provide the new `taobao-product-*.json`.
- Do not test other products, start M4-C backend integration, change selectors, recalibrate pages, or implement uploads before the same-product JSON is reviewed.

## M4-B Taobao visible product local JSON export: waiting for first real exported JSON check (2026-08-14)

- Current status: `M4_B_TAOBAO_VISIBLE_PRODUCT_EXPORT = PASS`, `FROZEN_CONTRACT_REAL_RETEST = PASS`, `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- Validation status: focused M4-A.5/M4-B product-data tests `59/59 PASS`; full Node automation `246/246 PASS`; JavaScript syntax checks, Manifest permission contract, privacy/safety scans, and `git diff --check` passed.
- Export schema: `taobao-visible-product.v1`, `source = VISIBLE_PAGE`, local JSON download only.
- Export rule: capture only visible page text from the current frozen Taobao item page. Keep starting-price text such as `¥88起`; keep visible current/original price fields separate; export missing original price as `null`; do not infer final transaction price.
- Safety boundary: no backend, no upload, no remote request, no `D:\work\012-system`, no Cookie/Token/Storage/Profile reads, no raw DOM/HTML/XPath/class/evidence/fingerprint export, and no Manifest permission expansion.
- User next action: reload the extension, open one verified Taobao product page, wait for automatic scan, open `商品数据`, click `导出商品数据`, then provide the exported `taobao-product-{id}-{timestamp}.json` for inspection.
- Expected real-check result: exported JSON should contain only the page-visible title/current price/original price when visible/params/review state, canonical product URL, product id, schema/version/source fields, and no sensitive or selector-evidence payload.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; do not start backend upload, cloud storage, review download, AI analysis, product monitoring, or new platform work before the first local product JSON is reviewed.

## M4-A.6 Taobao selector freeze: completed and superseded by M4-B local export gate (2026-08-13)

- Historical M4-A.6 status: `M4_A6_TAOBAO_SELECTOR_CONTRACT = PASS`, `M4_A6_PRODUCT_SELECTOR_FREEZE = PASS`, `M4_A6_PARAMS_SELECTOR_FREEZE = PASS`, `M4_A6_REVIEWS_SELECTOR_FREEZE = PASS`, `M4_A6_REAL_SELECTOR_FREEZE = PASS`.
- The previous frozen-contract retest gate has been closed for M4-B based on user-confirmed three-sample real retest and the three read-only calibration reports checked during M4-B.

## M4-A.5R5 Taobao selector freeze readiness review: eligible, waiting for explicit freeze authorization (2026-08-13)

- Current status: `M4_A5_THREE_SAMPLE_CLOSEOUT = PASS`, `R4_1_REAL_CHROME_RETEST = PASS`, `PRE_FIX_POST_FIX_CAUSAL_CHECK = PASS`.
- Freeze readiness: `TAOBAO_PRODUCT_SELECTOR_FREEZE_READINESS = ELIGIBLE`, `TAOBAO_PARAMS_SELECTOR_FREEZE_READINESS = ELIGIBLE`, `TAOBAO_REVIEWS_SELECTOR_FREEZE_READINESS = ELIGIBLE`, `TAOBAO_OVERALL_FREEZE_READINESS = ELIGIBLE`.
- Selector freeze was executed in M4-A.6. This R5 section is now historical readiness context, not the current next action.
- R5 supersedes the older M4-A.5R2/R3/R4/R4.1 per-product retest-only next actions below; those entries remain as historical context.

## M4-A.5R4.1 compound original-price atom repair: waiting for third product retest (2026-08-13)

- Current status: `M4_A5R4_1_COMPOUND_PRICE_ATOM = PASS`, `M4_A5R4_1_ORIGINAL_PRICE_PAIRING = PASS`, `M4_A5R4_1_PRICE_STRUCTURE_INVARIANT = PASS`, `M4_A5R4_1_ACTIVITY_INDEPENDENCE = PASS`, `M4_A5R4_1_UNKNOWN_STRUCTURE_FAIL_CLOSED = PASS`, `M4_A5R4_1_DIAGNOSTIC_UI = PASS`.
- R4 real Chrome retest for product `1069676659644` is recorded as `FAIL`: current price passed, original-price pairing failed with `PRICE_LABEL_WITHOUT_ATOM`, and the structure was wrongly classified as `SINGLE_CURRENT_PRICE`.
- R4.1 repair status is automated only: focused M4-A.5 tests `46/46 PASS`, full Node automation `233/233 PASS`, Manifest unchanged, selector frozen flags remain false, trusted product data remains fail-closed, and M4-B remains unauthorized.
- Real sample status: `REAL_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; the real report was checked read-only but does not contain executable live-DOM references for exact recomputation.
- Real Chrome status after R4.1: `M4_A5R4_1_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control Chrome or visit Taobao.
- Next user action is only product `1069676659644`: reload the extension, refresh that Taobao product page, wait for automatic scan, open `商品数据`, screenshot the complete `淘宝候选定位诊断`, confirm `商品价格` / `商品原价` / `价格结构` / `评论空状态` / `隐私检查`, then click the existing `导出校准证据` and provide the new JSON plus screenshot.
- Before this R4.1 retest is checked, do not verify more products, collect new Taobao/Tmall/JD samples, freeze selectors, modify `012-system`, or enter M4-B.

## M4-A.5R4 generic price atom and role pairing model: waiting for third product retest (2026-08-13)

- Current status: `M4_A5R4_GENERIC_PRICE_ATOM_MODEL = PASS`, `M4_A5R4_CURRENT_PRICE_ROLE = PASS`, `M4_A5R4_ORIGINAL_PRICE_PAIRING = PASS`, `M4_A5R4_ACTIVITY_NAME_INDEPENDENCE = PASS`, `M4_A5R4_UNKNOWN_VARIANT_FAIL_CLOSED = PASS`, `M4_A5R4_DIAGNOSTIC_UI = PASS`.
- Regression status: first Taobao sample and second Taobao promotional sample remain protected by automation; the third activity-banner sample is represented by minimized anonymized structure fixtures, not by a full raw-report recompute.
- Real sample status: `THIRD_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; the three real reports were inspected read-only, but they do not contain executable live-DOM references for exact recomputation.
- Real Chrome status after this fix: `M4_A5R4_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control Chrome or visit Taobao.
- Selector status remains frozen false: `PRODUCT_SELECTOR_FROZEN = false`, `PARAMS_SELECTOR_FROZEN = false`, `REVIEWS_SELECTOR_FROZEN = false`.
- Trusted product-data export remains fail-closed; M4-B remains unauthorized.
- Next user action is only product `1069676659644`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, screenshot the complete `淘宝候选定位诊断` before export, confirm `商品价格` / `商品原价` / `价格结构`, then click the existing `导出校准证据` and provide the new JSON plus screenshot.
- Before this third-product retest is checked, do not verify more products, collect new Taobao/Tmall/JD samples, freeze selectors, modify `012-system`, or enter M4-B.

## M4-A.5R3 Taobao promotional price role separation: waiting for promotional product retest (2026-08-13)

- Current status: `M4_A5R3_PROMOTIONAL_PRICE_MODEL = PASS`, `M4_A5R3_CURRENT_PRICE_ROLE = PASS`, `M4_A5R3_ORIGINAL_PRICE_ROLE = PASS`, `M4_A5R3_MULTI_PRICE_WRAPPER_GUARD = PASS`, `M4_A5R3_STORE_PROMOTION_ISOLATION = PASS`, `M4_A5R3_DIAGNOSTIC_UI = PASS`.
- Regression status: `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`; product `939060516605` remains protected by automated tests.
- Real sample status: `SECOND_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; the promotional report for product `1057961452815` was inspected read-only, but the report does not contain executable live-DOM references for exact recomputation.
- Real Chrome status after this fix: `M4_A5R3_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control Chrome or visit Taobao.
- Selector status remains frozen false: `PRODUCT_SELECTOR_FROZEN = false`, `PARAMS_SELECTOR_FROZEN = false`, `REVIEWS_SELECTOR_FROZEN = false`.
- Trusted product-data export remains fail-closed; M4-B remains unauthorized.
- Next user action is only product `1057961452815`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, verify the `商品价格` and `商品原价` rows in `淘宝候选定位诊断`, then click the existing `导出校准证据` and provide the new JSON plus screenshot.
- Before this promotional-price retest is checked, do not verify a third Taobao product, collect new Taobao/Tmall/JD samples, freeze selectors, modify `012-system`, or enter M4-B.

## M4-A.5R2 Taobao field cluster and automatic diagnostics repair: waiting for repaired product validation (2026-08-13)

- Current status: `M4_A5R2_FIELD_CLUSTER_RESOLUTION = PASS`, `M4_A5R2_TITLE_CLUSTER_COLLAPSE = PASS`, `M4_A5R2_PRICE_CLUSTER_COLLAPSE = PASS`, `M4_A5R2_AUTOMATIC_DIAGNOSTIC_UI = PASS`, `M4_A5R2_AUTOMATED_QA = 222/222 PASS`.
- Real sample status: `M4_A5R2_REAL_SAMPLE_OFFLINE_REPLAY = NOT_RUN_FULL_RECOMPUTE`; the user-provided JSON was inspected read-only and safe structure facts were checked, but the report does not contain executable DOM references for exact live-DOM recomputation.
- Real Chrome status after this fix: `M4_A5R2_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control Chrome or visit Taobao.
- Selector status remains frozen false: `PRODUCT_SELECTOR_FROZEN = false`, `PARAMS_SELECTOR_FROZEN = false`, `REVIEWS_SELECTOR_FROZEN = false`.
- Trusted product-data export remains fail-closed; M4-B remains unauthorized.
- Next user action is only product `939060516605`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, do not click export first, screenshot `淘宝候选定位诊断`, then click the existing `导出校准证据` and provide the new JSON plus screenshot.
- Before that repaired export is manually checked, do not verify other Taobao products, collect more samples, continue Tmall/JD, freeze selectors, or enter M4-B.

## M4-A.5R Taobao candidate resolution repair: waiting for repaired product validation export (2026-08-12)

- Current status: `M4_A5R_TAOBAO_CANDIDATE_RESOLUTION_REPAIR = PASS`, `M4_A5R_VISIBLE_DIAGNOSTIC_UI = PASS`, `M4_A5R_AUTOMATED_QA = 216/216 PASS`.
- Real Chrome status: `M4_A5R_REAL_CHROME_VALIDATION = NOT_RUN`; Codex did not control real Chrome or visit real Taobao in this round.
- Selector status remains frozen false: `PRODUCT_SELECTOR_FROZEN = false`, `PARAMS_SELECTOR_FROZEN = false`, `REVIEWS_SELECTOR_FROZEN = false`.
- Trusted product-data export remains fail-closed; M4-B remains unauthorized.
- Next user action is only product `939060516605`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, inspect `淘宝候选定位诊断`, click the existing `导出校准证据` button, and provide the new JSON plus a screenshot of the 商品数据 tab.
- Before that repaired export is manually checked, do not verify other Taobao products, collect new Taobao/Tmall/JD samples, freeze selectors, or enter M4-B.
## M4-A.5 Taobao selector candidate consolidation: waiting for first real candidate validation export (2026-08-12)

- Current status: `M4_A5_TAOBAO_SELECTOR_CONSOLIDATION = PASS`, `M4_A5_TAOBAO_VALID_SAMPLE_COUNT = 3`, `M4_A5_TAOBAO_CANDIDATE_PLAN_VERSION = taobao-selector-candidate-plan.v1`, `M4_A5_TAOBAO_CANDIDATE_PLAN_READY = true`.
- Real Chrome status: `M4_A5_TAOBAO_CANDIDATE_REAL_VALIDATION = NOT_RUN`; the candidate plan has only been generated and tested offline from three valid reports.
- Selector status remains frozen false: `M4_A5_PRODUCT_SELECTOR_FROZEN = false`, `M4_A5_PARAMS_SELECTOR_FROZEN = false`, `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- Trusted product-data export remains fail-closed; M4-B remains unauthorized.
- Next user action is only product `939060516605`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, click the existing `导出校准证据` button, and provide the new JSON for review.
- Before that first candidate validation export is manually checked, do not verify the other two Taobao products, do not collect new Taobao/Tmall/JD samples, do not freeze selectors, and do not enter M4-B.

## M4-A.4R5 route focus accessibility repair: closed by real Chrome acceptance (2026-08-12)

- Current status: `M4_A4R5_IMPLEMENTATION_COMPLETE`, `M4_A4R5_FOCUS_TRANSFER = PASS`, `M4_A4R5_LOCAL_FIXTURE_QA = PASS`, `M4_A4R5_AUTOMATED_QA = 187/187 PASS`, `M4_A4R5_REAL_CHROME_RETEST = PASS`, `M4_A4R5_OVERALL_ACCEPTANCE = PASS`, `M4_A4R5_CLOSED = YES`.
- User confirmed "全部通过" on 2026-08-12 after clearing old errors and repeating `首页 -> 商品页工作台 -> 首页` five times in real Chrome.
- No new retained-focus `aria-hidden` warning appeared; focus stayed on the visible route page; 900ms animation, scroll position, white-flash boundary, MAIN/DETAIL selection, `已选`, and `预览` remained normal.
- Previous push from `90853dd6a9eedebea6c2b378773087bd01f16dd0` failed because Git could not connect to `github.com:443`; this closeout records acceptance locally and retries pushing the current R5 branch once.
- `NEXT = WAITING_FOR_USER_NEXT_STAGE_DECISION`.
- Do not enter M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, metadata relocation, classification changes, scan/download changes, or new visual tasks without a separate task boundary.

## M4-A.4R4 home structure rollback and selection visibility: passed by user real Chrome retest (2026-08-12)

- Current status: `M4-A.4R4 REAL CHROME RETEST = PASS`, `M4-A.4R4 OVERALL ACCEPTANCE = PASS`.
- User-confirmed pass items: first-level vertical information hierarchy, MAIN active showcase persistence, DETAIL whole-card selection, green selected outline and `已选` badge, `预览` opening the corresponding image without changing selection, homepage retention, dark Workbench retention, and DETAIL density retention.
- R4 is now a recorded acceptance baseline for R5; no separate R4 implementation work remains in this task.

## M4-A.4R3 feedback fixes: waiting for real Chrome retest (2026-08-12)

- Current status: `M4-A.4R3 FEEDBACK FIXES = IMPLEMENTED`, `M4-A.4R3 FEEDBACK AUTOMATED QA = 185/185 PASS`, `M4-A.4R3 FEEDBACK REAL CHROME RETEST = NOT_RUN`, `M4-A.4R3 FEEDBACK REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- User next check: reload the extension, open the native Side Panel, and compare the first-level page with the reference direction: left black-silk panel, center divider, and oversized right-side directory text.
- Workbench interaction check: enter `商品页工作台`, select a non-first MAIN image and confirm the expanded/showcase image remains on that selected image after the green selection state appears.
- DETAIL interaction check: click a DETAIL image card body or metadata area and confirm it toggles selection; click the explicit `预览` button and confirm the preview overlay opens.
- Regression check: scan, filters, annotation mode, download, activeTab bridge, classification, dedupe/order, and existing MAIN/DETAIL renderer contracts should remain unchanged.
- Do not push this R3 feedback branch unless separately authorized. Do not enter M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, metadata relocation, or new visual restructuring without a separate task boundary.

## M4-A.4R3 Dark Workbench / DETAIL rollback: waiting for real Chrome retest (2026-08-12)

- Current status: `M4_A4R3_IMPLEMENTATION_COMPLETE`, `M4_A4R3_DETAIL_PRESENTATION = RESTORED_TO_R1`, `M4_A4R3_WORKBENCH_THEME = DARK_UNIFIED`, `M4_A4R3_AUTOMATED_QA = 183/183 PASS`, `M4_A4R3_REAL_CHROME_RETEST = NOT_RUN`, `M4_A4R3_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- User next check: reload the extension, open the native Side Panel, and confirm DETAIL browsing density is back to the M4-A.4R1 masonry feel with no forced 320px DETAIL column enlargement.
- Also verify: first-level homepage reads as black/silver silk with broad fabric folds rather than purple fog; then enter `商品页工作台` and confirm the second-level Workbench is now a coherent dark/near-black interface without large cream/white surfaces.
- Regression check: MAIN remains the original accordion gallery; DETAIL/OTHER remain CSS-columns masonry; selection, preview, download, filters, annotation mode, route push/return, and notices still behave as before.
- Do not push this R3 branch. Do not enter M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, metadata relocation, or new visual restructuring without a separate task boundary.

## M4-A.4R2 Targeted silk / DETAIL readability / status color repairs: waiting for real Chrome retest (2026-08-11)

- Current status: `M4_A4R2_IMPLEMENTATION_COMPLETE`, `M4_A4R2_LOCAL_VISUAL_QA = PASS_LOCAL_CHROME_SCREENSHOT_SAMPLING`, `M4_A4R2_AUTOMATED_QA = 182/182 PASS`, `M4_A4R2_REAL_CHROME_RETEST = NOT_RUN`, `M4_A4R2_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- User next check: reload the extension, open the native Side Panel, and confirm the first-level homepage background reads as black/grey/silver silk with broad fabric folds rather than black plus purple fog.
- Also verify: enter `商品页工作台` and confirm MAIN remains the original accordion gallery, DETAIL remains CSS-columns masonry, long detail images retain natural height, and DETAIL columns are more readable when there is enough width.
- Status check: trigger or observe a normal/working notice, success notice, and unsupported/error notice; neutral text should be dark grey, success text green, and error/unsupported text red.
- Do not push this R2 branch until the user completes real Chrome acceptance. Do not enter M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, metadata relocation, or any new visual restructuring without a separate task boundary.

## M4-A.4R1 Restore Original Gallery Structure: superseded by M4-A.4R2 local repair branch (2026-08-11)

- R1 remains the structural baseline: MAIN original accordion and DETAIL original masonry structure were restored and are retained in R2.
- R2 does not reopen the failed M4-A.4 unified-card-grid direction.

## M4-A.3R2 Full-Frame Silk Tuning: waiting for real Chrome UI retest (2026-08-11)

- Current status: `M4-A.3R REAL CHROME REVIEW = FAIL_SILK_COVERAGE_MOTION_PRESENCE`, `M4-A.3R2 LOCAL VISUAL QA = PASS`, `M4-A.3R2 AUTOMATED QA = 175/175 PASS`, `M4-A.3R2 REAL CHROME RETEST = NOT_RUN`.
- User next check: reload the extension, open the native Side Panel, and confirm the black silk now covers the full first-level background, including behind the left-side module text.
- Also verify: folds are more visible and wider, the tone is darker black / black-purple rather than grey or neon, continuous motion is slightly faster than M4-A.3R, and text remains readable.
- Workbench regression check: click `商品页工作台`, confirm the Workbench remains unchanged, return with `模块 +` or the back control, and confirm scan/filter/selection/preview/download state is still preserved.
- Do not enter M4-A.4, M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, review collection, cloud upload, or real product-data selector work without a separate task boundary.

## M4-A.3R Real Visual Tempo Correction: waiting for real Chrome UI retest (2026-08-11)

- Current status: `M4-A.3 USER REAL CHROME REVIEW = FAIL_VISUAL_TEMPO_AND_SILK_PRESENCE`, `M4-A.3R LOCAL VISUAL QA = PASS`, focused Side Panel/M4-A animation validation `91/91 PASS`, `M4-A.3R REAL CHROME RETEST = NOT_RUN`.
- User next check: reload the extension, open the native Side Panel, and confirm the first-level page no longer shows the visible `电商智能助手` label.
- Also verify: pink/purple/silk reveal is slower and continuous, module text reveal is slower but not delayed into a blank wait, silk folds look wider/more curved than the previous diagonal light bands, and background motion is still slow rather than fast scrolling.
- Workbench regression check: click `商品页工作台`, confirm the Workbench enters with a smoother push, remains the unchanged production Workbench, return with `模块 +` or the back control, and confirm scan/filter/selection/preview/download state is still preserved.
- M4-A image display and image download remain `PASS_USER_CONFIRMED` from the user's previous real Chrome retest; M4-A.3R did not modify those paths.
- Do not enter M4-B, Store Tracking, AI Product Image Studio, product-data selector calibration, review collection, cloud upload, or real product-data selector work without a separate task boundary.

## M3-C.1B real Chrome JD retest recorded
- `M3-C.1B REAL CHROME JD CLASSIFICATION RETEST = PASS_USER_CONFIRMED`.
- User-confirmed result: `MAIN = 5`, `DETAIL_BEFORE_SCROLL = 0`, `DETAIL_AFTER_SCROLL = 6` after manual scrolling and rescan.
- `M3-C.1B REAL CHROME JD DOWNLOAD RETEST = PASS_USER_CONFIRMED`; `JD DOWNLOAD COUNT = NOT_RECORDED`.
- `SAME_TAB_NAVIGATION MANUAL RETEST = NOT_RUN`; automated stale tab/page isolation tests remain PASS, but this is not a manual same-tab navigation retest.
- Do not start M3-C.2, 1688, Pinduoduo, Amazon, or other platform work without a separate task boundary.


## M3-C.1A 淘宝/天猫下载来源热修复：等待真实 Chrome 复测（2026-08-10）

- 当前状态：`TAOBAO/TMALL DOWNLOAD HOTFIX AUTOMATED TEST = 141/141 PASS`，`TAOBAO/TMALL DOWNLOAD HOTFIX REAL CHROME RETEST = NOT_RUN`。
- 真实发现：淘宝/天猫扫描、分类、图片预览、分组和选择正常，但原生 Side Panel 点击“保存选中图片”返回“下载请求缺少页面来源。”。
- 本轮修复后，图片下载请求必须携带从当前扫描快照生成的 `message.source`；Service Worker 会按当前活动 tab、页面 identity 和平台重新校验，缺失来源、跨标签页、同 tab 导航或平台不匹配均拒绝下载。
- 用户下一步：重新加载当前 hotfix 分支扩展，打开此前失败的淘宝或天猫商品页，完成扫描后选择 1～2 张图片，点击“保存选中图片”，确认不再出现“下载请求缺少页面来源。”且真实下载开始。
- 本轮仍未访问真实网站或真实 Chrome；不得将自动化通过写成真实 Chrome 下载复测通过。

## M3-C.1A 京东只读 DOM 校准：已导出 1 份样本，等待多样本分析（2026-08-10）

- 当前状态：`M3-C.1A RISK DETECTION HOTFIX REAL CHROME RETEST = PASS`，`REAL JD DOM CALIBRATION = SAMPLE_EXPORTED_PENDING_MULTI_SAMPLE_ANALYSIS`。
- 用户已在真实京东商品页完成风险误报热修复复测并导出 1 份隐私安全 JSON；用户人工核验 JSON 通过，`risk_state = NONE_DETECTED`，`image_candidates = 101`。
- 该样本主图和缩略图证据充分，但未看到明确商品详情长图结构；`JD candidate_export_count = 1`，`JD report valid_sample_count = 0`，`REAL JD SELECTOR FROZEN = false`。
- 下一未完成阶段仍为 `M3-C.1B_JD_IMAGE_CLASSIFICATION_CALIBRATION`，但必须等待足够真实京东校准 JSON 样本后再开始，不得凭 1 份样本冻结 selector。
- 本轮不得顺带开始 1688、拼多多、Amazon 或其他平台；也不得回写京东正式图片 selector 猜测。

## Side Panel 可选主机授权自动扫描回归修复：真实 Chrome 复验通过（2026-08-10）

- 本轮已修复 `83f44e4...` 后真实 Chrome 发现的三项回归：淘宝/天猫 optional host permission 未完整跨页面生效、普通 HTTPS 页面误报受限并暴露技术码、MAIN 主图移出后回到第一张。
- 当前实现要求用户首次主动点击“允许淘宝/天猫自动扫描”，一次请求并验证淘宝、天猫两个 optional origin；授权完整后当前页立即扫描，后续新淘宝/天猫商品页应由 Side Panel 初始化、标签切换或页面刷新事件自动扫描。
- 用户已完成真实 Chrome 复验并确认通过：淘宝/天猫授权一次后可自动跟随扫描，新商品页无需再次点击扩展图标，刷新、标签切换、重新打开 Side Panel 后仍可扫描；普通网页不再显示技术码，浏览器内部页提示正确，MAIN 保持最后悬停图片，快速页面切换没有旧结果覆盖。
- 本轮没有进入“超宽图片缩小时保持足够可视高度”任务；如仍需处理，应作为独立视觉任务开始。

## Side Panel 淘宝/天猫可选主机授权与自动扫描：等待真实 Chrome 复验（2026-08-10）

- 本轮已新增淘宝/天猫 `optional_host_permissions`：`*://*.taobao.com/*`、`*://*.tmall.com/*`；`permissions` 仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，仍无 `host_permissions`。
- 工具栏点击仍绑定准确 `tab.id` 建立 activeTab 授权上下文，并在淘宝/天猫页面发起首次可选主机权限请求；Side Panel 后续初始化、标签切换和页面刷新完成后会自动向 Service Worker 请求扫描。
- “重新扫描”在 activeTab 上下文失效但用户已授予淘宝/天猫可选主机权限时不再停留在未授权状态；无 activeTab 且无可选主机权限时仍返回 `ACTIVE_TAB_ACCESS_MISSING`。
- 旧标签页或旧 URL 的迟到扫描结果已通过 Side Panel generation 和 Service Worker tab/window/page identity 复核隔离。
- 当前本地自动化最终回归为 `115/115 PASS`；真实 Chrome 对本轮新增授权提示、自动扫描、标签切换和页面刷新自动扫描的复验已由用户确认 `MANUAL PASS`。
- 历史状态记录为 `M3-B IMPLEMENTED`、`M3-B AUTOMATED TEST = 115/115 PASS`、`M3-B REAL CHROME MANUAL TEST = PASS`、`M3-B PUSH = SUCCESS`、`REMOTE SYNC = 0a7dd78a3812d7d13edc22d1f99fa23571cb899c`。

## Side Panel 动画 CSS token 作用域修复：人工复验通过（2026-08-08）
- 用户真实 Side Panel DevTools 已确认：`prefers-reduced-motion` 未命中，MAIN `transition-property` 存在但 `transition-duration` 为 `0s`，`root/body/card` 上 `--motion-*` 全为空；共同根因为动画变量定义在普通 document 不命中的 `:host`。
- 本轮已把同一组动画 token 同步提供给普通 document 可命中的 `:root` 和原 `:host`，未调整时长、缓动、动画属性或最终布局；隔离 Chromium 普通 document computed style 和中间值验证已通过。
- 用户已重新加载扩展并重新打开真实 Side Panel，确认动画已有连续变化过程，不再瞬间跳到终态；真实 Chrome 视觉复验记录为 `MANUAL PASS`。

## Side Panel 动画时长延长：人工复验通过（2026-08-08）
- 本轮按用户反馈仅延长现有动画时长：MAIN 900ms、DETAIL/OTHER 820ms、筛选抽屉 1000ms、画廊重排 FLIP 900ms、分组折叠 520ms。
- 焦点验证已覆盖动画时长、连续中间帧、快速反向、reduced-motion 下保留用户触发布局动画和工作台交互回归；真实 Chrome 重新加载后的主观观感确认为 `MANUAL PASS`。
- 该状态仅记录本轮真实 Chrome 动画观感复验通过，不代表后续新展示需求已实现。

## Side Panel 画廊重排 FLIP 动画修复：人工复验通过（2026-08-08）
- 本轮根据用户真实录屏反馈修复了筛选/分类切换时画廊内容重排接近硬切的问题：候选卡片在 `render()` 前后通过稳定 layout key 做 FLIP 位移动画，避免直接跳到最终位置。
- 当前自动化结果为 `102/102 PASS`，Manifest 权限未扩大；真实 Chrome 重新加载后的视觉确认已更新为 `MANUAL PASS`。
- 若后续真实页面仍出现新的卡顿，应按独立录屏证据重新定位，不借本轮记录修改分类规则。

## Side Panel 可见动画插值修复：人工复验通过（2026-08-08）

M3-B.2D 已完成本地实现和自动化验证：淘宝富文本详情图新增 `richImg + descV8-richtext` 与 `richImg + hlg_list_*` 结构证据，淘宝详情结构内的 `tps` URL 不再单独覆盖完整详情证据；天猫已封板样本保持回归保护。用户已复验此前两个淘宝 `DETAIL` 失败商品，两个商品目前均能正常取得详情图，原先 `DETAIL` 全部落入 `OTHER` 的问题未再出现，当前未发现新的图片分类问题。该状态记录为 `M3-B.2D REAL TAOBAO MANUAL PASS`，边界仅限此前两个失败商品的修复回归。

本轮另根据用户真实界面反馈完成 Side Panel 图片工作台布局与筛选抽屉动画校准：`e4fda31c7ca35344c8bd7da7d4396e66ec9783f0` 版本真实 Chrome 视觉复验为 `MANUAL FAIL`。失败点包括：`MAIN` 固定像素宽度模型导致图片少时右侧留空；内部图片 `scale()` 破坏手风琴面板效果；`DETAIL` 长图被固定高度 `contain` 成细条；卡片外壳和留白仍可见；筛选抽屉没有真实可见地播放约 750ms 过渡。随后 `3df9074fa2b282df56f04ddce9de5602b50cbacc` 版本经用户复验确认最终静态布局正确，但动画过程仍为 `MANUAL FAIL`，表现为三类交互主要呈现起点和终点。

当前实现继续保持 `MAIN` 无框手风琴、`DETAIL`/`OTHER` 无框瀑布流和右侧筛选抽屉最终布局不变，仅修复可见插值过程：公共缓动从过度前冲的 `cubic-bezier(0.22, 1, 0.36, 1)` 调整为 `cubic-bezier(0.25, 0.1, 0.25, 1)`；`MAIN` 的 `flex-grow` 动画为 `700ms`；`DETAIL`/`OTHER` 的 transform 动画为 `600ms`；筛选抽屉保持 `width: 0px -> var(--drawer-width)` 与内部 `translateX/opacity`，并移除重复 mouse hover 监听。当前完整自动化为 `101/101 PASS`，新增隔离 Chrome 动画采样测试 `9/9 PASS`；动画机制记录为 `AUTOMATED PASS`，真实 Chrome 再次视觉复验为 `MANUAL PASS`。

真实 Chrome 重新加载后的二次视觉确认已由用户完成并记录为 `MANUAL PASS`。Codex 本轮未访问真实网站或控制浏览器。

## 当前状态

M3-B.2B 淘宝图片分类首次校准已实现并完成本地自动化验证 `76/76 PASS`。真实人工标注报告已被只读核验，61 条记录按安全 URL 精确去重后应为 60 个唯一候选；真实淘宝分类和噪声过滤仍记录为 `MANUAL FAILED`，本轮代码完成后等待原商品页复验。

M1 已于 2026-08-05 按冻结标准关闭。M2 生产代码已实现，本地自动化测试 `18/18` 通过，但 M2 人工复验和真实误判边界仍为 `NOT_RUN`，M2 尚未关闭。

M3-A 基础代码已实现并通过本地自动化回归，但其本地 Fixture、普通商品页、受限页面和真实下载人工验收仍为 `NOT_RUN`，M3-A 尚未关闭。

M3-B 图片采集工作台和淘宝保守适配器代码已实现，本地自动化总计 `40/40` 通过，但新版本 Chrome、Fixture 和真实淘宝商品页人工验证尚未执行，M3-B 尚未关闭。

M3-B.1 已迁移到 Chrome 原生 Side Panel。用户真实 Chrome 人工验收确认原生 Side Panel 打开和网页并排为 `PASS`；第 5 轮后 activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。当前真实淘宝页扫描结果为 `TAOBAO / 淘宝页面适配 / 主图0 / 详情图0 / 其他44`，因此真实淘宝分类为 `MANUAL FAILED`，真实淘宝噪声过滤为 `MANUAL FAILED`。

M3-B.2A 已实现“全部候选 / 标注模式”和 JSON 标注报告导出；用户已提供并完成真实 JSON 标注导出，状态为 `MANUAL PASS`。M3-B.2B 淘宝首次分类校准已根据该报告的最小 DOM 证据样本实现，但不宣布真实淘宝分类通过。

M3-B.2C 已完成真实 Chrome 人工验收封板：原天猫商品页 `MAIN` 5 张、`DETAIL` 17 张、跨商品推荐保持 `OTHER`；另有 3 个新天猫商品链接的主图和详情图分类均正确，未发现新的误分类。天猫跨商品通用性当前仅记录为 `MANUAL PASS（4个真实商品样本）`，不代表天猫全站所有店铺、版本和页面结构均已覆盖。

M3-B.2D 已根据一份真实淘宝标注报告完成富文本详情图结构校准，并完成此前两个 `DETAIL` 失败商品的用户真实 Chrome 复验；状态为 `IMPLEMENTED / AUTOMATED PASS / REAL TAOBAO MANUAL PASS`。淘宝全站永久通用性仍为 `NOT CLAIMED`，未声称所有淘宝 DOM 结构或全部 `OTHER` 候选已覆盖。

## 下一阶段优先级

1. M3-B 当前记录为 `IMPLEMENTED / AUTOMATED PASS / REAL CHROME MANUAL PASS / PUSH SUCCESS`；后续共享代码改动不得自动继承该真实 Chrome PASS，需按新分支重新记录回归状态。
2. 下一未完成里程碑：`M3-C.1A_JD_READONLY_DOM_CALIBRATION`，目标仅为京东桌面商品页 `https://item.jd.com/*` 的只读 DOM 校准准备。
3. 京东正式图片分类适配器、MAIN/DETAIL/OTHER 规则和 selector 冻结属于后续 `M3-C.1B`，必须等待用户导出真实京东校准样本后再开始。
4. 本轮不开始新的展示任务；如需处理新的图片可视高度或其他布局需求，应按独立任务重新定界。
5. 用户单独授权前，不关闭 M2、M3-A 或其他未满足冻结验收的旧阶段。

## 当前仍为 UNKNOWN

- 正式项目名称。
- 不同版本真实淘宝 DOM 与现有保守选择器的长期稳定性。
- 淘宝 M3-B.2D 富文本详情校准在更多跨商品页面的长期准确率；当前只记录此前两个失败商品修复回归通过。
- 其他平台的首期接入顺序和专属分类规则。
- 旧 Popup 资产与原生 Side Panel 的长期状态共享方式；当前 Side Panel 页面已成为工作台入口，旧 Popup 不再是工具栏默认入口。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权方式和交互方式。

## M3-B.1 人工验收状态：FAILED / NOT_RUN

- Chrome 原生 Side Panel 的打开和网页并排已为 `MANUAL PASS`；activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。
- 真实淘宝主图、详情图、Logo、推荐和广告分类准确性记录为 `MANUAL FAILED`；不得以本地 Fixture 或 Node 测试替代真实页面证据。
- 真实淘宝噪声过滤记录为 `MANUAL FAILED`。
- M3-B.2A 标注模式在真实 Chrome 中的逐项标注和 JSON 导出已为 `MANUAL PASS`；本轮首次分类校准重新复验仍为 `NOT_RUN`。
- MAIN/DETAIL/OTHER 六方向拖拽、卡片聚焦后的选择/预览、分类/筛选/选择/下载状态保留。
- Side Panel 顶部通知、空闲通知隐藏、错误关闭、扫描通信失败后的 busy 结束和受限页面错误可见性。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。

## 当前仍为 NOT_RUN

- 淘宝跨商品长期通用性；如后续抽测出现新 DOM 结构或误判，需独立标注校准。
- 本地 Fixture、淘宝真实页和除 M3-B.2C 已验 4 个天猫样本外的其他商品页人工交互。
- 单张、批量、部分失败和状态未确认的真实下载表现。
- 动态懒加载、其他网站兼容性、跨域 iframe、CSP、防盗链和大量图片页面性能。
- Chrome 具体版本、Windows 具体版本、多文件下载提示和“下载前询问保存位置”设置。
- M2 的 Popup/真实商品页人工复验与 M3-A 的原有人工验收项目。

## 范围约束

- 不进入后端、数据库、服务端存储/分析、AI 服务、服务器部署或运维。
- 不实现云端上传、评论下载、AI 评论分析、页面整改建议或商品监控。
- 不实现淘宝之外的平台专属适配器，不访问真实电商页面，不操作用户浏览器，不读取敏感登录信息。
- Manifest 权限当前为 `activeTab`、`scripting`、`downloads`、`sidePanel`，并仅新增淘宝/天猫 `optional_host_permissions`；仍无 `host_permissions`，不读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
