---
type: project-brain-report
project: "012"
status: "m4-b1r1-product-first-scan-performance-implemented"
---

# M4-B.1R1 Product-First Scan Performance

## Scope

- Task: `M4-B.1R1 商品数据优先展示与扫描性能收口`.
- Starting branch: `codex/m4-b1r-product-data-ui-cleanup`.
- Starting HEAD: `330253c29b140058d71d727f952952828b27a0cf`.
- Implementation branch: `codex/m4-b1r1-product-first-scan-performance`.
- User-confirmed entering fact: M4-B.1R real UI retest passed; product-data display, color hierarchy, legacy-module removal, and diagnostics relocation were accepted. Remaining follow-up was page scan waiting time.
- Boundary kept: no product field extraction or mapping change, no selector contract or schema change, no JSON shape/download path change, no B.1R visual layout/color redesign, no Manifest permission change, no backend, no upload, no network request, no Tmall/JD/image-classification change, no push.

## Implementation

- Split Side Panel scan scheduling so visible product-data reading starts as a high-priority task independently from image material scanning.
- Rendered the live `taobao-visible-product.v1` product-data report as soon as it is available, without waiting for image candidates or image counts.
- Kept image scanning in the background and let image counts update separately after product data has rendered.
- Made product-data read failure and image scan failure non-blocking in opposite directions.
- Coalesced same-page automatic scan triggers using an in-flight key based on tab identity, page URL, platform, and product id; switching to the `商品数据` tab does not launch a duplicate scan.
- Kept the existing `重新扫描` action as the only force-refresh path for a new full scan.
- Preserved generation, tab identity, and product id isolation so late or stale results cannot overwrite the current product.
- Replaced the outdated product status wording `商品数据未校准` with state-specific text: `正在读取商品数据…`, `商品数据已读取`, or `当前页面未读取到商品数据`.

## Validation

- Focused M4-A.5/M4-B product-data test: `80/80 PASS`.
- Full Node automation: `267/267 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Sensitive field, upload, and new-network-request diff scan: PASS.
- Changed-document frontmatter, UTF-8, and Wikilink checks: PASS.
- `git diff --check`: PASS.

## Status

- `M4_B1R1_PRODUCT_FIRST_RENDER = PASS`.
- `M4_B1R1_IMAGE_SCAN_NON_BLOCKING = PASS`.
- `M4_B1R1_DUPLICATE_SCAN_COALESCING = PASS`.
- `M4_B1R1_MANUAL_RESCAN_FORCE_REFRESH = PASS`.
- `M4_B1R1_STALE_RESULT_ISOLATION = PASS`.
- `M4_B1R1_PRODUCT_STATUS_COPY = PASS`.
- `M4_B1R1_REAL_LATENCY_RETEST = NOT_RUN`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `NETWORK_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_SINGLE_REAL_LATENCY_RETEST`.

## Next

The next validation is one real latency retest only: reload the 012 extension, refresh one Taobao product page, observe whether `商品数据` appears before image counts finish updating, and report the approximate waiting time. No JSON re-export or multi-product sample is required.
