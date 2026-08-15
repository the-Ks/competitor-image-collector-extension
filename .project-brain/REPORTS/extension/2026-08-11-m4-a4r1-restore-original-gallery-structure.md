---
type: project-brain-report
project: "012"
status: "m4-a4r1-restore-original-gallery-structure-local-pass"
---

# M4-A.4R1 Restore Original Gallery Structure Verification

## Baseline and branch strategy

- Starting failed branch before R1: `codex/m4-a4-workbench-visual-unification`.
- Failed branch HEAD: `c66fb2b1f7b1d1a5ae449ee9eb17f0a381235cbc`.
- Last accepted safe branch: `codex/m4-a3r2-full-frame-silk-tuning`.
- Last accepted safe HEAD: `a5080c0b13850ff7e8a59310c1ebfc3ec6ccff9a`.
- R1 branch: `codex/m4-a4r1-restore-original-gallery-structure`.
- R1 branch point: `a5080c0b13850ff7e8a59310c1ebfc3ec6ccff9a`.
- Strategy: `RESTORE_FROM_LAST_GOOD_BASE_NOT_PATCH_FAILED_BRANCH`.
- The failed branch was retained for forensic reference. It was not merged, cherry-picked, reverted, reset, deleted, or pushed during this R1 round.

## User acceptance facts entering R1

- `M4-A.4 REAL CHROME RETEST = FAIL_BY_USER_ACCEPTANCE`.
- `M4-A.4 FAILURE = SEVERE_PRESENTATION_STRUCTURE_REGRESSION`.
- `M4-A.4 = NOT_ACCEPTED`.
- `M4-B = BLOCKED`.
- User-visible failure: the original MAIN accordion gallery and DETAIL-specific display structure were replaced by a generic card grid; long detail images became small fixed-height thumbnails with large empty areas.
- This report does not claim a new real Chrome pass. `M4-A.4R1 REAL CHROME RETEST = NOT_RUN`.

## Structure forensics

- Safe baseline MAIN rendering path:
  - `renderGroup(category, candidates)` routes `CATEGORY.MAIN` to `renderHorizontalGallery(category, candidates)`.
  - Root classes include `horizontal-gallery`, `main-gallery`, and `main-accordion`.
  - Row layer is `.gallery-row` with `data-row-index` and `data-row-size`.
  - Card layer is `.gallery-card` with stable `data-layout-key = candidate.absoluteUrl`.
  - Default row item receives `is-gallery-default` and `is-gallery-active`.
- Safe baseline MAIN interaction:
  - `wireGalleryCard(row, card, isDefault, rowIndex, itemIndex, rowSize)` binds `pointerenter` and `focusin` to activate the row-local gallery card.
  - Click selection remains limited to the `.thumb` area.
  - Keyboard Enter/Space toggles selection on the focused card.
  - `.preview-button` stops propagation and opens preview without toggling selection.
- Safe baseline MAIN layout:
  - `.horizontal-gallery` remains a grid container for row stacking only.
  - `.gallery-row` remains `display:flex`, width `100%`, gap `5px`, and `overflow:hidden`.
  - `.horizontal-gallery .card` remains flex-grow accordion behavior with `flex-basis:0`.
  - Active card remains `--gallery-flex-grow:4`; few-item active card remains `--gallery-flex-grow:3.4`.
  - MAIN thumbnail remains `height: clamp(132px, 24vw, 216px)` and image `object-fit: cover`.
- Safe baseline DETAIL/OTHER rendering path:
  - Non-MAIN groups route to `renderMasonryGrid(category, candidates)`.
  - Root classes include `masonry-grid`, `detail-masonry`, or `other-masonry`.
  - Cards receive `.masonry-card` and stable `data-layout-key = candidate.absoluteUrl`.
- Safe baseline DETAIL/OTHER layout:
  - `.masonry-grid` remains CSS columns with `column-width:132px`, `column-count:auto`, and `column-gap:6px`.
  - `.masonry-grid .card` remains `display:inline-block`.
  - Masonry hover/focus remains `transform: scale(1.32)`.
  - Masonry images remain natural-height: `width:100%`, `height:auto`, `object-fit:initial`.

## M4-A.4 rejected changes

