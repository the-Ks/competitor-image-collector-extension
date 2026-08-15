---
type: project-brain-current
project: "012"
status: "m4-c3br2-taobao-page-readiness-reconnect-implemented"
---

# 当前事实

## KNOWN: M4-C.3BR2 Taobao page readiness reconnect (2026-08-15)
- KNOWN: User reported a real Taobao item page occasionally appeared in Side Panel as platform `UNKNOWN`, mode `等待扫描`, page `尚未连接当前页面`, image count `0`, and unsupported-page copy even though the URL was a valid `item.taobao.com/item.htm` product page.
- KNOWN: `M4_C3BR_REAL_PAGE_DETECTION = FAIL`; `ROOT_CAUSE_AREA = TAB_PERMISSION_BRIDGE_READINESS_RACE`.
- CONFIRMED_BY_CODE: The first confirmed failure point was before selector extraction: page readiness, active tab URL readability, optional host permission state, and content-bridge availability were collapsed into the same unsupported-page path. A valid Taobao product URL could therefore be displayed as unsupported when the tab URL was temporarily unavailable or the content bridge was not ready.
- CONFIRMED_BY_CODE: Side Panel now preserves supported Taobao/Tmall page status as soon as `getCurrentPageStatus()` identifies an `AUTOSCAN_PRODUCT` URL. Bridge unavailable, permission unavailable, and page URL temporarily unreadable states are shown as connection/retry states instead of `当前页面暂不支持扫描`.
- CONFIRMED_BY_CODE: `scan-bridge.js` and the visible product-data bridge now ping first, inject only when needed, and retry bridge readiness with bounded delays `[0, 250, 500, 1000]`. Retry exhaustion returns stable reconnect reason codes and clears in-flight state.
- CONFIRMED_BY_CODE: Service Worker page status now reports anonymous readiness diagnostics: URL type, origin permission state, bridge ping state, reinjection flag, readyState, attempt count, generation, and final reason code. These diagnostics are rendered only inside `技术详情`.
- CONFIRMED_BY_CODE: Manual `重新扫描` can request only the current Taobao/Tmall page origin from the existing optional host permission set and only from the direct user gesture path. Automatic scans do not open permission prompts, and permission denial fails closed with a clear message.
- CONFIRMED_BY_CODE: Image scan and visible product-data reads remain independent. Manual rescan creates a new generation; stale tab, URL, product, bridge, and late responses remain rejected and cannot overwrite the current page.
- KNOWN: Validation for M4-C.3BR2: focused M4-A.5/M4-B/M4-C product-data tests `107/107 PASS`; full Node automation `300/300 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest diff is empty; static boundary scan found no new broad permissions, upload target, Cookie/Token/Storage/Profile reads, or cloud/network path.
- KNOWN: `M4_C3BR2_ROOT_CAUSE_IDENTIFIED = PASS`; `M4_C3BR2_SUPPORTED_URL_CLASSIFICATION = PASS`; `M4_C3BR2_CONTENT_BRIDGE_RECONNECT = PASS`; `M4_C3BR2_BOUNDED_RETRY = PASS`; `M4_C3BR2_SCAN_LOCK_RELEASE = PASS`; `M4_C3BR2_MANUAL_FORCE_RESCAN = PASS`; `M4_C3BR2_STALE_RESULT_ISOLATION = PASS`; `M4_C3BR2_IMAGE_PATH_REGRESSION = PASS`; `M4_C3BR2_PRODUCT_PATH_REGRESSION = PASS`; `M4_C3BR2_UPLOAD_REGRESSION = PASS`; `M4_C3BR2_REAL_CHROME_RETEST = NOT_RUN`.
- KNOWN: This task did not modify `D:\work\012-system`, selector contracts, `taobao-visible-product.v1`, product extraction semantics, image classification rules, JSON/download shape, local receiver API contract, multipart upload fields, Manifest permissions, Tmall/JD rules, automatic sync, backend/cloud sync, or remote configuration.
- KNOWN: `AUTO_SYNC = NOT_IMPLEMENTED`; `CLOUD_SYNC = NOT_IMPLEMENTED`; `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_THREE_ROUND_REAL_CHROME_RECONNECT_RETEST`.

## KNOWN: M4-C.3BR Taobao image permission and message port fix (2026-08-15)
- KNOWN: User real Chrome retest for M4-C.3B failed: product save succeeded, default main image selection showed 5 images, image upload result was `0/5`, local image download still worked, no `alicdn.com` optional permission prompt appeared, and Chrome reported `Unchecked runtime.lastError: The message port closed before a response was received.`
- KNOWN: `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = FAIL`; `ROOT_CAUSE_AREA = PERMISSION_AND_MESSAGE_PORT`.
- CONFIRMED_BY_CODE: Root cause was the old image permission order. Side Panel clicked `保存商品与图片`, sent a save-with-images message to Service Worker, and Service Worker called `chrome.permissions.request()` only after message delivery, live product read, and local product save. That lost the direct user gesture required for the optional `https://*.alicdn.com/*` permission prompt.
- CONFIRMED_BY_CODE: Root cause also included unsafe message-channel handling around the image upload path: progress `runtime.sendMessage` callbacks did not read `runtime.lastError`, and Side Panel image-save messaging did not map closed ports or unavailable Service Worker failures to stable reason codes.
- CONFIRMED_BY_CODE: New flow requests `https://*.alicdn.com/*` directly from the Side Panel click path before any save-with-images runtime message is sent. `重试失败图片` uses the same direct-click permission path. `不导入图片` and selected count `0` skip permission requests.
- CONFIRMED_BY_CODE: User denial or permission API failure now saves product text data with an empty image queue and displays `商品已保存，图片访问权限未授权`; it is not treated as local-system failure.
- CONFIRMED_BY_CODE: Service Worker no longer calls `chrome.permissions.request()` for image upload. It only checks `chrome.permissions.contains()` and fails image upload closed if permission is absent.
- CONFIRMED_BY_CODE: Side Panel maps image-upload messaging failures to stable safe codes including `IMAGE_UPLOAD_MESSAGE_PORT_CLOSED`, `IMAGE_UPLOAD_SERVICE_WORKER_UNAVAILABLE`, `IMAGE_UPLOAD_RESPONSE_INVALID`, and `IMAGE_UPLOAD_TIMEOUT`.
- CONFIRMED_BY_CODE: The save-with-images listener branch now responds exactly once through an async response wrapper, and best-effort progress callbacks read `chrome.runtime.lastError` to avoid unchecked runtime error noise.
- KNOWN: Focused M4-A.5/M4-B/M4-C image-upload tests are now `106/106 PASS`; full Node automation is now `293/293 PASS`.
- KNOWN: `M4_C3BR_PERMISSION_USER_GESTURE = PASS`; `M4_C3BR_MESSAGE_PORT_LIFECYCLE = PASS`; `M4_C3BR_RUNTIME_LAST_ERROR_HANDLING = PASS`; `M4_C3BR_EXISTING_UPLOAD_CONTRACT = PASS`; `M4_C3BR_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`.
- KNOWN: `AUTO_SYNC = NOT_IMPLEMENTED`; `CLOUD_SYNC = NOT_IMPLEMENTED`; `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_REAL_CHROME_IMAGE_UPLOAD_RETEST`.

