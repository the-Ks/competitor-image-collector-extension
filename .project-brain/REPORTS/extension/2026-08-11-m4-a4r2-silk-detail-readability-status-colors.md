---
type: project-brain-report
project: "012"
status: "m4-a4r2-silk-detail-readability-status-colors-local-pass"
---

# M4-A.4R2 Silk, DETAIL Readability, and Status Color Verification

## Baseline

- R2 base branch: `codex/m4-a4r1-restore-original-gallery-structure`.
- R2 base HEAD: `4c575cc264fccb443ce94f131270ec91089bef67`.
- R2 implementation branch: `codex/m4-a4r2-silk-detail-readability-status-colors`.
- Safe silk baseline retained for reference: `codex/m4-a3r2-full-frame-silk-tuning` at `a5080c0b13850ff7e8a59310c1ebfc3ec6ccff9a`.
- Failed visual-unification branch retained for forensic reference: `codex/m4-a4-workbench-visual-unification` at `c66fb2b1f7b1d1a5ae449ee9eb17f0a381235cbc`.
- R1 restore branch retained: `codex/m4-a4r1-restore-original-gallery-structure` at `4c575cc264fccb443ce94f131270ec91089bef67`.

## Scope

- `HOMEPAGE_SILK_REFERENCE_FIDELITY`.
- `DETAIL_MINIMUM_READABLE_DISPLAY_WIDTH`.
- `TOP_STATUS_SEMANTIC_TEXT_COLOR`.
- This round did not redesign the Workbench, galleries, routing, adapters, selectors, download flow, Manifest, or permission model.

## Production structure verified before and after

- Homepage silk remains the existing one-canvas WebGL path:
  - `ASSISTANT_SILK_FRAGMENT_SHADER`.
  - `ASSISTANT_SILK_VERTEX_SHADER`.
  - `createAssistantSilkController(options)`.
  - The canvas remains `.assistant-silk-canvas`, `aria-hidden`, `role=presentation`, non-interactive, and homepage-only.
- `float t = u_time * 0.054` is unchanged.
- Canvas DOM/count/size rules, WebGL initialization, uniform lifecycle, RAF scheduling, pause/resume, resize, reduced-motion, and 900ms route push/return are unchanged.
- MAIN remains:
  - `renderGroup()` routes `CATEGORY.MAIN` to `renderHorizontalGallery(category, candidates)`.
  - Root: `.horizontal-gallery.main-accordion`.
  - Row layer: `.gallery-row` flex rows.
  - Card layer and interaction path remain the existing gallery card event wiring.
- DETAIL/OTHER remain:
  - `renderGroup()` routes non-MAIN groups to `renderMasonryGrid(category, candidates)`.
  - Root: `.masonry-grid.detail-masonry` or `.masonry-grid.other-masonry`.
  - Layout model: CSS columns, not CSS Grid/Flex.
  - Images: `width: 100%`, `height: auto`, `object-fit: initial`.
- Top notice remains the existing `.notice` DOM node and existing `state.statusType` model.

## Silk material change

- R2 changed only fragment shader material math.
- The previous purple-graphite basis was replaced with a graphite/silver basis:
  - `base = vec3(0.003, 0.003, 0.006)`.
  - `graphite = vec3(0.34, 0.35, 0.39)`.
  - `silverHighlight = vec3(0.78, 0.76, 0.82)`.
  - `coolVioletReflection = vec3(0.10, 0.08, 0.16)`.
- Wider fabric structure was added through:
  - `fabricFlow`.
  - stronger `sheetBend`, `broadCurve`, `lateralWarp`, and `crossWarp`.
  - `primaryFold`, `secondaryFold`, and `foldShoulder`.
  - deeper `troughs`.
- Material texture was added through:
  - `wovenThreadA`.
  - `wovenThreadB`.
  - `wovenThreads`.
  - `directionalGrain`.
- Silver highlight is controlled by `silverGlance`; purple is a restrained secondary reflection only.
- No image texture, video, GIF, remote resource, third-party WebGL library, second canvas, extra runtime animation loop, or remote font was added.

## DETAIL readable column target

- Base masonry rule remains:
  - `.masonry-grid { column-width: 132px; column-count: auto; column-gap: 6px; overflow: visible; }`
- R2 adds a scoped DETAIL-only target:
  - `.masonry-grid.detail-masonry { column-width: 320px; }`
- This is a column-width target, not a fixed image `min-width`.
- There is no fixed column count and no breakpoint-specific forced column count.
- If available width is below 320px, CSS columns naturally collapse to one column occupying available width rather than creating horizontal overflow.
- OTHER keeps the base masonry rule and is not given the 320px DETAIL target.
- No fixed height, aspect-ratio, object-fit cover/contain, crop, renderer replacement, wrapper, image object mutation, classification change, dedupe change, or order change was introduced.

## Top status semantic colors

- R2 added notice text tokens:
  - `--status-error-text: #B42318`.
  - `--status-success-text: #18794E`.
  - `--status-neutral-text: #4F4F4F`.
- `.notice` now uses neutral text and `font-weight: 600`.
- `.notice.success` uses green text.
- `.notice.warning` uses neutral grey text.
- `.notice.error` uses red text.
- `ui.notice.setAttribute("data-status-type", state.statusType || "neutral")` records the existing status type for testing and accessibility inspection.
- The mapping comes from the existing `state.statusType` value. R2 does not classify messages by Chinese text matching and does not maintain a second status system.
- Notice text, position, size, DOM hierarchy, close behavior, timing, and show/hide logic are unchanged.

