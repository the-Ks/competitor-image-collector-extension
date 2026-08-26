# M6-Release-R4 RC.3 Windows 验收说明

## 交付状态

`0.1.0-rc.3` 是供内部验收的 Windows 候选包，不是客户正式版
`v0.1.0`。RC.3 保留 RC.2 已通过的图片、权限、登录状态和租约恢复合同，
本轮只把内部可执行文件、安装器和验收路径规范化为 ASCII，避免 Windows
PowerShell、NSIS 和发布工具的编码差异。本机安装生命周期核心步骤已完成；
独立干净 Windows 全流程、发布渠道和代码签名完成前，仍不得提升为客户正式版。

## 产物

- 安装包：`Guanlan-Setup-0.1.0-rc.3.exe`
- 构建清单：同目录 `release-manifest.json`，记录安装包大小、SHA-256、
  Authenticode 状态、sidecar/插件校验值和未通过门槛。
- 干净机脚本：`acceptance/r4-clean-windows-acceptance.ps1`

安装包内置 React/Vite 前端、PyInstaller FastAPI sidecar、运行依赖和
名为 `观澜` 的 Chrome 扩展文件。扩展管理页、工具栏提示和 Side Panel
统一显示“观澜”，四档扩展图标使用桌面 App 的观澜 Logo。NSIS 使用当前
用户安装模式并创建桌面、开始
菜单入口。WebView2 bootstrapper 已内置；目标电脑没有 WebView2 Runtime
时需要联网完成 Runtime 安装。

## RC.3 路径规范化与继承验收

- 主程序文件名为 `guanlan.exe`，sidecar 继续使用 `guanlan-backend.exe`。
- 安装器和 GitHub 资产使用 ASCII 名称；用户可见产品名、窗口标题和 Logo 仍为“商海观澜”。
- `%LOCALAPPDATA%\Shanghaiguanlan\data` 与插件释放目录保持不变，确保 RC.2 数据可升级和恢复。
- RC.2 已通过的真实 Chrome 图片、权限、登录失效和租约恢复结果继续作为本 RC 的前置证据；本轮需重点复验安装资源、升级、快捷方式和卸载恢复。

- 直接点击“执行监控任务”会在领取任务前一次性检查淘宝页面和阿里图片 CDN
  权限；用户拒绝图片权限时不领取任务，恢复权限后可重新执行。
- 真实商品在 App 中显示 `9` 张图片，其中 `4` 张主图、`5` 张详情图；数据总览
  封面和商品图库均由用户确认显示正常。
- 对同一商品再次执行得到 `9` 张已存在图片、`0` 张失败图片，快照和图片数量
  不增加，未产生重复数据。
- 成功后的“可用”和退出淘宝后的“登录失效”均能跨扩展重新加载与新心跳保持；
  重新登录后复用同一失败任务成功完成，没有新建重复任务。
- RC.1 已通过的 Chrome 关闭后租约回收、重新领取和无重复活动任务证据保留；
  RC.2 修改未触及该服务端租约合同。

## RC.3 本机安装生命周期结果

- `PACKAGED_RUNTIME_INDEPENDENCE = PASS_PACKAGED_PROCESS_CHAIN`：运行时监听
  `127.0.0.1:18012` 的是安装目录内置 `guanlan-backend.exe`，它与
  `guanlan.exe` 位于同一打包进程链；该进程树未调用主机的 Python、Node、
  Cargo 或 Rust。
- `LOCAL_WINDOWS_LIFECYCLE_CORE = PASS`：RC.2 到 RC.3 覆盖安装、升级前自动
  备份、默认保留数据卸载、RC.3 重装和商品/图片恢复均通过。验收时业务摘要为
  商品 `5` 个、历史 `6` 条、图片 `85` 张、任务 `14` 个。
- `FORMAL_TRAY_EXIT_RECHECK = PASS`：对正式安装目录独立复验时，单实例检查
  通过；点击退出后桌面进程、sidecar 和 `18012` 监听在 `1.43` 秒内停止。
- `RC3_LONG_ACCEPTANCE_SCRIPT = FAILED_FINAL_EXIT_CHECK`：原始长流程 JSON 在最后
  一次 `Wait-PortStopped` 检查失败，因此不得把该 JSON 标记为 `COMPLETE`。
  后续独立退出复验通过，只能证明单次正式安装实例能够正常退出，不能改写原始
  长流程结果。