## KNOWN: M4-C.3B Taobao selected image upload to local image library (2026-08-15)
- KNOWN: User authorized manual Taobao selected-image upload from the 012 extension to the local 012-system image library after the M4-C.2 product save path. Automatic sync, cloud sync, Tmall/JD image upload, and real Chrome validation remain out of scope for this implementation pass.
- CONFIRMED_BY_CODE: The local receiver image contract was verified read-only from `D:\work\012-system` commit `774d4dd9b7c0cf4204f7e32adfc36e3f2475a251`; this task did not modify `D:\work\012-system`.
- CONFIRMED_BY_CODE: Side Panel `商品数据` now keeps the existing product save/export flow and adds image-import scope controls for `仅主图（默认）`, `主图 + SKU 图`, `全部商品图片`, `手动选择`, and `不导入图片`.
- CONFIRMED_BY_CODE: Default image import selects reliable `MAIN` product images only. Generic/fallback images are excluded from default automatic scopes; manual mode reuses the existing image waterfall checkbox selection without mutating local image-download selection semantics.
- CONFIRMED_BY_CODE: The save-with-images path is Side Panel -> Service Worker -> current tab content bridge -> fresh live `taobao-visible-product.v1` product read -> local product save -> selected image binary fetch -> multipart image upload.
- CONFIRMED_BY_CODE: Image binary fetch is limited to HTTPS `*.alicdn.com` sources, uses `credentials: "omit"`, enforces allowed JPEG/PNG/WebP signatures and a `12MB` image ceiling, and requires only the added optional host permission `https://*.alicdn.com/*`.
- CONFIRMED_BY_CODE: Image upload posts multipart fields matching the receiver contract: `file`, `category`, `sort_order`, and `source_url`, with categories constrained to `main`, `sku`, `detail`, and `other`. The Service Worker does not manually set multipart `Content-Type`.
- CONFIRMED_BY_CODE: Upload concurrency is bounded at `2`; per-image progress is forwarded to Side Panel; partial image failures do not roll back the saved product or successful image uploads; failed images can be retried without re-uploading the full selection.
- CONFIRMED_BY_CODE: Duplicate images reported by the receiver with `created=false` are displayed as existing, not as failures. Stale tab, stale page identity, stale product id, permission denial, invalid image format, oversized image, fetch failure, upload failure, timeout, invalid response, and unsupported host all fail closed for image upload.
- CONFIRMED_BY_CODE: The image upload path does not send Cookie, Token, Authorization, Password, LocalStorage, SessionStorage, browser profile, DOM/HTML, XPath, dynamic class diagnostics, selector evidence, request-header logs, browser fingerprints, or cloud/backend credentials.
- KNOWN: Validation for M4-C.3B: focused M4-A.5/M4-B/M4-C.2/M4-C.3B product-data tests `98/98 PASS`; full Node automation `285/285 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; `git diff --check` passed before documentation closeout.
- KNOWN: `M4_C3B_DEFAULT_MAIN_SELECTION = PASS`; `M4_C3B_IMAGE_SCOPE_SELECTION = PASS`; `M4_C3B_BINARY_IMAGE_FETCH = PASS`; `M4_C3B_MULTIPART_UPLOAD = PASS`; `M4_C3B_BOUNDED_CONCURRENCY = PASS`; `M4_C3B_SERVER_DEDUP_RESPONSE = PASS`; `M4_C3B_PARTIAL_FAILURE = PASS`; `M4_C3B_FAILED_IMAGE_RETRY = PASS`; `M4_C3B_TAB_PRODUCT_ISOLATION = PASS`; `M4_C3B_IMAGE_SCAN_REGRESSION = PASS`; `M4_C3B_LOCAL_DOWNLOAD_REGRESSION = PASS`; `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`.
- KNOWN: `AUTO_SYNC = NOT_IMPLEMENTED`; `CLOUD_SYNC = NOT_IMPLEMENTED`; `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_REAL_CHROME_IMAGE_UPLOAD_RETEST`.

## KNOWN: M4-C.2 Taobao manual local system send (2026-08-15)
- KNOWN: User authorized a manual-only Taobao product save path from the 012 extension to the local 012-system receiver on `127.0.0.1:18012`; automatic sync, polling, cloud upload, Native Messaging, Tauri/App integration, image upload, Tmall/JD send, and price-change calculation remain out of scope.
- CONFIRMED_BY_CODE: Side Panel `商品数据` now adds `保存到本机系统` near the existing local JSON export action. The button remains disabled until a current Taobao `taobao-visible-product.v1` visible product report is ready, shows `正在保存` while a request is in flight, blocks double-click duplicates, and reports accepted vs unchanged responses separately.
- CONFIRMED_BY_CODE: The save path is Side Panel -> Service Worker -> current tab content bridge -> fresh live `taobao-visible-product.v1` read -> Service Worker POST. It does not send cached `state.productData`, does not change product fields, and keeps display/export/live-save payload semantics shared.
- CONFIRMED_BY_CODE: The Service Worker POST target is fixed to `http://127.0.0.1:18012/api/v1/local-connector/taobao/products`, uses `Content-Type: application/json`, `credentials: "omit"`, a bounded timeout, no `no-cors`, no health polling, no retry, a `65536` byte payload ceiling, and fail-closed handling for HTTP, timeout, connection, stale tab/product/page, oversized body, invalid payload, and invalid response cases.
- CONFIRMED_BY_CODE: Manifest host permissions add only `http://127.0.0.1/*`; code still locks the actual request to port `18012`. `http://localhost/*`, `http://0.0.0.0/*`, `http://*/*`, `https://*/*`, LAN IPs, public hosts, and `<all_urls>` were not added.
- CONFIRMED_BY_CODE: The local send path does not send Cookie, Token, Authorization, Password, LocalStorage, SessionStorage, browser profile, DOM/HTML, XPath, dynamic class diagnostics, selector evidence, images, image binary, request-header logs, or browser fingerprints.
- CONFIRMED_BY_CODE: Failure to save does not block image scanning, visible product display, local JSON export, or manual rescan. Tab switch, page refresh, product switch, stale responses, duplicate clicks, retry after failure, idempotent responses, and non-Taobao pages are covered by tests.
- CONFIRMED_BY_CODE: `D:\work\012-system` was used only as read-only contract evidence from commit `c926ab74c1dfcae1aa65b38bc8de2cad53aff3be`; this task did not modify that repository.
- KNOWN: Validation for M4-C.2: focused M4-A.5/M4-B/M4-C.2 product-data tests `92/92 PASS`; Manifest/image/JD/Tmall regression focus `115/115 PASS`; full Node automation `279/279 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permission check passed; production network scan found only the local-system fetch path; sensitive read scan found no Cookie/Storage/API reads.
- KNOWN: `M4_C2_MANUAL_LOCAL_SEND = PASS`; `M4_C2_LIVE_PAYLOAD_REUSE = PASS`; `M4_C2_LOOPBACK_PERMISSION = PASS`; `M4_C2_IDEMPOTENT_RESPONSE = PASS`; `M4_C2_FAILURE_CLOSED = PASS`; `M4_C2_TAB_PRODUCT_ISOLATION = PASS`; `M4_C2_EXPORT_REGRESSION = PASS`; `M4_C2_IMAGE_SCAN_REGRESSION = PASS`; `M4_C2_REAL_CHROME_END_TO_END = NOT_RUN`.
- KNOWN: `AUTO_SYNC = NOT_IMPLEMENTED`; `BACKGROUND_POLLING = NOT_IMPLEMENTED`; `TAURI_APP = NOT_IMPLEMENTED`; `TMALL_JD_SEND = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_MANUAL_LOCAL_SYSTEM_SAVE_RETEST`.

## KNOWN: M4-B.1R3 product read latency fix (2026-08-14)
- KNOWN: User real latency retest for M4-B.1R2 was a partial pass. The read-only video evidence was `7b8cf3e3-8c9a-413c-8aaf-458ce5022d0e.mp4`, size `14994946`, SHA-256 `00E734D6C572A102E8B81388F76894BC30716DF90F70A19460375B3FBD878FAF`, duration approximately `20.39s`. User clicked `重新扫描` around second `1.5`; image results appeared around second `3.5` and the image fast path passed; visible product data appeared around second `16.5`, so product-data latency still failed. The video was used only as read-only evidence and was not copied into Git.
- KNOWN: `M4_B1R2_IMAGE_FAST_PATH_REAL_RETEST = PASS`; `M4_B1R2_PRODUCT_DATA_LATENCY = FAIL`; `M4_B1R2_OVERALL_REAL_LATENCY_RETEST = PARTIAL_PASS`.
- CONFIRMED_BY_CODE: The first confirmed 15s product-data bottleneck was Side Panel scheduling: `refreshVisibleProductDataForScan()` awaited `refreshProductDataCalibrationDiagnostics()` before calling the live `taobao-visible-product.v1` visible export reader. That serialized the heavy calibration diagnostics DOM collection ahead of the display payload.
- CONFIRMED_BY_CODE: R3 sends the visible product-data read immediately after scan start and no longer waits for calibration diagnostics. The diagnostics request remains available and runs only as a background technical-detail update after the visible payload path returns.
- CONFIRMED_BY_CODE: The visible product-data reader now relies on the Service Worker/current-tab bridge to fail closed for unsupported pages and stale identity, then backfills Side Panel product identity from the accepted `taobao-visible-product.v1` report. It does not require a fresh calibration summary before the first display read.
- CONFIRMED_BY_CODE: The visible-product content bridge path now reuses/pings an existing product-data bridge before injection, avoiding unconditional reinjection when the bridge is already alive.
- CONFIRMED_BY_CODE: The image fast path remains unchanged in production ordering and still sends image scanning before product-data reads. M3-B.1 image-workbench focused regression is `81/81 PASS`.
- CONFIRMED_BY_CODE: Product extraction semantics, selector contract/schema, JSON download shape/path, current product-data UI colors/layout, Manifest permissions, Tmall/JD logic, backend/upload/network behavior, Cookie/Token/Storage/Profile behavior, and image discovery/classification rules were not intentionally changed.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `85/85 PASS`; focused M3-B.1 image-workbench tests are `81/81 PASS`; full Node automation is `272/272 PASS`.
- KNOWN: `M4_B1R3_PRODUCT_LATENCY_ROOT_CAUSE_IDENTIFIED = PASS`; `M4_B1R3_IMMEDIATE_FIRST_READ = PASS`; `M4_B1R3_UNCONDITIONAL_WAIT_REMOVED = PASS`; `M4_B1R3_SINGLE_READ_PER_IDENTITY = PASS`; `M4_B1R3_BOUNDED_RETRY = PASS`; `M4_B1R3_EXTRACTION_PARITY = PASS`; `M4_B1R3_IMAGE_PATH_UNCHANGED = PASS`; `M4_B1R3_REAL_LATENCY_RETEST = NOT_RUN`.
- KNOWN: User has authorized future Taobao backend integration only, but this R3 task did not implement backend work. `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`; `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`; `NEXT = WAITING_FOR_SINGLE_PRODUCT_LATENCY_RETEST`.

## KNOWN: M4-B.1R2 scan performance regression fix (2026-08-14)
- KNOWN: User real latency retest for M4-B.1R1 failed. The read-only video evidence was `afa92e5a-3071-4dc2-a2ba-19c65575387a.mp4`, size `14233014`, SHA-256 `226CCBD8FF90845B763BB61B05EEA7C3E713886EA9802EE1185199A3DED43ADF`, duration approximately `19.97s`. Image results appeared around video second `9`, visible product data appeared around `16-17`, and image scan was slower than the known-good `330253c29b140058d71d727f952952828b27a0cf` version. The video was used only as read-only evidence and was not copied into Git.
- KNOWN: `M4_B1R1_REAL_LATENCY_RETEST = FAIL`; `M4_B1R1_IMAGE_SCAN_PERFORMANCE = REGRESSION`.
- CONFIRMED_BY_CODE: Root cause was the R1 Side Panel scheduling change from `PAGE_STATUS -> SCAN_AUTHORIZED_TAB -> PRODUCT_DATA_CALIBRATION` to `PAGE_STATUS -> PRODUCT_DATA_CALIBRATION -> SCAN_AUTHORIZED_TAB`, combined with a single scan-level in-flight gate. On real Taobao pages the heavier visible-product DOM read could queue before the image fast path, so `商品数据优先` did not produce visible benefit and image results were delayed.
- CONFIRMED_BY_CODE: R2 restores the image fast path by starting image scanning immediately after page status and before visible product-data reads. Image results render as soon as they return and no longer wait for visible product data.
- CONFIRMED_BY_CODE: Visible product-data reads now use a separate in-flight state from image scans. Product results render as soon as they return and image/product failures remain isolated.
- CONFIRMED_BY_CODE: Same-page automatic triggers coalesce while page-status precheck is still pending, but image and visible product work are coalesced separately. Manual `重新扫描` still forces one new image read and one new visible product read.
- CONFIRMED_BY_CODE: Page refresh, product switch, tab switch, scan generation, tab identity, and product id guards continue to reject late image or product results from stale pages.
- CONFIRMED_BY_CODE: No product field extraction/mapping, selector contract/schema, JSON shape/download path, UI layout/color, Manifest permission, Tmall/JD logic, backend/upload, network request, Cookie/Token/Storage/Profile behavior, or image classification rule was intentionally changed.
- KNOWN: Focused M3-B.1 image-workbench test is `81/81 PASS`; focused M4-A.5/M4-B product-data test is `84/84 PASS`; full Node automation is `271/271 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed.
- KNOWN: `M4_B1R2_ROOT_CAUSE_IDENTIFIED = PASS`; `M4_B1R2_IMAGE_FAST_PATH_RESTORED = PASS`; `M4_B1R2_PRODUCT_IMAGE_LOCK_SEPARATION = PASS`; `M4_B1R2_DUPLICATE_SCAN_CONTROL = PASS`; `M4_B1R2_NO_UNCONDITIONAL_LONG_DELAY = PASS`; `M4_B1R2_STALE_RESULT_ISOLATION = PASS`; `M4_B1R2_REAL_LATENCY_RETEST = NOT_RUN`.
- KNOWN: User has authorized future Taobao backend integration only, but this R2 task did not implement backend work. `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`; `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `M4_C_EXECUTION = BLOCKED_BY_REAL_LATENCY_RETEST`; `NEXT = WAITING_FOR_SINGLE_REAL_LATENCY_RETEST`.

## KNOWN: M4-B.1R1 product-first scan performance closeout (2026-08-14)
- KNOWN: User confirmed the M4-B.1R real UI retest passed: product data display was complete, visual color/hierarchy was acceptable, the three legacy modules were removed, and diagnostics were no longer on the main `商品数据` surface. The remaining user-visible issue was scan waiting time.
- CONFIRMED_BY_CODE: Side Panel scan scheduling now starts visible product-data reading as a high-priority task independent from image material scanning. A valid `taobao-visible-product.v1` report can render immediately while image scanning continues in the background.
- CONFIRMED_BY_CODE: Image scanning and product-data reading are non-blocking in both directions: image counts can update when product-data reading fails, and visible product data can display when image scanning fails.
- CONFIRMED_BY_CODE: Same-page automatic scan triggers are coalesced by an in-flight key using tab identity, page URL, platform, and product id; switching to the `商品数据` tab does not start another scan; clicking the existing `重新扫描` action still forces a new full scan.
- CONFIRMED_BY_CODE: Page/product switching and late results remain guarded by scan generation, tab identity, and product id. Old visible product reports are cleared or rejected instead of overwriting the current product.
- CONFIRMED_BY_CODE: Product-data status copy no longer says `商品数据未校准`. It now distinguishes `正在读取商品数据…`, `商品数据已读取`, and `当前页面未读取到商品数据` without treating image scan state as product-data state.
- CONFIRMED_BY_CODE: Product field extraction, selector contract/schema, JSON shape/download path, B.1R visual layout and colors, Manifest permissions, Tmall/JD/image-classification behavior, backend/upload boundary, and network behavior were not intentionally changed.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `80/80 PASS`; full Node automation is now `267/267 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed.
- KNOWN: `M4_B1R1_PRODUCT_FIRST_RENDER = PASS`; `M4_B1R1_IMAGE_SCAN_NON_BLOCKING = PASS`; `M4_B1R1_DUPLICATE_SCAN_COALESCING = PASS`; `M4_B1R1_MANUAL_RESCAN_FORCE_REFRESH = PASS`; `M4_B1R1_STALE_RESULT_ISOLATION = PASS`; `M4_B1R1_PRODUCT_STATUS_COPY = PASS`; `M4_B1R1_REAL_LATENCY_RETEST = NOT_RUN`.
- KNOWN: `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `NETWORK_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_REAL_LATENCY_RETEST`.

## KNOWN: M4-B.1R product data UI cleanup (2026-08-14)
- CONFIRMED_BY_CODE: Side Panel `商品数据` main interface now keeps only the `当前商品数据` section and the `导出商品数据` action/note. The old placeholder modules `商品相关`, `商品参数`, and `评论` were removed from the main panel without removing parameters or current visible reviews inside `当前商品数据`.
- CONFIRMED_BY_CODE: Development diagnostics moved out of the main product-data panel. `淘宝候选定位诊断` now renders under the existing top `技术详情`, and `导出校准证据` remains available from that same technical details area.
- CONFIRMED_BY_CODE: `当前商品数据` visual hierarchy now uses the existing dark Workbench style: current price is highlighted in Taobao orange, original price is subdued in a dark card, sales/review state render as compact chips, promotions use an orange-accent list, and parameters use dark bordered cards with gray names and white values. Long title, parameter, promotion, and review text remains wrapped, and parameter/price grids collapse to one column on narrow screens.
- CONFIRMED_BY_CODE: The display/export shared `taobao-visible-product.v1` payload path, stale generation/tab/product isolation, JSON export button, selector contract, schema, extraction semantics, Manifest permissions, download path, backend/upload boundary, Tmall/JD/image-classification behavior, and safe `textContent` rendering remain unchanged.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `75/75 PASS`; full Node automation is now `262/262 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed.
- KNOWN: `M4_B1R_LEGACY_MODULE_REMOVAL = PASS`; `M4_B1R_DIAGNOSTICS_MOVED_TO_TECH_DETAILS = PASS`; `M4_B1R_PRODUCT_VISUAL_HIERARCHY = PASS`; `M4_B1R_DATA_DISPLAY_REGRESSION = PASS`; `M4_B1R_PRODUCT_EXPORT_REGRESSION = PASS`; `M4_B1R_REAL_UI_RETEST = NOT_RUN`.
- KNOWN: `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `NETWORK_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_REAL_UI_SCREENSHOT`.

## KNOWN: M4-B.1 Taobao visible product data visualization (2026-08-14)
- KNOWN: User confirmed the latest real local Taobao product JSON export `taobao-visible-product.v1` passed manual review: 14 parameters had correct name/value direction, visible sales was present, true promotions were preserved while price-role labels were excluded, current/original price display and two visible review contents were correct, product URL was cleaned, and no DOM/XPath/dynamic class/Cookie/Token/Storage payload was present.
- KNOWN: Codex did not copy, commit, or quote the real JSON payload or real product content; the real export was used only as user-provided closeout evidence for M4-BR3 and M4-B local export.
- CONFIRMED_BY_CODE: Side Panel `商品数据` now includes a `当前商品数据` section that renders the same live `taobao-visible-product.v1` payload used by local JSON export. It shows title, store, current price, original price, sales, promotions, parameters, review state, and current visible review text without a second extraction or mapping path.
- CONFIRMED_BY_CODE: Missing store/original price/sales/promotions display as `页面未显示`; empty visible reviews display as `页面暂无评价`; parameters render as `参数名：参数值`; page text is rendered through DOM node creation and `textContent`, not `innerHTML`.
- CONFIRMED_BY_CODE: Scan start, clear, product switch, stale tab/product reports, and late visible-product reads clear or reject old display data using the existing generation/tab/product identity boundary. Clicking `导出商品数据` still performs a fresh current-page read and then updates the display with that same report before local download.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `74/74 PASS`; full Node automation is now `261/261 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed. Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- KNOWN: `M4_BR3_REAL_PRODUCT_JSON_RETEST = PASS`; `M4_B_LOCAL_PRODUCT_EXPORT = PASS`; `M4_B_LOCAL_EXPORT_CLOSED = true`; `M4_B1_VISIBLE_PRODUCT_PANEL = PASS`; `M4_B1_DISPLAY_EXPORT_SHARED_PAYLOAD = PASS`; `M4_B1_NULL_STATE_DISPLAY = PASS`; `M4_B1_TAB_AND_PRODUCT_ISOLATION = PASS`; `M4_B1_REAL_UI_RETEST = NOT_RUN`.
- KNOWN: `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `NETWORK_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_REAL_UI_SCREENSHOT`.
## KNOWN: M4-BR3 final Taobao visible field mapping fix (2026-08-14)
- KNOWN: User reported a second real Taobao local JSON retest where price display, original price display, comments, canonical product URL, and privacy boundary remained correct, but final visible-field mapping still had three defects: all parameters were reversed, `sales_display` was `null` despite visible sales, and price role labels such as pure post-discount/pre-discount labels could leak into `promotion_texts`.
- KNOWN: The named real export file `taobao-product-1056590237955-20260814030952.json` was not found in the allowed non-recursive search locations under Project 012 diagnostics and the current user's Downloads root. Codex did not broaden the search, copy the file into Git, or commit any real product JSON.
- CONFIRMED_BY_CODE: M4-BR3 keeps the existing `taobao-visible-product.v1` schema, `taobao-selector-contract.v1`, local download flow, Manifest permissions, image/JD/Tmall modules, current price export, original price export, and review export unchanged in behavior.
- CONFIRMED_BY_CODE: Parameter export now maps by structural class family within each `PARAM_ITEM`: ordinary `generalParamsInfoItemTitle--` is the parameter name and `generalParamsInfoItemSubTitle--` is the value; emphasis `emphasisParamsInfoItemTitle--` is the value and `emphasisParamsInfoItemSubTitle--` is the name. It does not use global arrays, text guessing, or cross-item pairing.
- CONFIRMED_BY_CODE: `product.sales_display` now extracts only a bounded sales phrase anchored by visible sales markers from the current product root, including when the selected candidate is an oversized container. Non-sales counts such as comments, add-to-cart interest, shipping, buttons, title, and price text are not exported as sales.
- CONFIRMED_BY_CODE: `product.promotion_texts` now keeps true promotion statements while excluding pure price-role labels already represented by current/original price fields. Parent/child duplicate collapse, current-product boundary, and page-order de-duplication remain in place.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `69/69 PASS`; full Node automation is now `256/256 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed. Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- KNOWN: `M4_BR3_EMPHASIS_PARAMETER_MAPPING = PASS`; `M4_BR3_GENERAL_PARAMETER_MAPPING = PASS`; `M4_BR3_MINIMAL_SALES_EXTRACTION = PASS`; `M4_BR3_PRICE_LABEL_PROMOTION_EXCLUSION = PASS`; `M4_BR3_PRICE_REGRESSION = PASS`; `M4_BR3_REVIEW_REGRESSION = PASS`.
- KNOWN: `SELECTOR_CONTRACT_CHANGED = false`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_PRODUCT_JSON_REEXPORT`.

## KNOWN: M4-BR2 structural params, sales, and promotion tightening (2026-08-14)
- KNOWN: User reported that the BR1 real Taobao JSON retest passed for current price display, original price display, review body de-duplication, canonical product URL, and privacy boundary, but still exposed two narrow defects: mixed parameter layouts could still produce reversed `name`/`value`, and sales/promotion extraction could capture oversized ancestor containers.
- KNOWN: The named real export file `taobao-product-1056590237955-20260814022516.json` was not found in the allowed non-recursive search locations under Project 012 diagnostics and the current user's Downloads root. Codex did not broaden the search, copy the file into Git, or commit any real product JSON.
- CONFIRMED_BY_CODE: M4-BR2 keeps the existing `taobao-visible-product.v1` schema, `taobao-selector-contract.v1`, local download flow, Manifest permissions, image/JD/Tmall modules, price export, and review export unchanged in behavior.
- CONFIRMED_BY_CODE: Parameter export now pairs each `PARAM_ITEM` locally. It supports mixed ordinary and emphasis parameter structures on the same page, preserves page order, avoids global name/value swapping, does not cross parameter items, and skips a single unpaired item rather than exporting an unsafe reversed pair.
- CONFIRMED_BY_CODE: `product.sales_display` now accepts only a current-product minimal sales node. If only a large ancestor container contains sales text plus title, price, promotion, purchase, shipping, review, or other field text, sales exports as `null` instead of exporting the container.
- CONFIRMED_BY_CODE: `product.promotion_texts` now keeps complete current-product promotion statements, collapses parent/child duplicate fragments, excludes title, price nodes, sales, review, shipping, purchase/favorite/button text, recommendation text, and oversized wrappers, and preserves first-seen page order.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `66/66 PASS`; full Node automation is now `253/253 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed. Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- KNOWN: `M4_BR2_MIXED_PARAMETER_MAPPING = PASS`; `M4_BR2_ITEM_LOCAL_PAIRING = PASS`; `M4_BR2_MINIMAL_SALES_TEXT = PASS`; `M4_BR2_PROMOTION_BOUNDARY = PASS`; `M4_BR2_PRICE_REGRESSION = PASS`; `M4_BR2_REVIEW_REGRESSION = PASS`.
- KNOWN: `SELECTOR_CONTRACT_CHANGED = false`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SINGLE_PRODUCT_JSON_REEXPORT`.

## KNOWN: M4-BR1 visible Taobao export mapping fix (2026-08-14)
- KNOWN: User reported that the first real local Taobao product JSON export succeeded but exposed four mapping defects: parameter name/value direction was reversed, repeated visible review body text was exported more than once, original price display lost the visible role/currency text, and visible sales/promotion text was missing.
- KNOWN: The named real export file `taobao-product-1055488863462-20260814014159.json` was not found in the allowed non-recursive search locations (`D:\work\012\diagnostics`, `D:\work\012\.diagnostics`, `D:\work\_diagnostics\012`, and `C:\Users\25308\Downloads`). Codex did not broaden the search, copy the file into Git, or commit any real product JSON.
- CONFIRMED_BY_CODE: M4-BR1 fixes the export mapping layer only. It does not change `taobao-selector-contract.v1`, selector freeze logic, calibration evidence export, Manifest permissions, image/JD/Tmall logic, downloads architecture, or backend/upload behavior.
- CONFIRMED_BY_CODE: Parameter export now pairs values within each parameter item in page order and maps the page-visible parameter label/value direction correctly without crossing parameter rows or guessing from specific parameter text.
- CONFIRMED_BY_CODE: Review export now groups visible review content by review item, prefers the most specific content node when parent/child nodes repeat the same text, keeps first-seen order, and performs stable final text de-duplication without exporting review identity, avatar, user id, or profile data.
- CONFIRMED_BY_CODE: `current_price_display` and `original_price_display` now preserve their own visible display text independently, including visible role labels, currency symbols, and starting-price suffixes where present. Missing original price remains `null`; no numeric conversion, final-price inference, or SKU transaction-price inference was added.
- CONFIRMED_BY_CODE: `product.sales_display` now uses the current product's visible sales node when available, and `product.promotion_texts` now exports current-product price-area/public promotion text in page order with stable de-duplication. Recommendation product sales/promotion text remains excluded.
- CONFIRMED_BY_CODE: Export privacy validation still rejects Cookie, Token, Storage, DOM, XPath, class/className, evidence, score, fingerprint, candidate diagnostics, full HTML, page text, and script markup.
- KNOWN: Focused M4-A.5/M4-B product-data tests are now `63/63 PASS`; full Node automation is now `250/250 PASS`; JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed. Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- KNOWN: `M4_BR1_PARAMETER_MAPPING = PASS`; `M4_BR1_REVIEW_DEDUPLICATION = PASS`; `M4_BR1_PRICE_DISPLAY_PRESERVATION = PASS`; `M4_BR1_SALES_EXPORT = PASS`; `M4_BR1_PROMOTION_EXPORT = PASS`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- KNOWN: `SELECTOR_CONTRACT_CHANGED = false`; `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_SAME_PRODUCT_JSON_REEXPORT`.

## KNOWN: M4-B Taobao visible product data local JSON export (2026-08-14)
- KNOWN: User explicitly authorized `M4-B：启用淘宝页面可见商品数据的本地 JSON 导出` after the M4-A.6 Taobao selector contract freeze and the user-confirmed frozen-contract real retest.
- KNOWN: Starting branch was `codex/m4-a6-taobao-selector-freeze` at `174d4ef91a0157cf3bbd273dfd88b662ca8388ac`; implementation branch is `codex/m4-b-taobao-local-product-export`.
- KNOWN: User product decision for M4-B is: “页面展示什么，就采集什么，不推算最终成交价，不把简单事情复杂化.”
- KNOWN: Three frozen-contract Taobao calibration reports were verified read-only outside the repo and not copied into Git: `product-data-calibration-20260813091749.json` (`179847`, SHA-256 `9B6F9FF55A61251BDC84D336473A266747CD24DEF4398B1B5D45E16680057902`), `product-data-calibration-20260813093025.json` (`195736`, SHA-256 `8270CAB7FCBFAD68AE04D82665CAE3D7E027CF843326A7DD03B35CCB84310180`), and `product-data-calibration-20260813093637.json` (`159153`, SHA-256 `B8380D536A9156E08902D012A6CBE6A664E47D3A428B12471FAC31B0A1FBF9B0`).
- KNOWN: The three reports are distinct Taobao product ids `939060516605`, `1057961452815`, and `1069676659644`; their historical JSON contents still show the old M4-A.6 runtime field `frozen_contract_real_retest = NOT_RUN`, and M4-B does not modify those original JSON files.
- CONFIRMED_BY_CODE: New formal local export schema is `taobao-visible-product.v1`, `reportType = PROJECT_012_PRODUCT_DATA_EXPORT`, and `source = VISIBLE_PAGE`.
- CONFIRMED_BY_CODE: Export scope is only frozen Taobao item pages with a valid numeric product id. Export canonical URL is reduced to `https://item.taobao.com/item.htm?id={product_id}`; query, fragment, username, password, full DOM, XPath, class tokens, evidence ids, scores, fingerprints, raw HTML, page text, cookies, tokens, LocalStorage, SessionStorage, browser profile data, and backend identifiers are not exported.
- CONFIRMED_BY_CODE: Visible product export reads fresh data from the current page through the Service Worker/content bridge at export time instead of reusing stale Side Panel snapshots.
- CONFIRMED_BY_CODE: Required visible fields are title and current price display. Starting prices such as `¥88起` are preserved exactly as visible text. Original price is exported only when visibly and structurally paired; missing original price is exported as `null`, not synthesized.
- CONFIRMED_BY_CODE: Product parameters export visible name/value pairs only when the frozen params structure remains supported; empty reviews and visible review contents are represented without exporting identity, avatar, user id, or profile data.
- CONFIRMED_BY_CODE: Side Panel product-data diagnostics now show the frozen contract as real-retested and the local visible JSON export as available. Clicking `导出商品数据` first requests a fresh visible product report, verifies generation/tab/product identity, then uses the existing downloads permission to save `taobao-product-{product_id}-{timestamp}.json`.
- CONFIRMED_BY_CODE: M4-B remains local-export only. It does not connect `D:\work\012-system`, implement backend upload, introduce network requests or telemetry, add Manifest permissions, push data remotely, or access real Taobao/Chrome from Codex.
- KNOWN: Automated validation for this implementation is focused M4-A.5/M4-B product-data tests `59/59 PASS` and full Node automation `246/246 PASS`; JavaScript syntax checks, Manifest permission contract, privacy/safety scans, and `git diff --check` passed before commit.
- KNOWN: Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; `optional_host_permissions` remain `*://*.taobao.com/*`, `*://*.tmall.com/*`, and `https://item.jd.com/*`.
- KNOWN: `M4_B_TAOBAO_VISIBLE_PRODUCT_EXPORT = PASS`; `FROZEN_CONTRACT_REAL_RETEST = PASS`; `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`; `STARTING_PRICE_EXPORT = PASS`; `CURRENT_ORIGINAL_PRICE_EXPORT = PASS`; `PARAM_EXPORT = PASS`; `REVIEW_STATE_EXPORT = PASS`; `TAB_AND_PRODUCT_ISOLATION = PASS`.
- KNOWN: `BACKEND_UPLOAD = NOT_IMPLEMENTED`; `NETWORK_UPLOAD = NOT_IMPLEMENTED`; `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_LOCAL_PRODUCT_JSON_REAL_CHECK`.
- UNKNOWN: The first real `taobao-product-{id}-{timestamp}.json` exported from the user’s Chrome after this implementation has not yet been reviewed by Codex.

## KNOWN: M4-A.6 Taobao selector freeze implementation (2026-08-13)
- KNOWN: User explicitly authorized `M4-A.6：实施淘宝 selector freeze，并建立冻结后真实回归门禁` after M4-A.5R5 judged product, params, reviews, and overall Taobao freeze readiness as `ELIGIBLE`.
- KNOWN: Starting branch was `codex/m4-a5r5-taobao-freeze-readiness-review` at `634e0dcd259fdf8819fde9bb28284ee2d10b8d3b`; implementation branch is `codex/m4-a6-taobao-selector-freeze`.
- CONFIRMED_BY_CODE: Taobao selector contract version is `taobao-selector-contract.v1`; contract source audit is `M4-A.5R5`; contract status is `FROZEN`; post-freeze real Chrome retest remains `NOT_RUN`.
- CONFIRMED_BY_CODE: Contract scope is only `platform = TAOBAO`, `host = item.taobao.com`, `pathname = /item.htm`, with a valid numeric product id. It does not apply to Taobao search/shop/order/login/risk pages, Tmall, JD, or other sites.
- CONFIRMED_BY_CODE: Frozen domains are product, params, and reviews. `REAL_SELECTOR_FROZEN = true` only when all three domain flags are true under the known Taobao contract.
- CONFIRMED_BY_CODE: Product domain freezes structural roles for `PRODUCT_ROOT`, `PRODUCT_TITLE`, `PRODUCT_PRICE`, conditional `PRODUCT_ORIGINAL_PRICE`, diagnostic store/sales/stock fields, `PRICE_GROUP`, `PRICE_ATOM`, `PRICE_ROLE`, and `PRICE_STRUCTURE_TYPE`.
- CONFIRMED_BY_CODE: Params domain freezes `PARAMS_ROOT`, `PARAM_ITEM`, `PARAM_NAME`, and `PARAM_VALUE` with in-item one-to-one pairing, no cross-item pairing, and count-mismatch fail-closed behavior.
- CONFIRMED_BY_CODE: Reviews domain freezes `REVIEWS_ROOT`, optional `REVIEWS_SUMMARY`, conditional repeating `REVIEW_ITEM`/`REVIEW_CONTENT`, conditional `REVIEWS_EMPTY_STATE`, and mutually exclusive `PRESENT_WITH_ITEMS` / `PRESENT_EMPTY` states.
- CONFIRMED_BY_CODE: The contract freezes stable structure, role relationships, class-prefix families, semantic evidence, uniqueness boundaries, and fail-closed reason codes. It does not freeze dynamic class suffixes, product ids, prices, titles, store names, activity text, parameter text, review text, DOM paths, XPath, or raw HTML.
- CONFIRMED_BY_CODE: Ordinary single current price, regular promotional current/original price, and compound activity current/original price continue to use the existing generic price atom and role-pairing model. Original price remains conditional and is not synthesized when absent.
- CONFIRMED_BY_CODE: Unknown multi-price, range, multi-SKU, unresolved original-price label, unsafe price role, params conflict, reviews empty/list conflict, traversal truncation, privacy failure, and unknown contract version remain fail-closed. Frozen parsing does not fall back to loose candidate results.
- CONFIRMED_BY_CODE: New diagnostics distinguish `candidate_plan_real_validation = PASS` from `frozen_contract_real_retest = NOT_RUN`. Frozen selector flags can be true while trusted product-data export remains closed.
- CONFIRMED_BY_CODE: Side Panel product-data diagnostics show `冻结合同：淘宝 v1`, `冻结状态：已冻结`, `候选真实审查：已通过`, `冻结后真实复验：待完成`, and `可信商品数据：未开放`, without showing real prices, full titles, activity body, comments, full class names, DOM, XPath, or fingerprints.
- CONFIRMED_BY_CODE: Trusted product-data export remains closed with `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED_PENDING_FROZEN_CONTRACT_RETEST`; existing anonymous calibration evidence export remains available.
- KNOWN: Automated validation for this implementation is `node --test tests\m4-a5-product-data-calibration.test.js = 53/53 PASS` and `node --test tests\*.js = 240/240 PASS`; JavaScript syntax checks, Manifest permission contract, and `git diff --check` passed before commit.
- KNOWN: Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; `optional_host_permissions` remain Taobao/Tmall/JD existing scopes only.
- KNOWN: This round did not access real Taobao or real Chrome, did not open trusted product-data export, did not modify `D:\work\012-system` or `D:\work\014`, did not freeze Tmall/JD, and did not enter M4-B.
- KNOWN: `M4_A6_TAOBAO_SELECTOR_CONTRACT = PASS`; `M4_A6_PRODUCT_SELECTOR_FREEZE = PASS`; `M4_A6_PARAMS_SELECTOR_FREEZE = PASS`; `M4_A6_REVIEWS_SELECTOR_FREEZE = PASS`; `M4_A6_REAL_SELECTOR_FREEZE = PASS`; `M4_A6_PLATFORM_ISOLATION = PASS`; `M4_A6_FAIL_CLOSED = PASS`; `M4_A6_DIAGNOSTIC_UI = PASS`.
- KNOWN: `CANDIDATE_PLAN_REAL_VALIDATION = PASS`; `FROZEN_CONTRACT_REAL_RETEST = NOT_RUN`; `M4_B = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_THREE_SAMPLE_FROZEN_CONTRACT_RETEST`.

