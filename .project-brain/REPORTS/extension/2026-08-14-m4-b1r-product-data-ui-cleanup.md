---
type: project-brain-report
project: "012"
status: "m4-b1r-product-data-ui-cleanup-implemented"
---

# M4-B.1R Product Data UI Cleanup

## Scope

- Task: `M4-B.1R 商品数据界面收口`.
- Starting branch: `codex/m4-b1-taobao-product-data-visualization`.
- Starting HEAD: `6f4fde01fc5ae7781a4d72aba09a4f7142ac6dcf`.
- Implementation branch: `codex/m4-b1r-product-data-ui-cleanup`.
- Boundary kept: no selector contract change, no schema change, no product-data extraction semantic change, no display/export shared payload change, no Manifest permission change, no backend, no upload, no network request, no Tmall/JD/image-classification change, no push.

## Implementation

- Removed the three old placeholder modules from the `商品数据` main panel: `商品相关`, `商品参数`, and `评论`.
- Kept parameters and current visible comments inside the `当前商品数据` section.
- Moved `淘宝候选定位诊断` from the product-data main panel into the existing top `技术详情` area.
- Moved `导出校准证据` into the same top `技术详情` area while keeping the calibration evidence export event path available.
- Kept the product-data main panel focused on `当前商品数据` plus the `导出商品数据` action/note.
- Updated the visible product card hierarchy: current price uses Taobao orange emphasis; original price is subdued; sales and review state use compact chips; promotions use orange-accent cards; parameters use dark bordered cards with gray names and white values.
- Preserved safe rendering via DOM node creation and `textContent`; no page text is rendered via `innerHTML`.

## Validation

- Baseline focused M4-A.5/M4-B product-data test before B.1R edits: `74/74 PASS`.
- Focused M4-A.5/M4-B product-data test after B.1R: `75/75 PASS`.
- Full Node automation after B.1R: `262/262 PASS`.
- JavaScript syntax check for all `extension/*.js`: PASS.
- JavaScript syntax check for all `tests/*.js`: PASS.
- Manifest permission boundary: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain the existing Taobao/Tmall/JD scopes.
- Sensitive field, upload, and new-network-request diff scan: PASS.
- Changed-document frontmatter, UTF-8, and Wikilink checks: PASS.
- `git diff --check`: PASS.

## Status

- `M4_B1R_LEGACY_MODULE_REMOVAL = PASS`.
- `M4_B1R_DIAGNOSTICS_MOVED_TO_TECH_DETAILS = PASS`.
- `M4_B1R_PRODUCT_VISUAL_HIERARCHY = PASS`.
- `M4_B1R_DATA_DISPLAY_REGRESSION = PASS`.
- `M4_B1R_PRODUCT_EXPORT_REGRESSION = PASS`.
- `M4_B1R_REAL_UI_RETEST = NOT_RUN`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `NETWORK_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_SINGLE_REAL_UI_SCREENSHOT`.

## Next

The next validation is limited to one real UI screenshot: reload the 012 extension, refresh one Taobao product page, open `商品数据`, and send a screenshot of the full `当前商品数据` display area. No JSON re-export or multi-product sample is required.
