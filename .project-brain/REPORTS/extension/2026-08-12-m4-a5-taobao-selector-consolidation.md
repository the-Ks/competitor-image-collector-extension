---
type: project-brain-report
project: "012"
status: "m4-a5-taobao-selector-consolidation-pass"
---

# M4-A.5 Taobao Selector Candidate Consolidation Verification

## Baseline

- Starting branch: `codex/m4-a5-calibration-exporter-fix`.
- Starting HEAD: `d25e9910bbdc08e10851e3550f9ac9e7d2e6c74b`.
- Starting worktree: clean.
- Development branch: `codex/m4-a5-taobao-selector-consolidation`.
- Baseline automation before edits: `node --test tests\*.js` -> `202/202 PASS`.
- Baseline JavaScript syntax check for all `extension/*.js` and `tests/*.js`: PASS.
- No push, PR, `main` merge, rebase, reset, stash, clean, remote/proxy/auth change, tag, or release was performed.

## Real sample evidence

- Valid sample 1: `product-data-calibration-20260812074243.json`, size `138248` bytes, SHA-256 `565F60848D4418A7613343A0004666B08DEA4BF16CBC47A88EF536E0EE7EB690`, product `939060516605`.
- Valid sample 2: `product-data-calibration-20260812074907.json`, size `99804` bytes, SHA-256 `6EB92E41121C16DCC0EFAAF9E019D233E526DC65F8A0A51B00525644D20C398A`, product `750392482302`.
- Valid sample 3: `product-data-calibration-20260812074928.json`, size `153619` bytes, SHA-256 `6CF31EB62AE191E9D0A6B3A0271289052A78156ACB23EE8A0F55E58214ABB87F`, product `1055488863462`.
- All three valid samples have `reportType = PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT`, `platform = TAOBAO`, `evidence_schema_version = product-data-calibration-evidence.v2`, `privacy.validation.ok = true`, `traversalTruncated = false`, and all selector-frozen flags set to `false`.
- The old invalid pre-fix sample `product-data-calibration-20260812064701.json`, SHA-256 `2A9216E167DFC62484EFD9A5B6C810287A0A083B37F001CD7CE1669CD03C0BC3`, was not used for support calculations.
- `REAL_SAMPLE_OFFLINE_REPLAY = PASS`; the three valid reports replayed through candidate consolidation with `consolidatedCount = 85`, `SUPPORTED = 42`, `PARTIALLY_SUPPORTED = 36`, and `REJECTED = 7`.
- No original calibration JSON was copied into the repository.

## Root cause

- CONFIRMED_BY_CODE: prior `productInfo` evidence classification was too broad because `fieldSignalsFor()` considered own tokens, ancestor tokens, and attributes with broad title/name/summary/shop/review/param patterns.
- CONFIRMED_BY_CODE: that broad signal pool allowed params headings/items, review headings/items, store nodes, recommendation cards, and generic title-like nodes to compete as product information candidates.
- CONFIRMED_BY_CODE: the previous evidence ranking was diagnostic-only and could make a highest-ranked productInfo candidate look stronger than it was; it was not safe to treat the top productInfo candidate as a real product title selector.

## Implementation summary

- Added `taobao-selector-candidate-plan.v1` as a versioned candidate positioning plan for Taobao product-data calibration.
- Upgraded calibration evidence to `product-data-calibration-evidence.v3`.
- Added `candidatePlan` and `candidateResolution` diagnostics to real calibration exports.
- Candidate roles now cover `PRODUCT_ROOT`, `PRODUCT_TITLE`, `PRODUCT_PRICE`, `PRODUCT_ORIGINAL_PRICE`, `PRODUCT_SALES`, `PRODUCT_STOCK`, `STORE_FIELD`, `PARAMS_ROOT`, `PARAM_ITEM`, `PARAM_NAME`, `PARAM_VALUE`, `REVIEWS_ROOT`, `REVIEWS_SUMMARY`, `REVIEW_ITEM`, `REVIEW_CONTENT`, and `REVIEWS_EMPTY_STATE`.
- Candidate statuses are bounded to `SUPPORTED`, `PARTIALLY_SUPPORTED`, `AMBIGUOUS`, `REJECTED`, and `INSUFFICIENT_EVIDENCE`.
- Reviews state is bounded to `PRESENT_WITH_ITEMS`, `PRESENT_EMPTY`, `NOT_FOUND`, and `AMBIGUOUS`.
- Class-token evidence uses stable prefix families and keeps dynamic/hash suffixes diagnostic-only; no full hashed class token is frozen as a production selector.

