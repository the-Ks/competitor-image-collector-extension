---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M4-C.3AR - 商品列表交互、主图配色与测试数据清理

## Summary

- Branch: `codex/m4-c3ar-product-list-interaction-palette-cleanup`
- Scope: only `D:\work\012-system`; plugin repo not accessed or modified.
- Result: product list cards, local image-based light themes, explicit fixture cleanup, automated tests and real UI verification completed.

## Implementation

- Replaced `/products` production table with responsive product cards.
- Whole card enters internal numeric product detail through an overlay link and supports mouse, Enter and Space.
- Removed operation column, standalone detail button, `打开商品` text entry and full canonical URL display.
- Kept `淘宝原页 ↗` as a separate external link; external click does not trigger internal detail navigation.
- Added front-end local-image color extraction and cached light theme generation in `productAccent.ts`.
- Applied the same product theme to product cards and product detail hero summary.
- Extended `scripts/cleanup_demo_business_data.py` to report/delete explicit demo image directories and tightened markers to avoid broad `mock` matching.

## Cleanup Result

- SQLite backup: `data/backups/demo-business-data-cleanup-20260815-170655/012-system.db`
- Deleted explicit test product IDs: `1000123`
- Deleted products: 1
- Deleted snapshots: 2
- Deleted image records: 0
- Deleted image directories: 0
- Deleted image files: 0
- Preserved real products: 4 (`1055488863462`, `810424495799`, `1071228420344`, `985295301531`)

## Verification

- `npm run lint`: PASS
- `npm run test:run`: PASS, 28 tests
- `npm run build`: PASS
- `npm audit --omit=dev`: PASS, 0 vulnerabilities
- `.venv\Scripts\python.exe -m pytest -q`: PASS, 31 tests
- `.venv\Scripts\python.exe -m compileall src tests`: PASS
- `git diff --check`: PASS after whitespace cleanup

## Real UI Evidence

- Verification record: `docs/previews/m4-c3ar-verification.json`
- Screenshots:
  - `docs/previews/m4-c3ar-products-1440.png`
  - `docs/previews/m4-c3ar-products-1024.png`
  - `docs/previews/m4-c3ar-products-390.png`
  - `docs/previews/m4-c3ar-product-detail-1440.png`
  - `docs/previews/m4-c3ar-product-detail-1024.png`
  - `docs/previews/m4-c3ar-product-detail-390.png`
- Real UI result: `/products` and `/products/4` passed at 1440, 1024 and 390 widths.
- Page horizontal overflow: PASS
- Browser console errors: 0
- External image requests: 0
- Temporary frontend port `18014` stopped after verification; existing `18013` was not stopped or modified.

## Required Flags

```text
M4_C3AR_CLICKABLE_PRODUCT_CARD = PASS
M4_C3AR_EXTERNAL_TAOBAO_LINK = PASS
M4_C3AR_RESPONSIVE_PRODUCT_LIST = PASS
M4_C3AR_MAIN_IMAGE_LIGHT_PALETTE = PASS
M4_C3AR_PALETTE_FALLBACK = PASS
M4_C3AR_FIXTURE_DATA_CLEANUP = PASS
M4_C3AR_REAL_PRODUCT_PRESERVATION = PASS
M4_C3AR_REAL_UI_RETEST = PASS

TAOBAO_LOCAL_PRODUCT_IMAGE_LOOP = CLOSED
REPOSITORY_MERGE = NOT_STARTED
NEXT = WAITING_FOR_REPOSITORY_MERGE_AUTHORIZATION
```