- Rejected: `WORKBENCH_CARD_TARGET_WIDTH = 240`.
- Rejected: `WORKBENCH_GRID_GAP = 14`.
- Rejected: `GALLERY_MAX_ITEMS_PER_ROW = 3`.
- Rejected: `getWorkbenchGridColumnCount`.
- Rejected: 320px forced single-column generic card layout.
- Rejected: 805px forced 3-column generic card layout.
- Rejected: converting `.gallery-row` from flex row to CSS grid.
- Rejected: changing MAIN card `flex-basis:0` to `auto`.
- Rejected: changing MAIN image from `object-fit:cover` to `contain`.
- Rejected: converting `.masonry-grid` from CSS columns to CSS grid.
- Rejected: forcing DETAILS into fixed `aspect-ratio:5/3`, fixed-height, contained thumbnails.
- Rejected: making `.card-head` and `.card-info` static blocks that alter gallery geometry.

## Implementation facts

- Production code changed only in `extension/sidebar.js`.
- R1 added Workbench light-skin tokens on `.assistant-shell`:
  - `--studio-bg: #F6F4EF`
  - `--studio-surface: #FFFDF9`
  - `--studio-surface-soft: #EFEEE8`
  - `--studio-ink: #1B1B1B`
  - `--studio-muted: #6F6A62`
  - `--studio-border: #DDDAD4`
  - `--studio-divider: #ECE9E4`
  - `--studio-accent: #4E4566`
  - `--studio-accent-soft: #F0ECF8`
  - `--studio-success: #2F7A55`
  - `--studio-warning: #9B632B`
  - `--studio-error: #B44646`
  - `--studio-shadow: 0 14px 34px rgba(31, 28, 24, .08)`
- Surface-level colors, borders, text colors, selected/focus feedback, notices, panels, empty states, and product-data surfaces were mapped to these tokens.
- The Workbench background is light, but homepage black silk background and route transition behavior are unchanged.
- `METADATA_RELOCATION = DEFERRED_TO_STRUCTURE_SAFE_FOLLOWUP`; R1 kept `.card-head` and `.card-info` absolute and hover/focus-visible rather than moving metadata in a way that could change gallery geometry.

## What did not change

- No image discovery change.
- No image classification change.
- No dedupe/order/candidate identity change.
- No selector or adapter change.
- No activeTab, Service Worker, or scan bridge change.
- No PING/injection/SCAN sequence change.
- No selection, preview, annotation, or download protocol change.
- No product-data selector or export contract change.
- No Manifest or permission change.
- No optional host permission change.
- No homepage shader, WebGL lifecycle, route duration, route easing, or reduced-motion lifecycle change.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, telemetry, remote AI, remote script, video, GIF, bitmap texture, or remote font was added.

## Local fixture QA

- Local fixture QA used production Side Panel code and existing local fixtures only. No real Taobao, Tmall, JD, or other ecommerce site was accessed.
- Width coverage: 320px, 480px, and 805px.
- 320px result: MAIN still chunks into the original accordion rows, not a forced single-column generic grid; DETAIL remains `masonry-grid`.
- 480px result: MAIN still uses accordion rows; DETAIL remains `masonry-grid`.
- 805px result: MAIN uses the original 6-per-row breakpoint, not the failed 3-column card grid; DETAIL remains `masonry-grid`.
- Fixture image coverage:
  - 750×750 MAIN
  - 800×800 MAIN
  - 750×450 DETAIL
  - 750×1000 DETAIL
  - 750×3000 DETAIL
  - PNG / JPEG / JPG
- `750×450 DETAIL` remained categorized as `DETAIL`, remained visible in the DETAIL masonry group, remained selectable by thumbnail click, remained previewable with `750×450` metadata, and was included in the download message as a selected `DETAIL` candidate.
- Counts and order remained stable in the local fixture: two MAIN cards in MAIN order and three DETAIL masonry cards in DETAIL order.
- This is local fixture QA, not user real Chrome acceptance.

## Automated validation

