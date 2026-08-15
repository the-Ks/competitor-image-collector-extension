---
type: project-brain-report
project: "012"
status: "m4-c2-taobao-local-system-send-implemented"
date: "2026-08-15"
---

# M4-C.2 Taobao Manual Local System Send

## KNOWN

- User authorized only a manual Taobao product save path from the 012 extension to the local 012-system receiver.
- The local receiver contract was verified read-only from `D:\work\012-system` commit `c926ab74c1dfcae1aa65b38bc8de2cad53aff3be`; this task did not modify `D:\work\012-system`.
- Receiver endpoints used by this task are `GET /api/v1/local-connector/health` and `POST /api/v1/local-connector/taobao/products` on `127.0.0.1:18012`.
- The POST request body is the bare `taobao-visible-product.v1` JSON object, not a wrapper.
- Receiver response status is interpreted from `created`: `true` means a new product/snapshot was saved, and `false` means the same data already exists.

## CONFIRMED_BY_CODE

- Side Panel `商品数据` now includes `保存到本机系统` near the existing `导出商品数据` action.
- The button is enabled only after the current Taobao page has a current `taobao-visible-product.v1` report, displays `正在保存` during the request, blocks duplicate clicks while in flight, and shows success, unchanged, or failure messages explicitly.
- The save path is Side Panel -> Service Worker -> current tab content bridge -> live visible product reader -> Service Worker POST to the local receiver.
- The save path does not use cached `state.productData`; each click performs a fresh current-page visible product read before sending.
- The Service Worker POST target is fixed to `http://127.0.0.1:18012/api/v1/local-connector/taobao/products`.
- Requests use `Content-Type: application/json`, `credentials: "omit"`, a bounded timeout, no `no-cors`, no health polling, no automatic retry, and a `65536` byte payload ceiling.
- Manifest host permissions add only `http://127.0.0.1/*`; the production request remains locked to port `18012`.
- Stale tab, stale product, stale page identity, HTTP errors, connection failures, timeout, invalid response, invalid payload, and oversized body fail closed.
- Local save failure does not block image scanning, product display, local JSON export, or later manual retry.
- The local send path does not send Cookie, Token, Authorization, Password, LocalStorage, SessionStorage, browser profile, request-header logs, DOM/HTML, XPath, dynamic class diagnostics, selector evidence, images, image binary, or browser fingerprints.

## VALIDATION

- Focused product-data/local-send regression: `node --test tests\m4-a5-product-data-calibration.test.js` -> `92/92 PASS`.
- Manifest/image/JD/Tmall regression focus: `node --test tests\m3-b-1-workbench-ux-classification.test.js tests\m3-b-2c-tmall-classification.test.js tests\m3-c1-jd-dom-calibration.test.js tests\m3-c1b-jd-selector-freeze-classification.test.js` -> `115/115 PASS`.
- Full Node automation: `node --test tests\*.js` -> `279/279 PASS`.
- JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`.
- Manifest permission check passed: `permissions = activeTab/scripting/downloads/sidePanel`, `host_permissions = http://127.0.0.1/*`, and optional hosts remain Taobao/Tmall/JD.
- Static network scan found the new production fetch only in `service-worker.js` for the local-system save path.
- Sensitive read scan found no `chrome.cookies`, `document.cookie`, storage API reads, Authorization header, or Cookie header usage.

## BOUNDARIES

- `taobao-visible-product.v1` schema was not changed.
- Taobao selector contract/schema were not changed.
- Product field extraction semantics were not changed.
- Current product-data display and local JSON export semantics were not changed.
- Image discovery/classification and download paths were not changed.
- Tmall and JD send are not implemented.
- Backend/cloud upload, auto sync, background polling, Native Messaging, Tauri/App, login/auth, and price-change calculation are not implemented.
- Real Chrome end-to-end local-system save retest was not run by Codex.

## STATUS

- `M4_C2_MANUAL_LOCAL_SEND = PASS`
- `M4_C2_LIVE_PAYLOAD_REUSE = PASS`
- `M4_C2_LOOPBACK_PERMISSION = PASS`
- `M4_C2_IDEMPOTENT_RESPONSE = PASS`
- `M4_C2_FAILURE_CLOSED = PASS`
- `M4_C2_TAB_PRODUCT_ISOLATION = PASS`
- `M4_C2_EXPORT_REGRESSION = PASS`
- `M4_C2_IMAGE_SCAN_REGRESSION = PASS`
- `M4_C2_REAL_CHROME_END_TO_END = NOT_RUN`
- `AUTO_SYNC = NOT_IMPLEMENTED`
- `BACKGROUND_POLLING = NOT_IMPLEMENTED`
- `TAURI_APP = NOT_IMPLEMENTED`
- `TMALL_JD_SEND = NOT_AUTHORIZED`
- `NEXT = WAITING_FOR_MANUAL_LOCAL_SYSTEM_SAVE_RETEST`

## NEXT

- Start `012-system`.
- Reload the 012 extension.
- Open a Taobao product page.
- Wait for `商品数据` to appear.
- Click `保存到本机系统`.
- Open the system product list/detail to confirm the product and snapshot.