## Isolation and fail-closed behavior

- Product title candidates are excluded from params, reviews, store, recommendation, and global navigation contexts.
- Store evidence is isolated as `STORE_FIELD`; it is not promoted to `PRODUCT_TITLE`.
- Params candidates require a params root relationship before param item/name/value diagnostics can be supported.
- Review content candidates require review item ancestry; generic `content--` tokens outside a review item do not support review content.
- Empty-review samples support the reviews root/empty-state diagnostics but do not increase review item or review content support.
- Review identity nodes are filtered before role scoring and before text fingerprint export. Bounded exclusion reasons are used instead of raw identity data.
- Single-result roles fail closed on low score, low margin, missing required evidence, or ambiguity; there is no unconditional `candidates[0]` fallback.
- Trusted product-data export remains fail-closed with selectors still unfrozen.

## Privacy and safety

- Candidate diagnostics export bounded enums, booleans, counts, scores, structural signatures, stable class-prefix families, and safe ancestry summaries only.
- Consolidated support counts prefer `page.product_id` when present, so re-importing the same product with a different transient sample label does not increase support.
- The report does not export full product title text, param names/values, review text, review identity, full DOM, HTML, XPath, Cookie, Token, Storage, headers, browser Profile, remote upload, telemetry, or remote AI data.
- Automatic scan flow was not changed.
- No new "scan current product page" button was added.
- No automatic scroll, click, refresh, SKU switch, real website access, or real Chrome control was performed by Codex in this round.

## Validation

- Focused product-data calibration tests: `24/24 PASS`.
- Full Node test suite: `211/211 PASS`.
- JavaScript syntax check for `extension/*.js`: PASS.
- JavaScript syntax check for `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS.
- Manifest permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`.
- `host_permissions = []`.
- Existing optional host permissions remain Taobao, Tmall, and JD item hosts.
- Privacy, remote-script, CDN-script, telemetry, upload, and raw-production-JSON tracking scans: PASS.
- Second brain frontmatter, UTF-8/no-BOM, and Wikilink checks: PASS.
- `git diff --check`: PASS.

## Status

- `M4_A5_TAOBAO_VALID_SAMPLE_COUNT = 3`.
- `M4_A5_TAOBAO_SELECTOR_CONSOLIDATION = PASS`.
- `M4_A5_TAOBAO_CANDIDATE_PLAN_VERSION = taobao-selector-candidate-plan.v1`.
- `M4_A5_TAOBAO_CANDIDATE_PLAN_READY = true`.
- `M4_A5_TAOBAO_CANDIDATE_REAL_VALIDATION = NOT_RUN`.
- `M4_A5_PRODUCT_SELECTOR_FROZEN = false`.
- `M4_A5_PARAMS_SELECTOR_FROZEN = false`.
- `M4_A5_REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_FIRST_TAOBAO_CANDIDATE_VALIDATION_EXPORT`.

## Next manual validation boundary

- First validate only Taobao product `939060516605`.
- Reload the extension in `chrome://extensions`.
- Open or refresh Taobao product `939060516605`.
- Wait for the existing automatic scan.
- Open the extension tab `商品数据`.
- Click the existing `导出校准证据` button.
- Send the newly downloaded JSON back for manual review.
- Before that first candidate validation export is reviewed, do not validate the other two Taobao products, do not collect new Taobao/Tmall/JD samples, do not freeze selectors, and do not enter M4-B.