## Local production Side Panel visual QA

- Local QA used isolated local Chrome only, through the production Side Panel code and existing local test harness.
- No real Taobao, Tmall, JD, or other ecommerce site was accessed.
- Homepage silk screenshot sampling covered:
  - `1366×768`.
  - `1910×1068`.
  - `1920×1080`.
- The screenshot probe hides the menu text and readability veil inside the isolated local test page only, then samples the rendered Chrome surface. This avoids unstable WebGL canvas back-buffer reads and verifies the visible rendered material.
- Result: `M4_A4R2_LOCAL_VISUAL_QA = PASS_LOCAL_CHROME_SCREENSHOT_SAMPLING`.
- The test verifies visible dark-to-silver fold range, material contrast, broad fold variation, woven micro-texture, graphite/silver pixel ratio, restrained purple dominance, full canvas sizing, and no horizontal overflow.

## Automated validation

- Baseline before R2 edits: `node --test tests\*.js` -> `178/178 PASS`.
- Focused animation/material validation: `node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `22/22 PASS`.
- Full post-edit validation: `node --test tests\*.js` -> `182/182 PASS`.
- New or updated coverage:
  - Shader contract keeps the existing canvas/WebGL lifecycle and `u_time * 0.054`.
  - Silk material adds broad silver folds and directional woven grain without assets.
  - Local Chrome screenshot sampling validates black/silver material at production viewport sizes.
  - DETAIL uses scoped 320px readable masonry column target without renderer or DOM changes.
  - Top notice uses `statusType`-driven semantic text tokens.
  - MAIN accordion, DETAIL masonry, selection, preview, download, route, reduced-motion, and manifest boundaries remain covered by existing regressions.

## What did not change

- No MAIN renderer, structure, layout model, size model, event binding, selection, preview, or download change.
- No DETAIL renderer, DOM hierarchy, classification, image object, dedupe, order, selection, preview, or download change.
- No image discovery, platform adapter, selector profile, activeTab grant, Service Worker, scan bridge, PING/injection/SCAN order, product-data selector, or export protocol change.
- No Manifest or permission change.
- No host permission or optional host permission change.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, telemetry, remote AI, remote script, remote image, video, GIF, bitmap texture, or remote font was added.

## Diff classification

- `extension/sidebar.js`: `ALLOWED_HOME_SHADER_MATERIAL`, `ALLOWED_DETAIL_READABILITY_CSS`, `ALLOWED_STATUS_PRESENTATION`.
- `tests/m3-b-1-workbench-ux-classification.test.js`: `TEST_ONLY`.
- `tests/m3-b-side-panel-animation-interpolation.test.js`: `TEST_ONLY`.
- `.project-brain/CURRENT.md`: `DOCS_ONLY`.
- `.project-brain/NEXT.md`: `DOCS_ONLY`.
- `.project-brain/REPORTS/README.md`: `DOCS_ONLY`.
- `.project-brain/REPORTS/2026-08-11-m4-a4r2-silk-detail-readability-status-colors.md`: `DOCS_ONLY`.
- Rejected diff categories not present: `MAIN_STRUCTURE_CHANGE`, `MAIN_LAYOUT_MODEL_CHANGE`, `MAIN_RENDERER_CHANGE`, `DETAIL_STRUCTURE_CHANGE`, `DETAIL_RENDERER_CHANGE`, `DETAIL_GRID_REPLACEMENT`, `BUSINESS_LOGIC_CHANGE`, `CLASSIFICATION_CHANGE`, `IMAGE_COUNT_CHANGE`, `IMAGE_ORDER_CHANGE`, `EVENT_BINDING_CHANGE`, `STATE_MODEL_CHANGE`, `PREVIEW_CHANGE`, `DOWNLOAD_CHANGE`, `SELECTOR_CHANGE`, `MANIFEST_CHANGE`, `PERMISSION_CHANGE`, `ROUTE_CHANGE`, `CANVAS_LIFECYCLE_CHANGE`, `WEBGL_PAUSE_RESUME_CHANGE`, `ANIMATION_TIMING_CHANGE`, `REMOTE_RESOURCE_CHANGE`, `TELEMETRY_CHANGE`, and `PRIVACY_BOUNDARY_CHANGE`.

## Final status for this round

- `M4_A4R2_IMPLEMENTATION_COMPLETE`.
- `M4_A4R2_LOCAL_VISUAL_QA = PASS_LOCAL_CHROME_SCREENSHOT_SAMPLING`.
- `M4_A4R2_AUTOMATED_QA = 182/182 PASS`.
- `M4_A4R2_REAL_CHROME_RETEST = NOT_RUN`.
- `M4_A4R2_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`.
- `NEXT = WAITING_FOR_M4_A4R2_REAL_CHROME_RETEST`.

## Short real Chrome retest steps

1. Reload the extension in `chrome://extensions/`.
2. Open the native Side Panel.
3. Confirm the first-level homepage background reads as black/grey/silver silk with visible broad folds, not black plus purple fog.
4. Enter `商品页工作台`.
5. Confirm MAIN remains the original accordion gallery.
6. Confirm DETAIL remains CSS-columns masonry, long detail images keep natural height, and readable column width is improved where space allows.
7. Trigger or observe neutral, success, and error/unsupported notices; confirm neutral grey, success green, and error red text.
8. Confirm normal scan, filter, selection, preview, and save flows still behave as before.
