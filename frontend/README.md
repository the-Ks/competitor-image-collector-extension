# 012-system Frontend

This is the M1 UI dashboard shell for project 012 backend system.

## Status

M1_UI_DASHBOARD_SHELL

The app is an independent React/Vite demo shell. It uses local mock data only and does not call backend business APIs, plugin APIs, ecommerce platforms, or external services.

## Commands

```powershell
npm install
npm run dev
npm run lint
npm run test:run
npm run build
npm audit --omit=dev
```

## Local Address

```text
http://127.0.0.1:18013
```

Vite is configured with `host=127.0.0.1`, `port=18013`, and `strictPort=true`.

## Boundaries

- All page data comes from `src/mocks/`.
- UI display models live in `src/types/`.
- UI display models are not formal snapshot contracts.
- The app cannot create real monitoring tasks.
- The app does not persist settings or notification state.
- The app does not include React/Vue admin integration with the FastAPI backend.
