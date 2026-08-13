---
type: project-brain-report
project: "012"
status: "m4-a6-taobao-selector-freeze-implemented"
---

# M4-A.6 Taobao Selector Freeze Implementation

## Scope

- Task: `M4-A.6：实施淘宝 selector freeze，并建立冻结后真实回归门禁`.
- Starting branch: `codex/m4-a5r5-taobao-freeze-readiness-review`.
- Starting HEAD: `634e0dcd259fdf8819fde9bb28284ee2d10b8d3b`.
- Implementation branch: `codex/m4-a6-taobao-selector-freeze`.
- Authorization: user explicitly authorized the freeze after M4-A.5R5 judged product, params, reviews, and overall Taobao readiness as `ELIGIBLE`.
- Boundaries kept: no real Taobao access, no real Chrome control, no trusted product-data export, no `D:\work\012-system`, no `D:\work\014`, no Tmall/JD freeze, no M4-B, no push, no PR, no merge, no rebase, no reset, no stash, and no remote modification.

## Frozen Contract

- Contract version: `taobao-selector-contract.v1`.
- Contract status: `FROZEN`.
- Source audit: `M4-A.5R5`.
- Post-freeze real Chrome retest: `NOT_RUN`.
- Candidate plan real validation: `PASS`, because the R5 three-sample readiness review passed before this implementation.
- Trusted product-data export gate: `FAIL_CLOSED_PENDING_FROZEN_CONTRACT_RETEST`.

The contract applies only when all scope conditions are true:

- `platform = TAOBAO`.
- `host = item.taobao.com`.
- `pathname = /item.htm`.
- A valid numeric product id is present.

The contract does not apply to Taobao search pages, shop pages, order pages, login/risk pages, Tmall, JD, or other sites.

## What Was Frozen

The freeze is a versioned structural contract, not a sample-specific selector dump. It freezes stable role families, class-prefix families, structural relationships, semantic evidence, uniqueness rules, field boundaries, and fail-closed reasons. It does not freeze dynamic class suffixes, product ids, prices, product titles, store names, activity names, parameter text, review text, raw DOM paths, XPath, absolute CSS paths, page fingerprints, or fixed evidence ids.

### Product Domain

- Required unique roles: `PRODUCT_ROOT`, `PRODUCT_TITLE`, `PRODUCT_PRICE`.
- Conditional role: `PRODUCT_ORIGINAL_PRICE`.
- Optional roles: `PRODUCT_SALES`, `PRODUCT_STOCK`.
- Diagnostic-only role: `STORE_FIELD`.
- Price structure roles: `PRICE_GROUP`, `PRICE_ATOM`, `PRICE_ROLE`, `PRICE_STRUCTURE_TYPE`.
- Current price must be unique; original price is not synthesized when absent.
- Current and original price must use different evidence and share the same price group when original price exists.
- Wrapper layers can be price groups but cannot become scalar prices.
- `PRICE_LABEL_WITHOUT_ATOM` is not treated as single-current price.

### Params Domain

- Frozen roles: `PARAMS_ROOT`, `PARAM_ITEM`, `PARAM_NAME`, `PARAM_VALUE`.
- Params root must be unique.
- Param item/name/value pair within the same item only.
- Name/value counts must match.
- Cross-item pairing, review pollution, and price-area pollution fail closed.
- Parameter content itself is not a selector condition.

### Reviews Domain

- Frozen roles: `REVIEWS_ROOT`, `REVIEWS_SUMMARY`, `REVIEW_ITEM`, `REVIEW_CONTENT`, `REVIEWS_EMPTY_STATE`.
- Non-empty reviews and empty-state reviews are both first-class states.
- Empty state and non-empty list are mutually exclusive.
- Empty state allows review item/content absence.
- Review identity, avatar, and review body are not exported in diagnostics.
- Unknown reviews structure fails closed.

## Price and State Boundaries

- Ordinary single current price continues to pass only when there is one safe current-price atom and no unresolved second price role.
- Regular promotion price and original price continue through the generic price atom and label/value pairing model.
- Compound activity original-price text continues through the bounded R4.1 split-and-pair path.
- Original price absence is valid only as a conditional absence; the code does not invent an original price.
- Multi-price, range, multi-SKU, deposit/balance, member/coupon/live conflicts, unresolved original label, and unknown future price variants fail closed.
- Freeze does not mean every future page parses successfully. Freeze means the contract is stable and failures stay explicit.