- `CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN`：上述生命周期在当前 Windows
  用户环境完成。当前主机存在开发工具不影响已经通过的打包进程链判定，但本轮
  仍没有形成一份从全新 Windows 状态开始并完整结束的独立体验证据。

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
system\desktop\test-packaged-task-image-loop.ps1
system\desktop\test-packaged-release-upgrade.ps1
system\desktop\test-packaged-formal-acl.ps1
system\desktop\test-m6-b3-release-gate.ps1
```

这些脚本只使用 `system\.cache` 下的随机隔离目录。它们验证图片任务合同、
任务状态同步、安装资源、同版本覆盖、静默卸载、打包 sidecar 的正式工作区
创建、RC.2 到 RC.3 的跨版本备份与原子升级，以及 M6-B.3 的确定性任务失败
和租约回归。它们不创建正式数据目录，也不替代真实 Chrome 或 Windows 安装体验验收。

`test-packaged-formal-acl.ps1` 额外在隔离 formal 目录执行 RC.2 到 RC.3 的恢复事务，
用当前非管理员账户验证恢复后的数据库和图片目录可读写，重启 sidecar，并确认重复版本
准备不会生成重复备份。它不触碰 `%LOCALAPPDATA%\Shanghaiguanlan\data`，也不把管理员
`icacls` 修复作为客户运行前置条件。

## Windows 安装与运行验收

验收脚本不再把“主机是否安装 Python、Node.js、Rust”当作安装包独立性的判定。
开发机可以安装这些工具；脚本会如实记录 `development_tools_absent` 和检测到的
路径，但它们不参与通过/失败判定。脚本在 App 启动后检查以下实际运行证据：

1. `127.0.0.1:18012` 的监听者是安装目录内置的 `guanlan-backend.exe`；
2. 桌面 EXE、sidecar 和监听者处于同一打包进程父子链；
3. 桌面 EXE 的完整进程树没有 `python.exe`、`node.exe`、`cargo.exe` 或 `rustc.exe`。

满足上述条件时，证据中的 `dependency_isolation = PASS`，其依据为
`packaged_sidecar_and_port_owner`。这证明本次运行没有借用主机开发工具；它与
“测试电脑是否为干净 Windows”是两个不同事实。

将整个 RC 产物目录复制到目标电脑，以普通用户 PowerShell 执行：

```powershell
Set-Location <RC 产物目录>\acceptance
.\r4-clean-windows-acceptance.ps1 `
  -InstallerPath ..\Guanlan-Setup-0.1.0-rc.3.exe
```

验收脚本必须以 UTF-8 BOM 保存，以兼容 Windows 自带的 Windows PowerShell
5.1；构建检查会阻止缺少 BOM 的脚本进入 RC 产物。命令末尾不要追加空白位置
参数。`-AllowDeveloperTools` 仍可接受以兼容旧命令，但已经不是必需参数，也不会
改变判定结果。

脚本中的卸载是“默认保留数据”的中间验收，不是借用电脑的最终清理。该步骤
必须保持删除数据复选框未勾选，并输入 `KEEP` 后才启动卸载器；脚本完成重装、
写出 JSON 证据后，再单独运行卸载器并勾选永久删除，清理测试电脑。

需要验证旧版到新版覆盖时，将 RC.2 安装包作为
`-InstallerPath`，RC.3 安装包作为 `-UpgradeInstallerPath`。脚本会引导
人工完成首次启动、Chrome 插件加载/心跳、淘宝登录、多个商品、监控任务、
历史/近期调整、备份创建/导出/恢复、托盘退出、覆盖升级、默认保留数据的
卸载和重装恢复，并输出独立 JSON 证据。

脚本不会读取 Cookie、Token、Chrome Profile 或淘宝登录信息，也不会自动
访问电商网站。业务和 M6-B.3 步骤必须由验收人真实操作并逐项确认。

## 正式发布门槛

- `RC2_REAL_CHROME_IMAGE_LOOP = PASS`：真实商品已经完成任务并在 App 中显示
  主图和详情图。
- `M6_B3_REAL_CHROME_TARGETED = PASS`：RC.1 租约恢复证据与 RC.2 图片、权限、
  登录失效和同任务恢复证据组合通过。
- `PACKAGED_RUNTIME_INDEPENDENCE = PASS_PACKAGED_PROCESS_CHAIN`：由安装目录
  sidecar、18012 监听者和进程链检查通过；主机存在 Python/Node/Rust 不阻断。
- `LOCAL_WINDOWS_LIFECYCLE_CORE = PASS`：本机覆盖升级、升级备份、卸载保留和
  重装恢复已经完成。
- `RC3_LONG_ACCEPTANCE_SCRIPT = FAILED_FINAL_EXIT_CHECK`：保留原始失败结果；
  `FORMAL_TRAY_EXIT_RECHECK = PASS` 作为后续定向复验证据，不将前者改写为成功。
- `CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN`：仍是独立的安装、WebView2、普通用户权限、
  覆盖升级、卸载保留和重装恢复体验证据；它不再承担证明 sidecar 自带运行环境
  的职责。
- `CHROME_WEB_STORE`：非公开发布尚未完成时，只能作为内测包分发。
- `WINDOWS_CODE_SIGNING`：无有效代码签名时必须如实标记 `NotSigned`，并预期
  Windows SmartScreen 可能警告。

所有门槛通过后再构建真正的 `v0.1.0` 客户包和客户操作手册；不得把本 RC
改名后直接对外发布。
