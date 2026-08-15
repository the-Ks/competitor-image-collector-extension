---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M4-C.1R Application UI Comfort Cleanup

## Summary

- 本轮只修改 `D:\work\012-system` 前端界面与本地验证文档，未访问或修改 `D:\work\012`、`D:\work\014`。
- 登录页删除旧左侧透明展示板和巨大“电商情报看板”标题区，改为居中实色登录卡片。
- 登录页、侧栏、按钮、状态标签、图表和重点数字统一到蓝紫应用色系统。
- Silk 背景保留但显著降速：login `speed=0.35`，app `speed=0.18`，`rotation=0`，reduced-motion 暂停。
- Dashboard/店铺详情/商品详情生产使用的 ScrollStack 已删除，业务模块改为普通纵向 `FlowSection` 卡片。

## Validation Flags

```text
M4_C1R_CENTERED_LOGIN = PASS
M4_C1R_GLASS_HERO_REMOVED = PASS
M4_C1R_APPLICATION_COLOR_SYSTEM = PASS
M4_C1R_SILK_COMFORT_SPEED = PASS
M4_C1R_REDUCED_MOTION = PASS
M4_C1R_HORIZONTAL_OVERFLOW_REMOVED = PASS
M4_C1R_SCROLLSTACK_REMOVED = PASS
M4_C1R_PRODUCT_API_UI_REGRESSION = PASS
M4_C1R_REAL_UI_RETEST = PASS
```

## Automated Validation

- `npm run lint` = PASS
- `npm run test:run` = PASS, 57 tests passed
- `npm run build` = PASS
- `npm audit --omit=dev` = PASS, 0 vulnerabilities
- `.venv\Scripts\python.exe -m pytest -q` = PASS, 23 passed, 1 existing StarletteDeprecationWarning
- `.venv\Scripts\python.exe -m compileall src tests` = PASS

## Live UI Evidence

- Validation base: `http://127.0.0.1:18014`
- Backend health: existing `127.0.0.1:18012` responded as `012-system` local service.
- `18013` was already occupied by an existing node process and was not stopped or modified.
- `/login` at 1440, 1024 and 390 widths: centered login card, no old hero, solid panel, no horizontal overflow.
- `/` at 1440, 1024 and 390 widths: dashboard cards ordered in normal flow, no ScrollStack, no sticky/scale section effects, no horizontal overflow.
- `/products`, `/products/1`, `/stores`, `/changes`: no horizontal overflow and no browser console errors.
- Anonymous local receiver fixture displayed in `/products` and `/products/1` as product id `1`.

## Evidence Files

- `docs/previews/m4-c1r-login-centered-app-color.png`
- `docs/previews/m4-c1r-dashboard-flow-cards.png`
- `docs/previews/m4-c1r-product-api-ui.png`
- `docs/previews/m4-c1r-ui-comfort-verification.json`

## Boundaries

- FastAPI interfaces, Pydantic schemas, database models, migrations, Vite `/api` proxy and port `127.0.0.1:18012` were not changed.
- No real Taobao access, Cookie, Token, browser profile, storage or account-pool handling was added.
- M4-C.2 plugin local send was not implemented in this round; next stage remains user-decision gated.

## Next

`NEXT = WAITING_FOR_USER_NEXT_STAGE_DECISION`
