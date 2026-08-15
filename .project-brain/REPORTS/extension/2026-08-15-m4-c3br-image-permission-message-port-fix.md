---
type: project-brain-report
project: "012"
status: "m4-c3br-image-permission-message-port-fix-implemented"
date: "2026-08-15"
---

# M4-C.3BR Taobao Image Permission and Message Port Fix

## KNOWN

- User real Chrome retest for M4-C.3B failed after product save succeeded: default main-image selection showed 5 images, image upload result was `0/5`, local image download still worked, and no `alicdn.com` optional permission prompt appeared.
- Chrome extension error shown by the user was `Unchecked runtime.lastError: The message port closed before a response was received.`
- `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = FAIL`.
- `ROOT_CAUSE_AREA = PERMISSION_AND_MESSAGE_PORT`.
- This task did not modify `D:\work\012-system`, the receiver multipart contract, image classification, Taobao product field extraction, JSON export, local image download behavior, Tmall/JD behavior, automatic sync, cloud sync, or Tauri/App scope.

## ROOT_CAUSE

- Old permission order: Side Panel click sent `PROJECT_012_SAVE_TAOBAO_PRODUCT_AND_IMAGES_TO_LOCAL_SYSTEM` to Service Worker first; Service Worker then performed live product read, local product save, and only later called `chrome.permissions.request()` inside `ensureTaobaoImageCdnPermission()`.
- That old `chrome.permissions.request()` ran after multiple asynchronous boundaries: Side Panel -> runtime message -> Service Worker async listener -> content bridge product read -> local product save. The original user gesture was no longer available, so Chrome did not show the `alicdn.com` permission prompt.
- The image upload progress path used `chrome.runtime.sendMessage(..., () => {})` without reading `chrome.runtime.lastError`, allowing Chrome to surface unchecked runtime errors when the receiving port closed or no response was produced.
- Side Panel image-save messaging previously converted runtime message failures into a raw `Error` without stable reason codes for closed ports, unavailable Service Worker, invalid response, or timeout-like failures.

## CONFIRMED_BY_CODE

- New permission order: the Side Panel `保存商品与图片` click path synchronously builds the current image queue, requests `https://*.alicdn.com/*` permission directly from the Side Panel click handler when selected alicdn images exist, and only then sends the save-with-images message to Service Worker.
- `重试失败图片` uses the same direct-click permission path before retrying failed image uploads.
- `不导入图片` and selected image count `0` skip image permission requests.
- Permission denial or permission API failure no longer becomes a system failure: the extension saves product text data with an empty image queue and displays `商品已保存，图片访问权限未授权`.
- Service Worker no longer calls `chrome.permissions.request()` for image upload. It only checks `chrome.permissions.contains()` and fails image upload closed if the Side Panel did not obtain permission.
- Side Panel message sending now maps image-upload message failures to stable codes including `IMAGE_UPLOAD_MESSAGE_PORT_CLOSED`, `IMAGE_UPLOAD_SERVICE_WORKER_UNAVAILABLE`, `IMAGE_UPLOAD_RESPONSE_INVALID`, and `IMAGE_UPLOAD_TIMEOUT`.
- The image-save Service Worker listener uses a single-response async wrapper for the save-with-images branch so success, failure, thrown fetch, stale identity, and invalid response paths respond at most once and keep the message port open while pending.
- Image upload progress callbacks now read `chrome.runtime.lastError`, preventing unchecked runtime lastError noise from best-effort progress notifications.

## VALIDATION

- Focused product-data/image-upload regression: `node --test tests\m4-a5-product-data-calibration.test.js` -> `106/106 PASS`.
- Full Node automation: `node --test tests\*.js` -> `293/293 PASS`.
- Added production-path tests for direct-click image permission order, permission denial product-only save, no-image mode permission skip, retry-failed permission path, closed message port error mapping, permission-request lastError handling, async listener single response, progress callback lastError handling, and Service Worker contains-only permission behavior.
- JavaScript syntax checks and final static boundary checks are tracked in the task terminal output for this implementation pass.

## BOUNDARIES

- Manifest optional host permission remains `https://*.alicdn.com/*`; no `<all_urls>`, `https://*/*`, `http://*/*`, `localhost`, `0.0.0.0`, LAN IP, or arbitrary public host permission was added.
- Local receiver address remains fixed to `http://127.0.0.1:18012`.
- Multipart upload fields remain `file`, `category`, `sort_order`, and `source_url`.
- Service Worker still fetches image binary with `credentials: "omit"`, keeps upload concurrency bounded at `2`, treats `created=false` as an existing image, and keeps partial image failure behavior.
- `taobao-visible-product.v1`, Taobao selector contract/schema, image import scope rules, image classification rules, local image download, and JSON export behavior were not changed.
- Real Chrome image-upload retest after this fix was not run by Codex.

## STATUS

- `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = FAIL`
- `ROOT_CAUSE_AREA = PERMISSION_AND_MESSAGE_PORT`
- `M4_C3BR_PERMISSION_USER_GESTURE = PASS`
- `M4_C3BR_MESSAGE_PORT_LIFECYCLE = PASS`
- `M4_C3BR_RUNTIME_LAST_ERROR_HANDLING = PASS`
- `M4_C3BR_EXISTING_UPLOAD_CONTRACT = PASS`
- `M4_C3BR_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`
- `AUTO_SYNC = NOT_IMPLEMENTED`
- `CLOUD_SYNC = NOT_IMPLEMENTED`
- `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`
- `NEXT = WAITING_FOR_SINGLE_REAL_CHROME_IMAGE_UPLOAD_RETEST`

## NEXT

- Reload the extension.
- Open the same Taobao product.
- Wait for product and image scan completion.
- Click `保存商品与图片`.
- Confirm the `alicdn.com` permission prompt appears.
- Choose allow.
- Confirm image upload succeeds, system product list shows a cover, and product detail shows the gallery.
- Save the same product again to confirm duplicate images return `created=false` without creating extras.
