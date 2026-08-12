---
type: project-brain-report
project: "012"
status: "m4-a4r5-route-focus-accessibility-manual-pass"
---

# M4-A.4R5 Route Focus Accessibility Repair Verification

## Baseline and branch

- Starting branch: `codex/m4-a4r4-home-structure-selection-visibility`.
- Starting HEAD: `d2aa17ff57a5ecbe10daf6aaed54fa4d507c4fdc`.
- New branch: `codex/m4-a4r5-route-focus-accessibility`.
- Fork point: `d2aa17ff57a5ecbe10daf6aaed54fa4d507c4fdc`.
- Pre-edit full automation: `node --test tests\*.js` -> `185/185 PASS`.
- No reset, rebase, merge, force push, PR creation, real browser access, real ecommerce access, or remote configuration change was performed.

## R4 real Chrome acceptance recorded

- User confirmed `M4_A4R4_REAL_CHROME_RETEST = PASS`.
- User confirmed `M4_A4R4_OVERALL_ACCEPTANCE = PASS`.
- Accepted R4 behavior includes MAIN non-first selection not jumping the active showcase back to the first image, DETAIL whole-card selection, clear green selected outline and `已选` badge, `预览` opening the corresponding image without changing selection, normal first-level vertical structure, retained homepage, retained dark Workbench theme, and retained DETAIL density.

## Warning evidence

- OBSERVED: user reported Chrome warning during real Side Panel route changes: `Blocked aria-hidden on an element because its descendant retained focus.`
- OBSERVED: the warning appeared once when entering `商品页工作台` from the first-level route and once when returning home.
- CONFIRMED_BY_CODE: `render()` previously applied `applyRoutePageAccessibility(ui.assistantMenu, routeLayout.homeInteractive)` and `applyRoutePageAccessibility(ui.workbenchRoot, routeLayout.workbenchInteractive)` in fixed order. `applyRoutePageAccessibility()` immediately set `aria-hidden="true"` and `inert` on non-interactive pages.
- CONFIRMED_BY_CODE: before R5, `finishAssistantRouteTransition()` called `render()` before moving focus to `focusTarget`, so a focused descendant could remain inside the route page being hidden.
- INFERRED: the real Chrome warning was caused by the old routed page retaining `document.activeElement` when that old page was hidden from assistive technology.
- History check: `git log -S "applyRoutePageAccessibility" -- extension/sidebar.js` points to `a617830 fix(extension): replace split menu with full-viewport push navigation` as the commit that introduced this route accessibility helper. R4 was not identified as the earliest source of the warning.

## Implementation

- Route transition layout now makes the destination route page accessible during the 900ms transition:
  - `TO_WORKBENCH`: `workbenchInteractive = true`, `homeInteractive = false`.
  - `TO_HOME`: `homeInteractive = true`, `workbenchInteractive = false`.
- `syncRoutePageAccessibility()` applies accessibility in safe order:
  - make the destination page accessible;
  - if focus is inside the source page, move focus to an existing destination control;
  - then set `aria-hidden` and `inert` on the old page.
- Entering Workbench focuses the existing Workbench back button.
- Returning home focuses the original Product Page Workbench menu button captured at navigation time; if unavailable, it falls back to the first home menu button.
- Focus transfer uses `focus({ preventScroll: true })` with a compatibility fallback to `focus()`.
- `aria-hidden` and `inert` are retained as final route accessibility state.
- `ASSISTANT_ROUTE_TRANSITION_MS` remains `900`.

## Preserved behavior

- MAIN still uses `renderHorizontalGallery()` and the existing accordion gallery.
- DETAIL and OTHER still use `renderMasonryGrid()` and CSS-columns masonry.
- MAIN active showcase persistence, DETAIL card-body selection, selected green outline and `已选` badge, and explicit `预览` behavior are unchanged.
- Homepage shader, `u_time * 0.054`, canvas lifecycle, dark Workbench theme, route layout structure, classification, dedupe, ordering, selectors, adapters, activeTab/Service Worker bridge, scan bridge, download protocol, Manifest permissions, optional hosts, telemetry boundary, and privacy boundary were not changed.

## Regression coverage

- Test fixture now records an `ariaHiddenFocusWarnings` entry when a fake page receives `aria-hidden="true"` while it still contains `document.activeElement`.
- Added route-focus tests for entering Workbench from a focused home menu button.
- Added route-focus tests for returning home from a focused Workbench back button.
- Added five repeated home -> Workbench -> home round trips.
- Added assertions for:
  - final `aria-hidden` and `inert` state;
  - focus staying on the visible route page;
  - focus returning to the original menu entry;
  - `focus({ preventScroll: true })`;
  - unchanged `900ms` route timer;
  - no fixture scroll-position change.

## Validation

- Focused Workbench/classification test after R5: `node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `81/81 PASS`.
- Full automation after R5: `node --test tests\*.js` -> `187/187 PASS`.
- JavaScript syntax check: all `extension/*.js` and `tests/*.js` -> PASS.
- Manifest JSON and permission audit passed: `permissions = activeTab,scripting,downloads,sidePanel`; `host_permissions = []`; optional host permissions unchanged from `d2aa17ff57a5ecbe10daf6aaed54fa4d507c4fdc`.
- `git diff --check` passed.
- Changed-document frontmatter, UTF-8, and wikilink checks passed. Repository-wide frontmatter scan still reports pre-existing historical Markdown files without frontmatter, so R5 validation scoped the strict document check to files changed in this task.

## Real Chrome acceptance

- `M4_A4R5_REAL_CHROME_RETEST = PASS`.
- `M4_A4R5_OVERALL_ACCEPTANCE = PASS`.
- User explicitly confirmed "全部通过" on 2026-08-12.
- User cleared old errors, then repeated `首页 -> 商品页工作台 -> 首页` five times in real Chrome.
- No new `Blocked aria-hidden on an element because its descendant retained focus.` warning appeared.
- Focus stayed on the current visible route page.
- The 900ms route animation remained normal.
- No scroll jump or white flash was observed.
- MAIN non-first selection, DETAIL whole-card selection, `已选` state, `预览`, and R4-accepted behavior did not regress.

## Final acceptance status

- `M4_A4R5_IMPLEMENTATION_COMPLETE`.
- `M4_A4R5_FOCUS_TRANSFER = PASS`.
- `M4_A4R5_LOCAL_FIXTURE_QA = PASS`.
- `M4_A4R5_AUTOMATED_QA = 187/187 PASS`.
- `M4_A4R5_REAL_CHROME_RETEST = PASS`.
- `M4_A4R5_OVERALL_ACCEPTANCE = PASS`.
- `M4_A4R5_CLOSED = YES`.
- `NEXT = WAITING_FOR_USER_NEXT_STAGE_DECISION`.

## Push status note

- Previous push from `90853dd6a9eedebea6c2b378773087bd01f16dd0` failed because Git could not connect to `github.com:443`.
- This acceptance closeout is a pure documentation update and will retry pushing the current R5 branch once after commit.
- The actual remote push result is recorded in the terminal/final task report, not pre-declared in this report.