## KNOWN: M4-A.5R5 Taobao three-sample closeout and selector freeze readiness review (2026-08-13)
- KNOWN: R5 review branch is `codex/m4-a5r5-taobao-freeze-readiness-review`, created from `codex/m4-a5r4-1-original-price-compound-atom` at `c50594445642cdce1bc193b19573505bec5897c0`.
- KNOWN: This round was evidence review and documentation only: no production code, tests, Manifest, Service Worker, Side Panel behavior, selector profile, `012-system`, `014`, raw JSON, Chrome control, Taobao access, push, PR, merge, rebase, reset, stash, or remote modification.
- KNOWN: Four real Taobao product-data calibration JSON files were accessible read-only outside the repository and were not modified, copied into Git, or committed: `product-data-calibration-20260813023731.json` (`162906`, SHA-256 `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7`), `product-data-calibration-20260813034425.json` (`180150`, SHA-256 `67BB7F1E763B34BC31DDCF77B971F545640B1B36312853682AA25C5AECCAA8F9`), `product-data-calibration-20260813055238.json` (`143614`, SHA-256 `294FE878D202C9EB261C8EBF14FF0D756477381F68A268AAD19F7AD4B818F80F`), and `product-data-calibration-20260813072235.json` (`143710`, SHA-256 `1999519984E736E4EBA9037D11D7BDC8FD763F583D78F6EECF4FF2F2779F7263`).
- KNOWN: The three success samples are distinct product ids `939060516605`, `1057961452815`, and `1069676659644`; the `20260813055238` report is the pre-fix failure evidence for the same third product and is not a fourth success sample.
- KNOWN: R4.1 real Chrome retest is now recorded as `PASS` based on the final third-product export: current price is supported, original price is supported with selected evidence `E678-OP1`, `clusterResolutionReason = ORIGINAL_PRICE_LABEL_PAIRED`, `priceStructureType = CURRENT_AND_ORIGINAL_PRICE`, params remain `16/16/16`, reviews remain `PRESENT_EMPTY`, privacy validation passes, traversal is not truncated, and selector frozen flags remain false.
- KNOWN: The pre/post causal check for product `1069676659644` is `PASS`: original price changed from `PRICE_LABEL_WITHOUT_ATOM` with `0` logical candidates to `SUPPORTED` with `1` logical candidate, while current price, params, reviews, privacy, traversal, and frozen flags did not regress.
- KNOWN: Three-sample matrix covers ordinary single current price, regular promotional current/original price, and compound activity current/original price; `PRODUCT_ROOT`, `PRODUCT_TITLE`, and `PRODUCT_PRICE` are supported with one selected/logical candidate across the three success samples.
- KNOWN: `PRODUCT_ORIGINAL_PRICE` is a conditional role: it is correctly `INSUFFICIENT_EVIDENCE` for the ordinary single-price sample and `SUPPORTED` for the two original-price samples; current and original price evidence ids are distinct where both exist.
- KNOWN: Params are supported across all three samples with paired item/name/value counts of `5/5/5`, `17/17/17`, and `16/16/16`; reviews cover two non-empty samples and one empty-state sample with `reviewsState` matching the candidate result.
- KNOWN: Privacy validation passes with `0` violations in all reviewed reports; `element_counts.traversalTruncated = false` in all reviewed reports. Section evidence export may be budget-truncated, but traversal and candidate-resolution counts were not truncated.
- INFERRED: `STORE_INDEPENDENCE = UNKNOWN`; the safe reports prove distinct product ids, but do not provide a committed privacy-safe proof that all three products are from different stores. This does not block the current readiness decision because store identity is not an existing required freeze domain.
- KNOWN: Field boundary for this review is `REQUIRED = PRODUCT_ROOT, PRODUCT_TITLE, PRODUCT_PRICE, PARAMS_ROOT, PARAM_ITEM, PARAM_NAME, PARAM_VALUE, REVIEWS_ROOT, and reviews-state-specific roles`; `CONDITIONAL = PRODUCT_ORIGINAL_PRICE, REVIEW_ITEM/REVIEW_CONTENT for non-empty reviews, REVIEWS_EMPTY_STATE for empty reviews`; `OPTIONAL = REVIEWS_SUMMARY and store diagnostics`; `DIAGNOSTIC_ONLY = PRODUCT_SALES, PRODUCT_STOCK, STORE_FIELD, section evidence budget flags, visible/rendered counts, score margins, and class-prefix family diagnostics`.
- KNOWN: `TAOBAO_PRODUCT_SELECTOR_FREEZE_READINESS = ELIGIBLE`; `TAOBAO_PARAMS_SELECTOR_FREEZE_READINESS = ELIGIBLE`; `TAOBAO_REVIEWS_SELECTOR_FREEZE_READINESS = ELIGIBLE`; `TAOBAO_OVERALL_FREEZE_READINESS = ELIGIBLE`.
- KNOWN: `M4_A5_THREE_SAMPLE_CLOSEOUT = PASS`; `R4_1_REAL_CHROME_RETEST = PASS`; `PRE_FIX_POST_FIX_CAUSAL_CHECK = PASS`.
- KNOWN: R5 validation passed with full Node automation `233/233 PASS`, JavaScript syntax checks for all `extension/*.js` and `tests/*.js`, Manifest permission contract, document frontmatter/UTF-8/Wikilink checks, raw JSON tracking check, production/test unchanged check, selector frozen flag check, trusted data gate check, and `git diff --check`.
- KNOWN: `SELECTOR_FREEZE_EXECUTED = false`; `REAL_SELECTOR_FROZEN = false`; `PRODUCT_SELECTOR_FROZEN = false`; `PARAMS_SELECTOR_FROZEN = false`; `REVIEWS_SELECTOR_FROZEN = false`; `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`; `candidate_plan_real_validation = NOT_RUN`.
- KNOWN: Next state is `WAITING_FOR_EXPLICIT_SELECTOR_FREEZE_IMPLEMENTATION_AUTHORIZATION`; no additional Taobao sample is required for this readiness gate, but actual selector freezing still requires a separate explicit implementation task.

## KNOWN: M4-A.5R4.1 compound original-price atom repair (2026-08-13)
- KNOWN: R4.1 repair branch is `codex/m4-a5r4-1-original-price-compound-atom`, based on `codex/m4-a5r4-generic-price-role-model` at `3107ca5bc3a736655a14bfc7139a20911c66375b`.
- KNOWN: The new real Taobao product-data report `product-data-calibration-20260813055238.json` for product `1069676659644` was read-only accessible outside the repository at size `143614`, SHA-256 `294FE878D202C9EB261C8EBF14FF0D756477381F68A268AAD19F7AD4B818F80F`; it was not modified, copied into Git, or committed.
- KNOWN: User real Chrome R4 retest failed for this third product: current price role passed, original-price pairing failed with `PRICE_LABEL_WITHOUT_ATOM`, original-price logical candidates were `0`, and `priceStructureType` was incorrectly `SINGLE_CURRENT_PRICE` even though an original-price marker was present.
- KNOWN: Other safe facts from the real report remain non-regressed: product root/title/current price supported, params supported with 16 item/name/value pairs, reviews empty state supported as `PRESENT_EMPTY`, privacy validation ok, traversal not truncated, and selector frozen flags false.
- CONFIRMED_BY_CODE: R4.1 keeps the existing generic price-role model and adds only a bounded compound original-price atom path. It can split a confirmed original-price label container into a logical anonymous price atom when the label and exactly one reliable price expression are in the same compact container and the same selected price group.
- CONFIRMED_BY_CODE: Label text is explicitly excluded from the logical atom. Pure original-price scalar nodes such as line-through or original-price class evidence do not become labels unless their text contains label semantics; this protects the older scalar original-price path.
- CONFIRMED_BY_CODE: Direct text, mixed inline text, and compact nested fragments can form one logical original-price atom; multi-amount, discount/coupon/freight/service/sales/rating/stock/date, price-range, multi-SKU, recommendation, cross-container, and cross-price-group structures continue to fail closed.
- CONFIRMED_BY_CODE: `priceStructureType = SINGLE_CURRENT_PRICE` now requires current-price support plus no original marker, no unresolved second price role, no downgraded multi-price wrapper, and no role conflict. A present-but-unresolved original-price marker downgrades to unknown/ambiguous rather than single-current.
- CONFIRMED_BY_CODE: `priceStructureType = CURRENT_AND_ORIGINAL_PRICE` requires current price and original price both supported, distinct selected evidence ids, and a successful current/original separation status in the same price group.
- KNOWN: R4.1 does not depend on activity name, product id, `subPrice--`, `title--`, numeric-size role inference, or DOM-order role inference; observed class families remain auxiliary evidence only.
- KNOWN: Focused M4-A.5 product-data tests after R4.1 are `46/46 PASS`; full Node automation is `233/233 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permissions remain unchanged.
- KNOWN: `M4_A5R4_1_COMPOUND_PRICE_ATOM = PASS`; `M4_A5R4_1_ORIGINAL_PRICE_PAIRING = PASS`; `M4_A5R4_1_PRICE_STRUCTURE_INVARIANT = PASS`; `M4_A5R4_1_ACTIVITY_INDEPENDENCE = PASS`; `M4_A5R4_1_UNKNOWN_STRUCTURE_FAIL_CLOSED = PASS`; `M4_A5R4_1_DIAGNOSTIC_UI = PASS`.
- KNOWN: `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`; `SECOND_TAOBAO_SAMPLE_REGRESSION = PASS`; `THIRD_TAOBAO_ANON_FIXTURE_REGRESSION = PASS`; third-product reviews empty state and 16 params pairs remain protected by automation.
- KNOWN: `REAL_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; the real report is privacy-safe evidence and does not contain executable live-DOM references for exact offline recomputation. `M4_A5R4_1_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control real Chrome or visit Taobao.
- KNOWN: `PRODUCT_SELECTOR_FROZEN = false`; `PARAMS_SELECTOR_FROZEN = false`; `REVIEWS_SELECTOR_FROZEN = false`; `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`.
- KNOWN: Next step remains limited to product `1069676659644`: reload the extension, refresh that Taobao page, wait for automatic scan, open `商品数据`, screenshot the complete `淘宝候选定位诊断`, confirm price/original-price/price-structure/reviews/privacy rows, then export the existing calibration evidence JSON and send the screenshot plus JSON.

## KNOWN: M4-A.5R4 generic price atom and role pairing model (2026-08-13)
- KNOWN: Repair branch is `codex/m4-a5r4-generic-price-role-model`, created from `codex/m4-a5r3-taobao-promotional-price-roles` at `b332073077929025e49bdc540b9aacbaffe01deb`.
- KNOWN: Three real Taobao product-data calibration reports were inspected read-only outside the repository and were not modified, copied into Git, or committed.
- KNOWN: Sample `product-data-calibration-20260813023731.json` for product `939060516605` was readable at size `162906`, SHA-256 `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7`; safe facts remain `PRODUCT_ROOT/TITLE/PRICE = SUPPORTED`, `PRODUCT_ORIGINAL_PRICE = INSUFFICIENT_EVIDENCE`, params supported, reviews empty rejected, privacy validation ok, and selector frozen flags false.
- KNOWN: Sample `product-data-calibration-20260813034425.json` for product `1057961452815` was readable at size `180150`, SHA-256 `67BB7F1E763B34BC31DDCF77B971F545640B1B36312853682AA25C5AECCAA8F9`; safe facts remain `PRODUCT_ROOT/TITLE/PRICE/ORIGINAL_PRICE = SUPPORTED`, params supported, reviews empty rejected, privacy validation ok, and selector frozen flags false.
- KNOWN: Sample `product-data-calibration-20260813035627.json` for product `1069676659644` was readable at size `143491`, SHA-256 `677AF2B8EAC2303B7CCF0E442538BED74F86B0EC6D07DB3552E11F4394050EA8`; pre-R4 safe facts were product root/title/current price supported, original price insufficient because the original-price semantic label was not paired to its price atom, params supported, empty reviews supported, privacy validation ok, and selector frozen flags false.
- KNOWN: User product decision: activity pages can change after a festival or promotion ends, and future events cannot be assumed to reuse the same DOM structure. R4 therefore does not implement a festival-specific parser, activity-name branch, product-id exception, numeric-size inference, DOM-order inference, or one-off selector freeze.
- CONFIRMED_BY_CODE: R4 introduces a generic price-role model using bounded concepts equivalent to `PRICE_GROUP`, `PRICE_ATOM`, `CURRENT_PRICE`, `ORIGINAL_PRICE`, `PROMOTION_LABEL`, `OTHER_PRICE`, and `UNKNOWN_PRICE`. Observed class prefixes such as `highlightPrice--`, `beltPrice--`, `leftWrap--`, and original-price families are only auxiliary structure evidence; they do not decide a role by themselves.
- CONFIRMED_BY_CODE: Price wrappers are separated from minimal price atoms. A wrapper containing multiple price atoms, original-price markers, or promotion/current-price descendants is downgraded to price-group context; a scalar price must be a visible, rendered, current-product, single-price atom outside params, reviews, freight, store-rating, recommendation, SKU/range, and other forbidden contexts.
- CONFIRMED_BY_CODE: Current price is selected only when there is one logical scalar candidate with sufficient product-root, price-group, semantic/current-label or visual-emphasis evidence and no conflicting original/freight/SKU/range/recommendation evidence.
- CONFIRMED_BY_CODE: Original price now supports a generic label/value pairing path: an original/pre-discount semantic label inside the same compact price container must pair with exactly one sibling/child price atom, share a price group with the selected current price, and resolve to a different evidence id. Label-without-atom, multiple nearby atoms, cross-container pairing, or role conflict fail closed.
- CONFIRMED_BY_CODE: Unknown future multi-price variants return bounded ambiguous/insufficient evidence states such as `MULTI_PRICE_ROLE_AMBIGUOUS`, `PRICE_LABEL_WITHOUT_ATOM`, `MULTIPLE_ATOMS_NEAR_LABEL`, or `PRICE_ROLE_CONFLICT`; old price roles are regenerated per scan and stale tab/product summaries remain isolated by existing generation and page-identity checks.
- CONFIRMED_BY_CODE: The Side Panel safe `淘宝候选定位诊断` summary now includes `价格结构` with only bounded Chinese labels (`单一当前价`, `当前价与原价`, `多价格有歧义`, `未识别价格结构`, `无价格证据`). It does not display real prices, activity names, full class suffixes, DOM/HTML/XPath/CSS paths, text fingerprints, or raw evidence arrays, and it adds no new button or export step.
- KNOWN: Future trusted backend snapshot fields should distinguish `current_price`, `original_price`, `promotion_status`, `promotion_label`, `price_role_status`, `price_structure_type`, and `captured_at`; R4 does not implement a backend API, database, upload, or trusted export.
- KNOWN: `M4_A5R4_GENERIC_PRICE_ATOM_MODEL = PASS`; `M4_A5R4_CURRENT_PRICE_ROLE = PASS`; `M4_A5R4_ORIGINAL_PRICE_PAIRING = PASS`; `M4_A5R4_ACTIVITY_NAME_INDEPENDENCE = PASS`; `M4_A5R4_UNKNOWN_VARIANT_FAIL_CLOSED = PASS`; `M4_A5R4_DIAGNOSTIC_UI = PASS`.
- KNOWN: `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`; `SECOND_TAOBAO_SAMPLE_REGRESSION = PASS`; `THIRD_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; anonymized fixture regression for the third sample's original-price label/value pairing is `PASS`; the third sample's empty-review state remains `SUPPORTED`.
- KNOWN: Full Node automation after R4 is `229/229 PASS`; focused M4-A.5 product-data calibration tests are `42/42 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permissions remain unchanged.
- KNOWN: `M4_A5R4_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control real Chrome or access Taobao. `PRODUCT_SELECTOR_FROZEN = false`; `PARAMS_SELECTOR_FROZEN = false`; `REVIEWS_SELECTOR_FROZEN = false`; `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`.
- KNOWN: Next step is only to revalidate product `1069676659644`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, screenshot the complete `淘宝候选定位诊断` before export, confirm `商品价格` / `商品原价` / `价格结构`, then export the existing calibration evidence JSON and send the screenshot plus JSON.

## KNOWN: M4-A.5R3 Taobao promotional price role separation (2026-08-13)
- KNOWN: Repair branch is `codex/m4-a5r3-taobao-promotional-price-roles`, created from `codex/m4-a5r2-taobao-field-cluster-ui-fix` at `f267c11a7e7642c89359f742e41eeb6188c4846d`.
- KNOWN: Two real Taobao product-data calibration reports were inspected read-only outside the repository and were not modified, copied into Git, or committed.
- KNOWN: Passing regression sample `product-data-calibration-20260813023731.json` for product `939060516605` was readable at size `162906`, SHA-256 `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7`; its safe facts remain product root/title/price supported, params/reviews supported, privacy validation ok, and selector frozen flags false.
- KNOWN: Promotional failure sample `product-data-calibration-20260813024351.json` for product `1057961452815` was readable at size `178434`, SHA-256 `656AF8372F51FFC413E5F63D74D7CBDED12304588DED782ACCB52562382637A1`; its safe facts before repair were product root/title supported, `PRODUCT_PRICE = AMBIGUOUS`, `PRODUCT_ORIGINAL_PRICE = INSUFFICIENT_EVIDENCE`, params/reviews supported, privacy validation ok, trusted product data fail-closed, and selector frozen flags false.
- KNOWN: The promotional price structural chain recorded for the failing sample is `normalPrice-- -> priceWrap-- -> highlightPrice-- -> title--`; the wrapper nodes can contain current price, original/pre-discount price, and promotion label semantics, so they cannot be selected as the final scalar current-price node when multi-price evidence exists.
- CONFIRMED_BY_CODE: Product price selection now separates `PRICE_GROUP` wrapper evidence from scalar current-price evidence. `highlightPrice--` can participate as a promotional current-price candidate only inside a supported product root and qualified price group, with price evidence, without original-price, freight, store-promotion, SKU/range, params, reviews, store-rating, recommendation, or multi-price conflict evidence.
- CONFIRMED_BY_CODE: Multi-price wrappers such as `normalPrice--` / `priceWrap--` are downgraded to context when they contain multiple price atoms, original-price descendants, or promotion-role conflict evidence. Ordinary single-price `normalPrice--` / `priceWrap--` structures remain supported and continue to protect the first passing sample from regression.
- CONFIRMED_BY_CODE: `PRODUCT_ORIGINAL_PRICE` now has a separate role path using original/list/market/strike/delete class-prefix families, original/pre-discount semantic evidence, line-through evidence, and same-price-group relation to the current-price selection. Current price and original price must not share the same selected evidence id.
- CONFIRMED_BY_CODE: Ambiguous price ranges, multi-SKU prices, deposit/balance structures, member/coupon/live-price conflicts, freight, params numbers, review numbers, store ratings, and recommendation prices continue to fail closed rather than being inferred from number size or order.
- CONFIRMED_BY_CODE: Store promotion wording is isolated as promotion context instead of a true store field marker, and generic `title--` inside a price group is prevented from polluting `PRODUCT_TITLE`.
- CONFIRMED_BY_CODE: The Side Panel `商品数据 -> 淘宝候选定位诊断` safe summary now includes an independent `商品原价` row in addition to `商品价格`; it exposes status/count diagnostics only and does not show real title, price, params, reviews, identity, full class, DOM/HTML/XPath/CSS path, text fingerprint, Cookie, Token, or Storage.
- KNOWN: `M4_A5R3_PROMOTIONAL_PRICE_MODEL = PASS`; `M4_A5R3_CURRENT_PRICE_ROLE = PASS`; `M4_A5R3_ORIGINAL_PRICE_ROLE = PASS`; `M4_A5R3_MULTI_PRICE_WRAPPER_GUARD = PASS`; `M4_A5R3_STORE_PROMOTION_ISOLATION = PASS`; `M4_A5R3_DIAGNOSTIC_UI = PASS`.
- KNOWN: `FIRST_TAOBAO_SAMPLE_REGRESSION = PASS`; full Node automation after R3 is `225/225 PASS`; focused M4-A.5 product-data calibration tests are `38/38 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`; Manifest permissions remain unchanged.
- KNOWN: `SECOND_TAOBAO_SAMPLE_OFFLINE_FULL_RECOMPUTE = NOT_RUN`; the raw report was only inspected for safe recorded facts and does not include executable live DOM references for a full offline recompute.
- KNOWN: `M4_A5R3_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control real Chrome or access Taobao. All selector frozen flags remain `false`; `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`.
- KNOWN: Next step is only to revalidate product `1057961452815`: reload the extension, open or refresh that Taobao product page, wait for automatic scan, open `商品数据`, verify the `商品价格` / `商品原价` diagnostics before export, then export and send the new JSON plus screenshot.

## KNOWN: M4-A.5R2 Taobao field cluster and automatic diagnostics repair (2026-08-13)
- KNOWN: Repair branch is `codex/m4-a5r2-taobao-field-cluster-ui-fix`, created from `codex/m4-a5-taobao-candidate-resolution-repair` at `7a2689f2a9c945b68f7a04ae4c63acb83b36c54c`.
- KNOWN: User real Chrome evidence before this repair used Taobao product `939060516605` and report `product-data-calibration-20260813014510.json`; the export was read-only accessible at `D:\1-下载-浏览器\competitor-images\2026-08-13\product-data-calibration-20260813014510.json`, size `162565`, SHA-256 `F3FF461A652DACA79B48C959E7B81B20DA52D707850F44199E5841F481A42383`.
- KNOWN: The pre-repair real report had `PRODUCT_ROOT = SUPPORTED`, `PRODUCT_TITLE = AMBIGUOUS` with 3 eligible nested physical candidates from `ItemTitle--`, `MainTitle--`, and `mainTitle--`, and `PRODUCT_PRICE = AMBIGUOUS` with 2 eligible physical candidates from `normalPrice--` and `priceWrap--`.
- KNOWN: The same report already showed non-regressed structures: params root/item/name/value supported, review root/items/content supported, review empty state rejected with review items present, privacy validation ok, and all selector frozen flags false.
- CONFIRMED_BY_CODE: Product title and current-price selection now run a logical candidate clustering step before final ambiguity judgment. Clustering is limited to the same supported `PRODUCT_ROOT`, ancestor/descendant-related candidates, role-specific stable prefix families, role positive evidence, and safe text-shape/fingerprint consistency. Fingerprint equality alone is not enough to merge unrelated nodes.
- CONFIRMED_BY_CODE: Canonical title cluster selection prefers the specific text-bearing descendant and avoids outer wrappers that contain more specific title candidates or extra subtitle/sales content. Independent title candidates, params/reviews/store/recommendation/detail/navigation candidates, and insufficient evidence still fail closed or remain `AMBIGUOUS`.
- CONFIRMED_BY_CODE: Canonical price cluster selection is separate from title logic. It collapses nested current-price wrapper/text nodes, rejects original-price mixing, rejects independent SKU/price-range candidates, and does not output real price values.
- CONFIRMED_BY_CODE: The Side Panel `商品数据` tab now requests and renders a safe calibration summary after automatic scan completion; the UI no longer depends on clicking `导出校准证据` before showing `淘宝候选定位诊断`.
- CONFIRMED_BY_CODE: The cached UI object is a safe summary only: no evidence arrays, no full title, price, params, review text, identity, full class, CSS path, XPath, DOM, HTML, or text fingerprints. Export still uses the existing button and existing provider behavior.
- CONFIRMED_BY_CODE: Summary isolation checks bind by current scan generation, `tabId`, platform, and product id; stale tab/product summaries are ignored and page refresh/product change clears the old summary.
- KNOWN: `M4_A5R2_FIELD_CLUSTER_RESOLUTION = PASS`; `M4_A5R2_TITLE_CLUSTER_COLLAPSE = PASS`; `M4_A5R2_PRICE_CLUSTER_COLLAPSE = PASS`; `M4_A5R2_AUTOMATIC_DIAGNOSTIC_UI = PASS`.
- KNOWN: `M4_A5R2_REAL_SAMPLE_OFFLINE_REPLAY = NOT_RUN_FULL_RECOMPUTE`; the real JSON was read-only checked, but the privacy-safe report does not include executable DOM references needed to recompute the new logical clusters from the original live DOM. Structural facts were checked without outputting real title, price, params, reviews, identity, fingerprints, or full URL.
- KNOWN: `M4_A5R2_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control real Chrome or access Taobao. All selector frozen flags remain `false`; trusted product-data export remains `FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`.
- KNOWN: Automated validation after this repair is `222/222 PASS`; focused M4-A.5 tests are `35/35 PASS`; Manifest permissions remain unchanged.
- KNOWN: Next step is only to revalidate product `939060516605`: reload the extension, open or refresh that exact Taobao page, wait for automatic scan, open `商品数据`, verify the diagnostic block before clicking export, then export and send the new JSON plus screenshot.

