# 012 system 模块

`system/` 是项目 012 统一仓库中的本机系统模块，提供 FastAPI 后端、SQLite 本机存储、商品图片文件库和 React/Vite 前端。

## 运行边界

- Backend: `http://127.0.0.1:18012`
- Frontend: `http://127.0.0.1:18013`
- Data: `system\data`
- Project brain: 根目录 `.project-brain`

本模块不直接登录或采集电商平台，不保存 Cookie、Token、Storage、浏览器 Profile 或账号池。

## 后端准备

```powershell
Set-Location D:\work\012\system
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
Copy-Item .env.example .env
```

## 后端命令

```powershell
Set-Location D:\work\012\system
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18012
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m compileall src tests
.\.venv\Scripts\python.exe -m alembic upgrade head
```

## 前端命令

```powershell
Set-Location D:\work\012\system\frontend
npm install
npm run dev
npm run lint
npm run test:run
npm run build
```

## 统一入口

优先从仓库根目录使用：

```powershell
Set-Location D:\work\012
.\scripts\start-local.ps1
.\scripts\test-all.ps1
.\scripts\backup-local-data.ps1
```

## 数据

`system\data` 由 Git 忽略，包含 SQLite、商品图片和备份。不要提交其中任何业务数据或二进制文件。

## R3 正式数据目录与迁移

正式用户数据目录固定为：

~~~text
%LOCALAPPDATA%\Shanghaiguanlan\data
~~~

目录内包含 012-system.db、product-images、backups、logs 和 cache。R2 内部 EXE 仍使用隔离的 r2-internal-test，不会自动迁移或读取正式目录。

迁移必须由用户显式执行，并且要求 127.0.0.1:18012 未监听。命令会先创建迁移前 SQLite/图片备份，再复制到一个全新的正式目录；目标已存在、数据库损坏、目录嵌套或校验不一致时 fail-closed，不覆盖目标或源数据：

~~~powershell
Set-Location D:\work\012
.\scripts\migrate-local-data.ps1 -Source D:\work\012\system\data -Destination "$env:LOCALAPPDATA\Shanghaiguanlan\data" -Backup "$env:LOCALAPPDATA\Shanghaiguanlan-migration-backups\before-formal-data"
~~~

本轮只提供迁移合同和工具，不自动执行真实数据迁移；首次启动引导将在后续 R3 阶段调用它。
