---
type: project-brain-report
project: "012"
status: "m4-a5r5-taobao-freeze-readiness-eligible"
---

# M4-A.5R5 Taobao Three-Sample Closeout and Selector Freeze Readiness Review

## Scope

- Task: `M4-A.5R5：淘宝三样本校准收口与 selector 冻结资格审查`.
- Starting branch: `codex/m4-a5r4-1-original-price-compound-atom`.
- Starting HEAD: `c50594445642cdce1bc193b19573505bec5897c0`.
- Review branch: `codex/m4-a5r5-taobao-freeze-readiness-review`.
- Boundary: `EVIDENCE_REVIEW_ONLY`, `DOCUMENTATION_ONLY`, `NO_SELECTOR_FREEZE`, `NO_PRODUCTION_CODE_CHANGE`.
- This round did not visit Taobao, control Chrome, copy raw JSON into the repository, freeze selectors, enable trusted product-data export, enter M4-B, push, PR, merge, rebase, reset, stash, or modify remotes.

## Read-Only Evidence Files

| File | Role | Size | SHA-256 | Availability |
|---|---:|---:|---|---|
| `product-data-calibration-20260813023731.json` | Sample 1, ordinary single current price | `162906` | `EEA41BE3DAED24AC23178C71EAEADF0BB8A81228D2AF28D2C787D4AED4E7B2D7` | AVAILABLE |
| `product-data-calibration-20260813034425.json` | Sample 2, regular promotional current/original price | `180150` | `67BB7F1E763B34BC31DDCF77B971F545640B1B36312853682AA25C5AECCAA8F9` | AVAILABLE |
| `product-data-calibration-20260813055238.json` | Sample 3 pre-fix failure evidence only | `143614` | `294FE878D202C9EB261C8EBF14FF0D756477381F68A268AAD19F7AD4B818F80F` | AVAILABLE |
| `product-data-calibration-20260813072235.json` | Sample 3 R4.1 post-fix final evidence | `143710` | `1999519984E736E4EBA9037D11D7BDC8FD763F583D78F6EECF4FF2F2779F7263` | AVAILABLE |

- The four files were checked read-only from the current browser diagnostics download path.
- The raw reports were not modified, copied into Git, or committed.
- The report schema is `schema_version = 3` with `product-data-calibration-evidence.v3` evidence.
- All four reports keep selector frozen flags false and `candidate_plan_real_validation = NOT_RUN`.
- Privacy validation is `ok = true` with `0` violations in all four reports.

## Why the Pre-Fix Report Is Not a Fourth Success

- `product-data-calibration-20260813055238.json` is the same third product as the final R4.1 report.
- It records the R4 failure: current price was supported, but original price failed with `PRICE_LABEL_WITHOUT_ATOM`, original-price logical candidates were `0`, and the structure was incorrectly `SINGLE_CURRENT_PRICE`.
- It is useful only for causal comparison. It is not an independent product, not a separate success sample, and not evidence that the selector plan was ready before R4.1.

## R4.1 Causal Check

| Check | Pre-fix `055238` | Post-fix `072235` | Result |
|---|---|---|---|
| Product id | `1069676659644` | `1069676659644` | Same product |
| Current price | `SUPPORTED`, selected `1` | `SUPPORTED`, selected `1`, evidence `E672` | No regression |
| Original price | `INSUFFICIENT_EVIDENCE`, `PRICE_LABEL_WITHOUT_ATOM`, logical `0` | `SUPPORTED`, selected `1`, evidence `E678-OP1`, logical `1` | Fixed |
| Price structure | `SINGLE_CURRENT_PRICE` | `CURRENT_AND_ORIGINAL_PRICE` | Fixed |
| Reviews | `PRESENT_EMPTY` | `PRESENT_EMPTY` | No regression |
| Params | `16/16/16` item/name/value | `16/16/16` item/name/value | No regression |
| Privacy | PASS | PASS | No regression |
| Traversal | not truncated | not truncated | No regression |
| Selector frozen | false | false | No freeze executed |

`PRE_FIX_POST_FIX_CAUSAL_CHECK = PASS`.

## Three-Sample Safe Matrix

