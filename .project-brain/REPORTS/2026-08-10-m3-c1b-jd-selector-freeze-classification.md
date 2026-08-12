---
type: project-brain-report
project: "012"
status: "m3-c1b-jd-selector-freeze-classification"
---

# M3-C.1B JD Selector Freeze + Formal Image Classification

## KNOWN Evidence

Four read-only JD DOM calibration JSON files were verified locally and were not copied into the repository.

| file | size | sha256 | result |
|---|---:|---|---|
| jd_dom_calibration_report.v1.20260810063123.json | 213753 | 3f6354f429bb03a419001bdea4175f747ef353863a2be858ec78653ab7057699 | schema v1, risk NONE_DETECTED, privacy ok, distinct anonymous sample |
| jd_dom_calibration_report.v1.20260810074521.json | 235429 | 615346e0c55ef18826e874adcf4cacabeb9db5659c0613c8c0171bb4f007c28d | schema v1, risk NONE_DETECTED, privacy ok, distinct anonymous sample |
| jd_dom_calibration_report.v1.20260810074543.json | 148351 | 0d0c4e69bf1d1324e8749b333a3e1797c60af5f01ae4e8f872e85b0941da9204 | schema v1, risk NONE_DETECTED, privacy ok, distinct anonymous sample |
| jd_dom_calibration_report.v1.20260810074602.json | 114308 | 6ec4e8762d121c2e113cd243f71981d82e4b95370ffda20abd13e4c1e1ca2ad7 | schema v1, risk NONE_DETECTED, privacy ok, distinct anonymous sample |

## KNOWN Selector Profile

- selector_profile_state = FROZEN
- selector_profile_version = jd-selector-profile-v1
- reviewed_evidence_sample_count = 4
- required_evidence_sample_count = 3
- product_category_coverage = UNKNOWN
- M3-C.1B REAL CHROME JD CLASSIFICATION RETEST = PASS_USER_CONFIRMED
- MAIN = 5
- DETAIL_BEFORE_SCROLL = 0
- DETAIL_AFTER_SCROLL = 6
- M3-C.1B REAL CHROME JD DOWNLOAD RETEST = PASS_USER_CONFIRMED
- JD DOWNLOAD COUNT = NOT_RECORDED
- SAME_TAB_NAVIGATION MANUAL RETEST = NOT_RUN

Evidence matrix:

- MAIN: img.zoom-img under main-img / image-area / image-zoom-container / stage; supported by 4/4 reviewed reports.
- MAIN: thumbnail img.image under image-carousel / thumbnails / vertical / item; supported by 4/4 reviewed reports.
- DETAIL: img descendant under detail-main; supported by loaded detail evidence in 1/4 reports. Zero DETAIL remains allowed until user scrolls JD detail content into DOM.
- OTHER/excluded: continuous-product-card, continuous-scroll-content, continuous-scroll-view, continuous-product--image, specification-item-sku, specification-item-sku-image, shop/header/avatar/Q&A/floating UI evidence.
- Boundary: no size-only rule, product id, full URL, title, XPath, nth-child, or category text was frozen.

## KNOWN Implementation

- Added extension/jd-selector-profile.js and extension/jd-adapter.js.
- Updated content bridge injection order so jd-selector-profile.js and jd-adapter.js load before content-bridge.js.
- Updated platform, service worker, and sidebar routing so JD product pages enter formal scan/download flow instead of calibration-only mode.
- JD downloads use stale tab/page identity isolation, matching the Taobao/Tmall source boundary.

## KNOWN Validation

- Focused JD/Side Panel regression: 80/80 PASS.
- Full automation: 151/151 PASS.
- extension/*.js syntax check: PASS.
- Automated stale tab/page isolation tests remain PASS; this does not replace the same-tab navigation manual retest, which remains NOT_RUN.
- Real Chrome JD classification and download retest results were user-confirmed in the live browser. Codex did not control Chrome during this closeout.
- Manifest boundary unchanged: activeTab, scripting, downloads, sidePanel; optional hosts limited to Taobao, Tmall, and https://item.jd.com/*; no host_permissions.
- No raw JD JSON evidence, full DOM, full page text, complete product URL list, browser profile, browser storage, remote AI, OCR, telemetry, real website access, or real Chrome control was introduced.

## UNKNOWN / NOT CLAIMED

- JD product category coverage remains UNKNOWN.
- JD whole-site coverage is not claimed; new DOM structures require a separate read-only calibration task.
- Same-tab product navigation manual isolation retest remains NOT_RUN.
