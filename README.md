# 项目 012

项目 012 是本地优先的电商商品采集与分析工具。当前 canonical repository 是 `D:\work\012`，插件与本机系统已经在 M5 合并到同一仓库，但仍保持清晰模块边界。

## 当前结构

```text
D:\work\012
├─ extension\              # Chrome MV3 插件
├─ tests\                  # 插件测试
├─ system\                 # FastAPI + React 本机系统
│  ├─ frontend\
│  ├─ src\
│  ├─ tests\
│  ├─ alembic\
│  └─ data\                # Git 忽略的 SQLite、图片和本机备份
├─ scripts\                # 统一启动、测试、备份脚本
├─ .project-brain\         # 唯一活动第二大脑
├─ docs\
├─ README.md
├─ AGENTS.md
└─ CLAUDE.md
```

旧 `D:\work\012-system` 暂时保留为安全副本；后续是否归档必须另行授权。

## 已完成状态

- 淘宝商品页可由插件读取 `taobao-visible-product.v1` 可见商品数据。
- 用户可手动选择商品图片范围，并保存商品与图片到 `127.0.0.1:18012`。
- 本机系统将商品、快照和图片元数据保存到 SQLite，将图片二进制保存到本机文件系统。
- 系统商品列表、商品详情、图库和历史快照已进入本机闭环。
- M6-Release-R1 首发客户界面只暴露数据总览、监控商品、近期调整和采集任务；演示登录不再是本机工作台启动前置。
- 店铺、通知、设置和账户暂不属于首发客户能力；旧直达路径统一安全返回数据总览，内部组件和合同保留供后续版本复用。
- 云同步、Tauri 桌面 App、MySQL、多租户 SaaS、自动同步、天猫/JD 推送仍未实现。

## 插件加载

1. 打开 Chrome 扩展管理页面。
2. 开启开发者模式。
3. 选择“加载已解压的扩展程序”。
4. 选择 `D:\work\012\extension`。

插件不得读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile、完整 DOM、XPath 或动态 class 诊断。

## 本机系统启动

首次准备依赖：

```powershell
Set-Location D:\work\012\system
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"

Set-Location D:\work\012\system\frontend
npm install
```

统一启动：

```powershell
Set-Location D:\work\012
.\scripts\start-local.ps1
```

也可以直接双击仓库根目录的 `启动012.bat`。它会复用同一启动脚本，启动本机后端和前端，并自动打开前端页面；关闭批处理窗口不会停止已启动的服务。

默认地址：

- Backend: `http://127.0.0.1:18012`
- Frontend: `http://127.0.0.1:18013`
- Local connector: `http://127.0.0.1:18012/api/v1/local-connector`

## 数据目录

本机业务数据位于：

```text
D:\work\012\system\data
```

该目录由 Git 忽略，包含：

- `012-system.db`
- `product-images\`
- `backups\`

不要提交 SQLite、图片二进制、备份、虚拟环境、Node 依赖、日志或临时文件。

## 备份

```powershell
Set-Location D:\work\012
.\scripts\backup-local-data.ps1 -Label manual
```

备份脚本使用 SQLite backup API 生成一致性数据库副本，并复制本机图片目录，输出 `SHA256SUMS.json` 校验清单。历史备份不会被删除。

## 测试

统一测试入口：

```powershell
Set-Location D:\work\012
.\scripts\test-all.ps1
```

主要覆盖：

- 插件 Node 自动化测试与 JS 语法检查
- Manifest 权限边界
- 后端 pytest、compileall、Alembic upgrade
- 前端 lint、Vitest、build
- `git diff --check`

## 安全边界

- 本机 API 固定使用 `127.0.0.1:18012`。
- 本机开发数据库使用 SQLite；本机图片使用文件系统，不写入 SQLite BLOB。
- 插件与系统之间只传递已冻结合同允许的数据和图片 multipart 字段。
- 不实现自动登录、账号池、验证码/风控绕过、后台轮询、云端上传或公网同步。
- 云端路线只写入 `.project-brain/ROADMAP.md`，本轮未实现。

## 路线入口

- [.project-brain/HOME.md](.project-brain/HOME.md)
- [.project-brain/ROADMAP.md](.project-brain/ROADMAP.md)
- [.project-brain/DECISIONS.md](.project-brain/DECISIONS.md)
- [.project-brain/REPORTS/integration/2026-08-15-m5-unified-local-application-repository.md](.project-brain/REPORTS/integration/2026-08-15-m5-unified-local-application-repository.md)
