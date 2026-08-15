---
type: project-brain-report
project: "012"
status: "m4-a2-staggered-menu-visual-fidelity-automated-pass"
---

# M4-A.2 Staggered Menu Visual Fidelity Verification

## Baseline and scope

- Start branch: `codex/m4-a1-full-viewport-push-navigation`.
- Start HEAD: `a617830210bfa2ccc0959aeeb710d7f279b0ca08`.
- New branch: `codex/m4-a2-staggered-menu-visual-fidelity`.
- Scope: first-level home visual reconstruction, initial layered reveal, individual module text reveal, hover/focus responsiveness, and page push timing.
- Out of scope: M4-B, Store Tracking implementation, AI Product Image Studio implementation, product-data selectors, image discovery/classification/dedupe/selection/preview/download, Manifest permissions, optional hosts, and real ecommerce site/browser operations.

## User evidence entering M4-A.2

- M4-A.1 FULL-VIEWPORT STRUCTURE = IMPLEMENTED.
- M4-A REAL CHROME IMAGE DISPLAY = PASS_USER_CONFIRMED.
- M4-A REAL CHROME IMAGE DOWNLOAD = PASS_USER_CONFIRMED.
- HOME VISUAL QUALITY = FAIL_LOW_FIDELITY.
- STAGGERED COLOR REVEAL = FAIL.
- MENU ITEM REVEAL = FAIL.
- HOVER RESPONSIVENESS = FAIL.
- PERMANENT PURPLE STRIP = FAIL.
- UNNECESSARY LARGE TITLE = FAIL.

## Root cause

- The M4-A.1 home page fixed route coverage but still visually resembled an admin table: large title, bordered rows, left-number / center-title / right-status layout, and a gray rounded planning capsule.
- The white home page had a permanent purple decorative strip rather than temporary moving pre-layers.
- The initial open animation was a single white-page route entrance; it did not model the reference sequence of pink layer, purple layer, then white layer.
- Module names were already visible in the stable layout and did not rise independently from each row boundary.
- The first menu button was auto-focused after the initial reveal, which could leave focus styling visible when the user hovered another module.

## Implementation facts

- Removed the production `选择工作模块` title.
- Removed the gray rounded planning capsule and replaced it with quiet small bottom text.
- Removed the permanent purple home-page pseudo-element and table-like row borders.
- Added two non-interactive pre-layers before the white home route page: `.assistant-reveal-pink` and `.assistant-reveal-purple`.
- Final colors are `pink = #B19EEF`, `purple = #5227FF`, `white = #FFFFFF`, `primary text = #050505`, and `accent = #5227FF`.
- Three-layer reveal timing is `duration = 680ms`, `pink delay = 0ms`, `purple delay = 90ms`, `white delay = 180ms`, `easing = cubic-bezier(0.22, 1, 0.36, 1)`.
- Final white layer fully covers the viewport and the pink/purple layers are non-interactive pre-layers only; no permanent purple side strip remains.
- Each module label has its own `.assistant-module-reveal-window` with `overflow: hidden` and `.assistant-module-reveal-content` rising from `translate3d(0, 112%, 0)` to `translate3d(0, 0, 0)`.
- Module label reveal timing is first item `500ms`, second item `585ms`, third item `670ms`, each with `500ms` duration and the same easing.
- Index and status animations are synchronized with their module labels so they do not float on the blank white layer before text reveal.
- Hover/focus-visible uses immediate color feedback: `140ms`, no debounce, no transition delay, no large background block.
- Planned modules still stay on the home page and update planning status only; they do not create or enter blank functional pages.
- Initial reveal is separate from route push. Product Page Workbench push remains home `0 ? -100%` and workbench `100% ? 0`; return remains home `-100% ? 0` and workbench `0 ? 100%`.
- Page push duration is now `560ms` with `cubic-bezier(0.22, 1, 0.36, 1)`.
- Reduced motion immediately resolves colored layers, the white page, and module text to final state while preserving hover/focus availability.

## Preservation facts

- Existing workbench state is preserved across home/workbench navigation: platform, scan results, categories, counts, selected images, filters, collapsed groups, image/product-data tab, technical details state, product-data snapshot, and download source.
- Navigation animation does not trigger a new scan.
- No image discovery, classification, dedupe, selection, preview, download, tab/page isolation, product-data selector, risk-control, Manifest, permission, telemetry, or remote AI code was modified.

## Validation

- Baseline before edits: `162/162 PASS` via `node --test tests\*.js`.
- Focused post-change Side Panel/M4-A and animation tests: `86/86 PASS`.
- Full post-change automation: `170/170 PASS` via `node --test tests\*.js`.
- JavaScript syntax check: PASS for all `extension/*.js` and `tests/*.js` via per-file `node --check`.
- Local controlled Chrome visual QA: PASS. Temporary screenshots stayed outside the repository under the OS temp directory and covered layered reveal midframes, individual module reveal, hover states, Product Page Workbench push/return midframes, 320px layout, and reduced-motion state.
- 320/360/400/480/805px automated visual-layout checks: PASS, with no horizontal overflow and `AI 商品图工坊` remaining a continuous label.
- M4-A.2 LOCAL VISUAL QA = PASS.
- M4-A.2 AUTOMATED TEST = 170/170 PASS.
- M4-A.2 REAL CHROME UI RETEST = NOT_RUN.

## Security and permissions

- Manifest permissions were not changed.
- No host permissions or optional host permissions were changed.
- No remote scripts, CDN, remote fonts, telemetry, AI calls, Cookie/Token/Storage/Profile reads, full DOM/HTML export, or real ecommerce site operations were added.

## Next manual check

- Reload the extension in Chrome.
- Open the native Side Panel.
- Confirm the first-level page opens with pink, then purple, then white layered reveal.
- Confirm final home state is white-only with no permanent purple strip.
- Confirm `选择工作模块` and the gray rounded planning capsule are gone.
- Confirm three module names rise separately from their own row boundaries.
- Confirm hover/focus feedback on each module is immediate and purple.
- Click `商品页工作台`, then return with `模块 +`, and confirm scan/filter/selection/download state remains intact.
