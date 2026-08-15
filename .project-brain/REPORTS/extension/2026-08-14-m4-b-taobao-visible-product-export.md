---
type: project-brain-report
project: "012"
status: "m4-b-taobao-visible-product-export-implemented"
---

# M4-B Taobao Visible Product Local JSON Export

## Scope

- Task: `M4-B：启用淘宝页面可见商品数据的本地 JSON 导出`.
- Starting branch: `codex/m4-a6-taobao-selector-freeze`.
- Starting HEAD: `174d4ef91a0157cf3bbd273dfd88b662ca8388ac`.
- Implementation branch: `codex/m4-b-taobao-local-product-export`.
- Product decision: “页面展示什么，就采集什么，不推算最终成交价，不把简单事情复杂化.”
- Boundaries kept: no real Taobao access by Codex, no real Chrome control by Codex, no backend integration, no `D:\work\012-system`, no `D:\work\014`, no upload, no telemetry, no remote scripts, no new Manifest permission, no push, no PR, no merge, no rebase, no reset, no stash, and no remote modification.

## Frozen-Retest Evidence

Three post-freeze Taobao calibration reports were verified read-only outside the repository and were not copied into Git:

- `product-data-calibration-20260813091749.json`: size `179847`, SHA-256 `9B6F9FF55A61251BDC84D336473A266747CD24DEF4398B1B5D45E16680057902`, product id `939060516605`.
- `product-data-calibration-20260813093025.json`: size `195736`, SHA-256 `8270CAB7FCBFAD68AE04D82665CAE3D7E027CF843326A7DD03B35CCB84310180`, product id `1057961452815`.
- `product-data-calibration-20260813093637.json`: size `159153`, SHA-256 `B8380D536A9156E08902D012A6CBE6A664E47D3A428B12471FAC31B0A1FBF9B0`, product id `1069676659644`.

The original historical JSON files still contain their then-current runtime field `frozen_contract_real_retest = NOT_RUN`. M4-B does not rewrite those files. The new M4-B runtime state records the user-confirmed frozen-contract real retest as `PASS` and opens only local visible product JSON export.

## Export Contract

- Schema: `taobao-visible-product.v1`.
- Report type: `PROJECT_012_PRODUCT_DATA_EXPORT`.
- Source: `VISIBLE_PAGE`.
- Platform: `TAOBAO`.
- URL: canonical `https://item.taobao.com/item.htm?id={product_id}` only.
- Filename: `competitor-images/YYYY-MM-DD/taobao-product-{product_id}-{timestamp}.json`.

Exported product fields are page-visible text only:

- `product.title`.
- `product.current_price_display`.
- `product.original_price_display` when visibly and structurally paired, otherwise `null`.
- optional visible sales/stock/store diagnostic displays when available.
- visible parameter name/value pairs.
- review state plus visible review contents only when the frozen review structure supports them.

Starting prices such as `¥88起` are preserved exactly as display text. The extension does not infer final transaction price, SKU-specific price, coupon price, checkout price, or unavailable original price.

## Runtime Flow

The Side Panel does not export from a stale cached `state.productData` object. When the user clicks `导出商品数据`, it requests fresh visible product data through the Service Worker and content bridge:

1. Side Panel sends `PROJECT_012_REQUEST_TAOBAO_VISIBLE_PRODUCT_EXPORT`.
2. Service Worker resolves the current authorized/current optional-host tab.
3. Content bridge runs the frozen Taobao selector contract and builds the visible export report from the current DOM.
4. Side Panel verifies generation, tab id, and product id against the current scan.
5. The existing downloads permission saves the local JSON file.

Late results, stale product ids, stale tabs, and unsupported pages fail closed.

## Safety Boundary

The export validator rejects selector/debug evidence and sensitive payload classes, including:

- Cookie, Token, authorization, password, LocalStorage, SessionStorage, browser profile, and storage keys.
- raw DOM, raw HTML, XPath, CSS path, class/className, evidence ids, scores, fingerprints, and candidate diagnostics.
- full page text or script markup.

M4-B does not add network upload, telemetry, backend API calls, remote scripts, AI analysis, product monitoring, or server storage. Manifest permissions remain unchanged.

## Validation

- Focused M4-A.5/M4-B product-data test: `59/59 PASS`.
- Full Node automation: `246/246 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON parsing: PASS.
- Manifest permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions` remains absent; optional hosts remain Taobao/Tmall/JD existing scopes only.
- Visible product export schema tests: PASS.
- Starting price preservation test: PASS.
- Current/original price separation test: PASS.
- Empty review and 17-parameter export test: PASS.
- Missing required field, unsupported platform, privacy, and traversal fail-closed tests: PASS.
- Service Worker fresh visible export collection and download test: PASS.
- Side Panel fresh-export and stale-product rejection test: PASS.
- `git diff --check`: PASS.
- Raw JSON tracking check: PASS; no original calibration JSON or real product JSON was added to Git.

## Status

- `M4_B_TAOBAO_VISIBLE_PRODUCT_EXPORT = PASS`.
- `FROZEN_CONTRACT_REAL_RETEST = PASS`.
- `LOCAL_PRODUCT_JSON_EXPORT = ENABLED`.
- `STARTING_PRICE_EXPORT = PASS`.
- `CURRENT_ORIGINAL_PRICE_EXPORT = PASS`.
- `PARAM_EXPORT = PASS`.
- `REVIEW_STATE_EXPORT = PASS`.
- `TAB_AND_PRODUCT_ISOLATION = PASS`.
- `BACKEND_UPLOAD = NOT_IMPLEMENTED`.
- `NETWORK_UPLOAD = NOT_IMPLEMENTED`.
- `M4_C_BACKEND_INTEGRATION = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_LOCAL_PRODUCT_JSON_REAL_CHECK`.

## Next

Reload the extension, open one verified Taobao product page, wait for automatic scan, open `商品数据`, click `导出商品数据`, and provide the exported `taobao-product-{id}-{timestamp}.json` for inspection. Do not start backend upload or M4-C until the first local product JSON is reviewed.
