---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M1 UI DASHBOARD SHELL REPORT - 项目 012 后台系统

## Date

2026-08-13

## Objective

在 `D:\work\012-system` 中开发一套真实可运行、可导航、可测试的第一版后台前端界面。本轮只使用明确标记的模拟数据，用于确认产品结构、视觉方向和页面交互。

## Start Gate

- Repository: `D:/work/012-system`
- Branch: `codex/m0-system-foundation`
- HEAD: `6a5c7e5f172b5e6decec1ccb95e542b2d21bc260`
- Worktree: clean
- Remote: none
- Node.js: `v24.15.0`
- npm: `11.12.1`

## Branch

- Created branch: `codex/m1-ui-dashboard-shell`

## Boundary Confirmation

- 本轮只实现 UI 演示壳。
- 所有页面使用模拟数据。
- UI 展示类型不是正式快照契约。
- 前端没有调用后端业务 API。
- 前端没有连接插件端。
- 本轮没有访问或修改插件仓库。
- 本轮没有访问或修改项目 014。
- `admin_ui=false` 继续保持。
- 真实数据尚未获得，禁止冻结字段模型。
- 当前不能创建真实监控任务。

## Frontend Baseline

- React
- TypeScript
- Vite
- React Router
- Vitest
- React Testing Library
- ESLint
- Plain CSS
- `lucide-react`
- Default local address: `http://127.0.0.1:18013`

## Implemented Routes

- `/`
- `/products`
- `/products/:productId`
- `/changes`
- `/tasks`
- `/notifications`
- `/settings`
- 404 fallback

## Verification

- `npm run lint`: PASS.
- `npm run test:run`: PASS, 11 tests passed.
- `npm run build`: PASS.
- `npm audit --omit=dev`: PASS, 0 vulnerabilities.
- `.\.venv\Scripts\python.exe -m pytest -q`: PASS, 10 tests passed, 1 dependency deprecation warning.
- `.\.venv\Scripts\python.exe -m compileall src tests`: PASS.
- Production code boundary scan under `frontend/src`: PASS, no forbidden request or browser persistence APIs.

## Next

下一阶段取决于插件端是否产出稳定的真实结构化样本。如果仍没有真实数据，可以继续完善 UI 空状态和可用性，但不得猜测业务字段。
