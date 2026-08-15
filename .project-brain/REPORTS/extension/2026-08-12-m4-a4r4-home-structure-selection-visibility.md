---
type: project-brain-report
project: "012"
status: "m4-a4r4-home-structure-selection-visibility-local-pass"
---

# M4-A.4R4 Home Structure Rollback and Selection Visibility Verification

## Baseline and branch

- Starting branch: `codex/m4-a4r3-dark-workbench-detail-rollback`.
- Starting HEAD: `a23a1e9c2ea48f10d030726166ad5e7f836382e9`.
- New branch: `codex/m4-a4r4-home-structure-selection-visibility`.
- Parent structure baseline for the first-level directory: `338c8a3f2aada1a3e7e5735b5e5c023d3c0dd2a5`.
- No reset, revert, merge, rebase, checkout of unrelated history, push, remote modification, or real browser/site access was performed.

## User real Chrome facts entering R4

- User confirmed the previous `a23a1e9c` MAIN fix works in real Chrome: selecting a non-first MAIN image makes that card selected and the active showcase image remains on the clicked image after render.
- User confirmed the previous `a23a1e9c` DETAIL fix works in real Chrome: clicking DETAIL card body/info areas toggles selection without requiring a precise `.thumb` click.
- User rejected the `a23a1e9c` first-level directory structural change: the split left panel, divider, and oversized right-side labels caused clipping, excess blank space, and reduced readability in Side Panel width.
- User reported selected cards remained insufficiently obvious.
- User did not ask for another preview redesign in this round; the `预览` control from `a23a1e9c` is retained.

## Audit result

- The first-level directory regression was isolated to CSS changes introduced by `a23a1e9c`: `.assistant-home-page` padding reset, `.assistant-menu-panel` grid split, `::before`/`::after` decorative panel/divider pseudo-elements, right-column menu placement, oversized label/index sizing, and replacement of the original narrow-width menu media rule.
- The first-level DOM renderer, module count, module order, module labels, routes, and planned-module fail-closed behavior did not need replacement.
- MAIN active showcase persistence is implemented through `galleryActiveKeys` and the gallery active-key helpers added in `a23a1e9c`; R4 preserved that code.
- DETAIL whole-card selection is implemented by allowing non-interactive card click targets and excluding `button`, `input`, `select`, and `a`; R4 preserved that event boundary.

## Production changes

### First-level directory rollback

- Restored `.assistant-home-page` gap and padding to the `338c8a3f` structure.
- Restored `.assistant-menu-panel` to flex column.
- Restored `.assistant-menu-list` vertical spacing and margin.
- Restored `.assistant-menu-label`, `.assistant-menu-index`, `.assistant-module-title-row`, `.assistant-planned-note`, and the `max-width: 760px` menu media rule to the parent structure.
- Removed the split-menu structure from production CSS: no left-panel pseudo-element, no divider pseudo-element, no two-column menu grid, and no `116px` oversized label clamp.

### Selected image visibility

- Selected candidate cards now expose a stronger card-level green state: `is-selected`, `aria-pressed="true"`, selected aria-label prefix, `3px` green outline, inset green border/glow, light green background, and persistent visible `已选` badge.
- The `已选` badge is rendered only for selected cards; unselected cards do not contain the badge.
- The badge is positioned bottom-left so it does not alter the existing top-right `预览` control area.

### Preserved behavior

- MAIN active-card persistence from `a23a1e9c` remains in place.
- DETAIL non-interactive card-body selection from `a23a1e9c` remains in place.
- The `预览` control DOM/CSS/text/display timing from `a23a1e9c` remains in place; R4 only verifies it still opens preview and does not toggle selection.
- Image classification, discovery, dedupe, ordering, adapters, activeTab/Service Worker bridge, scan bridge, PING/injection/SCAN order, downloads, Manifest permissions, optional hosts, remote resources, telemetry, and privacy boundaries were not changed.

## Validation

- Focused Workbench/classification test: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `79/79 PASS`.
- Full automation: `node --test tests\*.js` -> `185/185 PASS`.
- JavaScript syntax check: all `extension/*.js` and `tests/*.js` -> `24/24 PASS`.
- Manifest JSON parse and permission audit passed: `permissions = activeTab,scripting,downloads,sidePanel`; `host_permissions = []`; optional host permissions unchanged.
- `git diff --check` and `git diff --cached --check` passed.
- Documentation frontmatter, UTF-8, and wikilink checks passed.
- Sensitive boundary diff scan found no new production access to Cookie, Token, LocalStorage, SessionStorage, remote resources, telemetry, or real-site write operations.

## Final status

- `M4-A.4R4 IMPLEMENTED`.
- `M4-A.4R4 FIRST_LEVEL_DIRECTORY = RESTORED_TO_PARENT_STRUCTURE`.
- `M4-A.4R4 SELECTED_CARD_VISIBILITY = ENHANCED`.
- `M4-A.4R4 PREVIEW_CONTROL = UNCHANGED_FROM_A23A1E9C`.
- `M4-A.4R4 FOCUSED QA = 79/79 PASS`.
- `M4-A.4R4 FULL AUTOMATED QA = 185/185 PASS`.
- `M4-A.4R4 REAL CHROME RETEST = NOT_RUN`.
- `M4-A.4R4 REMOTE PUSH = NOT_RUN_BY_DESIGN`.

## Short real Chrome retest steps

1. Reload the extension in `chrome://extensions/`.
2. Open the native Side Panel and confirm the first-level directory is back to the previous vertical information hierarchy with no split left panel, divider, or oversized clipped right-side labels.
3. Enter `商品页工作台`.
4. Select a non-first MAIN image and confirm the active showcase remains on the selected image.
5. Select a DETAIL image by clicking the card body/info area and confirm selection toggles.
6. Confirm selected MAIN and DETAIL cards have a clear green full-card state and visible `已选` badge while not hovering.
7. Click `预览` and confirm it opens the corresponding image without changing selection.
