---
type: project-brain-report
project: "012"
status: "m4-a4r3-feedback-fixes-local-pass"
---

# M4-A.4R3 Dark Workbench and DETAIL Rollback Verification

## Baseline and branch

- Starting branch before R3: `codex/m4-a4r2-silk-detail-readability-status-colors`.
- Starting R2 HEAD: `5b671e25937ee8f43338f2b3e11ecb64152c23e1`.
- R1 reference HEAD: `4c575cc264fccb443ce94f131270ec91089bef67`.
- R3 branch: `codex/m4-a4r3-dark-workbench-detail-rollback`.
- R3 fork point: `5b671e25937ee8f43338f2b3e11ecb64152c23e1`.
- R1, R2, and historical safety branches were retained. No reset, rebase, merge, revert, deletion, or push was performed.

## User rejection facts entering R3

- `M4-A.4R2 DETAIL READABILITY RESULT = REJECTED_BY_USER`.
- `M4-A.4R2 HOMEPAGE SILK RESULT = STILL_NOT_ACCEPTED`.
- `M4-A.4R2 STATUS SEMANTICS = RETAINED`.
- `M4-A.4R2 OVERALL ACCEPTANCE = NOT_ACCEPTED`.
- `M4-A.4R2 REMOTE PUSH = NOT_RUN_BY_DESIGN`.
- User explicitly rejected retaining or improving the R2 `320px DETAIL` minimum column-width approach.

## Pre-edit validation and forensics

- Pre-edit full automation from R2 HEAD: `node --test tests\*.js` -> `182/182 PASS`.
- R2 DETAIL enlargement root cause: production CSS added `.masonry-grid.detail-masonry { column-width: 320px; }`.
- R1 DETAIL presentation parameters: `.masonry-grid { column-width: 132px; column-count: auto; column-gap: 6px; overflow: visible; }`; `.masonry-grid .card { display: inline-block; width: 100%; }`; `.masonry-grid .thumb img { width: 100%; height: auto; object-fit: initial; }`.
- `renderMasonryGrid()` was not changed by R2 and remains unchanged by R3.
- DETAIL and OTHER share the same masonry renderer and base `.masonry-grid` CSS columns model.
- MAIN production renderer remains `renderHorizontalGallery()` with `.horizontal-gallery.main-accordion` and `.gallery-row` flex rows.

## R3 production changes

### DETAIL rollback

- Removed the R2-only `.masonry-grid.detail-masonry { column-width: 320px; }` override.
- Restored DETAIL to the same R1 base masonry parameters: `column-width: 132px`, `column-count: auto`, `column-gap: 6px`, `overflow: visible`.
- Did not introduce individual small-image enlargement because the current DETAIL model uses one CSS-columns stream; doing this safely would require a second sizing rule or renderer and would risk changing ordering, layout stability, or natural aspect ratios.
- No CSS Grid/Flex replacement, fixed column count, fixed image height, fixed aspect ratio, `object-fit: cover`, size-based classification/filtering, or new renderer was added.

### Homepage black silk refinement

- Changed only `ASSISTANT_SILK_FRAGMENT_SHADER` material math.
- Preserved `float t = u_time * 0.054`.
- Preserved canvas DOM/count/size, WebGL context initialization, vertex shader, buffers, uniforms, RAF lifecycle, visibility pause, Workbench pause/resume, resize, 900ms route transitions, and reduced-motion behavior.
- Added/strengthened broad fabric structure through `longDrape`, `broadSwell`, lower-frequency `sheetBend`, broader `primaryFold`, deeper `troughs`, `silverGlance`, and directional woven grain.
- Reduced purple presence by lowering `coolVioletReflection` contribution to `foldShoulder * 0.010 + broadShade * 0.006` and relying on graphite/silver values rather than purple fog brightening.
- No video, GIF, bitmap texture, remote asset, remote font, third-party WebGL library, second canvas, or extra animation layer was added.

### Dark unified Workbench theme

- Converted Workbench visual tokens to near-black surfaces without changing layout structure:
  - `--studio-bg: #07080B`.
  - `--studio-surface: #0D0F14`.
  - `--studio-surface-soft: #14171D`.
  - `--studio-ink: #F2F3F5`.
  - `--studio-muted: #B3B7C0`.
  - `--studio-subtle: #7F858F`.
  - `--studio-border: rgba(255, 255, 255, .10)`.
  - `--studio-divider: rgba(255, 255, 255, .08)`.
  - `--studio-accent: #687083`.
  - `--studio-accent-soft: #1C2028`.
  - `--studio-success: #54D18B`.
  - `--studio-warning: #E4B56B`.
  - `--studio-error: #FF7A7A`.
- Workbench root now uses `color-scheme: dark` and `background: var(--studio-bg)`.
- Large cream/white token backgrounds from R2 were removed from the main Workbench theme.
- Existing selectors updated by color only include Workbench surfaces, cards/sections, filters, annotation active states, card overlays, empty state, notice surfaces, focus ring, and save bar.
- Layout properties, DOM hierarchy, image sizing, group structure, drawer width/animation, buttons positions, and route timing were not changed.

### Status colors

