---
type: project-brain-report
project: "012"
status: "m4-a5-calibration-exporter-fix-ready"
---

# M4-A.5 Calibration Evidence Exporter Fix Verification

## Baseline

- Starting branch: `codex/m4-a5-product-data-calibration`.
- Starting HEAD: `9d48c898285d4b4c7bed7f2199b07173968ead9b`.
- Starting worktree: clean.
- Fix branch: `codex/m4-a5-calibration-exporter-fix`.
- Baseline automation before edits: `node --test tests\*.js` -> `196/196 PASS`.
- Baseline JavaScript syntax check for all `extension/*.js` and `tests/*.js`: PASS.
- No fetch was required in this round; earlier `REMOTE_REFRESH = FAILED_NETWORK` remains a recorded network fact.
- No push, PR, `main` merge, rebase, force push, reset, stash, clean, remote/proxy/auth change, tag, or release was performed.

## First Taobao evidence file

- File inspected read-only: `product-data-calibration-20260812064701.json`.
- Local path was outside the repository under the browser downloads directory.
- File size: `80666` bytes.
- SHA-256: `2A9216E167DFC62484EFD9A5B6C810287A0A083B37F001CD7CE1669CD03C0BC3`.
- Report facts: `platform = TAOBAO`, `productId = 939060516605`, `sampled = 500`, old `visible = 0`, old `truncated = true`, `privacy.validation.ok = true`, `real_selector_frozen = false`.
- Status: `FIRST_TAOBAO_EXPORT_RECEIVED = YES`; `FIRST_TAOBAO_EXPORT_VALID = false`; `TAOBAO_VALID_CALIBRATION_SAMPLE_COUNT = 0`.
- The raw JSON file was not copied into the repository and was not staged or committed.

## Root cause

- CONFIRMED_BY_CODE: old collection used `document.querySelectorAll("*")` and immediately applied `.slice(0, 500)`, so the cap was a traversal cap, not an export evidence cap.
- CONFIRMED_BY_CODE: on the real Taobao page, the first 500 nodes were dominated by document head and top/global navigation; examples included global navigation IDs/classes such as `J_SiteNavOpenShop`.
- CONFIRMED_BY_CODE: product info, params, and reviews all drew from the same front-loaded sampled set, so product info/navigation noise could consume the shared budget before enough product body evidence was considered.
- CONFIRMED_BY_CODE: old `visible` was a single ambiguous boolean and did not distinguish `cssRendered` from `inViewport`.
- CONFIRMED_BY_CODE: old inline-style fallback checked `Number(style.opacity) === 0`; empty fixture-like opacity values evaluate to zero, which was one reason already-rendered nodes could be misclassified as invisible in tests.
- OBSERVED: the first real export showed `visible = 0`, `sampled = 500`, and `truncated = true`, matching the code-level failure mode.

## Exporter changes

- Evidence schema upgraded to `product-data-calibration-evidence.v2`.
- Visibility evidence now separates:
  - `inDocument`: element is connected to the current document.
  - `cssRendered`: element is not excluded by clear CSS/DOM hiding conditions.
  - `inViewport`: element layout box intersects the current viewport.
- Offscreen rendered content now reports `cssRendered = true` and `inViewport = false`; it is no longer treated as hidden.
- Hidden reasons are bounded enums such as `DISPLAY_NONE`, `VISIBILITY_HIDDEN`, `HIDDEN_ATTRIBUTE`, `ARIA_HIDDEN_ANCESTOR`, `NO_LAYOUT_BOX`, `DETACHED`, `NON_RENDERED_TAG`, and `OPACITY_ZERO`; no full style text is exported.
- Traversal budget and export evidence budget are separated:
  - traversal budget: `5000` elements;
  - export evidence budget: `500` total cap;
  - section evidence cap: `24` per section.
- Product info, params, and reviews each now report independent stats: `examinedCount`, `candidateCount`, `renderedCount`, `inViewportCount`, `hiddenCount`, `exportedCount`, `truncated`, `traversalTruncated`, `traversalRisk`, `excludedCount`, and `excludedByReason`.
- Section evidence is scored after traversal, so front-loaded navigation no longer prevents later product body / params / reviews candidates from being considered.
- Global navigation, non-rendered tags, recommendation-like containers, hidden templates, and comment-identity nodes are excluded before final evidence ranking.
- Final candidates now include privacy-safe `opaqueTextFingerprint`, `textShape`, bounded `semanticHints`, candidate type, class-token dynamic markers, visibility details, finite ancestors, and inclusion reasons.
- Build-hash class tokens are retained only as candidate evidence with `suspectedDynamic = true`; they are not selector-freeze proof.

## Preserved boundaries

- User workflow is unchanged: open product page -> plugin auto scans -> open `商品数据` -> click `导出校准证据`.
- No separate `扫描当前商品页` button was added.
- No automatic scroll, click, refresh, SKU switch, login, cart, favorite, follow, chat, or page mutation was added.
- No official product-data extraction selector was frozen.
- Trusted product-data export remains fail-closed until real trusted data exists.
- Image classification, selection, preview, and download behavior were not intentionally changed.
- Manifest permissions were not changed.

## Privacy and security

- The exporter still does not export Cookie, Token, Authorization, request headers, LocalStorage, SessionStorage, browser Profile, full DOM, full HTML, `innerHTML`, `outerHTML`, full page text, full product title, full comments, reviewer nickname, avatar, user ID, user profile link, telemetry, remote upload, or remote AI data.
- Text fingerprints are opaque one-way hashes for grouping/reviewing structure; they are not field values and cannot be treated as product data.
- Review identity filtering is performed before final evidence export; raw class/id context used internally for filtering is not included in exported evidence.

## Validation

- Focused M4-A.5 exporter tests: `node --test tests\m4-a5-product-data-calibration.test.js` -> `15/15 PASS`.
- Focused Workbench/image regression: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `81/81 PASS`.
- Focused JD regression: `node --test tests\m3-c1-jd-dom-calibration.test.js tests\m3-c1b-jd-selector-freeze-classification.test.js` -> `29/29 PASS`.
- Full automation: `node --test tests\*.js` -> `202/202 PASS`.
- JavaScript syntax check for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON parse and permission contract: PASS.
- Final permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; `host_permissions = []`; existing optional host permissions are unchanged.
- Privacy / sensitive API / remote script / telemetry scan: PASS after reviewing expected hits in privacy-filter regexes and historical documentation text.
- Changed-document frontmatter, UTF-8, and wikilink checks: PASS.
- `git diff --check`: PASS.

## Final status

- `M4_A5_CALIBRATION_EXPORTER_FIX = PASS`.
- `M4_A5_CALIBRATION_REEXPORT_READY = true`.
- `M4_A5_TAOBAO_VALID_SAMPLE_COUNT = 0`.
- `M4_A5_TAOBAO_REAL_CALIBRATION = NOT_RUN`.
- `M4_A5_PRODUCT_SELECTOR_FROZEN = false`.
- `M4_A5_PARAMS_SELECTOR_FROZEN = false`.
- `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_TAOBAO_REEXPORT`.

## User next steps

1. Reload the extension at `chrome://extensions`.
2. Open or refresh original Taobao product `939060516605`.
3. Wait for the plugin automatic scan.
4. Open the plugin `商品数据` tab.
5. Click `导出校准证据`.
6. Send the new downloaded JSON back for review.

Do not continue with the remaining Taobao, Tmall, or JD product-data calibration samples until this re-exported Taobao JSON is manually checked.
