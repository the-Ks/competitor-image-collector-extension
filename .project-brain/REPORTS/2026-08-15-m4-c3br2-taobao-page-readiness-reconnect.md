---
type: project-brain-report
project: "012"
status: "m4-c3br2-taobao-page-readiness-reconnect-implemented"
date: "2026-08-15"
---

# M4-C.3BR2 Taobao Page Readiness Reconnect

## KNOWN

- User reported a real Taobao product page occasionally appeared in Side Panel as platform `UNKNOWN`, mode `等待扫描`, page `尚未连接当前页面`, image count `0`, and unsupported-page copy even though the page was a valid `item.taobao.com/item.htm` product page.
- This is not a Taobao selector failure. The reported failure happens before image and product-data extraction enter the page scanner/reader chain.
- `M4_C3BR_REAL_PAGE_DETECTION = FAIL`.
- `ROOT_CAUSE_AREA = TAB_PERMISSION_BRIDGE_READINESS_RACE`.
- This task did not modify `D:\work\012-system`, selector contracts, `taobao-visible-product.v1`, product field extraction semantics, image classification rules, JSON/download shape, local receiver API contract, multipart image upload fields, Manifest permissions, Tmall/JD rules, automatic sync, backend/cloud sync, remote configuration, or push/PR/merge state.

## ROOT_CAUSE

- The first confirmed failure point was page-readiness classification, not selector extraction.
- Before this fix, unreadable active-tab URL, missing optional host permission, and unavailable/expired content bridge states could collapse into the same unsupported-page UI path.
- Side Panel also did not consistently preserve `AUTOSCAN_PRODUCT` page identity before bridge work failed, so valid Taobao item pages could be shown as `UNKNOWN` with unsupported-page copy.
- Bridge injection previously treated a post-injection missing receiving end as a final bridge failure after one retry point, which was too brittle for real page refresh, SPA navigation, and extension reload timing.

## CONFIRMED_BY_CODE

- Service Worker now separates supported URL classification from bridge readiness. If the active tab URL is not yet readable, it returns `PAGE_URL_UNAVAILABLE` with connection copy instead of unsupported-page copy.
- Valid Taobao/Tmall product URLs return `AUTOSCAN_PRODUCT` page status even before the content bridge is ready. Permission and bridge states are attached as diagnostics rather than changing the URL classification.
- Side Panel now records supported Taobao/Tmall page identity before image/product bridge work begins, keeping platform, tab id, page URL, product id, generation, and safe readiness diagnostics visible while the page is connecting.
- `scan-bridge.js` now pings first, injects only when needed, then retries bridge readiness with bounded delays `[0, 250, 500, 1000]`. Retry exhaustion returns a stable reconnect message and reason code.
- `product-data-calibration.js` uses the same bounded reconnect behavior for visible product-data collection, without changing the selector contract, payload schema, or extraction semantics.
- Manual `重新扫描` creates a new generation, abandons prior failed promises, and can request only the current Taobao/Tmall page origin from the existing optional host permission set and only from the direct user gesture path. Automatic scans do not open permission prompts.
- Success, failure, timeout, stale, injection, permission denial, and bridge-unreachable branches release image/product in-flight state in `finally`.
- Technical details now show only anonymous readiness diagnostics: URL type, origin permission state, bridge ping state, reinjection flag, document readyState, attempt count, generation, and final reason code.

## VALIDATION

- Focused product-data regression: `node --test tests\m4-a5-product-data-calibration.test.js` -> `107/107 PASS`.
- Full Node automation: `node --test tests\*.js` -> `300/300 PASS`.
- JavaScript syntax: `node --check extension\*.js` and `node --check tests\*.js` passed.
- Added regression coverage for valid Taobao URL with temporarily unreadable tab URL, bridge ping failure with successful reinjection, bounded bridge retry, supported-page UI preservation while connecting, manual rescan current-origin permission request from direct user path, product-data bridge bounded retry, lock release after bridge failures, and M4-C.3BR image-upload regression paths.
- Static boundary checks found no Manifest permission diff, no new broad host permissions, no new cloud/upload endpoint, no Cookie/Token/Storage/Profile reads, and no selector/schema/field extraction changes.
- Real Chrome reconnect retest after this fix was not run by Codex.

## BOUNDARIES

- Manifest permissions were not changed. Existing optional hosts remain limited to Taobao/Tmall, `https://item.jd.com/*`, and `https://*.alicdn.com/*`; existing local-system host permission remains `http://127.0.0.1/*`.
- No `<all_urls>`, `https://*/*`, `http://*/*`, `localhost`, `0.0.0.0`, LAN IP, public cloud host, Native Messaging, background polling, or automatic sync was added.
- No Cookie, Token, Authorization, Password, LocalStorage, SessionStorage, browser profile, DOM/HTML, XPath, dynamic class dump, request headers, or browser fingerprint data is displayed or persisted by the new readiness diagnostics.
- Image scan fast path, product-data fast path, local JSON export, local product save, selected-image upload, alicdn permission behavior, duplicate image handling, retry-failed-image behavior, and local image download behavior remain covered by regression tests.

## STATUS

- `M4_C3BR_REAL_PAGE_DETECTION = FAIL`
- `ROOT_CAUSE_AREA = TAB_PERMISSION_BRIDGE_READINESS_RACE`
- `M4_C3BR2_ROOT_CAUSE_IDENTIFIED = PASS`
- `M4_C3BR2_SUPPORTED_URL_CLASSIFICATION = PASS`
- `M4_C3BR2_CONTENT_BRIDGE_RECONNECT = PASS`
- `M4_C3BR2_BOUNDED_RETRY = PASS`
- `M4_C3BR2_SCAN_LOCK_RELEASE = PASS`
- `M4_C3BR2_MANUAL_FORCE_RESCAN = PASS`
- `M4_C3BR2_STALE_RESULT_ISOLATION = PASS`
- `M4_C3BR2_IMAGE_PATH_REGRESSION = PASS`
- `M4_C3BR2_PRODUCT_PATH_REGRESSION = PASS`
- `M4_C3BR2_UPLOAD_REGRESSION = PASS`
- `M4_C3BR2_REAL_CHROME_RETEST = NOT_RUN`
- `AUTO_SYNC = NOT_IMPLEMENTED`
- `CLOUD_SYNC = NOT_IMPLEMENTED`
- `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`
- `NEXT = WAITING_FOR_THREE_ROUND_REAL_CHROME_RECONNECT_RETEST`

## NEXT

- Reload the extension.
- Open the same Taobao product page.
- Wait for automatic recognition.
- Refresh or switch product and confirm recognition again.
- Click `保存商品与图片`.
- Confirm the local system receives product and images.
- Repeat the sequence for 3 rounds.
- If any round again shows `UNKNOWN`, image count `0`, or unsupported-page copy on a valid Taobao product URL, record the retest as failed and do not merge.