- R2 status model is retained; status colors still use existing `state.statusType` and `data-status-type`.
- Dark status token values:
  - error: `#FF7A7A`.
  - success: `#54D18B`.
  - neutral/warning: `#A8ADB7`.
- `font-weight: 600` is retained.
- No Chinese text keyword matching, duplicated status model, copied status values, or status generation logic change was added.

## Local QA and test evidence

- Focused Workbench/classification test: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `77/77 PASS`.
- Focused animation/material test: `node --test tests\m3-b-side-panel-animation-interpolation.test.js` -> `22/22 PASS`.
- Full automation: `node --test tests\*.js` -> `183/183 PASS`.
- Local isolated Chrome material probe still covered `1366x768`, `1910x1068`, and `1920x1080` through the animation/material test harness.
- 320px, 480px, and 805px gallery regression remains covered by the R1 fixture test. DETAIL count/order/classification remained stable in those fixtures.
- `750x450 DETAIL` remains classified as DETAIL in the R1 fixture and remains selectable, previewable, and included in the download message path.
- `750x3000` long DETAIL remains natural height through `width: 100%`, `height: auto`, `object-fit: initial`.
- MAIN zero-change contract remains covered by tests asserting `renderHorizontalGallery()`, `.horizontal-gallery.main-accordion`, `.gallery-row`, flex rows, and unchanged interaction paths.
- Page route timing remains `900ms`; reduced-motion behavior remains covered.

## Boundary audit

- No image discovery, classification, dedupe, ordering, candidate identity, selectors, adapters, activeTab, Service Worker, scan bridge, PING/injection/SCAN order, download protocol, preview logic, product-data selector, Manifest, permissions, optional hosts, remote resources, telemetry, or privacy boundary was changed.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, real ecommerce website, real Chrome control, remote AI, or network resource was accessed or added.
- `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`.

## Final status

- `M4_A4R3_IMPLEMENTATION_COMPLETE`.
- `M4_A4R3_DETAIL_PRESENTATION = RESTORED_TO_R1`.
- `M4_A4R3_INDIVIDUAL_SMALL_IMAGE_ENLARGEMENT = NOT_IMPLEMENTED_BY_DESIGN`.
- `M4_A4R3_WORKBENCH_THEME = DARK_UNIFIED`.
- `M4_A4R3_LOCAL_VISUAL_QA = PASS_LOCAL_CHROME_TEST_HARNESS`.
- `M4_A4R3_AUTOMATED_QA = 183/183 PASS`.
- `M4_A4R3_REAL_CHROME_RETEST = NOT_RUN`.
- `M4_A4R3_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- `NEXT = WAITING_FOR_M4_A4R3_REAL_CHROME_RETEST`.

## Feedback fix addendum (2026-08-12)

### User real Chrome feedback entering the addendum

- User reported that the first-level directory still had a large visual gap versus the provided reference.
- User reported that after clicking a MAIN image, the card turned green but the expanded/showcase image jumped back to the first image.
- User reported that DETAIL image click did not respond.
- User reported that the preview icon in MAIN/DETAIL was not clear enough and suggested explicit `预览` text or double-click preview.

### Addendum fixes

- First-level home composition now follows the reference direction more closely: a left black-silk material panel, center divider, and oversized right-side directory typography.
- MAIN active showcase state is persisted by category and gallery row across rerenders, so selection rerender no longer resets the active card to the first default item.
- DETAIL and other candidate cards now toggle selection from any non-interactive card body area; interactive controls still stop propagation and keep their original behavior.
- Preview control text changed from the symbol button to explicit `预览`, while the existing preview overlay protocol, aria label, and title remain intact.

### Addendum boundary audit

- No image discovery, classification, dedupe, ordering, candidate identity, selectors, adapters, activeTab, Service Worker, scan bridge, PING/injection/SCAN order, download protocol, Manifest, permissions, optional hosts, remote resources, telemetry, or privacy boundary was changed.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, real ecommerce website, real Chrome control, remote AI, or network resource was accessed or added.
- Double-click preview was not added because the explicit `预览` text resolved the unclear affordance with lower interaction risk.

### Addendum validation

- Focused Workbench/classification test: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `79/79 PASS`.
- Full automation: `node --test tests\*.js` -> `185/185 PASS`.
- JavaScript syntax check: all `extension/*.js` and `tests/*.js` -> `24/24 PASS`.
- `M4-A.4R3 FEEDBACK REAL CHROME RETEST = NOT_RUN`; this addendum records local implementation and automated validation only.

## Short real Chrome retest steps

1. Reload the extension in `chrome://extensions/`.
2. Open the native Side Panel.
3. Confirm the first-level page resembles the reference direction: left black-silk panel, center divider, oversized right-side directory labels.
4. Enter `商品页工作台`.
5. Scan a known product page or use an existing result and confirm MAIN still uses the accordion gallery.
6. Select a non-first MAIN image and confirm the expanded/showcase image remains on that selected image after the green selection state appears.
7. Click a DETAIL image card body or metadata area and confirm it toggles selection.
8. Click the explicit `预览` button and confirm the preview overlay opens.
9. Check filters, annotation mode, save/download, notices, route return, and reduced-motion expectations as applicable.