| Module | Sample 1 | Sample 2 | Sample 3 final | Cross-sample conclusion |
|---|---|---|---|---|
| Product id | `939060516605` | `1057961452815` | `1069676659644` | Three distinct products |
| PRODUCT_ROOT | `SUPPORTED / 1` | `SUPPORTED / 1` | `SUPPORTED / 1` | Required root resolves |
| PRODUCT_TITLE | `SUPPORTED / 1 / logical 1` | `SUPPORTED / 1 / logical 1` | `SUPPORTED / 1 / logical 1` | Required title resolves after cluster collapse |
| PRODUCT_PRICE | `SUPPORTED / 1 / logical 1` | `SUPPORTED / 1 / logical 1` | `SUPPORTED / 1 / logical 1` | Current price covers single, promotional, and compound structures |
| PRODUCT_ORIGINAL_PRICE | `INSUFFICIENT_EVIDENCE`, no eligible candidate | `SUPPORTED / 1 / logical 1` | `SUPPORTED / 1 / logical 1` | Optional role absent correctly in sample 1; present roles resolve in samples 2 and 3 |
| Price structure | Equivalent single-current evidence | Equivalent current/original separation evidence | `CURRENT_AND_ORIGINAL_PRICE` | Explicit structure exists in final report; older reports provide equivalent bounded evidence |
| PRODUCT_SALES | `INSUFFICIENT_EVIDENCE` | `INSUFFICIENT_EVIDENCE` | `INSUFFICIENT_EVIDENCE` | Diagnostic only; not a freeze blocker |
| PRODUCT_STOCK | `INSUFFICIENT_EVIDENCE` | `INSUFFICIENT_EVIDENCE` | `INSUFFICIENT_EVIDENCE` | Diagnostic only; not a freeze blocker |
| STORE_FIELD | `SUPPORTED / 3` | `SUPPORTED / 3` | `SUPPORTED / 3` | Store diagnostics isolated; store independence remains `UNKNOWN` |
| PARAMS_ROOT | `SUPPORTED / 1` | `SUPPORTED / 1` | `SUPPORTED / 1` | Params root resolves |
| PARAM_ITEM | `SUPPORTED / 5` | `SUPPORTED / 17` | `SUPPORTED / 16` | Item counts match name/value counts |
| PARAM_NAME | `SUPPORTED / 5` | `SUPPORTED / 17` | `SUPPORTED / 16` | Names pair with values |
| PARAM_VALUE | `SUPPORTED / 5` | `SUPPORTED / 17` | `SUPPORTED / 16` | Values pair with names |
| REVIEWS_ROOT | `SUPPORTED / 1` | `SUPPORTED / 1` | `SUPPORTED / 1` | Reviews root resolves |
| REVIEW_ITEM | `SUPPORTED / 6` | `SUPPORTED / 6` | correctly insufficient under empty state | Both non-empty and empty states covered |
| REVIEW_CONTENT | `SUPPORTED / 4` | `SUPPORTED / 4` | correctly insufficient under empty state | Content support does not leak into empty state |
| REVIEWS_EMPTY_STATE | `REJECTED`, `REVIEW_ITEMS_PRESENT` | `REJECTED`, `REVIEW_ITEMS_PRESENT` | `SUPPORTED / 1` | Empty/non-empty states are mutually separated |
| reviewsState | `PRESENT_WITH_ITEMS` | `PRESENT_WITH_ITEMS` | `PRESENT_EMPTY` | Both review states covered |
| Privacy | PASS | PASS | PASS | No privacy violation |
| traversalTruncated | false | false | false | DOM traversal complete |

## Field Boundaries

- `REQUIRED`: `PRODUCT_ROOT`, `PRODUCT_TITLE`, `PRODUCT_PRICE`, `PARAMS_ROOT`, `PARAM_ITEM`, `PARAM_NAME`, `PARAM_VALUE`, `REVIEWS_ROOT`, and the reviews-state-specific role set.
- `CONDITIONAL`: `PRODUCT_ORIGINAL_PRICE` is required only when original-price evidence exists; `REVIEW_ITEM` and `REVIEW_CONTENT` are required for `PRESENT_WITH_ITEMS`; `REVIEWS_EMPTY_STATE` is required for `PRESENT_EMPTY`.
- `OPTIONAL`: `REVIEWS_SUMMARY` and visible store diagnostics can support UI context but are not required for trusted selector readiness.
- `DIAGNOSTIC_ONLY`: `PRODUCT_SALES`, `PRODUCT_STOCK`, `STORE_FIELD`, section evidence export truncation flags, visible/rendered counts, score margins, and matched class-prefix family names.

