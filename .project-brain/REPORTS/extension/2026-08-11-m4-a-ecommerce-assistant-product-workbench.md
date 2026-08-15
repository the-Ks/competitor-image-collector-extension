---
type: project-brain-report
project: "012"
status: "m4-a-product-workbench-automated-pass"
---

# M4-A Ecommerce Assistant Product Workbench Verification

## Baseline and scope

- Start branch: codex/m4-a-ecommerce-assistant-product-workbench.
- Start HEAD: dd2b577faa77de1ed5ee265099b83cc5fc8af76c.
- Scope: native Side Panel information architecture only: first-level assistant navigation, product-page workbench tabs, product-data empty states, and safe export protocol boundaries.
- Codex did not visit real ecommerce websites, control real Chrome, or read account/session data in this round.

## Implementation facts

- Product shell: Ecommerce Assistant.
- Open module: Product Page Workbench.
- Planned modules: Store Tracking and AI Product Image Studio. They show planning notices and do not enter blank operational pages.
- Product Page Workbench now has image material and product data tabs.
- Existing image scan, grouping, filtering, annotation mode, preview, and download selection remain in the image material workflow.
- Product data is structural only in M4-A. Title, price, parameters, and review selectors are not frozen and are not extracted from real pages.
- Product data snapshots are bound to scan generation and cleared on scan start, scan failure, result clear, and JD read-only calibration mode.

## Product data boundary

- PRODUCT_DATA_SELECTOR = NOT_FROZEN.
- TAOBAO PRODUCT DATA COVERAGE = UNKNOWN / NOT_CALIBRATED.
- TMALL PRODUCT DATA COVERAGE = UNKNOWN / NOT_CALIBRATED.
- JD PRODUCT DATA COVERAGE = UNKNOWN / NOT_CALIBRATED.
- FULL_REVIEW_COLLECTION = NOT_IMPLEMENTED.
- STORE_TRACKING = NOT_IMPLEMENTED.
- AI_IMAGE_STUDIO = NOT_IMPLEMENTED.

## Security and permissions

- Manifest permissions remain activeTab, scripting, downloads, sidePanel.
- Optional host permissions are unchanged from the previous branch state.
- No host_permissions were added.
- No telemetry, remote script, network upload, real AI call, browser storage read, or account/session data access was added.
- Product-data export helper omits thumbnail URL fields, redacts review nicknames, limits reviews to 5, and stays disabled when no trusted calibrated product data exists.

## Validation

- Full test suite: 157 of 157 PASS using node test.
- M4-A focused tests cover first-level navigation, planned module fail-closed behavior, route state preservation, tab switching, product-data empty states, stale snapshot clearing, and export protocol redaction.
- Side Panel document-scope motion tests were updated to settle the new M4-A workbench route before inserting the isolated animation fixture.
- Real Chrome M4-A UI retest: NOT_RUN.

## Next manual check

- Reload the extension.
- Open the real native Side Panel.
- Confirm the first-level assistant menu opens and closes.
- Confirm Product Page Workbench opens.
- Confirm Store Tracking and AI Product Image Studio only show planned-state notices.
- Confirm image material scan, filter, annotation, preview, and download entry points remain visible.
- Confirm the Product Data tab shows not-calibrated empty states and does not invent title, price, parameters, or reviews.