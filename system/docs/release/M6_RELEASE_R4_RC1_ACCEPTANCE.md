# M6-Release-R4 RC.1 Windows 验收说明

## 交付状态

`0.1.0-rc.1` 是供内部验收的 Windows 候选包，不是客户正式版
`v0.1.0`。安装包、升级保护和自动化回归通过后，仍必须完成干净
Windows 全流程与真实 Chrome M6-B.3 验收，才能提升发布状态。

## 产物

- 安装包：`商海观澜-Setup-0.1.0-rc.1.exe`
- 构建清单：同目录 `release-manifest.json`，记录安装包大小、SHA-256、
  Authenticode 状态、sidecar/插件校验值和未通过门槛。
- 干净机脚本：`acceptance/r4-clean-windows-acceptance.ps1`

安装包内置 React/Vite 前端、PyInstaller FastAPI sidecar、运行依赖和
`商海观澜采集伴侣` 文件。NSIS 使用当前用户安装模式并创建桌面、开始
菜单入口。WebView2 bootstrapper 已内置；目标电脑没有 WebView2 Runtime
时需要联网完成 Runtime 安装。

## 数据保护合同

- 程序文件与 `%LOCALAPPDATA%\Shanghaiguanlan\data` 分离。
- 覆盖安装不复制、覆盖或删除正式数据目录。
- 新 App 版本启动既有正式数据库前，先创建自动备份，再通过暂存数据库、
  原子交换和失败回滚完成 schema 准备；同版本重复启动不会重复备份。
- 升级准备失败时不推进版本标记，不留下半升级数据库或半套图片。
- 卸载默认保留正式数据；只有用户明确勾选“同时永久删除商品、图片和备份”
  才删除 `%LOCALAPPDATA%\Shanghaiguanlan`。
- R4 只支持手动覆盖升级，不包含在线自动更新。

## 自动化门槛

在源码工作站执行：

```powershell
scripts\test-all.ps1
system\desktop\test-release-installer.ps1
system\desktop\test-packaged-release-upgrade.ps1
system\desktop\test-m6-b3-release-gate.ps1
```

这些脚本只使用 `system\.cache` 下的随机隔离目录。它们验证安装资源、
同版本覆盖、静默卸载、打包 sidecar 的正式工作区创建、跨版本备份与原子
升级，以及 M6-B.3 的确定性任务失败/租约回归。它们不创建正式数据目录，
也不替代真实 Chrome 或干净电脑验收。

## 干净 Windows 验收

验收电脑不得安装 Python、Node.js、Rust，也不应包含项目源码。将整个
RC 产物目录复制到目标电脑，以普通用户 PowerShell 执行：

```powershell
Set-Location <RC 产物目录>\acceptance
.\r4-clean-windows-acceptance.ps1 `
  -InstallerPath ..\商海观澜-Setup-0.1.0-rc.1.exe
```

需要验证旧版到新版覆盖时，额外提供 `-UpgradeInstallerPath`。脚本会引导
人工完成首次启动、Chrome 插件加载/心跳、淘宝登录、多个商品、监控任务、
历史/近期调整、备份创建/导出/恢复、托盘退出、覆盖升级、默认保留数据的
卸载和重装恢复，并输出独立 JSON 证据。

脚本不会读取 Cookie、Token、Chrome Profile 或淘宝登录信息，也不会自动
访问电商网站。业务和 M6-B.3 步骤必须由验收人真实操作并逐项确认。

## 正式发布门槛

- `CLEAN_WINDOWS_FULL_WORKFLOW`：必须有独立干净 Windows JSON 证据。
- `M6_B3_REAL_CHROME`：页面中途关闭、页面未就绪、登录/权限失败、失败
  重试、租约释放与重新执行、无重复活动任务必须逐项通过。
- `CHROME_WEB_STORE`：非公开发布尚未完成时，只能作为内测包分发。
- `WINDOWS_CODE_SIGNING`：无有效代码签名时必须如实标记 `NotSigned`，并预期
  Windows SmartScreen 可能警告。

所有门槛通过后再构建真正的 `v0.1.0` 客户包和客户操作手册；不得把本 RC
改名后直接对外发布。