## KNOWN: M4-A.5R Taobao candidate resolution repair (2026-08-12)
- KNOWN: Repair branch is `codex/m4-a5-taobao-candidate-resolution-repair`, continued from `5910027152b7d564361ce80ca3cd8e7fdd9440a3`.
- KNOWN: Two real Taobao calibration exports were inspected read-only outside the repository: `product-data-calibration-20260812091812.json` for product `1055488863462` and `product-data-calibration-20260812092813.json` for product `939060516605`.
- KNOWN: The files were not modified, copied into Git, or committed; only safe metadata, hashes, product ids, schema, and validator outcomes were recorded.
- CONFIRMED_BY_CODE: Nested product and params roots now use conservative ancestor/descendant structural proximity tie-breaks; unrelated close-score roots remain `AMBIGUOUS`.
- CONFIRMED_BY_CODE: Title families `ItemTitle--`, `MainTitle--`, and `mainTitle--` and price families `normalPrice--`, `priceWrap--`, and `priceText--` now survive inherited store-marker pollution when inside a supported product root.
- CONFIRMED_BY_CODE: Parameter item/name/value roles are gated by supported parent roles and name/value pairing under the same param item; parent failure remains fail-closed.
- CONFIRMED_BY_CODE: Review items and empty state are mutually exclusive; review identity `PRIVACY_EXCLUDED` nodes are excluded before scoring/export and validator-rejected if polluted into reports.
- CONFIRMED_BY_CODE: The `商品数据` tab now displays a read-only `淘宝候选定位诊断` block with safe statuses, counts, bounded reason enums, privacy status, selector frozen status, and trusted product-data fail-closed status.
- KNOWN: `M4_A5R_TAOBAO_CANDIDATE_RESOLUTION_REPAIR = PASS`; `M4_A5R_VISIBLE_DIAGNOSTIC_UI = PASS`; `M4_A5R_AUTOMATED_QA = 216/216 PASS`; `M4_A5R_REAL_CHROME_VALIDATION = NOT_RUN`.
- KNOWN: `M4_A5R_CANDIDATE_PLAN_VERSION = taobao-selector-candidate-plan.v1`; all selector frozen flags remain `false`; trusted product-data export remains `FAIL_CLOSED`; `M4_B = NOT_AUTHORIZED`.
- KNOWN: Next validation remains limited to product `939060516605`; do not validate other Taobao products, freeze selectors, or enter M4-B before the repaired export is reviewed.
## KNOWN: M4-A.5 Taobao selector candidate consolidation (2026-08-12)
- KNOWN: Consolidation branch is `codex/m4-a5-taobao-selector-consolidation`, created from `codex/m4-a5-calibration-exporter-fix` at `d25e9910bbdc08e10851e3550f9ac9e7d2e6c74b`.
- KNOWN: Three valid Taobao product-data calibration reports were inspected read-only outside the repository: `product-data-calibration-20260812074243.json` for product `939060516605`, `product-data-calibration-20260812074907.json` for product `750392482302`, and `product-data-calibration-20260812074928.json` for product `1055488863462`.
- KNOWN: The old invalid pre-fix sample `product-data-calibration-20260812064701.json` remains excluded from support calculations.
- KNOWN: `REAL_SAMPLE_OFFLINE_REPLAY = PASS`; the three valid reports replayed through candidate consolidation with `consolidatedCount = 85`, `SUPPORTED = 42`, `PARTIALLY_SUPPORTED = 36`, and `REJECTED = 7`.
- CONFIRMED_BY_CODE: `productInfo` over-collected because section signal detection considered own tokens, ancestor tokens, and attributes with broad title/name/summary/shop/review/param patterns; params, reviews, store, recommendation, and generic title-like nodes could enter the product candidate pool.
- CONFIRMED_BY_CODE: M4-A.5 now exposes `taobao-selector-candidate-plan.v1` and `product-data-calibration-evidence.v3` diagnostics with `candidatePlan` and `candidateResolution`; this is a candidate positioning plan, not a frozen selector.
- CONFIRMED_BY_CODE: candidate roles include `PRODUCT_ROOT`, `PRODUCT_TITLE`, price/sales/stock/store diagnostics, `PARAMS_ROOT`, param item/name/value, `REVIEWS_ROOT`, summary, item, content, and empty state. Store fields are isolated as `STORE_FIELD`, not product titles.
- CONFIRMED_BY_CODE: params and reviews contexts are excluded from `productInfo`, recommendation/global navigation is rejected, review identity nodes are filtered before scoring and text fingerprint export, empty-review samples support the reviews area but not review item/content selectors, and ambiguous or insufficient evidence fails closed.
- KNOWN: `M4_A5_TAOBAO_SELECTOR_CONSOLIDATION = PASS`; `M4_A5_TAOBAO_CANDIDATE_PLAN_READY = true`; `M4_A5_TAOBAO_CANDIDATE_REAL_VALIDATION = NOT_RUN`.
- KNOWN: `M4_A5_PRODUCT_SELECTOR_FROZEN = false`; `M4_A5_PARAMS_SELECTOR_FROZEN = false`; `M4_A5_REVIEWS_SELECTOR_FROZEN = false`; trusted product-data export remains fail-closed and M4-B remains unauthorized.

## KNOWN: M4-A.5 calibration evidence exporter fix (2026-08-12)
- KNOWN: Fix branch is `codex/m4-a5-calibration-exporter-fix`, created from `codex/m4-a5-product-data-calibration` at `9d48c898285d4b4c7bed7f2199b07173968ead9b`.
- KNOWN: First user-exported Taobao product-data calibration file was received as a read-only diagnostic sample: `product-data-calibration-20260812064701.json`; SHA-256 was `2A9216E167DFC62484EFD9A5B6C810287A0A083B37F001CD7CE1669CD03C0BC3`.
- KNOWN: First Taobao sample facts: `platform = TAOBAO`, `productId = 939060516605`, `sampled = 500`, old `visible = 0`, old `truncated = true`, `privacy.validation.ok = true`, and `real_selector_frozen = false`.
- KNOWN: `FIRST_TAOBAO_EXPORT_RECEIVED = YES`; `FIRST_TAOBAO_EXPORT_VALID = false`; `TAOBAO_VALID_CALIBRATION_SAMPLE_COUNT = 0`.
- CONFIRMED_BY_CODE: old exporter used `querySelectorAll("*").slice(0, 500)`, so the first 500 DOM nodes could be consumed by document head and Taobao global navigation before product body, params, and reviews were adequately inspected.
- CONFIRMED_BY_CODE: old visibility logic used one ambiguous `visible` concept and treated viewport/layout/style conditions together; it also used `Number(style.opacity) === 0`, which treats an empty inline opacity value as `0` in fixture-like style objects.
- KNOWN: exporter evidence schema is upgraded to `product-data-calibration-evidence.v2`.
- KNOWN: visibility semantics are now split into `inDocument`, `cssRendered`, and `inViewport`; offscreen but rendered elements are `cssRendered = true` and `inViewport = false`, not hidden.
- KNOWN: hidden evidence reasons use bounded enums such as `DISPLAY_NONE`, `VISIBILITY_HIDDEN`, `HIDDEN_ATTRIBUTE`, `ARIA_HIDDEN_ANCESTOR`, `NO_LAYOUT_BOX`, `DETACHED`, `NON_RENDERED_TAG`, and `OPACITY_ZERO`; no full style text is exported.
- KNOWN: traversal budget and export evidence budget are separated: traversal budget is `5000`, export evidence budget is `500`, and each section keeps its own evidence cap and truncation/risk fields.
- KNOWN: product info, params, and reviews now have independent stats: `examinedCount`, `candidateCount`, `renderedCount`, `inViewportCount`, `hiddenCount`, `exportedCount`, `truncated`, `traversalTruncated`, `traversalRisk`, `excludedCount`, and `excludedByReason`.
- KNOWN: global navigation, non-rendered tags, recommendation areas, and review identity nodes are excluded from effective evidence before ranking; section evidence is scored after traversal so top navigation cannot exhaust product/params/review budgets.
- KNOWN: final evidence includes privacy-safe `opaqueTextFingerprint`, `textShape`, bounded `semanticHints`, candidate type, finite structure evidence, and `suspectedDynamic` class-token markers; it still does not export full product text, full DOM, full HTML, full comments, raw identity nodes, Cookie, Token, Storage, headers, browser Profile, telemetry, or remote upload.
- KNOWN: user workflow remains unchanged: open product page -> plugin auto scans -> open `商品数据` -> click `导出校准证据`; no extra `扫描当前商品页` button was added.
- KNOWN: `M4_A5_CALIBRATION_EXPORTER_FIX = PASS`.
- KNOWN: `M4_A5_CALIBRATION_REEXPORT_READY = true`.
- KNOWN: `M4_A5_AUTOMATED_QA = 202/202 PASS`.
- KNOWN: `M4_A5_TAOBAO_REAL_CALIBRATION = NOT_RUN`; no new real Chrome export was reviewed after the fix in this round.
- KNOWN: `M4_A5_PRODUCT_SELECTOR_FROZEN = false`; `M4_A5_PARAMS_SELECTOR_FROZEN = false`; `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- KNOWN: `M4_B = NOT_AUTHORIZED`; `NEXT = WAITING_FOR_TAOBAO_REEXPORT`.

## KNOWN: M4-A.5 product data calibration framework (2026-08-12)
- KNOWN: M4-A.5 branch is `codex/m4-a5-product-data-calibration`, created from stable `main` / `origin/main` at `49971faafa29c7d8beca025ddd9c193836eda61c`.
- KNOWN: `REMOTE_REFRESH = FAILED_NETWORK`; `git fetch origin` could not refresh GitHub over `github.com:443`, but local `main`, `origin/main`, HEAD, and clean worktree matched the required baseline before local development continued.
- KNOWN: PR #2 and M4-A image workspace remain closed: image discovery, Taobao/Tmall/JD image classification, MAIN accordion, DETAIL/OTHER masonry, selection, `已选`, preview, local image download, route focus, and homepage/workbench visual behavior were not intentionally changed by M4-A.5.
- CONFIRMED_BY_CODE: existing product data UI before M4-A.5 was placeholder/fail-closed only: product info, params, and reviews showed uncalibrated empty states and trusted product-data export was blocked.
- KNOWN: M4-A.5 adds platform-neutral `product-data.v1` contract and `PROJECT_012_PRODUCT_DATA_EXPORT` report boundary in `extension/product-data-contract.js`.
- KNOWN: contract fields cover `schemaVersion`, `scanId`, `scannedAt`, `platform`, `adapterVersion`, `pageUrl`, `canonicalUrl`, `productId`, `pageTitle`, `generation`, independent section statuses, product info fields, ordered params, visible-review summary/items, and validation diagnostics.
- KNOWN: product-data section status values are `NOT_CALIBRATED`, `NOT_PRESENT`, `PARTIAL`, `READY`, `AMBIGUOUS`, `BLOCKED`, plus compatibility values `NOT_VISIBLE` and `NOT_AVAILABLE`.
- KNOWN: params are an ordered array, so duplicate parameter names are preserved rather than overwritten by object keys.
- KNOWN: reviews are limited to current visible review data and summary fields; reviewer identity such as nickname, user ID, and avatar is not collected or exported by the contract.
- KNOWN: M4-A.5 adds read-only calibration bridge `extension/product-data-calibration.js` with evidence report type `PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT` and stage `M4-A.5_PRODUCT_DATA_CALIBRATION`.
- KNOWN: calibration injection order is `platform.js`, `product-data-contract.js`, `product-data-calibration.js`; it is separate from image scan bridge and does not change PING -> injection -> PING -> SCAN image ordering.
- KNOWN: calibration evidence is anonymous/structural: host, safe canonical URL, pathname pattern, product id when safely derivable, page title length/fingerprint, candidate counts, section signal counts, stable class/id/role/attribute names, visible counts, and section evidence summaries.
- KNOWN: calibration evidence explicitly excludes Cookie, Token, Authorization, request headers, LocalStorage, SessionStorage, browser Profile, full DOM, `innerHTML`, `outerHTML`, full page text, hidden field text, comment user identity, telemetry, remote upload, and remote AI.
- KNOWN: Service Worker now handles product data calibration/export messages through the same authorized tab/window/page identity guard used by the Side Panel, and rejects stale tab/URL/generation results.
- KNOWN: Side Panel Product Data tab now exposes `导出校准证据`; `导出商品数据` remains fail-closed until a trusted product identity and at least one calibrated data section are available.
- KNOWN: `M4_A5_DATA_CONTRACT = PASS`.
- KNOWN: `M4_A5_CALIBRATION_PIPELINE = READY`.
- KNOWN: `M4_A5_TAOBAO_REAL_CALIBRATION = NOT_RUN`.
- KNOWN: `M4_A5_TMALL_REAL_CALIBRATION = NOT_RUN`.
- KNOWN: `M4_A5_JD_REAL_CALIBRATION = NOT_RUN`.
- KNOWN: `M4_A5_PRODUCT_SELECTOR_FROZEN = false`.
- KNOWN: `M4_A5_PARAMS_SELECTOR_FROZEN = false`.
- KNOWN: `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- KNOWN: `M4_A5_EXPORT = BLOCKED_UNTIL_TRUSTED_DATA`.
- KNOWN: `M4_A5_AUTOMATED_QA = 196/196 PASS`.
- KNOWN: JavaScript syntax checks for all `extension/*.js` and `tests/*.js` passed; Manifest JSON and permission contract passed with permissions `activeTab`, `scripting`, `downloads`, `sidePanel`, no `host_permissions`, and existing optional hosts only.
- KNOWN: `M4_A5_OVERALL = WAITING_FOR_MANUAL_CALIBRATION`.
- KNOWN: `M4_B = NOT_AUTHORIZED`.
- KNOWN: `NEXT = WAITING_FOR_MANUAL_CALIBRATION_EXPORTS`.

## KNOWN: M4-A.4R5 route focus accessibility repair (2026-08-12)
- KNOWN: User confirmed `M4_A4R4_REAL_CHROME_RETEST = PASS` and `M4_A4R4_OVERALL_ACCEPTANCE = PASS` before R5 began.
- KNOWN: R4 real Chrome acceptance covers MAIN non-first selection no longer jumping the active showcase back to the first image, DETAIL whole-card selection, clear green selected outline and `已选` badge, `预览` opening the corresponding image without changing selection, normal first-level vertical structure, retained homepage, retained dark Workbench theme, and retained DETAIL density.
- KNOWN: User observed Chrome's accessibility warning once when entering the Product Page Workbench from the first-level home route and once when returning home: `Blocked aria-hidden on an element because its descendant retained focus.`
- CONFIRMED_BY_CODE: before R5, route render directly applied `aria-hidden="true"` and `inert` to the old route page after transform updates, while the old page could still contain `document.activeElement`.
- INFERRED: the real Chrome warning was caused by route focus remaining in the old page when that page was hidden from assistive technology.
- KNOWN: R5 branch is `codex/m4-a4r5-route-focus-accessibility`, created from `d2aa17ff57a5ecbe10daf6aaed54fa4d507c4fdc`.
- KNOWN: R5 keeps the 900ms route transition and retains `aria-hidden` plus `inert`; it changes the sequencing so the target route page is made accessible first, focus moves to an existing target with `focus({ preventScroll: true })`, and only then the old route page is hidden.
- KNOWN: Entering the Workbench moves focus to the existing Workbench back button. Returning home restores focus to the original Product Page Workbench menu button, with fallback to the first home menu button if the original button is unavailable.
- KNOWN: R5 did not change MAIN/DETAIL renderers, selected-card styling, preview protocol, download protocol, image discovery, classification, dedupe, ordering, adapters, activeTab/Service Worker bridge, scan bridge, Manifest permissions, optional hosts, homepage shader, `u_time * 0.054`, canvas lifecycle, dark Workbench theme, or layout structure.
- KNOWN: `M4_A4R5_IMPLEMENTATION_COMPLETE`; R5 production implementation does not need further modification.
- KNOWN: `M4_A4R5_FOCUS_TRANSFER = PASS`; local fixture records no simulated `aria-hidden` focus warnings across enter, return, and five repeated route round trips.
- KNOWN: `M4_A4R5_LOCAL_FIXTURE_QA = PASS`; focused Workbench/classification test is `81/81 PASS`.
- KNOWN: `M4_A4R5_AUTOMATED_QA = 187/187 PASS`.
- KNOWN: `M4_A4R5_REAL_CHROME_RETEST = PASS`; on 2026-08-12 the user explicitly confirmed "全部通过" after clearing old errors and repeating `首页 -> 商品页工作台 -> 首页` five times in real Chrome.
- KNOWN: Real Chrome retest produced no new `Blocked aria-hidden on an element because its descendant retained focus.` warning; focus stayed on the current visible route page.
- KNOWN: 900ms route animation, scroll position, white-flash boundary, MAIN non-first selection, DETAIL whole-card selection, `已选` state, `预览`, and R4-accepted behavior did not regress in the user retest.
- KNOWN: Previous push from `90853dd6a9eedebea6c2b378773087bd01f16dd0` failed because Git could not connect to `github.com:443`; this closeout will retry pushing after a pure documentation commit.
- KNOWN: `M4_A4R5_OVERALL_ACCEPTANCE = PASS`.
- KNOWN: `M4_A4R5_CLOSED = YES`; `NEXT = WAITING_FOR_USER_NEXT_STAGE_DECISION`.

## KNOWN: M4-A.4R4 home structure rollback and selection visibility (2026-08-12)
- KNOWN: User real Chrome recording confirmed the `a23a1e9c2ea48f10d030726166ad5e7f836382e9` interaction fixes for MAIN and DETAIL: selecting a non-first MAIN image keeps that image as the active showcase after render, and clicking a DETAIL card body/info area toggles selection without requiring a precise `.thumb` click.
- KNOWN: User real Chrome recording also confirmed `a23a1e9c2ea48f10d030726166ad5e7f836382e9` introduced a first-level directory regression: the previous information hierarchy was replaced with a left large panel, divider, and oversized right-side labels, causing clipping, excess blank space, and lower readability in the Side Panel width.
- KNOWN: M4-A.4R4 branch is `codex/m4-a4r4-home-structure-selection-visibility`, created from `a23a1e9c2ea48f10d030726166ad5e7f836382e9`.
- KNOWN: R4 locally restored the first-level menu CSS structure from parent baseline `338c8a3f2aada1a3e7e5735b5e5c023d3c0dd2a5`: `.assistant-home-page` spacing/padding, `.assistant-menu-panel` flex column, `.assistant-menu-list` vertical spacing, original label/index sizing, planned note bottom positioning, and the narrow-width menu media rule.
- KNOWN: R4 removed the `a23a1e9c` split-menu CSS regression: no `.assistant-menu-panel::before`, no `.assistant-menu-panel::after`, no `minmax(220px, .92fr) minmax(360px, 1fr)` menu grid, and no `clamp(48px, 9.8vw, 116px)` oversized label rule.
- KNOWN: R4 preserved the already user-verified `galleryActiveKeys` state, MAIN active-card persistence, and DETAIL non-interactive card-body selection behavior from `a23a1e9c`.
- KNOWN: R4 did not modify the `预览` control DOM/CSS/text/display timing from `a23a1e9c`; tests confirm preview opens the corresponding image and does not toggle selection.
- KNOWN: R4 strengthened selected image visibility with card-level `is-selected`, `aria-pressed=true`, selected aria-label prefix, 3px green outline, inset green border/glow, light green background, and a persistent visible `已选` badge rendered only for selected cards.
- KNOWN: R4 did not change image discovery, classification, dedupe, ordering, adapters, activeTab/Service Worker bridge, scan bridge, download protocol, Manifest permissions, optional hosts, remote resources, telemetry, or privacy boundaries.
- KNOWN: `M4-A.4R4 FOCUSED QA = 79/79 PASS`; `M4-A.4R4 FULL AUTOMATED QA = 185/185 PASS`; JavaScript syntax check passed for `24` files.
- KNOWN: `M4-A.4R4 REAL CHROME RETEST = PASS`; user confirmed the restored first-level vertical structure, MAIN active showcase persistence, DETAIL whole-card selection, selected-card green outline/`已选` badge, `预览` behavior, homepage, dark Workbench theme, and DETAIL density all passed in real Chrome.
- KNOWN: `M4-A.4R4 REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- KNOWN: R4 is superseded by R5 route-focus accessibility repair for the current active follow-up.

## KNOWN: M4-A.4R3 real Chrome feedback fixes (2026-08-12)
- KNOWN: User real Chrome feedback after `338c8a3f2aada1a3e7e5735b5e5c023d3c0dd2a5` reported four remaining issues: first-level directory still visually far from the provided reference, MAIN selection turned green but the expanded/showcase image jumped back to the first image, DETAIL image click did not respond, and MAIN/DETAIL preview icon meaning was unclear.
- KNOWN: The first-level home page was adjusted toward the provided reference as a split composition: left black-silk material panel, center divider line, and oversized right-side module labels.
- KNOWN: MAIN gallery active-image state is now persisted per category and row across rerenders, so selecting a non-first MAIN image no longer lets the default first card reclaim the active showcase state.
- KNOWN: Candidate-card click selection now applies to the non-interactive card body, not only the `.thumb` element, so DETAIL card info/overlay areas also toggle selection while buttons, inputs, selects, and links remain excluded.
- KNOWN: Preview affordance changed from the unclear symbol button to explicit text `预览`; the existing preview overlay protocol remains unchanged.
- KNOWN: This feedback round did not change image discovery, classification, dedupe, ordering, adapters, activeTab/Service Worker bridge, scan bridge, download protocol, Manifest permissions, optional hosts, remote resources, telemetry, or privacy boundaries.
- KNOWN: `M4-A.4R3 FEEDBACK AUTOMATED QA = 185/185 PASS` via `node --test tests\*.js`; focused Workbench/classification test is `79/79 PASS`; JavaScript syntax check passed for `24` files.
- UNKNOWN: `M4-A.4R3 FEEDBACK REAL CHROME RETEST = NOT_RUN`; the user still needs to reload the extension and verify the corrected first-level layout, MAIN active image persistence, DETAIL click selection, and `预览` button in the real Side Panel.
- KNOWN: `M4-A.4R3 FEEDBACK REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- KNOWN: `NEXT = WAITING_FOR_M4_A4R3_FEEDBACK_REAL_CHROME_RETEST`.

