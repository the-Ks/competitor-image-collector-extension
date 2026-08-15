---
type: project-brain-report
project: "012"
status: "m4-a1-full-viewport-push-navigation-automated-pass"
---

# M4-A.1 Full-Viewport Push Navigation Verification

## Baseline and scope

- Start branch: codex/m4-a-ecommerce-assistant-product-workbench.
- Start HEAD: 35aed139a050c8690daacc8aa62f56acf78d404e.
- New branch: codex/m4-a1-full-viewport-push-navigation.
- Scope: Side Panel first-level navigation coverage, page push direction, route animation state, and workbench header action layout.
- Out of scope: M4-B, Store Tracking implementation, AI Product Image Studio implementation, product-data selectors, image classification, image discovery, downloads, permissions, optional hosts, and real ecommerce site/browser operations.

## Real Chrome feedback entering M4-A.1

- M4-A REAL CHROME IMAGE DISPLAY = PASS_USER_CONFIRMED.
- M4-A REAL CHROME IMAGE DOWNLOAD = PASS_USER_CONFIRMED.
- M4-A REAL CHROME UI RETEST = FAIL_REQUIRES_M4_A1_FIX.
- FULL-VIEWPORT COVERAGE = FAIL.
- VISUAL LAYER CONTINUITY = FAIL.
- FIRST-LEVEL / SECOND-LEVEL PUSH NAVIGATION = FAIL.
- TRANSITION SMOOTHNESS = FAIL.
- MODULE BUTTON LAYOUT = FAIL_OVERLAP_TECHNICAL_DETAILS.

## Root cause

- The previous first-level navigation was still an overlay menu model, not a full route page.
- `.assistant-layer` limited the visible first-level panel to `width: min(100%, 420px)`, so wide Side Panel viewports exposed the dark workbench underneath on the left.
- `.assistant-menu-toggle` was absolutely positioned at top right, outside normal header action flow, and could overlap the `技术详情` details control.
- The old implementation maintained overlay open/close state in parallel with semantic route state, which made the UI look like persistent split panes instead of one full-viewport page pushing another.

## Implementation facts

- Replaced the overlay menu state machine with a single route state model: `INITIAL_ENTERING`, `HOME_ACTIVE`, `TO_WORKBENCH`, `WORKBENCH_ACTIVE`, and `TO_HOME`.
- The first-level page and Product Page Workbench are both full-viewport route pages using `position: absolute; inset: 0; width: 100%; min-width: 100%; height: 100%`.
- Route changes use `transform: translate3d(...)` only. HOME_ACTIVE places home at `0` and workbench at `100%`; WORKBENCH_ACTIVE places home at `-100%` and workbench at `0`.
- Entering the workbench moves home `0 -> -100%` while workbench moves `100% -> 0`; returning home moves home `-100% -> 0` while workbench moves `0 -> 100%`.
- Route duration is 420ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Reduced motion completes route changes synchronously.
- Non-interactive route pages are marked with `aria-hidden` and `inert`, and transition states disable pointer interception.
- `模块 +` is now a normal workbench header action that returns to the first-level page. It shares the same navigation function as the left back entry and is no longer absolutely positioned.
- Header actions use wrapping grid/flex layout with explicit 480px and 360px narrow-width rules.

## Preservation facts

- Navigation changes do not rebuild or clear workbench data.
- Existing scan results, selected images, filters, collapsed groups, image/product-data tab state, technical details state, and product data snapshots are preserved across home/workbench navigation.
- Planned modules still only show planned notices and do not enter operational blank pages.
- No image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selector, risk-control, Manifest, or permission code was modified.

## Validation

- Baseline before edits: 157/157 PASS via `node --test tests\*.js`.
- Focused post-change tests: 78/78 PASS for Side Panel/M4-A and animation interpolation tests.
- Full post-change automation: 162/162 PASS via `node --test tests\*.js`.
- JavaScript syntax check: PASS for all `extension/*.js` and `tests/*.js` via per-file `node --check`.
- Local controlled Chrome visual QA: PASS. Nine screenshots were generated outside the repository under the OS temp directory; checks confirmed full-width home/workbench pages, no horizontal overflow, and no header overlap for initial enter, home active, push midframes, workbench active, return midframe, returned home, 320px header, technical details open, and reduced-motion workbench state.
- M4-A.1 LOCAL VISUAL QA = PASS.
- M4-A.1 AUTOMATED TEST = 162/162 PASS.
- M4-A.1 REAL CHROME UI RETEST = NOT_RUN.

## Security and permissions

- Manifest permissions were not changed.
- No host permissions or optional host permissions were changed.
- No remote scripts, CDN, telemetry, AI calls, Cookie/Token/Storage/Profile reads, or real ecommerce site operations were added.

## Next manual check

- Reload the extension in Chrome.
- Open the native Side Panel.
- Confirm the first-level page fully covers the Side Panel viewport.
- Click Product Page Workbench and confirm the workbench pushes in from the right while the first-level page exits left.
- Click `模块 +` or the back entry and confirm the first-level page returns while the workbench exits right.
- Confirm `模块 +`, `重新扫描`, and `技术详情` no longer overlap at the current Side Panel width.
- Confirm image display and download remain functional; they were not changed in this round.