- Baseline before R1 edits: `node --test tests\*.js` -> `175/175 PASS`.
- Focused post-edit validation: `node --test tests\m3-b-1-workbench-ux-classification.test.js tests\m3-b-side-panel-animation-interpolation.test.js` -> `94/94 PASS`.
- Full post-edit validation: `node --test tests\*.js` -> `178/178 PASS`.
- JavaScript syntax checks: PASS for every `extension/*.js` and `tests/*.js` file using per-file `node --check`.
- JSON parse check: PASS for repository JSON files.
- Manifest permissions: unchanged; `permissions = activeTab, scripting, downloads, sidePanel`; no `host_permissions`; `optional_host_permissions` remains `*://*.taobao.com/*`, `*://*.tmall.com/*`, `https://item.jd.com/*`.
- Sensitive API / remote resource diff scan: PASS for the R1 diff.
- Selector/classification diff scan: PASS; no adapter, selector, discovery, or classification file changed.
- Shader/route lifecycle boundary check: PASS after refined comparison. The only matching line was `.assistant-shell` because new `--studio-*` tokens were appended beside unchanged route tokens; no shader constants, route timing values, RAF lifecycle, or WebGL code was changed.
- `git diff --check`: PASS.

## New regression coverage

- New source-contract test locks MAIN as `renderHorizontalGallery()` and DETAIL/OTHER as `renderMasonryGrid()`.
- New structure assertions reject the failed M4-A.4 model: no `WORKBENCH_CARD_TARGET_WIDTH`, no generic 240px card width, no generic 14px grid gap, no max 3-column gallery, no `getWorkbenchGridColumnCount`, no `repeat(auto-fit, minmax(...))`, no forced 5:3 thumbnail model.
- New CSS assertions lock `.gallery-row` flex rows, MAIN flex-grow accordion behavior, active flex-grow values, MAIN `object-fit:cover`, DETAIL CSS columns, DETAIL inline-block cards, DETAIL natural-height images, and masonry scale hover.
- New fixture behavior test verifies `750×450 DETAIL` remains selectable, previewable, and present in the download message.
- New width fixture test verifies 320px, 480px, and 805px preserve original responsive behavior instead of the failed fixed-column grid behavior.

## Diff classification

- `extension/sidebar.js`: `ALLOWED_STYLE_ONLY`.
- `tests/m3-b-1-workbench-ux-classification.test.js`: `TEST_ONLY`.
- `.project-brain/CURRENT.md`: `DOCS_ONLY`.
- `.project-brain/NEXT.md`: `DOCS_ONLY`.
- `.project-brain/REPORTS/README.md`: `DOCS_ONLY`.
- `.project-brain/REPORTS/2026-08-11-m4-a4r1-restore-original-gallery-structure.md`: `DOCS_ONLY`.
- No `GALLERY_STRUCTURE_CHANGE`, `GALLERY_LAYOUT_MODEL_CHANGE`, `BUSINESS_LOGIC_CHANGE`, `EVENT_BINDING_CHANGE`, `STATE_MODEL_CHANGE`, `SELECTOR_CHANGE`, `MANIFEST_CHANGE`, `PERMISSION_CHANGE`, `WEBGL_CHANGE`, or `ANIMATION_LIFECYCLE_CHANGE` is accepted in this R1 diff.

## Final status for this round

- `M4_A4R1_IMPLEMENTATION_COMPLETE`.
- `M4_A4R1_LOCAL_VISUAL_QA = PASS_LOCAL_FIXTURE_AND_AUTOMATED_STRUCTURE_QA`.
- `M4_A4R1_AUTOMATED_QA = 178/178 PASS`.
- `M4_A4R1_REAL_CHROME_RETEST = NOT_RUN`.
- `M4_A4R1_REMOTE_PUSH = NOT_RUN_BY_DESIGN`.
- `NEXT = WAITING_FOR_M4_A4R1_REAL_CHROME_RETEST`.

## Short real Chrome retest steps

1. Reload the extension in `chrome://extensions/`.
2. Open or focus a product page and open the native Side Panel.
3. Enter `商品页工作台`.
4. Confirm MAIN is the original accordion gallery, not a generic card grid.
5. Confirm DETAIL/OTHER use the original masonry image structure and long detail images are not forced into fixed-height boxes.
6. Select and preview a DETAIL image, then test the normal save flow with a small selected set.
7. Return to the first-level page and back to the Workbench to confirm route push/return and state preservation still work.