## KNOWN: M4-A.4R3 dark Workbench and DETAIL rollback (2026-08-12)
- KNOWN: `M4-A.4R1 BASE HEAD = 4c575cc264fccb443ce94f131270ec91089bef67`.
- KNOWN: `M4-A.4R2 HEAD = 5b671e25937ee8f43338f2b3e11ecb64152c23e1`; R2 was not accepted by the user. `M4-A.4R2 DETAIL READABILITY RESULT = REJECTED_BY_USER`; `M4-A.4R2 HOMEPAGE SILK RESULT = STILL_NOT_ACCEPTED`; `M4-A.4R2 STATUS SEMANTICS = RETAINED`; `M4-A.4R2 OVERALL ACCEPTANCE = NOT_ACCEPTED`; `M4-A.4R2 REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- KNOWN: `M4-A.4R3 FORK POINT = 5b671e25937ee8f43338f2b3e11ecb64152c23e1`; branch `codex/m4-a4r3-dark-workbench-detail-rollback`.
- KNOWN: `M4-A.4R3 DETAIL PRESENTATION = RESTORED_TO_R1`; the rejected `.masonry-grid.detail-masonry { column-width: 320px; }` rule was removed. DETAIL and OTHER again share `.masonry-grid { column-width: 132px; column-count: auto; column-gap: 6px; overflow: visible; }`.
- KNOWN: `M4-A.4R3 INDIVIDUAL_SMALL_IMAGE_ENLARGEMENT = NOT_IMPLEMENTED_BY_DESIGN`; no second small-image renderer, size-based filter, fixed height, aspect ratio, crop, Grid/Flex replacement, or image object mutation was added.
- KNOWN: MAIN still uses `renderHorizontalGallery()` with `.horizontal-gallery.main-accordion` and `.gallery-row` flex rows. DETAIL/OTHER still use `renderMasonryGrid()` and CSS columns.
- KNOWN: `M4-A.4R3 HOMEPAGE SILK = REFINED_FRAGMENT_SHADER_ONLY`; `float t = u_time * 0.054`, canvas DOM/count, WebGL init, RAF, pause/resume, resize, 900ms route transition, and reduced-motion behavior remain unchanged.
- KNOWN: `M4-A.4R3 WORKBENCH THEME = DARK_UNIFIED`; Workbench visual tokens now use near-black surfaces: `--studio-bg #07080B`, `--studio-surface #0D0F14`, `--studio-surface-soft #14171D`, `--studio-ink #F2F3F5`, `--studio-muted #B3B7C0`, and translucent white borders/dividers.
- KNOWN: R2 status model is retained. Dark status colors are `--status-error-text #FF7A7A`, `--status-success-text #54D18B`, and `--status-neutral-text #A8ADB7`; mapping still comes from `state.statusType`, not message-text keyword matching.
- KNOWN: `M4-A.4R3 AUTOMATED QA = 183/183 PASS` via `node --test tests\*.js`; focused validation also passed: `tests/m3-b-1-workbench-ux-classification.test.js = 77/77 PASS`, `tests/m3-b-side-panel-animation-interpolation.test.js = 22/22 PASS`.
- KNOWN: `M4-A.4R3 LOCAL VISUAL QA = PASS_LOCAL_CHROME_TEST_HARNESS`; local isolated Chrome probes covered homepage silk material at `1366x768`, `1910x1068`, `1920x1080` and route/gallery behavior at `320px`, `480px`, `805px`.
- UNKNOWN: `M4-A.4R3 REAL CHROME RETEST = NOT_RUN`; Codex did not control real Chrome or access real ecommerce pages in this round.
- KNOWN: `M4-A.4R3 REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- KNOWN: `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`.
- KNOWN: `NEXT = WAITING_FOR_M4_A4R3_REAL_CHROME_RETEST`.
## KNOWN: M4-A.4R2 targeted silk, DETAIL readability, and status color repairs (2026-08-11)
- KNOWN: `M4-A.4R2 BASE = 4c575cc264fccb443ce94f131270ec91089bef67`; branch is `codex/m4-a4r2-silk-detail-readability-status-colors`, created from `codex/m4-a4r1-restore-original-gallery-structure`.
- KNOWN: M4-A.4R2 scope is `THREE_TARGETED_REPAIRS_ONLY`: homepage silk material fidelity, DETAIL minimum readable masonry column target, and top notice semantic text colors.
- KNOWN: M4-A.4R1 gallery structure recovery is retained and frozen. MAIN still routes through `renderHorizontalGallery()` with `horizontal-gallery main-accordion` and `.gallery-row` flex accordion rows.
- KNOWN: DETAIL/OTHER still route through `renderMasonryGrid()` and CSS columns. R2 only scopes `column-width: 320px` to `.masonry-grid.detail-masonry`; the base `.masonry-grid` remains `column-width: 132px`, `column-count: auto`, and `column-gap: 6px`.
- KNOWN: DETAIL images keep natural dimensions with `width: 100%`, `height: auto`, and `object-fit: initial`; R2 did not add fixed heights, aspect-ratio, cropping, Grid/Flex replacement, or fixed column-count breakpoints.
- KNOWN: homepage silk remains the existing single WebGL canvas path. R2 only changed fragment shader material math: wider low-frequency folds, graphite/silver highlight basis, directional woven grain, and restrained violet reflection.
- KNOWN: `float t = u_time * 0.054` is unchanged. Canvas DOM/count/size rules, WebGL init, uniforms, RAF, pause/resume, resize behavior, route push timing, 900ms route transition, and reduced-motion behavior are unchanged.
- KNOWN: top notice colors now come from existing `state.statusType`, not message text matching: error uses `--status-error-text: #B42318`, success uses `--status-success-text: #18794E`, neutral/warning uses `--status-neutral-text: #4F4F4F`; notice font weight is `600`.
- KNOWN: M4-A.4R2 did not change image discovery, classification, dedupe, ordering, candidate identity, selectors, adapters, download protocol, preview logic, activeTab/Service Worker bridge, scan bridge, Manifest, permissions, optional hosts, remote resources, telemetry, or privacy boundaries.
- KNOWN: baseline pre-edit automation was `178/178 PASS`; post-edit full automation is `182/182 PASS` via `node --test tests\*.js`.
- KNOWN: local production Side Panel visual QA used isolated local Chrome screenshot sampling at `1366×768`, `1910×1068`, and `1920×1080`; result is `M4_A4R2_LOCAL_VISUAL_QA = PASS_LOCAL_CHROME_SCREENSHOT_SAMPLING`.
- UNKNOWN: `M4_A4R2_REAL_CHROME_RETEST = NOT_RUN`; Codex did not control real Chrome or access real ecommerce pages in this round.
- KNOWN: `M4_A4R2_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- KNOWN: `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`.
- KNOWN: `NEXT = WAITING_FOR_M4_A4R2_REAL_CHROME_RETEST`.

## KNOWN: M4-A.4R1 restore original gallery structure with limited light skin (2026-08-11)
- KNOWN: `M4-A.3R2 BASE HEAD = a5080c0b13850ff7e8a59310c1ebfc3ec6ccff9a`; `M4-A.3R2 = CLOSED`; `M4-A.3R2 REAL CHROME RETEST = PASS_BY_USER_ACCEPTANCE`.
- KNOWN: `M4-A.4 FAILED HEAD = c66fb2b1f7b1d1a5ae449ee9eb17f0a381235cbc`; user real Chrome retest recorded `M4-A.4 REAL CHROME RETEST = FAIL_BY_USER_ACCEPTANCE`; failure reason is `SEVERE_PRESENTATION_STRUCTURE_REGRESSION`.
- KNOWN: the failed M4-A.4 branch `codex/m4-a4-workbench-visual-unification` is retained for forensic reference and was not merged, cherry-picked, reverted, reset, deleted, or pushed during M4-A.4R1.
- KNOWN: M4-A.4R1 branch is `codex/m4-a4r1-restore-original-gallery-structure`, created from `a5080c0b13850ff7e8a59310c1ebfc3ec6ccff9a`; strategy is `RESTORE_FROM_LAST_GOOD_BASE_NOT_PATCH_FAILED_BRANCH`.
- KNOWN: safe baseline structure remains the production contract: MAIN renders via `renderHorizontalGallery()` as `horizontal-gallery main-accordion` with `.gallery-row` flex rows and `.gallery-card`; DETAIL/OTHER render via `renderMasonryGrid()` as `masonry-grid detail-masonry/other-masonry` with `.masonry-card`.
- KNOWN: M4-A.4R1 did not change image discovery, classification, dedupe, ordering, candidate identity, selectors, adapters, download protocol, activeTab/Service Worker bridge, Manifest permissions, optional host permissions, homepage shader, route timings, or WebGL lifecycle.
- KNOWN: M4-A.4R1 applies only surface-level light Workbench tokens: `--studio-bg`, `--studio-surface`, `--studio-surface-soft`, `--studio-ink`, `--studio-muted`, `--studio-border`, `--studio-divider`, `--studio-accent`, `--studio-accent-soft`, `--studio-success`, `--studio-warning`, `--studio-error`, and `--studio-shadow`.
- KNOWN: failed M4-A.4 layout ideas explicitly rejected in R1 tests include `240px` unified card target width, 14px generic grid gap, maximum 3-column gallery, 320px forced single column, 805px forced 3-column grid, MAIN/DETAIL shared card grid, masonry grid replacement, fixed 5:3 thumbnails, and static metadata blocks.
- KNOWN: metadata relocation is deferred: `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`; R1 keeps `.card-head` and `.card-info` absolute/hover-visible to avoid breaking the approved gallery geometry.
- KNOWN: local fixture QA for R1 covered 320px, 480px, and 805px widths; MAIN remained the approved accordion model, DETAIL remained the approved masonry model, `750×450 DETAIL` stayed `DETAIL` and remained selectable, previewable, and included in the download message.
- KNOWN: M4-A.4R1 automated QA result is `178/178 PASS`; focused Side Panel structure/animation regression result is `94/94 PASS`; JS syntax checks passed for all `extension/*.js` and `tests/*.js`; JSON parse, Manifest permission, sensitive API, selector/classification, and shader/route lifecycle boundary checks passed after refined comparison.
- UNKNOWN: `M4-A.4R1 REAL CHROME RETEST = NOT_RUN`; Codex did not control Chrome or access real ecommerce pages in this round.
- KNOWN: `M4-A.4R1 REMOTE PUSH = NOT_RUN_BY_DESIGN`; this round is local-only until the user performs real Chrome retest.

## KNOWN: M4-A.3R2 full-frame silk tuning (2026-08-11)
- KNOWN: M4-A.3R2 started from `e256b9e8658091cd58414e03b42661b1652a54d3` on `codex/m4-a3r-real-visual-tempo-correction`, then created `codex/m4-a3r2-full-frame-silk-tuning`.
- KNOWN: user real Chrome review entering this round is `M4-A.3R REAL CHROME REVIEW = FAIL_SILK_COVERAGE_MOTION_PRESENCE`.
- KNOWN: user screen recording `D:\25308\Videos\屏幕录制\屏幕录制 2026-08-11 142543.mp4` was readable; size `13609980` bytes; SHA-256 `9D0081FF3EC6666FA445F23D4E28ED20CCACDD4EB02B8B279C679EAFF84D3808`.
- KNOWN: M4-A.3R2 removes the shader's strong right-side bias (`rightLight`), left text-area darkening (`textSafeShadow`), and old left-to-right luminance attenuation, and reworks the readability veil from a strong left mask into a low-opacity full-frame tonal overlay.
- KNOWN: first-level silk time progression changed from `u_time * 0.038` to `u_time * 0.054`, within the required `0.052-0.056` range.
- KNOWN: first-level silk base changed from `#020204` to `#010103`; shader base changed to `vec3(0.004, 0.004, 0.010)` with deep purple graphite ridge material and deeper troughs.
- KNOWN: spatial fields were strengthened and widened: `sheetBend 0.46`, `broadCurve 0.53`, `lateralWarp 0.26`, `crossWarp 0.19`, added `wideUndulation 0.16`, fold weights `0.64/0.40/0.34`, and trough weights `0.47/0.27`.
- KNOWN: reveal, module text, route push, hover/focus timing, image workbench paths, product-data paths, adapters, Manifest, and permissions were not intentionally changed.
- KNOWN: local controlled Chrome screenshot QA generated T+0/T+3/T+6/T+9/T+12 frames outside the repository; result is `M4-A.3R2 LOCAL VISUAL QA = PASS` for left-top, left-middle, center, right-middle, and right-bottom coverage.
- KNOWN: M4-A.3R2 automation is `175/175 PASS`; JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`.
- UNKNOWN: `M4-A.3R2 REAL CHROME RETEST = NOT_RUN`; the user must reload the extension and confirm the real Side Panel visual behavior.

## KNOWN: M4-A.3R real visual tempo correction (2026-08-11)
- KNOWN: M4-A.3R started from `3121758fba1fbff2a471e38bef71bef13160b5c4` on `codex/m4-a3-procedural-silk-background`, then created `codex/m4-a3r-real-visual-tempo-correction`.
- KNOWN: user real Chrome review entering this round is `M4-A.3 USER REAL CHROME REVIEW = FAIL_VISUAL_TEMPO_AND_SILK_PRESENCE`.
- KNOWN: user screenshot `C:\Users\25308\AppData\Local\Temp\codex-clipboard-bc30bbb6-baa2-43b3-9a4b-e3f18bfd0d88.png` was readable; size `342946` bytes; SHA-256 `93E29A00512B4FC5C7E4521D64984454BE99626C7763088C2DBB375BC14324CD`.
- KNOWN: user screen recording `D:\25308\Videos\屏幕录制\屏幕录制 2026-08-11 133328.mp4` was readable; size `11141177` bytes; SHA-256 `98A30A8C73B7795B59D76238508E42D570D70A02117479DAC0A6571AE11634C3`.
- KNOWN: the recording begins after the first pink/purple opening, so it is evidence for stable background, hover, Workbench entry/return, and real visual tempo feedback, not proof that first reveal already passed in real Chrome.
- KNOWN: M4-A.3R removes the visible first-level top-left `电商智能助手` label from the production home page and does not replace it with a new generic slogan, logo, capsule, or placeholder.
- KNOWN: reveal layer timing is now `1360ms`, with pink delay `0ms`, purple delay `180ms`, silk home delay `360ms`, and easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- KNOWN: module text reveal now starts at `1000/1170/1340ms`, lasts `1000ms`, keeps independent clipping windows, and keeps `translateY(112%) -> 0`.
- KNOWN: Workbench route push is now `900ms` and keeps the existing direction: home `0 -> -100%`, Workbench `100% -> 0`; return reverses that direction.
- KNOWN: hover/focus remains immediate at `140ms` with no transition delay; planned modules remain fail-closed and do not enter blank pages.
- KNOWN: the silk shader keeps `float t = u_time * 0.038` and does not increase background time speed; visibility was increased through lower-frequency `sheetBend`, `broadCurve`, `lateralWarp`, `crossWarp`, wider ridge widths, stronger fold highlights, and deeper troughs.
- KNOWN: local controlled Chrome visual QA generated V1-V20 screenshots plus T+0/T+4/T+8/T+12 comparison frames outside the repository; result is `M4-A.3R LOCAL VISUAL QA = PASS`.
- KNOWN: local T+0/T+4/T+8/T+12 background comparison showed mean absolute differences of `2.37`, `4.85`, and `7.30`; mean brightness drift stayed small, supporting visible shape movement rather than simple brightness breathing.
- KNOWN: focused Side Panel/M4-A validation after this correction is `91/91 PASS`; full automation result must be read from the final M4-A.3R report for the latest total.
- KNOWN: M4-A.3R did not modify image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selectors, Manifest permissions, optional host permissions, real-site access, telemetry, or remote AI.
- UNKNOWN: `M4-A.3R REAL CHROME RETEST = NOT_RUN`; the user must reload the extension and confirm the real Side Panel visual behavior.

## KNOWN: M4-A.3 procedural black silk background (2026-08-11)
- KNOWN: M4-A.3 started from `dc903810f8c281df45d0129fd7f354e45a1794fc` on `codex/m4-a2-staggered-menu-visual-fidelity`, then created `codex/m4-a3-procedural-silk-background`.
- KNOWN: reference video `D:\25308\Videos\屏幕录制\屏幕录制 2026-08-11 122303.mp4` was readable; size `12242373` bytes; SHA-256 `FFB97DBAB8BF5368CD300723D5C3DA143A2EA8C406C235652D2C0FB106EB17EB`.
- KNOWN: local frame analysis showed low-contrast black/grey silk with broad diagonal/curved folds, soft highlights, no bright white hotspots, and large dark areas; extracted frames stayed outside the repository.
- KNOWN: M4-A.3 changed the first-level final background from white to a local WebGL-generated black silk surface. Opening sequence is pink `#B19EEF` -> purple `#5227FF` -> procedural silk home surface; no production video, bitmap texture, Base64 frame, CDN, remote font, remote shader, or new runtime dependency was added.
- KNOWN: final home colors are base `#020204`, primary text `#F4F1F6`, secondary text `#918D98`, index accent `#9D8AFF`, and hover/focus accent `#B19EEF`.
- KNOWN: canvas structure is home-only and non-interactive: `silk fallback -> silk canvas -> readability veil -> menu content`; canvas is `aria-hidden`, `role=presentation`, `tabIndex=-1`, and `pointer-events:none`.
- KNOWN: rendering is throttled to target `30fps`, caps DPR at `1.5`, pauses when the document is hidden or the Workbench is stable, resumes when returning home, and uses a static black/grey fallback if WebGL is unavailable or context is lost.
- KNOWN: M4-A.2 menu typography, independent clipping windows, `500/585/670ms` stagger, `560ms` page push, planned module fail-closed behavior, and workbench state preservation remain in place.
- KNOWN: local controlled Chrome visual QA captured T0-T18 states and is `PASS`; temporary screenshots/scripts remained outside the repository.
- KNOWN: focused Side Panel/M4-A animation validation is `91/91 PASS`; full automation is `175/175 PASS`.
- KNOWN: M4-A.3 did not modify image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selectors, Manifest permissions, optional host permissions, real-site access, telemetry, or remote AI.
- UNKNOWN: `M4-A.3 REAL CHROME UI RETEST = NOT_RUN`; the user must reload the extension and confirm the real Side Panel visual behavior.
## KNOWN: M4-A.2 staggered menu visual fidelity correction (2026-08-11)
- KNOWN: User evidence entering M4-A.2 recorded `M4-A.1 FULL-VIEWPORT STRUCTURE = IMPLEMENTED`, `IMAGE DISPLAY = PASS_USER_CONFIRMED`, and `IMAGE DOWNLOAD = PASS_USER_CONFIRMED`.
- KNOWN: User evidence also recorded `HOME VISUAL QUALITY = FAIL_LOW_FIDELITY`, `STAGGERED COLOR REVEAL = FAIL`, `MENU ITEM REVEAL = FAIL`, `HOVER RESPONSIVENESS = FAIL`, `PERMANENT PURPLE STRIP = FAIL`, and `UNNECESSARY LARGE TITLE = FAIL`.
- KNOWN: M4-A.2 rebuilt the first-level home page as a minimal white canvas with three module labels as the main visual hierarchy: Product Page Workbench, Store Tracking, and AI Product Image Studio.
- KNOWN: M4-A.2 removed the production `选择工作模块` title, the gray rounded planning capsule, table-like bordered module rows, and the permanent purple home-page side strip.
- KNOWN: M4-A.2 added temporary non-interactive reveal layers: pink `#B19EEF`, purple `#5227FF`, then final white `#FFFFFF`; the stable page is white-only with no persistent pink or purple strip.
- KNOWN: three-layer reveal timing is `680ms`, with pink delay `0ms`, purple delay `90ms`, white delay `180ms`, and easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- KNOWN: each module label now has an independent clipping window and rises from its own row boundary; item reveal starts at `500ms`, `585ms`, and `670ms`, each with `500ms` duration.
- KNOWN: hover and focus-visible feedback use immediate purple accent response with `140ms` duration and no artificial delay; planned modules remain fail-closed on the home page and do not enter blank feature pages.
- KNOWN: first-open layered reveal is separate from Product Page Workbench route push; page push duration is `560ms`, preserving M4-A.1 directionality and existing workbench state.
- KNOWN: M4-A.2 automated validation is `170/170 PASS`; focused Side Panel/M4-A animation tests are `86/86 PASS`; local controlled Chrome visual QA is `PASS`.
- KNOWN: M4-A.2 did not modify image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selectors, Manifest permissions, optional host permissions, real-site access, telemetry, or remote AI.
- UNKNOWN: `M4-A.2 REAL CHROME UI RETEST = NOT_RUN`; the user must reload the extension and confirm the real Side Panel visual behavior.

## KNOWN: M4-A.1 full-viewport push navigation correction (2026-08-11)
- KNOWN: User confirmed M4-A real Chrome image display and image download as `PASS_USER_CONFIRMED` before this correction round.
- KNOWN: User confirmed M4-A real Chrome UI retest failed on full-viewport coverage, visual layer continuity, first-level/second-level push navigation, transition smoothness, and `模块 +` overlap with `技术详情`; status is `M4-A REAL CHROME UI RETEST = FAIL_REQUIRES_M4_A1_FIX`.
- KNOWN: M4-A.1 replaced the old half-width overlay menu with full-viewport route pages for first-level navigation and Product Page Workbench.
- KNOWN: M4-A.1 route states are `INITIAL_ENTERING`, `HOME_ACTIVE`, `TO_WORKBENCH`, `WORKBENCH_ACTIVE`, and `TO_HOME`; both pages use full-width absolute positioning and transform-only push navigation.
- KNOWN: `模块 +` is now a normal workbench header action that returns to the first-level page and no longer uses absolute top-right positioning.
- KNOWN: M4-A.1 automated validation is `162/162 PASS`; focused Side Panel/M4-A and animation tests are `78/78 PASS`; all extension and test JavaScript syntax checks passed.
- KNOWN: M4-A.1 local controlled Chrome visual QA is `PASS`; generated screenshots stayed outside the repository and verified full width, no horizontal overflow, and no header action overlap.
- KNOWN: M4-A.1 did not modify image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selectors, Manifest permissions, optional hosts, real-site access, telemetry, or remote AI.
- UNKNOWN: `M4-A.1 REAL CHROME UI RETEST = NOT_RUN`; the user must reload the extension and confirm the real Side Panel UI.

## KNOWN: M4-A ecommerce assistant product workbench (2026-08-11)
- KNOWN: M4-A started from dd2b577faa77de1ed5ee265099b83cc5fc8af76c on codex/m4-a-ecommerce-assistant-product-workbench.
- KNOWN: Side Panel now has a first-level Ecommerce Assistant product shell with three modules: Product Page Workbench, Store Tracking planned, and AI Product Image Studio planned.
- KNOWN: only Product Page Workbench is open in M4-A. Planned modules show non-operational planning notices and do not enter blank functional pages.
- KNOWN: Product Page Workbench has image material and product data tabs. Existing image classification, filtering, annotation, preview, and download controls remain in the image material workflow or folded technical details.
- KNOWN: product data UI and export protocol are structural only. PRODUCT_DATA_SELECTOR = NOT_FROZEN; Taobao/Tmall/JD product title, price, parameters, and reviews are UNKNOWN / NOT_CALIBRATED.
- KNOWN: product data snapshots are cleared on scan start, scan failure, clear results, and JD read-only calibration mode to prevent stale product data from crossing page generations.
- KNOWN: automated validation for this state is 157/157 PASS via node test; focused M4-A tests cover navigation, tab switching, fail-closed product data empty states, stale snapshot clearing, and safe export protocol.
- KNOWN: Manifest permissions are unchanged: activeTab, scripting, downloads, sidePanel; optional hosts remain unchanged from the previous branch state; no host_permissions were added.
- KNOWN: M4-A did not implement store tracking, AI image studio, formal product data selectors, full review collection, remote AI, telemetry, or real browser/site operations.
- UNKNOWN: M4-A real Chrome Side Panel UI retest is NOT_RUN; next confirmation must be performed by the user in the real extension.

## KNOWN: M3-C.1B JD selector freeze and formal image classification (2026-08-10)
- KNOWN: four read-only JD DOM calibration JSON exports were verified locally with distinct SHA-256 hashes and distinct anonymous fingerprints; no raw JSON was copied into the repository.
- KNOWN: M3-C.1A exported valid_sample_count remains 0, while M3-C.1B records reviewed_evidence_sample_count = 4 and required_evidence_sample_count = 3 for manual offline selector review.
- KNOWN: JD selector profile is now FROZEN as jd-selector-profile-v1; product category coverage remains UNKNOWN.
- KNOWN: frozen MAIN evidence uses img.zoom-img under main-img / image-area / image-zoom-container / stage, plus thumbnail img.image under image-carousel / thumbnails / vertical / item.
- KNOWN: frozen DETAIL evidence uses img descendants under detail-main; DETAIL may be zero until user scroll loads JD detail content.
- KNOWN: JD recommendation, SKU/value, shop/header/avatar/Q&A/floating UI evidence remains OTHER or low-quality exclusion; this is not based on size-only heuristics, product id, full URL, XPath, nth-child, title, or category text.
- KNOWN: JD formal scan now routes through Service Worker -> scan-bridge -> content-bridge -> JD_IMAGE_ADAPTER, and JD downloads use stale tab/page identity isolation like Taobao/Tmall.
- KNOWN: Manifest remains activeTab, scripting, downloads, sidePanel with optional hosts Taobao, Tmall, and https://item.jd.com/*; no host_permissions were added.
- KNOWN: automated validation for this state is 151/151 PASS via node --test tests/*.js; focused JD/Side Panel regression is 80/80 PASS; extension/*.js syntax check passed.
- KNOWN: user confirmed `M3-C.1B REAL CHROME JD CLASSIFICATION RETEST = PASS_USER_CONFIRMED`; real Chrome result was `MAIN = 5`, `DETAIL_BEFORE_SCROLL = 0`, and `DETAIL_AFTER_SCROLL = 6` after manual scrolling and rescan.
- KNOWN: user confirmed `M3-C.1B REAL CHROME JD DOWNLOAD RETEST = PASS_USER_CONFIRMED`; `JD DOWNLOAD COUNT = NOT_RECORDED` because the specific selected/downloaded image count was not provided.
- KNOWN: `SAME_TAB_NAVIGATION MANUAL RETEST = NOT_RUN`; automated stale tab/page isolation tests remain PASS and must not be recorded as a manual same-tab navigation retest.
- UNKNOWN: JD whole-site generality is not claimed; the confirmed manual scope is the user-reported real Chrome JD retest above.
## KNOWN：M3-C.1A 淘宝/天猫下载来源热修复（2026-08-10）

- KNOWN：用户已在真实 Chrome 中完成京东 M3-C.1A 风控误报热修复复测：当前平台 `JD`，当前模式 `京东只读 DOM 校准`，权限状态 `GRANTED`，校准状态 `READY_FOR_EXPORT`，Selector 冻结为 `否`，并成功导出 `jd_dom_calibration_report.v1.20260810063123.json`。
- KNOWN：用户已人工核验该京东 JSON：`schema_version = 1`、`stage = M3-C.1A_JD_READONLY_DOM_CALIBRATION`、`page_type = JD_PRODUCT_UNCALIBRATED`、`host = item.jd.com`、`pathname_pattern = /:file.html`、`risk_state = NONE_DETECTED`、`privacy.validation.ok = true`、`privacy.truncated = false`、`image_candidate_counts.total_image_elements = 101`、`sampled_count = 101`、`visible_count = 72`、`candidate_groups = 20`、`image_candidates = 101`。
- KNOWN：该京东真实样本仅记录为 `M3-C.1A RISK DETECTION HOTFIX REAL CHROME RETEST = PASS`、`REAL JD DOM CALIBRATION = SAMPLE_EXPORTED_PENDING_MULTI_SAMPLE_ANALYSIS`、`JD candidate_export_count = 1`、`JD report valid_sample_count = 0`、`REAL JD SELECTOR FROZEN = false`；不得据此冻结 selector 或开始 `M3-C.1B`。
- KNOWN：同一轮真实 Chrome 发现淘宝/天猫下载回归：淘宝页面可正确识别为 `TAOBAO / 淘宝页面适配`，可产生 `MAIN 5`、`DETAIL 15`，图片预览、分组和选择正常；用户选择 5 张主图后点击“保存选中图片”返回“下载请求缺少页面来源。”；用户报告天猫存在同类问题。
- KNOWN：下载回归根因是原生 Side Panel 的图片下载消息只携带候选图片列表，没有显式页面来源；`service-worker.js` 的下载消息监听仍沿用网页内容脚本时代的 `sender.tab.id` 来源假设，而原生 Side Panel 的 `chrome.runtime.sendMessage()` sender 不包含页面 tab。
- KNOWN：本轮修复将下载来源协议改为 `message.source`，由 Side Panel 仅从已接受扫描快照生成，包含内部运行时使用的 `tabId`、可选 `windowId`、`pageUrl`、`platform`、`scanGeneration`；不会把完整页面 URL 写入日志、错误提示或第二大脑。
- KNOWN：Service Worker 下载前验证 `message.source`：缺失来源继续 fail closed；平台必须为淘宝或天猫且与来源 URL 匹配；当前活动 tab 必须等于来源 `tabId`；当前页面 identity 必须仍等于扫描快照；平台不匹配、切换标签页或同 tab 导航后均拒绝下载并要求重新扫描。
- KNOWN：京东只读校准结果继续不生成正式 `MAIN` / `DETAIL` / `OTHER` 图片下载候选；本轮未修改京东正式分类、京东 selector、京东报告 schema、淘宝/天猫分类 selector、PING → 注入 → PING → SCAN 顺序或 Manifest 权限。
- KNOWN：自动化验证记录为 `141/141 PASS`；新增覆盖淘宝/天猫保存消息携带合法来源、Service Worker 合法淘宝/天猫下载、下载数量匹配、未选择图片不请求下载、来源缺失/平台不匹配/跨标签页/导航变化拒绝、迟到扫描不覆盖新来源、JD 校准不产生下载候选。
- KNOWN：`TAOBAO/TMALL DOWNLOAD HOTFIX AUTOMATED TEST = 141/141 PASS`；`TAOBAO/TMALL DOWNLOAD HOTFIX REAL CHROME RETEST = NOT_RUN`。

## KNOWN：M3-C.1A 京东风控误报热修复（2026-08-10）

- KNOWN：用户首次真实京东校准发现阻塞缺陷：正常 `https://item.jd.com/*` 商品页中主图、缩略图、商品标题、价格、SKU、店铺和加入购物车均正常显示；Side Panel 显示 `JD`、`京东只读 DOM 校准`、权限 `GRANTED`、校准状态 `READY`、有效样本 `0/3`、Selector 冻结 `否`。
- KNOWN：点击扫描后返回“当前京东页面可能处于登录、验证或风控状态，已停止只读校准。”，采样元素和可见元素均为 `0`；该真实样本不得计入有效样本。
- KNOWN：该真实发现记录为 `M3-C.1A REAL JD DOM CALIBRATION = BLOCKED_BY_FALSE_POSITIVE_RISK_DETECTION`、`valid_sample_count = 0`、`real_selector_frozen = false`、`REAL CHROME REGRESSION = NOT_RUN`。
- KNOWN：根因是旧 `jd-calibration.js` 风控检测对前 300 个结构节点的 `id/class/name/type/role` 中任一 `login/passport/captcha/verify/slider/risk/auth` token 直接拦截，未结合可见性、覆盖层、URL 接管状态或正常商品内容证据，导致正常页头/通用登录入口等 token 可误判为风控页。
- KNOWN：本轮热修复后，风控判断改为多信号评估：明确登录接管 URL、可见验证码/安全验证主体、可见风险覆盖层、以及商品核心内容缺失或被覆盖才拦截；正常商品页存在可见商品图片和标题/价格/SKU/购买等结构证据时，不因普通登录入口、非阻断验证文本或隐藏模板关键词拦截。
- KNOWN：本轮仍不实现京东正式图片适配器，不冻结 selector，不进入 `M3-C.1B`，不生成正式 `MAIN` / `DETAIL` / `OTHER` 图片结果，不访问真实网站或真实 Chrome。
- KNOWN：自动化验证已更新为 `136/136 PASS`，新增覆盖正常登录入口不拦截、非阻断验证文本不拦截、隐藏风险节点不拦截、登录接管页/可见验证码/可见风险覆盖层继续拦截、商品 DOM 被验证码覆盖时继续拦截、COLLECT 仍只产出匿名校准证据且不产生正式分类结果。

## KNOWN：M3-C.1A 京东只读 DOM 校准准备（2026-08-10）

- KNOWN：本轮从 `a3821297a3f7942ef0f174d0d90ac05e9b69128a` 新建 `codex/m3-c1-jd-dom-calibration` 分支后实施；M3-B 文档收口提交已由用户手动推送成功，本轮未重复提交该文档收口。
- KNOWN：Manifest 当前权限为 `activeTab`、`scripting`、`downloads`、`sidePanel`；`optional_host_permissions` 为 `*://*.taobao.com/*`、`*://*.tmall.com/*`、`https://item.jd.com/*`；仍无 `host_permissions`。
- KNOWN：平台权限组已拆分为 `TAOBAO_TMALL` 与 `JD`；京东组仅服务 `https://item.jd.com/*` 的只读 DOM 校准，不影响淘宝/天猫自动扫描授权状态。
- KNOWN：京东商品页在 Side Panel 中进入 `JD_READONLY_DOM_CALIBRATION`，不进入正式 `MAIN`、`DETAIL`、`OTHER` 图片结果，不调用正式图片扫描 provider，不启用下载候选。
- KNOWN：京东只读校准由 Service Worker 注入独立 `jd-calibration.js`，执行 `PING → 注入 jd-calibration.js → PING → COLLECT`；淘宝/天猫正式扫描链路和 `scan-bridge.js` 的 PING → 注入 → PING → SCAN 顺序未改动。
- KNOWN：Side Panel 直接在用户点击“允许京东只读校准”时请求 JD optional host permission；初始化、标签切换和页面刷新只查询状态，不自动弹权限框。
- KNOWN：京东校准报告只保留匿名化 DOM 结构证据、尺寸、可见性、属性名、host、路径模式、计数和哈希；不保存完整 URL、完整 HTML、完整页面文本、Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
- KNOWN：自动化验证结果为 `128/128 PASS`；全部扩展和测试 JavaScript 语法检查通过；Manifest 权限检查和生产敏感 API 扫描通过。
- KNOWN：状态记录为 `M3-C.1A_JD_READONLY_DOM_CALIBRATION = IMPLEMENTED / AUTOMATED PASS`、`JD_CALIBRATION_WORKFLOW_READY`、`REAL_JD_DOM_CALIBRATION = NOT_RUN`、`REAL_CHROME_REGRESSION = NOT_RUN`、`REAL_JD_SELECTOR_FROZEN = false`、`target_valid_sample_count = 3`、`valid_sample_count = 0`。
- UNKNOWN：真实京东 MAIN/DETAIL/OTHER selector、推荐区排除规则、跨商品通用性和京东正式适配器规则仍需等待用户导出至少 3 份真实校准样本后再判断。

## KNOWN：Side Panel 可选主机授权自动扫描回归修复（2026-08-10）

- KNOWN：基于 `83f44e4fcbee277b3e7f99a65cb97b69fe2475a4` 的真实 Chrome 复验事实：淘宝商品页点击扩展图标并授权后可扫描，天猫商品页点击扩展图标并授权后也可扫描；因此淘宝/天猫适配器与图片提取能力不是本轮根因。
- KNOWN：同一真实复验同时确认三项回归：一次授权后新淘宝/天猫商品页仍需再次点击扩展图标；Google 等普通 HTTPS 页面被误归类为 `RESTRICTED_URL` 且主状态暴露技术码；MAIN 主图 hover 到第 3 张后鼠标移出会回到第 1 张。
- KNOWN：持久授权根因是旧实现只按当前页面请求单个 optional origin，且未在 `permissions.request()` 成功后用 `permissions.contains()` 验证淘宝和天猫两个 origin 是否均已授予；`activeTab` 临时授权掩盖了持久授权未完整生效的问题。
- KNOWN：本轮把淘宝/天猫 optional origin 收敛到 `platform.js` 的 `AUTOSCAN_OPTIONAL_HOST_PERMISSIONS`，工具栏入口和 Side Panel 授权按钮均一次请求 `*://*.taobao.com/*` 与 `*://*.tmall.com/*`，并用 `contains()` 区分 `GRANTED`、`PARTIAL`、`DENIED`、`NONE`。
- KNOWN：Side Panel 新增“允许淘宝/天猫自动扫描”入口；该按钮的点击处理链直接调用 `chrome.permissions.request()`，成功且两个 origin 均经 `contains()` 验证后立即触发当前页扫描；拒绝或部分授权不会扫描、不会循环弹窗。
- KNOWN：Service Worker 重建后不依赖内存布尔值恢复持久权限状态，而是在扫描当前淘宝/天猫商品页时重新通过 Chrome permissions API 检查当前 origin；普通 HTTPS 非商品页先返回 `UNSUPPORTED_PAGE` 且不注入，浏览器内部页才返回 `RESTRICTED_URL`。
- KNOWN：Side Panel 用户主状态只显示中文用户文案，`RESTRICTED_URL`、`UNSUPPORTED_PAGE`、`ACTIVE_TAB_ACCESS_MISSING` 等技术码与诊断信息保留在错误对象字段中，不拼进主界面 `message`。
- KNOWN：MAIN 主图复位根因是 `gallery-row` 的 `pointerleave`/`focusout` 事件调用 `restoreDefaultGalleryCard(row)`；本轮移除该离开复位事件，行内当前激活卡片保持到用户 hover/focus 另一张，或新扫描/重新渲染后重新初始化。
- KNOWN：本轮未修改淘宝/天猫分类规则、图片发现、去重、排序、下载协议、平台适配器、PING → 注入 → PING → SCAN 顺序，也未进入“超宽图片缩小时保持足够可视高度”视觉任务。
- KNOWN：自动化验证：聚焦工作台测试 `44/44 PASS`，完整 `node --test tests\*.js` 为 `115/115 PASS`；全部 `extension/*.js` 与 `tests/*.js` 语法检查通过；Manifest 权限检查、生产敏感 API 扫描与 `git diff --check` 均通过。
- KNOWN：用户已在真实 Chrome 中完成本轮回归复验并确认“全部通过”：淘宝/天猫只授权一次即可自动跟随扫描，新商品页无需再次点击扩展图标，刷新、标签页切换和重新打开 Side Panel 后仍可扫描，普通网页不再显示技术码，浏览器内部页提示正确，MAIN 保持最后一次悬停图片，快速页面切换没有旧结果覆盖。
- KNOWN：M3-B 历史状态更新为 `M3-B IMPLEMENTED`、`M3-B AUTOMATED TEST = 115/115 PASS`、`M3-B REAL CHROME MANUAL TEST = PASS`、`M3-B PUSH = SUCCESS`、`REMOTE SYNC = 0a7dd78a3812d7d13edc22d1f99fa23571cb899c`。
- KNOWN：本次真实 Chrome PASS 仅覆盖用户明确确认的 Side Panel 可选主机授权、自动扫描、普通页面提示、MAIN 预览保持和迟到结果隔离回归；不自动声明淘宝/天猫全站所有页面结构、所有下载场景或后续新分支回归均已通过。

## KNOWN：Side Panel 淘宝/天猫可选主机授权与自动扫描（2026-08-10）

- 用户已授权本轮从 `a070b39eabe823d29b7287bf6806b8db64d3ce68` 继续实施：增加淘宝/天猫 `optional_host_permissions`、完成首次用户授权入口、完成 Side Panel 初始化/标签切换/页面刷新后的自动扫描、修复“重新扫描”未授权状态、隔离旧标签页和旧 URL 的迟到结果。
- 本轮 Manifest 权限边界更新为：`permissions` 仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`；新增且仅新增 `optional_host_permissions` 为 `*://*.taobao.com/*` 和 `*://*.tmall.com/*`；仍无 `host_permissions`。
- 首次用户授权入口由工具栏点击触发：`chrome.action.onClicked(tab)` 继续使用点击事件提供的准确 `tab.id` 建立短生命周期 activeTab 扫描上下文，并同时为淘宝/天猫页面发起可选主机权限请求；打开原生 Side Panel 不等待无关异步操作。
- Side Panel 的扫描、重新扫描、初始化自动扫描、标签切换自动扫描和页面刷新完成后的自动扫描均通过 runtime 消息进入 Service Worker；页面注入和 PING → 注入 → PING → SCAN 桥接流程仍由 Service Worker/scan-bridge 统一执行。
- “重新扫描”在 activeTab 上下文过期但用户已授予淘宝/天猫可选主机权限时，可通过当前活动标签页和可选主机权限继续扫描；无 activeTab 上下文且无可选主机权限时仍安全返回 `ACTIVE_TAB_ACCESS_MISSING`。
- 旧标签页或旧 URL 的迟到扫描结果通过两层机制隔离：Side Panel 使用扫描 generation 丢弃已被清空或新扫描替代的结果；Service Worker 在扫描返回后复核 tab/window/page identity，若页面已切换或 URL 已变化则返回 `STALE_SCAN_RESULT`。
- 本轮没有修改淘宝/天猫分类规则、图片发现规则、去重规则、排序、下载协议、Side Panel 视觉高度任务、平台适配器或 PING → 注入 → PING → SCAN 顺序。
- 自动化验证记录为 `112/112 PASS`；新增/调整测试覆盖可选主机权限、首次授权入口、初始化/标签切换/刷新自动扫描、重新扫描授权回退、迟到结果隔离、Manifest 权限边界和既有天猫分类回归。
- 真实 Chrome 对本轮可选主机权限自动扫描链路的重新复验已由用户确认 `MANUAL PASS`；不得将该历史 PASS 自动继承为后续新分支的真实 Chrome 回归通过。

## KNOWN：Side Panel 动画 CSS 自定义变量作用域修复（2026-08-08）
- 用户已在真实 Chrome Side Panel DevTools 中确认调试对象为 `chrome-extension://.../side-panel...`；`matchMedia("(prefers-reduced-motion: reduce)").matches` 为 `false`，因此本轮不再把瞬时跳变归因于 reduced-motion。
- 用户真实 DevTools 证据：`ARTICLE.card.gallery-card` 的 `transition-property` 为 `flex-grow, filter`，但 `transition-duration` 为 `0s`、`transition-timing-function` 回退为浏览器默认 `ease`；`root`、`body` 和 card 上的 `--motion-fast`、`--motion-gallery`、`--motion-ease`、`--motion-drawer` 均为空字符串。
- 共同根因已更新为：`extension/sidebar.js` 通过 `documentRef.createElement("style")` 向普通 Side Panel document 注入样式，但动画 token 只定义在 `:host`；普通 document 没有 Shadow DOM host，`:host` 不匹配任何元素，导致 `var(--motion-*)` 无法解析，相关 transition duration/easing 声明无效并回退到 `0s/ease`。
- 本轮最小修复：将同一组自定义属性抽为单一 `SIDEBAR_CUSTOM_PROPERTIES`，同时提供给 `:root` 与原 `:host`；保留 `:host { all: initial; color-scheme: dark; ... }` 中的非动画声明，不把 `all: initial` 施加到普通 document 根节点。
- 本轮没有调整动画时长、缓动曲线、动画属性、最终布局尺寸、hover/focus/pointer 逻辑、分类/排序/去重/选择/筛选/下载逻辑、Manifest、Service Worker 或平台适配器。
- 自动化验证新增普通 document 真实 `createSidebar().mount()` 样式注入路径；隔离 Chromium computed style 证明 `documentElement`、`body` 和 card 均可取得 `--motion-*`，MAIN、DETAIL/OTHER 和筛选抽屉均产生 running transition 与非端点中间值；动画重点测试 `16/16 PASS`，完整回归 `node --test tests\*.js` -> `108/108 PASS`。
- 需要修正上一轮归因：隔离测试中的动画与缓动采样不能证明真实 Side Panel 取得了动画变量；真实 Side Panel computed style 证明主要根因不是缓动前冲，而是变量未生效导致 duration 回退为 `0s`。
- 用户真实 Chrome 重新加载扩展并重新打开 Side Panel 后完成视觉复验：`MANUAL PASS`。修复前动画变量为空，`transition-duration` 回退为 `0s`；修复后用户确认动画已有连续变化过程，不再瞬间完成。

## KNOWN：Side Panel 用户触发布局动效保留（2026-08-08）
- 用户提供真实 Side Panel 录屏 `20260808-0728-08.5483223.mp4`；本轮仅只读分析录屏，没有访问真实电商页面、没有控制用户浏览器、没有读取 Cookie/Token/浏览器 Profile。
- 录屏取证结论：筛选抽屉、`MAIN` 手风琴和 `DETAIL`/`OTHER` 悬浮/重排均存在中间帧，但实际视觉变化仍偏弱、偏集中，用户反馈“一帧秒变”成立为主观观感问题，不是简单“完全没有帧”。
- 本轮最终修复选择：`prefers-reduced-motion: reduce` 下不再压缩用户主动触发的布局动画；继续保留完整布局时长：`MAIN` 900ms、`DETAIL`/`OTHER` 820ms、筛选抽屉 1000ms、画廊重排 FLIP 900ms、分组折叠 520ms；reduced-motion 仅禁用成功粒子、错误抖动和通知入场等装饰动画。
- 自动化验证：reduced-motion 路径现在明确断言 MAIN、瀑布流悬浮、筛选抽屉和画廊重排仍使用完整布局时长并产生可观察动画；焦点动画测试 `10/10 PASS`，工作台交互测试 `37/37 PASS`，完整回归 `node --test tests\*.js` -> `102/102 PASS`。
- 该轮录屏分析本身不是人工通过证据；后续用户重新加载扩展并重新打开真实 Side Panel 后，视觉复验已更新为 `MANUAL PASS`。

## KNOWN：Side Panel 动画时长延长（2026-08-08）
- 用户在 FLIP 重排修复后要求“时间再长一点试试”；本轮仅延长现有 Side Panel 展示层动画时长，不修改最终布局、分类规则、扫描桥、activeTab 授权、下载协议、Manifest 权限或平台适配器。
- 实际参数：`MAIN` 手风琴 `--motion-gallery: 900ms`；`DETAIL`/`OTHER` 瀑布流 hover `--motion-zoom: 820ms`；筛选抽屉 `--motion-drawer: 1000ms`，内部 opacity 为 `900ms`；画廊重排 FLIP `--motion-layout: 900ms`；分组折叠 `--motion-group: 520ms`。
- 自动化验证：焦点动画测试 `tests\m3-b-side-panel-animation-interpolation.test.js` -> `10/10 PASS`；工作台交互测试 `tests\m3-b-1-workbench-ux-classification.test.js` -> `37/37 PASS`；完整回归 `node --test tests\*.js` -> `102/102 PASS`。
- 真实 Chrome 重新加载后的视觉复验已在后续确认中更新为 `MANUAL PASS`；通过证据来自用户重新加载扩展后的真实 Side Panel 观察。

## KNOWN：Side Panel 画廊重排 FLIP 动画修复（2026-08-08）
- 用户提供真实 Chrome 录屏 `20260808-0601-50.0889183.mp4`；Codex 本轮仅只读分析录屏，没有访问真实电商页面、没有控制用户浏览器、没有读取 Cookie/Token/浏览器 Profile。
- 录屏取证结论：`MAIN`、`DETAIL`、`OTHER` 的 hover/展开已经能看到部分连续中间帧；但筛选或分类切换导致的画廊内容重排仍存在接近瞬间换版的硬切感，主要发生在同一批候选重新排布时。
- 根因确认：既有动画测试覆盖了单卡 `flex-grow`、单卡 `transform` 和筛选抽屉宽度插值，但 `render()` 在普通筛选、选择、人工分类等路径中会 `ui.groups.replaceChildren()` 重建分组 DOM，浏览器缺少旧位置到新位置的位移过渡，只能直接显示最终布局。
- 本轮最小修复：在候选卡片上增加 `data-layout-key`，渲染前记录旧卡片位置，渲染后对仍存在或重新出现的候选卡片执行 FLIP 位移动画；正常模式使用 `--motion-layout: 900ms`，当前 reduced-motion 策略不再压缩用户触发的布局动画，仅禁用装饰动画。
- 本轮未修改淘宝/天猫分类规则、图片发现、URL 去重、排序、扫描桥、activeTab 授权、下载协议、Manifest 权限或平台适配器。
- 自动化验证：新增/扩展 Chrome 隔离动画采样，覆盖画廊重排 FLIP transform 中间帧；`node --test tests\*.js` -> `102/102 PASS`；全部 `extension/*.js` 与 `tests/*.js` 语法检查 PASS。
- Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`；无 `host_permissions`、无 `optional_host_permissions`。
- 真实 Chrome 重新加载后的最终视觉复验已在后续确认中更新为 `MANUAL PASS`；本地自动化仍仅作为机制证据。

## KNOWN：Side Panel 可见动画插值修复（2026-08-08）

- 用户基于 `3df9074fa2b282df56f04ddce9de5602b50cbacc` 版本完成真实 Chrome 复验：最终静态布局正确；动画过程 `MANUAL FAIL`；总体视觉复验 `MANUAL FAIL`。
- 失败表现为：`MAIN` 缺少可见连续宽度变化；`DETAIL`/`OTHER` 缺少可见连续浮层缩放；筛选抽屉缺少约 750ms 右侧推入过程；三类交互主要呈现起点和终点，观感卡顿、跳状态。
- 本轮本地隔离 Chrome `151.0.7922.76` 诊断确认：no-preference 下 `prefers-reduced-motion` 未触发，三类 transition 均真实创建，duration 未被压缩为 0；共同问题是公共缓动 `cubic-bezier(0.22, 1, 0.36, 1)` 过度前冲，且 `DETAIL`/`OTHER` transform 仅 `380ms`，有效视觉变化过度集中在动画早段。
- 本轮最小修复：`MAIN` 继续使用无框 `flex-grow` 手风琴，但 `--motion-gallery` 调整为 `700ms`；`DETAIL`/`OTHER` 继续使用无框瀑布流与 `transform: scale(1.32)`，但 `--motion-zoom` 调整为 `600ms`；公共缓动调整为 `cubic-bezier(0.25, 0.1, 0.25, 1)`；筛选抽屉保持 `width: 0px -> var(--drawer-width)`、内部 `translateX/opacity` 机制不变但使用同一更均匀缓动。
- 本轮移除 Chrome-only Side Panel 中 `pointerenter/pointerleave` 与 `mouseenter/mouseleave` 的重复 hover 监听，只保留 pointer 与键盘 focus 路径，避免同一交互二次启动状态切换。
- 本轮未修改淘宝/天猫或其他平台适配器、图片发现、分类、排序、去重、URL、选择、筛选语义、下载协议、Manifest、Service Worker、scan bridge 或 content bridge。
- 修改前完整测试：`92/92 PASS`；新增隔离 Chrome 动画采样测试：`9/9 PASS`；最终完整自动化：`101/101 PASS`。
- 动画机制自动化验证：`AUTOMATED PASS`。
- 真实 Chrome 再次视觉复验：后续已由用户确认更新为 `MANUAL PASS`。

## KNOWN：Side Panel 图片工作台二次动画校准（2026-08-08）

- 本轮只修改 Side Panel 图片工作台展示层的抽屉与画廊动画机制，以及直接相关测试和第二大脑记录；未修改分类、图片发现、去重、排序、URL、选择、下载协议、Manifest 或平台适配器。
- 用户基于 `e4fda31c7ca35344c8bd7da7d4396e66ec9783f0` 版本的真实 Chrome 视觉复验确认：真实 Chrome 视觉复验为 `MANUAL FAIL`。
- 失败原因记录为：`MAIN` 使用固定 `56px/124px` 或 `92px/176px` 宽度模型，图片数量不足时右侧大面积留空；`MAIN` 依赖内部图片 `scale()` 而不是图片面板本身参与宽度分配，破坏手风琴效果；`DETAIL` 长图被 `object-fit: contain` 塞进固定高度横向预览区后变成难辨认细条；仍有可见卡片背景、边框、阴影和图片外留白；筛选抽屉没有真实可见地播放约 750ms 过渡。
- 用户最终确认的展示方案已实现：`MAIN` 使用无框手风琴画廊；`DETAIL` 和 `OTHER` 使用无框紧凑瀑布流；筛选抽屉约 750ms 从右侧推入，并通过外壳宽度逐渐压缩图片结果区。
- `MAIN` 当前使用单一可插值布局属性 `flex-grow`：普通面板为 `--gallery-flex-grow: 1`，展开面板为 `4`，少量图片场景展开为 `3.4`，单张场景保持 `1`；`flex-basis: 0`、`min-width: 0`，每个 `.gallery-row` 始终占满 `100%` 可用宽度，不再使用固定像素宽度端点。
- `MAIN` 图片面板本身参与宽度重新分配；内部图片使用 `width: 100%`、`height: 100%`、`object-fit: cover`，不再通过内部 `scale()` 制造展开效果；`.gallery-row` 保持 `overflow: hidden`，避免图片浮到相邻面板上方。
- `MAIN` 仍保持逐行独立状态模型：每行第一张默认展开，hover/focus 只切换当前行，离开当前行后只恢复该行第一张；切换只更新稳定节点 class，不调用完整 `render()`、不写 `innerHTML`、不重建图片节点。
- `DETAIL` 和 `OTHER` 当前使用 `.masonry-grid` 的 CSS 多列瀑布流，`column-width: 132px`、`column-gap: 6px`；图片使用 `width: 100%`、`height: auto`，保持自然比例，不再作为横向手风琴或固定高度 `contain` 预览。
- `DETAIL`/`OTHER` 悬浮或键盘聚焦时只对当前透明图片单元做浮层 `transform: scale(1.32)`，不改变瀑布流真实布局尺寸、不推动相邻图片；同一网格内切换 hover 会清理旧 `is-masonry-hover`。
- 瀑布流边缘放大方向在真实布局可用时按 `getBoundingClientRect()` 中的图片中心位置判断左/中/右；测试环境或无布局矩形时回退到稳定索引与列数近似，避免靠边图片优先向面板外扩张。
- 分组折叠兼容性保持：折叠/展开过程中 `.group-body` 使用高度与 `overflow: hidden` 控制动画，`transitionend` 后展开态恢复 `height: auto` 与 `overflow: visible`，允许 `DETAIL`/`OTHER` 悬浮图适度视觉溢出；不使用 `display:none` 或删除 DOM。
- 筛选抽屉外壳保持稳定 DOM，关闭端点为 `width: 0px`，打开端点为 `width: var(--drawer-width)`；不使用 `width:auto`，也不同时动画 `max-width` 或 `flex-basis`。内部内容固定目标宽度并同步 `translateX(100%) -> translateX(0)` 与 `opacity: 0 -> 1`。
- 筛选按钮只调用 `setFilterDrawerOpen()` 切换稳定节点状态，不触发完整图片区 `render()`；抽屉外壳、抽屉内部、图片分组和图片卡片节点在快速开关过程中保持同一对象。
- 本轮自动化验证：修改前完整测试为 `91/91 PASS`；新增 1 个 DOM 交互测试；重点测试 `node --test tests\m3-b-1-workbench-ux-classification.test.js` 为 `37/37 PASS`；当前完整测试 `node --test tests\*.js` 为 `92/92 PASS`。
- 动画机制：`AUTOMATED PASS`。
- 真实 Chrome 二次视觉复验：后续已由用户确认更新为 `MANUAL PASS`。
- Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions` 或 `optional_host_permissions`。

## KNOWN：Side Panel 图片工作台真实动画复验（2026-08-08）

- 用户真实 Chrome 复验结论：重新加载扩展并重新打开 Side Panel 后，动画现在确实存在连续变化过程，不再瞬间跳到终态；记录为 `MANUAL PASS`。
- 该 `MANUAL PASS` 仅覆盖本轮 Side Panel 动画 CSS token 作用域修复后的真实视觉复验，不代表后续新动画需求或所有浏览器环境均已覆盖。

## KNOWN：M3-B.2D 淘宝富文本详情图新结构校准（2026-08-07）

- 用户提供的淘宝人工标注报告已只读核验：`taobao-image-labels-20260807093342.json`，大小 `79423` bytes，SHA-256 为 `2DDB9498ADE750E689DA052BDE550CC788CF78A8CD4E2D76AF3DBE2B20730ADC`；原始 JSON 未修改、未纳入仓库。
- 报告包含 55 条候选：修复前自动分类为 `MAIN` 5、`DETAIL` 0、`OTHER` 50；人工标注为 `MAIN` 5、`DETAIL` 14、`NOISE` 33、`UNKNOWN` 3。
- 已确认根因：M3-B.2B 的详情正向规则只覆盖 `descV8-singleImage-image` 结构，缺少 `richImg + descV8-richtext` 和 `richImg + hlg_list_*` 详情富文本结构；另有一张 `descV8-singleImage-image` 漏判，是因为此前对淘宝系 `!!<数字>-tps-<宽>-<高>` URL 的阻断过宽，淘宝详情结构证据被 URL 规则覆盖。
- 已实现最小修复：`extension/taobao-adapter.js` 中的淘宝系共享分类器新增 `richImg + descV8-richtext` 与 `richImg + hlg_list_*` 详情证据；`richImg` 单独出现仍不判 `DETAIL`；推荐模块 `recommend--*` 负向证据先于详情正向规则。
- 当前 `tps` 规则已收窄：淘宝 `item.taobao.com` 不再因 URL 命中 `tps` 而单独覆盖完整详情结构证据；天猫 `tmall.com` 仍保留 M3-B.2C 封板所需的平台素材保护，天猫已验收样本不降级。
- 已新增/调整匿名化结构测试，覆盖富文本详情、动态 `hlg_list_*`、孤立 `richImg`、推荐模块误判保护、淘宝旧主图/详情规则、天猫封板主图/详情/推荐回归和 Manifest 权限边界。
- 自动化验证结果为 `84/84 PASS`；修改前测试数量为 `82`，本轮新增测试数量为 `2`。Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions` 或 `optional_host_permissions`。
- 本轮未访问真实淘宝/天猫页面、未控制 Chrome、未执行真实下载、未读取 Cookie/Token/LocalStorage/SessionStorage/浏览器 Profile。
- 用户已重新加载插件并复验此前两个淘宝 `DETAIL` 失败商品；两个商品目前均能正常取得详情图，原先 `DETAIL` 全部落入 `OTHER` 的问题未再出现，当前未发现新的图片分类问题。M3-B.2D 真实淘宝复验记录为 `MANUAL PASS`，适用边界仅为此前两个 `DETAIL` 失败商品的修复回归通过。
- 本次收尾已定位并处理 Side Panel 中的无文字开关：该控件实际用途为普通模式下“包含低质量图片”，通过 `ui.showSuspicious` 的 `change` 事件切换 `state.showSuspicious`，不是标注模式或报告导出的入口。根因是窄 Side Panel 下 checkbox 与文字的排列不够稳健，容易只剩右侧开关可见；最终处理为保留功能，恢复稳定可见中文标签和 `aria-label`，并新增自动化覆盖其可见标签、可访问名称、普通模式低质量显示和标注模式独立入口。
- 本轮未修改淘宝/天猫分类生产规则、图片发现、去重、排序、下载协议或 Manifest 权限。

## UNKNOWN / NOT_RUN：M3-B.2D

- Side Panel 无文字开关修复后的真实界面重新加载确认：`NOT_RUN`。自动化可证明 DOM、事件链和可访问名称，不能替代用户在真实 Chrome 中确认视觉显示。
- 淘宝全站永久通用性：`NOT CLAIMED`。当前 `MANUAL PASS` 不代表所有淘宝店铺、版本、DOM 结构或全部 `OTHER` 候选均已逐张确认。
- 用户未重新逐张确认 M3-B.2D 标注报告中的 `14 DETAIL / 33 NOISE / 3 UNKNOWN` 全部边界；文档只能记录两个原失败商品均已恢复详情图识别，用户当前未发现误分类。

## KNOWN：M3-B.2C 天猫分类真实人工验收封板（2026-08-07）
- 代码实施提交 `8a492efdc4d89a0c62e1a8fb760b9cfa196b0ccf` 已完成：`TMALL_IMAGE_ADAPTER` 保持独立 `TMALL` 身份并复用淘宝系同构结构分类器；本地自动化为 `82/82 PASS`，Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions` 或 `optional_host_permissions`。
- 用户已在真实 Chrome 的原天猫商品页完成复验；该事实来自用户人工验收，不是 Codex 本轮控制浏览器或重新访问真实网站。
- 原天猫商品页最终正确基准为：`MAIN` 5 张、`DETAIL` 17 张、跨商品推荐保持 `OTHER`。
- 旧报告中记录的 16 张详情图是人工首次标注时漏数 1 张；重新逐张比对后，17 张全部属于当前商品真实详情图。这不是代码误判，也不需要修改分类规则。
- 用户随后更换 3 个新的天猫商品链接测试，3 个新商品的主图分类均正确、详情图分类均正确，未发现新的误分类。
- 本轮人工验证样本总数为 4 个真实天猫商品：原校准商品 1 个 + 新增商品 3 个。
- 状态更新为：天猫主图分类 `MANUAL PASS`；天猫详情图分类 `MANUAL PASS`；天猫推荐商品排除 `MANUAL PASS`；天猫跨商品通用性 `MANUAL PASS（4个真实商品样本）`；`M3-B.2C` 为 `MANUAL PASS`。
- 适用边界：`MANUAL PASS` 仅代表当前 4 个真实天猫商品样本通过，不代表天猫全站所有店铺、版本和页面结构均已覆盖。后续遇到新 DOM 结构或新分类错误时，应作为独立校准任务处理，不能把当前规则描述为全站永久通用。
- 淘宝现有验收状态保持不变；本轮不宣布整个 M3-B 或插件生产可用。

## KNOWN：M3-B.2B 淘宝图片分类首次校准（2026-08-07）

- 用户提供的人工标注报告已只读核验：文件大小 `92159` bytes，SHA-256 为 `148e1cc9fa3667ff5b48e051ae9ef18d21027304ff70cb81474782e462864529`；原报告未修改，也未纳入仓库。
- 本轮人工验收状态更新为：activeTab 授权入口 `MANUAL PASS`；真实 Chrome 重新扫描 `MANUAL PASS`；M3-B.2A 标注模式 `MANUAL PASS`；真实 JSON 标注导出 `MANUAL PASS`；真实淘宝分类 `MANUAL FAILED`，进入首次校准；真实淘宝噪声过滤 `MANUAL FAILED`，进入首次校准。
- 报告包含 61 条候选记录、5 张人工主图（`#009–#013`）、13 张人工详情图（`#022–#034`）、25 张人工噪声和 18 张暂不确定；当前自动分类为 61 张 `OTHER`。移除用户名、密码、query 和 fragment 后，安全 URL 为 60 个唯一值，唯一重复组为 `#016/#017`。
- M3-B.2B 初版高精度淘宝分类：主图必须同时命中 `thumbnailPic--*`、祖先 `thumbnailItem--*` 和祖先 `thumbnails--*`；详情图必须命中 `descV8-singleImage-image`、详情容器组合和商品详情根区域；当时命中 `!!<数字>-tps-<宽>-<高>` 平台素材路径时保持 `OTHER`。M3-B.2D 后，淘宝详情结构内的 `tps` URL 不再被该 URL 规则单独覆盖，天猫仍按 M3-B.2C 封板边界保留平台素材保护。
- `mainPicImageEl`、`mainPic--*`、缩放背景、`valueItemImg--*` 和缺少完整组合证据的候选不因尺寸或长宽比进入 `MAIN`/`DETAIL`；#035 的平台素材保护不按整个 CDN 域名排除。
- 通用发现已按去除用户名、密码、query 和 fragment 后的精确安全 URL 去重；保留首个下载 URL，合并 `sources`、`occurrenceCount` 和可用尺寸，不激进合并不同路径变体。
- 已增加淘宝页面 UI 语义的现有低质量标记覆盖；普通模式仍由现有疑似候选隐藏机制隐藏明确 UI 素材，全部候选/标注模式仍保留完整候选。`leftAvatar--` 对应的人工暂不确定样本不被本轮单独提升为明确噪声。
- 自动化验证实际为 `76/76 PASS`；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无新增主机权限、远程脚本或敏感数据读取。

## INFERRED：M3-B.2B 当前实现边界

- 当前规则是基于一份真实商品页人工标注和脱敏 DOM 证据的首次校准，不足以证明淘宝跨商品通用性。
- 下一次真实复验需要确认原商品页的 #009–#013、#022–#034、#035、#014/#015 和 #036–#048 结果是否与本地规则一致；复验通过后再选择 2–3 个不同淘宝商品页验证通用性。

## UNKNOWN / NOT_RUN：M3-B.2B

- 淘宝首次校准在原真实商品页的 Chrome 复验：`NOT_RUN`。
- 淘宝跨商品通用性：`NOT_VERIFIED`。
- M2、M3-A、M3-B 和 M3-B.1 既有人工验收未因本轮自动化结果改变；M3-B.1 仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`。

## KNOWN：M3-B.2A 淘宝全量候选图片人工标注模式（2026-08-07）

- 用户真实 Chrome 人工验收已确认：重新加载扩展并在淘宝商品页扫描后，Side Panel 显示 `当前平台：TAOBAO`、`当前模式：淘宝页面适配`、`主图：0张`、`详情图：0张`、`其他/未分类：44张`，且未再出现 `ACTIVE_TAB_ACCESS_MISSING`。
- 因此状态更新为：activeTab 授权入口 `MANUAL PASS`；真实 Chrome 重新扫描 `MANUAL PASS`；真实淘宝分类 `MANUAL FAILED`；真实淘宝噪声过滤 `MANUAL FAILED`。截图中已出现淘宝 Logo 等明显噪声图，但本轮不修分类和噪声规则。
- 本轮只新增面向人工校准的“全部候选 / 标注模式”：在现有原生 Side Panel 图片工作台中按当前扫描结果原始顺序显示全部唯一候选，不受 `MAIN`/`DETAIL`/`OTHER` 自动分组和右侧普通筛选隐藏影响。
- 每个候选在当前扫描结果内获得稳定编号 `#001`、`#002`、`#003`……；默认人工标注为 `UNKNOWN` / “暂不确定”，可互斥改为 `MAIN` / “主图”、`DETAIL` / “详情图”、`NOISE` / “噪声/排除”。人工标注与下载勾选相互独立，不触发下载。
- 标注报告导出使用现有 `downloads` 权限，经 Service Worker 下载 JSON；报告包含全部候选，并导出 `candidateId`、`displayIndex`、`manualLabel`、`automaticCategory`、自然尺寸、来源域名、脱敏图片 URL、发现来源摘要和结构性 DOM 证据。
- 导出的 `safeImageUrl` 和页面 URL 移除用户名、密码、query 和 fragment；`domEvidence` 只保留标签名、属性名、必要 class/id/role/context 摘要、scope、尺寸和 occurrenceCount，不导出完整 HTML、完整页面文本、Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
- 自动化验证结果：M2/M3-A/M3-B/M3-B.1/M3-B.2A 回归合计 `68/68 PASS`；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions` 或 `optional_host_permissions`。
- 用户已在真实 Chrome 中完成标注模式打开、候选逐项人工标注和 JSON 报告导出，M3-B.2A 标注模式与真实 JSON 标注导出为 `MANUAL PASS`；淘宝分类与噪声过滤仍为 `MANUAL FAILED`，不得宣布通过。

## KNOWN：M3-B.1 第 5 轮 activeTab 授权入口修复（2026-08-07）

- 用户真实 Chrome 人工验收已确认：第 4 轮重新加载扩展后，淘宝页不再显示“不支持扫描”，而是显示“当前页面暂未获得按需扫描授权。（ACTIVE_TAB_ACCESS_MISSING）/ Cannot access contents of the page...”。这证明活动标签页识别 `PASS`、受限页面判断修复 `PASS`，但 activeTab 临时授权入口 `FAIL`，脚本注入 `BLOCKED`，content bridge 扫描 `NOT_RUN`。
- 本轮根因确认：旧实现依赖 `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` 打开原生 Side Panel，再由 `side-panel.js` 后续自行执行活动标签页查询、脚本注入和页面消息；该链路能识别标签页，但后续扫描不处在工具栏点击的 activeTab 授权上下文中。
- 本轮实现改为唯一工具栏入口 `chrome.action.onClicked(tab)`：Service Worker 直接使用点击事件提供的 `tab.id` 建立短生命周期内存授权上下文，并立即调用 `chrome.sidePanel.open({ tabId })`；同时显式设置 `openPanelOnActionClick: false`，避免持久声明式入口继续竞争。
- `extension/scan-bridge.js` 已接入正式运行链路，由经典 MV3 Service Worker 通过 `importScripts("scan-bridge.js")` 加载；Service Worker 负责授权目标验证、PING、按依赖顺序注入、二次 PING 和 SCAN；Side Panel 不再直接调用 `chrome.scripting.executeScript` 或 `chrome.tabs.sendMessage`。
- 扫描桥注入顺序保持为：`core.js`、`platform.js`、`structured-adapter.js`、`adapters.js`、`taobao-adapter.js`、`tmall-adapter.js`、`content-bridge.js`。
- 自动化验证结果：M2/M3-A/M3-B/M3-B.1 回归合计 `64/64 PASS`；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions` 或 `optional_host_permissions`，action 无 `default_popup`。
- 原生 Side Panel 布局：`MANUAL PASS`；活动标签页识别：`MANUAL PASS`；activeTab 授权入口修复：`AUTOMATED PASS` 且后续真实 Chrome 复验为 `MANUAL PASS`；真实 Chrome 重新扫描：`MANUAL PASS`；真实淘宝分类为 `MANUAL FAILED`；真实淘宝噪声过滤为 `MANUAL FAILED`；M3-B.1 仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不得关闭。

## KNOWN：M3-B.1 第 4 轮 Side Panel 扫描桥接修复（2026-08-06）

- 用户真实 Chrome 人工验收已确认：原生 Side Panel 打开 `PASS`，网页与 Side Panel 真实并排 `PASS`，Side Panel 到当前淘宝页面扫描 `FAIL`。
- 用户已排除普通操作问题：关闭 Side Panel、保持淘宝商品页为当前页面、重新点击插件图标打开 Side Panel、点击“重新扫描”后，仍显示“不支持扫描 / 当前平台：UNKNOWN / 尚未连接当前页面”。
- 本轮只修复 Side Panel → 当前活动标签页 → content bridge → 图片扫描结果链路，没有修改原生 Side Panel 布局、淘宝分类规则、噪声过滤、下载协议、Manifest 权限或其他平台能力。
- 已确认的生产根因：`extension/side-panel.js` 旧实现使用 `chrome.tabs.query({ active: true, currentWindow: true })`，在 Side Panel 环境可能取错当前窗口；同时 `tab.url` 缺失会被 `isRestrictedPage()` 直接判为受限页，导致普通 HTTP/HTTPS 页面被误报为“不支持扫描”。
- 本轮实现改为优先使用 `chrome.tabs.query({ active: true, lastFocusedWindow: true })` 取得有效 `tab.id`；`tab.url` 缺失不再直接判为受限页；明确执行 `PING → 注入依赖脚本 → PING → SCAN` 握手流程。
- 内容桥新增 `PROJECT_012_CONTENT_BRIDGE_PING`，并在 PING/SCAN 中区分 `TAB_NOT_FOUND`、`RESTRICTED_URL`、`ACTIVE_TAB_ACCESS_MISSING`、`INJECTION_FAILED`、`BRIDGE_UNREACHABLE`、`BRIDGE_DEPENDENCY_MISSING`、`SCAN_FAILED`。
- 自动化验证结果：M2/M3-A/M3-B/M3-B.1 回归合计 `60/60 PASS`；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions`。
- 真实 Chrome 重新扫描仍为 `NOT_RUN`；真实淘宝分类仍为 `FAILED/NOT_RUN`；真实淘宝噪声过滤仍为 `FAILED/NOT_RUN`；M3-B.1 状态仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不得关闭。

## KNOWN：产品方向迁移（2026-08-05）

- 项目 012 的正式产品方向已迁移为面向国内及跨境主流电商平台的运营侧边栏插件。
- 长期架构方向是“通用核心 + 平台适配器 + 通用兜底”。
- 当前工作台界面形态已采用 Chrome 原生 Side Panel；上一轮网页内注入侧边浮窗实现已被 M3-B.1 第 3 轮迁移取代。
- 第一个核心模块是图片采集；平台按优先级逐步接入，不要求第一版同时支持全部平台。
- 旧的“普通网页通用图片抓取工具”定位被新的产品方向取代，但现有 M1/M2 通用能力作为技术基础和通用兜底保留。
- 本次仅完成文档方向迁移，没有实现平台适配器、商品页识别或侧边浮窗。

## KNOWN：当前 M2 状态

- M2 生产代码已实现，Node 内置自动化测试 `18/18` 通过。
- M2 的 Popup 完整人工交互、真实商品页复验、下载逐项确认和真实误判边界仍为 `NOT_RUN`，M2 尚未正式关闭。

## KNOWN：M3-A 冻结状态（2026-08-06）

- 首个电商化开发里程碑已冻结为：`M3-A：页面侧边浮窗基础框架 + 平台识别 + 平台适配器接口 + 通用兜底接入`。
- 在冻结记录创建时，M3-A 只冻结范围、验收条件、非目标和风险；实现工作随后获得授权并已单独记录。
- M3-A 要保留旧 Popup 可用性，并复用 M1 的发现、去重、选择、本地下载和 M2 疑似杂图标记能力。
- 第一平台、平台选择器和适配器具体方法名仍为 `UNKNOWN`；M3-A 首轮已采用 `open` Shadow DOM，但长期最终界面隔离方式仍需后续验证。

## KNOWN：M3-A 首轮实现状态（2026-08-06）

- M3-A 首轮代码已实现：共享核心、页面平台识别、适配器注册/回退、普通 DOM 宿主 + `open` Shadow DOM 侧边浮窗，以及 Service Worker 下载消息边界。
- 旧 Popup 仍保留，且通过 `extension/core.js` 复用图片发现、M2 分类和下载命名核心；本次没有实现任何真实平台专属图片适配器。
- Manifest 仍为 Manifest V3，权限仍只有 `activeTab`、`scripting`、`downloads`；新增的后台入口仅为本地 `service-worker.js`。
- Node 自动化测试共 `29/29` 通过，其中原 M2 测试 `18/18`，新增 M3-A 测试 `11/11`；JavaScript 语法检查、Manifest 解析、权限和敏感边界离线检查均通过。
- M3-A 尚未关闭；Chrome、Fixture 页面、普通商品页、受限页面和真实下载的人工验证仍为 `NOT_RUN`。M2 仍开放，原有 M2 人工复验不得借本次实现自动关闭。

## KNOWN：M3-B 上一轮实现状态（2026-08-06，已被 M3-B.1 原生 Side Panel 迁移覆盖）

- M3-B 代码已实现：Popup 的“扫描当前页面”会按用户手势注入或复用图片工作台并请求扫描；工作台为 Shadow DOM 隔离的大型双栏工作区，左侧按 `MAIN`、`DETAIL`、`OTHER` 分组，右侧提供确定性 AND 筛选。
- 淘宝是本阶段唯一实现的平台适配器，至少处理 `item.taobao.com`；适配器只依据明确主图/详情 DOM 区域证据分类，无法证明的候选归入 `OTHER`。未命中、拒绝或异常时回退通用发现并保留 warning；其他平台没有新增专属适配器。
- M2 低质量标记继续由共享核心处理；工作台默认隐藏低质量候选，用户可以打开“包含低质量图片”并继续手动选择。M1 的去重、下载命名和 Service Worker 下载消息边界未改为上传或服务端链路。
- 已在代码层修复两项 M3-A 缺陷：首次打开工作台立即根据 URL 显示平台；受限页面错误位于 Popup 主要操作区并使用 `role="status"`/`aria-live`。
- Manifest 仍为 Manifest V3，权限仍只有 `activeTab`、`scripting`、`downloads`；本次未读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
- 本地 Node 自动化测试当前共 `40/40` 通过：M2 `18/18`、M3-A `11/11`、M3-B 新增 `11/11`；JavaScript 语法、Manifest JSON、权限和 `git diff --check` 检查通过。
- M3-B 尚未关闭；新版本 Chrome、Fixture、受限页面和真实淘宝商品页人工验证全部为 `NOT_RUN`。M2 和 M3-A 仍保持开放，不能用本轮自动化结果替代人工验收。

## KNOWN：M3-B.1 第 3 轮原生 Side Panel 实现状态（2026-08-06）

- M3-B.1 的工作台已迁移到 Chrome 原生 Side Panel：Manifest 新增 `sidePanel` 权限和 `side_panel.default_path = "side-panel.html"`，action 不再配置 `default_popup`；Service Worker 配置工具栏点击打开 Side Panel。
- 网页固定覆盖层、网页宿主、网页 Shadow DOM 工作台和网页 resize/collapse 控件不再是当前入口；旧 `popup.html`/`popup.js` 文件保留为迁移期间代码资产，不作为工具栏默认入口。
- Side Panel 在用户点击“重新扫描”后，按需使用 `scripting` 注入幂等 `content-bridge.js`，通过消息返回现有 core、淘宝/天猫适配器或通用回退结果；标签页切换或当前标签页 URL 变化会清空旧候选。
- 淘宝继续处理 `item.taobao.com`，天猫适配器仅处理 `detail.tmall.com`；主图和详情图只接受明确 DOM 证据，无证据候选进入 `OTHER`，低质量候选只标记/默认隐藏，不永久删除。
- Side Panel 内保留暗色工作台、`MAIN`/`DETAIL`/`OTHER` 三组、筛选、图片整图选择、悬浮选择框和预览、持久选中标记、六方向双向拖拽、`classificationSource: "MANUAL"`、M2 质量标记和 Service Worker 本地下载边界。
- 空闲通知完全隐藏；扫描/下载状态使用顶部通知，错误可关闭，成功/警告按当前生命周期自动隐藏；选择数量进入 `保存选中图片（N）` 按钮。
- 本轮 Node 自动化共 `57/57 PASS`：M2 `18/18`、M3-A `11/11`、M3-B `11/11`、M3-B.1 迁移与交互测试 `17/17`；相关 JavaScript 语法、Manifest、权限、安全边界和 `git diff --check` 离线验证需以本轮报告的实际执行结果为准。
- M3-B.1 状态仍为 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`；M2、M3-A、M3-B、M3-B.1 均保持开放。
- 真实 Chrome Side Panel/Fixture 交互仍为 `NOT_RUN`；真实淘宝分类准确性仍记录为 `FAILED/NOT_RUN`，不得将离线自动化结果写成真实页面通过。

## INFERRED：M3-B.1 证据边界

- 本地淘宝/天猫 Fixture 和 mock 测试能证明当前证据选择器、分类优先级、回退、去重和交互状态逻辑；不能证明真实平台不同版本 DOM 的分类完整率。
- 低质量标记使用来源上下文、语义属性、来源类型和 M2 尺寸信号，是可恢复的质量提示，不是图片价值的最终判断。

## UNKNOWN / NOT_RUN：M3-B.1

- 真实淘宝主图、详情图、Logo、推荐图和广告的分类准确性：`FAILED` / `NOT_RUN`，没有新的真实页面证据支持通过。
- 真实天猫主图、详情图和其他图片的分类准确性：`UNKNOWN` / `NOT_RUN`。
- Chrome 原生 Side Panel 的打开、网页缩小、Chrome 宽度控制、关闭恢复、暗色界面、长图瀑布流、六方向拖拽、顶部通知、扫描通信、受限页面错误和真实下载反馈：`NOT_RUN`。
- 动态懒加载、跨域 iframe、closed Shadow DOM、CSP、防盗链、大量图片性能和其他网站兼容性：`NOT_RUN`。

## KNOWN：当前正式项目范围

- 项目 012 只开发 Google Chrome 浏览器插件前端。
- 项目 012 不开发后端服务、数据库、服务端存储、服务端分析、AI 服务、服务器部署或运维。
- 如果未来实现 HTTP 上传，只实现插件端可配置的 HTTP 客户端；外部接收服务器不属于项目 012。
- DEC-001 仍是历史产品概念架构记录；项目 012 当前实际开发范围以 DEC-003 为准。

## KNOWN：M1 实现状态

- 已完成不依赖构建工具的 Chrome Manifest V3 Popup 扩展。
- 当前扩展版本为 0.1.0，实际权限为 activeTab、scripting、downloads。
- 用户点击扫描后，插件按需只读扫描当前活动页面。
- 已实现通用图片发现、候选去重、来源保留、疑似无意义分类、用户选择和 Chrome 默认下载目录保存。
- 已创建本地 test-fixtures/generic-image-fixture.html 和人工测试指南。
- 已完成 Manifest JSON、JavaScript 语法、fixture 标记、权限范围、网络上传逻辑和敏感值形态的离线检查。
- M1 候选模型是采集候选结构，不等于已经冻结的后端快照接口。

## KNOWN：M1 首次部分人工验证

- 用户提供的本地 Fixture 截图中，Popup 显示“发现29次资源”“去重后14个候选”和“1个疑似无意义图片”，并能够展示图片候选。
- 用户提供的真实淘宝商品页面截图中，Popup 显示“发现82次资源”和“去重后40个候选”，并能够展示缩略图和图片来源。
- Chrome 能够加载并打开扩展，Popup 能够打开和显示，按需扫描链路能够产生扫描结果。
- Popup 能够显示候选图片、来源、计数和疑似图片标记。
- 分类器标记了1个疑似图片；这不证明疑似图片判断已完全正确。
- 淘宝页面可记录为初步兼容，不代表淘宝完整兼容或图片已抓全。
- 截图存在于对话中，未归档到仓库；Codex 未访问真实网站或运行浏览器自动化。

## KNOWN：M1.1 下载链路部分人工验证

- 用户提供的本地 Fixture 下载截图显示 3 个下载项均为“完成”；用户明确反馈下载都成功了。
- 用户提供的一个真实淘宝商品页面截图显示 Popup 最终状态为“保存完成：成功 5，失败 0，状态未确认 0。”
- 截图显示下载文件位于 Chrome 默认下载目录下的 competitor-images/2026-08-04/；截图中的默认目录为 D:\1-下载-浏览器。
- Fixture data URL 产生的文件名没有被强制追加 .jpg；淘宝图片截图中可见 .jpg 和 .webp 等可识别扩展名。
- 文件名保留来源文件名特征，并包含时间戳和序号。
- 上述证据只覆盖本地 Fixture 的一批 3 个文件和一个淘宝商品页面的一批 5 个文件，不推导所有网页的下载成功率。
- 截图存在于对话中，未归档到仓库；Codex 未访问真实网站或运行浏览器自动化。

## KNOWN：M1.2 图标兼容性修复与离线验证

- 已完成 Chrome Manifest 图标兼容性修复；Manifest 的 `action.default_icon` 和 `icons` 均改为引用项目内 PNG 图标。
- 已新增 `extension/icons/icon-16.png`、`icon-32.png`、`icon-48.png` 和 `icon-128.png`；四个文件均已通过 PNG 签名、像素尺寸、RGBA 解码和透明背景检查。
- PNG 使用本机 Chrome 151 无头模式从项目内 `icon.svg` 离线栅格化生成，使用过独立临时 Profile；临时包装页、Profile 和日志已清理。
- `extension/icons/icon.svg` 保留为源文件，SHA-256 为 `DD208A3B585B0229C956615C562EF9A206193460A0F4629A1482929DCA5614E3`，内容未修改。
- Manifest JSON、图标引用路径和 `git diff --check` 离线检查已通过；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`。
- 已在人工测试指南中补充 M1.2 图标检查和 Popup 交互检查步骤。
- M1.2 实现已提交为 `4c0bceadbf13fb862b7da18a925df790bb0ecfd8`；该提交已上传到 GitHub 私有仓库的开发分支。

## KNOWN：M1.2 本地 Fixture 部分人工验证

- 用户在 Chrome 中重新加载扩展后反馈“都正常，无意外”；截图显示工具栏图标、Popup 和本地 Fixture 页面正常工作。
- 本地 Fixture Popup 显示“发现29次资源”“去重后14个候选”“1个疑似无意义图片”。
- 用户完成人工交互：全选后“已选择”显示 14，取消全选后显示 0，仅选非疑似后显示 13；显示/隐藏疑似图片和手动勾选数量同步均未见异常。
- 用户从本地 Fixture 选择 3 个候选并保存；Chrome 下载记录和下载目录截图显示 3 个文件均已出现，用户反馈无异常。
- 本次下载目录截图显示为 Chrome 默认下载目录下的 `competitor-images/2026-08-05/`；文件名为 `svg__时间戳_序号` 一类，未强制追加 `.jpg`。
- 证据来源为用户提供的对话截图和用户明确反馈；截图未归档到仓库。
- 以上证据只覆盖本地 Fixture 的一次 M1.2 交互和 3 项下载，不推导所有网页、所有图片来源或 M1 完整验收通过。

## KNOWN：M1 已按正式关闭标准完成（2026-08-05）

- `FROZEN.md` 中的四项 M1 正式关闭标准已由用户确认并作为权威口径保留。
- 本地 Fixture 验证已通过。
- 用户在一个真实电商商品页完成图片发现、筛选和选择：Popup 显示发现 86 次、去重后 42 张。
- 用户选择并下载 3 张图片；下载目录生成 3 个 WebP 文件，3 个文件均可正常打开，且下载内容均与插件中所选图片一致；本次未报告失败。
- 已知限制已记录：结果中仍有 15×14、16×16 的装饰性小图，Popup 显示疑似无意义图片为 0，说明极小装饰图可能漏判。
- 四项标准均已满足，M1 于 2026-08-05 正式关闭；该结论不扩展为所有网页、所有图片来源或所有下载场景均已验证。

## KNOWN：M2 已实现，等待人工复验（2026-08-05）

- M1 已通过 PR #1 合并到 `main`；本次新建分支 `codex/m2-image-quality-hardening`，基于 `origin/main` 合并提交 `bc5d0efd8232a91a9ca65cfe10277bb40cbf2ceb`。
- M2 目标是通用图片候选质量加固，针对真实商品页发现的 15×14、16×16 装饰性小图进入候选且疑似图片计数为 0 的限制。
- M2 冻结确定性尺寸标记规则：有效原生宽高均为正数且均不大于 24 时，增加“疑似极小装饰图”标记；原生尺寸缺失时回退渲染尺寸，尺寸未知或不完整时不适用该规则。
- M2 只标记、不永久删除；保留显示/隐藏疑似图片、手动选择、M1 去重和本地下载能力；不使用 AI，不读取或上传敏感登录信息。
- M2 已按 DEC-004 实现：生产代码位于 `extension/popup.js` 的 `getEffectiveDimension`、`classifyCandidate` 和 `classifyReport`；有效原生尺寸优先，缺失或无效时逐轴回退到渲染尺寸，宽高均为正数且均不大于 24 时追加“疑似极小装饰图”原因。
- 新规则只增加疑似标记，不从候选集合删除图片；现有 URL 规范化、去重、选择和本地下载字段语义未改变。
- 已新增 `tests/m2-image-quality.test.js`，使用 Node 内置 `node:test` 和 `assert/strict`，直接导入生产分类函数。
- M2 代码和测试提交为 `57a8dfc`（`feat(extension): mark tiny decorative image candidates`），已推送到 `origin/codex/m2-image-quality-hardening`。
- 本地自动化和离线检查已通过；M2 尚未关闭，Popup 完整人工交互、真实商品页复验和真实下载复验仍待用户控制完成。

## KNOWN：当前仓库状态

- 本次 M1 关闭任务开始时 Git 根目录为 D:/work/012。
- 本次 M1 关闭任务开始时分支为 codex/m1-generic-image-discovery，HEAD 为 298c94dedea4fbebfd55302d508d5c963d95e7fe，工作区 clean。
- 当前开发分支已跟踪 `origin/codex/m1-generic-image-discovery`。
- 已配置 GitHub `origin`：`https://github.com/the-Ks/competitor-image-collector-extension.git`。
- GitHub 仓库为 private；本次任务开始时远程默认分支为 `main`。
- 本次任务开始时远程 `main` 为 `8d4298c9df59da11be0c785e9defa20058b049ad`，远程开发分支为 `298c94dedea4fbebfd55302d508d5c963d95e7fe`；M1 关闭提交尚未创建，两个分支尚未合并。
- M1 实现没有后端、云端上传、商品价格/库存分析或定时监控。
- 第二大脑已初始化，并已记录 M1 实现、首次 Popup 验证、M1.1 下载验证和 M1.2 离线图标修复状态。

## KNOWN：已知技术问题与待人工确认

- `icon.svg` 仍是项目内原创 PNG 图标的源文件；当前 Manifest 不再直接引用 SVG。
- 离线检查证明 PNG 文件格式、尺寸和透明背景正确，但不等于已经由用户确认 Chrome 工具栏和扩展卡片中的实际显示效果。
- Chrome 具体版本、Windows 具体版本、图标实际显示和 Popup 完整交互仍等待用户人工验证。

## INFERRED：当前理解

- M1.1 下载链路已在本地 Fixture 和一个真实淘宝商品页面上被初步走通，但证据不足以推出所有网页、所有来源类型或所有批量下载场景的成功率。
- M1 候选模型可作为未来插件端功能设计输入，但不形成后端接口或服务端数据契约。

## UNKNOWN：仍需决定或验证的前端事项

- 正式项目名称。
- 插件端可配置 HTTP 客户端是否实现、何时实现，以及其接口契约、鉴权配置和用户交互方式。
- M1 之后的前端功能优先级。
- Chrome 具体版本和 Windows 具体版本。
- “允许多个文件下载”提示是否出现及用户选择。
- Chrome “下载前询问保存位置”设置。

## NOT_RUN：等待用户控制的 Chrome 人工验证

- 自然发生的下载失败、部分失败和状态未确认反馈；本次没有故意制造失败。
- Chrome 具体版本和 Windows 具体版本。
- “允许多个文件下载”提示是否出现及用户选择。
- Chrome “下载前询问保存位置”设置。
- 其他网站和其他图片来源的下载成功率。
- 其他页面或其他图片来源的下载文件内容逐项一致性。
- 图片发现完整率、滚动后动态创建的懒加载图片，以及每一种来源在真实页面中的准确率。
- 登录页和验证码页兼容性、风控表现、大量图片页面性能和其他网站兼容性。
- HTTP 上传、链接监控等后续插件功能。

## NOT_RUN：M2 等待人工复验

- Chrome 中 Popup 的显示/隐藏疑似图片、全选、仅选非疑似图片和数量同步完整人工回归。
- M1 原有自动化回归测试；当前仓库没有独立的既有 M1 自动化测试入口。
- 用户控制的真实商品页小尺寸装饰图标记、正常图片筛选选择和 3 张图片下载复验。

本文件不读取或引入其他项目的技术细节、路径或历史事实。