## Freeze Readiness

### Product Domain

- `TAOBAO_PRODUCT_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- Direct evidence: three distinct products; root/title/current price are supported with one selected candidate; current price covers ordinary single price, regular promotional price, and compound activity price; original price is correctly absent when unavailable and supported when present; current/original evidence ids differ in the two original-price samples; wrappers are downgraded; unknown multi-price variants remain fail-closed by automation.
- No product-id branch, activity-name branch, numeric-size role inference, DOM-order role inference, raw price fixture, or single-sample selector exception was found.
- Sample 1 and sample 2 were produced before the explicit `priceStructureType` field existed, so the review treats their bounded current/original evidence as equivalent structure evidence rather than rewriting the raw facts.

### Params Domain

- `TAOBAO_PARAMS_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- Direct evidence: three samples support params root; item/name/value counts are paired at `5/5/5`, `17/17/17`, and `16/16/16`; params are gated under params root and do not pollute product price or reviews; traversal was not truncated.
- Section evidence lists may be export-budget truncated, but the traversal and candidate-resolution counts were not truncated.

### Reviews Domain

- `TAOBAO_REVIEWS_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- Direct evidence: two non-empty review samples support review root, review items, and review content while rejecting empty state; one empty review sample supports empty state while review item/content are correctly insufficient; `reviewsState` matches the candidate result in all three success samples.
- Review identity and avatar information remain excluded by the existing privacy boundary.

### Overall

- `TAOBAO_OVERALL_FREEZE_READINESS = ELIGIBLE`.
- `STORE_INDEPENDENCE = UNKNOWN`: the reports safely prove distinct product ids, but do not include a committed, privacy-safe proof that all three products are from different stores. This does not block the freeze readiness conclusion because store identity is not an existing required freeze domain.
- Since product, params, and reviews are all eligible, no minimum additional real sample is required for this readiness review.

## Invariants Kept

- `SELECTOR_FREEZE_EXECUTED = false`.
- `REAL_SELECTOR_FROZEN = false`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `candidate_plan_real_validation = NOT_RUN` remains unchanged because this round is not the formal selector freeze implementation.

## Validation

- Baseline full Node automation before documentation edits: `233/233 PASS`.
- Final full Node automation after documentation edits: `233/233 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON and permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`, no `host_permissions`, and optional hosts limited to Taobao, Tmall, and JD.
- Document checks: frontmatter, UTF-8 without BOM, and report Wikilinks passed.
- Raw JSON tracking check: no `product-data-calibration-*.json` files are tracked in Git.
- Production code and tests: not modified.
- Selector frozen flag and trusted data gate checks: PASS.

## Status

- `M4_A5_THREE_SAMPLE_CLOSEOUT = PASS`.
- `R4_1_REAL_CHROME_RETEST = PASS`.
- `PRE_FIX_POST_FIX_CAUSAL_CHECK = PASS`.
- `TAOBAO_PRODUCT_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- `TAOBAO_PARAMS_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- `TAOBAO_REVIEWS_SELECTOR_FREEZE_READINESS = ELIGIBLE`.
- `TAOBAO_OVERALL_FREEZE_READINESS = ELIGIBLE`.
- `SELECTOR_FREEZE_EXECUTED = false`.
- `REAL_SELECTOR_FROZEN = false`.
- `PRODUCT_SELECTOR_FROZEN = false`.
- `PARAMS_SELECTOR_FROZEN = false`.
- `REVIEWS_SELECTOR_FROZEN = false`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_EXPLICIT_SELECTOR_FREEZE_IMPLEMENTATION_AUTHORIZATION`.

## Next

If the user wants to proceed, the next task should explicitly authorize selector freeze implementation. Do not ask for more Taobao samples for this freeze-readiness gate, and do not enter M4-B until a separate task authorizes it.
