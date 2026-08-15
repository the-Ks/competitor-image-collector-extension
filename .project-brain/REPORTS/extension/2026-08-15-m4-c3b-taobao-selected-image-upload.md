---
type: project-brain-report
project: "012"
status: "m4-c3b-taobao-selected-image-upload-implemented"
date: "2026-08-15"
---

# M4-C.3B Taobao Selected Image Upload

## KNOWN

- User authorized manual selected-image upload for Taobao products from the 012 extension to the local 012-system image library.
- This task keeps M4-C.2 manual product save as the prerequisite and does not implement automatic sync, cloud sync, Tmall/JD image upload, or backend changes.
- The local receiver image contract was verified read-only from `D:\work\012-system` commit `774d4dd9b7c0cf4204f7e32adfc36e3f2475a251`; this task did not modify `D:\work\012-system`.
- Receiver image endpoint used by this task is `POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images` on `127.0.0.1:18012`.
- Receiver multipart fields are `file`, `category`, `sort_order`, and `source_url`; allowed categories are `main`, `sku`, `detail`, and `other`; allowed image formats are JPEG, PNG, and WebP; maximum image size is `12MB`.

## CONFIRMED_BY_CODE

- Side Panel `商品数据` now supports image import scope selection: `仅主图（默认）`, `主图 + SKU 图`, `全部商品图片`, `手动选择`, and `不导入图片`.
- Default mode selects reliable `MAIN` product images only. Generic/fallback images are excluded from automatic scopes. Manual mode reuses the existing waterfall checkbox selection and does not mutate local image-download selection behavior.
- The save-with-images path is Side Panel -> Service Worker -> current tab content bridge -> fresh live `taobao-visible-product.v1` read -> local product save -> selected image binary fetch -> multipart image upload.
- Product save happens before image upload. Image-upload failures do not roll back the product save or already accepted image uploads.
- Image binary fetch is HTTPS-only, constrained to `*.alicdn.com`, uses `credentials: "omit"`, validates JPEG/PNG/WebP signatures, enforces the `12MB` ceiling, and uses only the optional host permission `https://*.alicdn.com/*`.
- Multipart upload is performed by the Service Worker with `FormData`; the code does not manually set multipart `Content-Type`.
- Upload concurrency is bounded at `2`, progress is forwarded to the current Side Panel instance, partial failures are summarized, and failed images can be retried without resending the full selection.
- Receiver `created=false` duplicate responses are treated as existing images, not upload failures.
- Stale tab, stale page identity, stale product id, permission denial, invalid image format, oversized image, unsupported host, fetch failure, upload failure, timeout, invalid response, and invalid queue entries fail closed for image upload.

## VALIDATION

- Focused product-data/image-upload regression: `node --test tests\m4-a5-product-data-calibration.test.js` -> `98/98 PASS`.
- Full Node automation: `node --test tests\*.js` -> `285/285 PASS`.
- JavaScript syntax checks passed for all `extension/*.js` and `tests/*.js`.
- `git diff --check` passed.
- Manifest permission check confirms the only new optional host is `https://*.alicdn.com/*`; existing Taobao/Tmall/JD optional permissions and loopback host permission remain constrained.
- Static boundary scan found no new cloud upload, automatic sync, broad host permission, Cookie/Token/Storage/Profile read, Authorization header, DOM/HTML/XPath/class export, or image binary persistence in Git.

## BOUNDARIES

- `taobao-visible-product.v1` schema was not changed.
- Taobao selector contract/schema and product field extraction semantics were not changed.
- Image discovery, classification, fast-path scheduling, waterfall selection, and local image download behavior were not intentionally changed.
- Tmall/JD send and image upload are not implemented.
- Automatic sync, background polling, cloud sync, PR/remote work, Native Messaging, and Tauri/App integration are not implemented.
- Real Chrome image-upload end-to-end retest was not run by Codex.

## STATUS

- `M4_C3B_DEFAULT_MAIN_SELECTION = PASS`
- `M4_C3B_IMAGE_SCOPE_SELECTION = PASS`
- `M4_C3B_BINARY_IMAGE_FETCH = PASS`
- `M4_C3B_MULTIPART_UPLOAD = PASS`
- `M4_C3B_BOUNDED_CONCURRENCY = PASS`
- `M4_C3B_SERVER_DEDUP_RESPONSE = PASS`
- `M4_C3B_PARTIAL_FAILURE = PASS`
- `M4_C3B_FAILED_IMAGE_RETRY = PASS`
- `M4_C3B_TAB_PRODUCT_ISOLATION = PASS`
- `M4_C3B_IMAGE_SCAN_REGRESSION = PASS`
- `M4_C3B_LOCAL_DOWNLOAD_REGRESSION = PASS`
- `M4_C3B_REAL_CHROME_IMAGE_UPLOAD = NOT_RUN`
- `AUTO_SYNC = NOT_IMPLEMENTED`
- `CLOUD_SYNC = NOT_IMPLEMENTED`
- `TMALL_JD_IMAGE_UPLOAD = NOT_AUTHORIZED`
- `NEXT = WAITING_FOR_SINGLE_REAL_CHROME_IMAGE_UPLOAD_RETEST`

## NEXT

- Start `012-system`.
- Reload the 012 extension.
- Open a Taobao product page.
- Wait for image scanning and product data to complete.
- Confirm the default import scope selects main product images.
- Click `保存商品与图片`.
- Check upload progress in Side Panel.
- Open the system product list and detail page to confirm cover image and categorized gallery.
- Save the same product again once to confirm duplicate image responses do not create extra images.