## Diagnostics and UI

New calibration reports now separate:

- `candidate_plan_real_validation = PASS`.
- `frozen_contract_real_retest = NOT_RUN`.
- `selectorContract.status = FROZEN`.
- `page.selector_frozen = true`.
- `calibration.product_selector_frozen = true`.
- `calibration.params_selector_frozen = true`.
- `calibration.reviews_selector_frozen = true`.
- `calibration.real_selector_frozen = true`.

The Side Panel product-data diagnostics show:

- `冻结合同：淘宝 v1`.
- `冻结状态：已冻结`.
- `候选真实审查：已通过`.
- `冻结后真实复验：待完成`.
- `可信商品数据：未开放`.

The UI still hides real prices, complete titles, activity text, parameter text, review text, full class names, DOM, XPath, fingerprints, cookies, tokens, and storage values. No new scan button or export button was added.

## Trusted Data Gate

- Anonymous calibration evidence export remains available.
- Trusted product-data JSON export remains disabled.
- Disabled reason is now the frozen-contract retest gate: `FROZEN_SELECTOR_REAL_RETEST_PENDING`.
- The extension does not generate formal product JSON, upload data, connect a backend, or cache real product content across tabs.

## Isolation

- Taobao freeze is isolated from Tmall and JD. Tmall and JD are not marked frozen by this contract.
- Unknown contract versions are rejected as stale/untrusted diagnostics.
- Reports without a known frozen contract cannot claim `real_selector_frozen = true`.
- Existing scan generation, page identity, product id, tab, and stale-result checks remain in force.
- Product switching, page refresh, and late scan results continue to require current page identity before updating the Side Panel.

## Validation

- Focused M4-A.5/M4-A.6 product-data test: `53/53 PASS`.
- Full Node automation: `240/240 PASS`.
- JavaScript syntax checks for all `extension/*.js` and `tests/*.js`: PASS.
- Manifest JSON parsing: PASS.
- Manifest permission contract: PASS; permissions remain `activeTab`, `scripting`, `downloads`, `sidePanel`; no `host_permissions`; optional hosts remain Taobao/Tmall/JD existing scopes only.
- Frozen contract immutability and scope tests: PASS.
- Product, params, reviews, price-role, empty/non-empty reviews, trusted export gate, stale report, Tmall/JD isolation, image module, and JD regression tests: PASS.
- `git diff --check`: PASS.
- Raw JSON tracking check: PASS; no original calibration JSON was added to Git.

## Status

- `M4_A6_TAOBAO_SELECTOR_CONTRACT = PASS`.
- `M4_A6_PRODUCT_SELECTOR_FREEZE = PASS`.
- `M4_A6_PARAMS_SELECTOR_FREEZE = PASS`.
- `M4_A6_REVIEWS_SELECTOR_FREEZE = PASS`.
- `M4_A6_REAL_SELECTOR_FREEZE = PASS`.
- `M4_A6_PLATFORM_ISOLATION = PASS`.
- `M4_A6_FAIL_CLOSED = PASS`.
- `M4_A6_DIAGNOSTIC_UI = PASS`.
- `CANDIDATE_PLAN_REAL_VALIDATION = PASS`.
- `FROZEN_CONTRACT_REAL_RETEST = NOT_RUN`.
- `REAL_SELECTOR_FROZEN = true`.
- `PRODUCT_SELECTOR_FROZEN = true`.
- `PARAMS_SELECTOR_FROZEN = true`.
- `REVIEWS_SELECTOR_FROZEN = true`.
- `TRUSTED_PRODUCT_DATA_EXPORT = FAIL_CLOSED_PENDING_FROZEN_CONTRACT_RETEST`.
- `M4_B = NOT_AUTHORIZED`.
- `NEXT = WAITING_FOR_THREE_SAMPLE_FROZEN_CONTRACT_RETEST`.

## Next

Reload the extension and retest the three existing Taobao samples in the same order used by M4-A.5R5. For each sample: open one product page, wait for automatic scan, open `商品数据`, screenshot the complete `淘宝候选定位诊断`, export anonymous calibration evidence, then move to the next sample only if the current sample matches the visible page state. Do not click `导出商品数据`, do not add new products, and do not enter M4-B before all three frozen-contract reports are reviewed.
