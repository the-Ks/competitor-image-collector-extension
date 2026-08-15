---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M4-C.1 Taobao Local Receiver Storage

## Scope

- 本轮只建设 `D:\work\012-system` 本机系统端。
- 只读核对 `D:\work\012` 插件合同，没有修改、提交、切换或复制真实数据。
- 未访问或修改项目 014。

## Plugin Contract

- `M4_B_TAOBAO_PLUGIN = CLOSED`
- Contract: `taobao-visible-product.v1`
- Platform: `TAOBAO`
- Source: `VISIBLE_PAGE`
- Selector contract: `taobao-selector-contract.v1`
- Required payload shape: `reportType`、`schema_version`、`captured_at`、`platform`、`product_id`、`product_url`、`selector_contract_version`、`source`、`product`、`parameters`、`reviews`

## Implementation

- `M4_C_TAOBAO_BACKEND_INTEGRATION = AUTHORIZED`
- `M4_C1_LOOPBACK_RECEIVER = PASS`
- `M4_C1_TAOBAO_SCHEMA_VALIDATION = PASS`
- `M4_C1_PRODUCT_STORAGE = PASS`
- `M4_C1_IMMUTABLE_SNAPSHOT_STORAGE = PASS`
- `M4_C1_IDEMPOTENT_INGESTION = PASS`
- `M4_C1_PRODUCT_LIST_API = PASS`
- `M4_C1_PRODUCT_DETAIL_API = PASS`
- `M4_C1_SNAPSHOT_HISTORY_API = PASS`
- `M4_C1_FRONTEND_DISPLAY = PASS`
- `M4_C1_LOOPBACK_ONLY = PASS`

## Local Address

- Backend / connector: `http://127.0.0.1:18012`
- Frontend dev server: `http://127.0.0.1:18013`
- Vite dev proxy forwards `/api` to `http://127.0.0.1:18012`.

## Endpoints

- `GET /api/v1/local-connector/health`
- `POST /api/v1/local-connector/taobao/products`
- `GET /api/v1/products`
- `GET /api/v1/products/{product_id}`
- `GET /api/v1/products/{product_id}/snapshots`

## Database

- Migration: `20260814_0002`
- Tables: `products`, `product_snapshots`
- `product_snapshots` is immutable through an ORM update guard.
- Unique product key: `(platform, external_product_id)`.
- Snapshot idempotency key: `(product_id, payload_sha256)`.

## Security Rules

- Rejects unknown top-level and nested fields.
- Rejects unknown schema, non-Taobao platform, unknown selector contract and unsupported source.
- Rejects timezone-less `captured_at`.
- Rejects non-canonical `https://item.taobao.com/item.htm?id=<product_id>` URLs and product ID mismatches.
- Rejects oversized request bodies beyond `LOCAL_CONNECTOR_MAX_BODY_BYTES`.
- Recursively rejects Cookie, Authorization, Token, Password, LocalStorage, SessionStorage, Profile, DOM, HTML, XPath, full dynamic class names, Headers and related evidence/candidate/fingerprint keys or strings.
- Does not save request headers, browser identity, Cookie, Token, browser Profile or account material.

## Verification

- Backend pytest: `23 passed`.
- Backend compileall: passed.
- Frontend lint: passed.
- Frontend tests: `56 passed`.
- Frontend build: passed with existing Vite large chunk warning.
- `npm audit --omit=dev`: passed with 0 vulnerabilities.
- Alembic upgrade to head: passed.
- Local temporary closed loop: health, POST anonymous payload, list/detail/history queries and frontend display verified on loopback with temporary DB.

## Not Implemented

- `PLUGIN_MANUAL_SYNC = NOT_IMPLEMENTED`
- `IMAGE_TRANSFER = NOT_IMPLEMENTED`
- `AUTO_SYNC = NOT_IMPLEMENTED`
- `DESKTOP_APP = NOT_IMPLEMENTED`
- `NATIVE_MESSAGING = NOT_IMPLEMENTED`
- `TMALL_BACKEND_INTEGRATION = NOT_AUTHORIZED`
- `JD_BACKEND_INTEGRATION = NOT_AUTHORIZED`

## Next

`NEXT = WAITING_FOR_M4_C1_LOCAL_RECEIVER_REAL_CHECK`
