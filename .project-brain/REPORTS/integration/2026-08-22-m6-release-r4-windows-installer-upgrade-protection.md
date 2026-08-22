---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R4"
status: "implemented-internal-rc-awaiting-manual-release-gates"
date: "2026-08-22"
---

# M6-Release-R4 Windows 安装包与升级保护

## 结论

KNOWN：R4 已生成 `0.1.0-rc.1` 当前用户级 Windows NSIS 安装包，内置
React/Vite 前端、PyInstaller FastAPI sidecar、运行依赖和 Chrome 扩展文件；
安装后创建桌面与开始菜单入口，并通过内置 WebView2 bootstrapper 处理目标机
缺少 Runtime 的情况。

KNOWN：程序文件与 `%LOCALAPPDATA%/Shanghaiguanlan/data` 分离。覆盖安装不
复制、覆盖或删除正式数据；已有正式数据库跨 App 版本启动前会先创建自动备份，
再复用 R3-3 的暂存数据库升级、原子交换和失败回滚事务。同版本重复启动幂等，
升级失败不推进 App release marker。

KNOWN：卸载默认保留数据。只有用户明确勾选“同时永久删除商品、图片和备份
（默认保留）”时，卸载钩子才删除 `%LOCALAPPDATA%/Shanghaiguanlan`；更新模式
不会执行该删除。R4 不包含在线自动更新，只支持手动覆盖升级。

KNOWN：当前产物只能标记为内部 RC。干净 Windows 全流程和真实 Chrome M6-B.3
尚无通过证据；Chrome Web Store 尚未发布，安装包没有 Authenticode 签名。

## 安装与运行

- Tauri package version：`0.1.0-rc.1`。
- 正式 bundle identifier：`com.shanghaiguanlan.workbench`。
- 安装模式：NSIS `currentUser`，尽量不要求管理员权限。
- 安装资源：`商海观澜.exe`、`sidecars/guanlan-backend.exe`、`extension/**`。
- WebView2：`embedBootstrapper`；已有 Runtime 时直接使用，缺少时由 bootstrapper
  联网安装。
- 快捷方式：桌面 `商海观澜.lnk` 与开始菜单 `商海观澜/商海观澜.lnk`。
- 自动更新：未启用。

## 升级事务

1. 正式模式且已有 SQLite 时，Tauri 在启动 sidecar 前调用公开维护命令
   `release-prepare --version <version>`。
2. 恢复可能中断的旧事务，再创建 `automatic` `.guanlan-backup`。
3. 从该归档恢复到随机暂存目录，在暂存数据库执行当前 Alembic upgrade，并创建
   当前数据的 `pre_restore` 安全备份。
4. 复用同卷 rename、恢复日志、安装后校验和 SHA-256 回滚交换 SQLite 与图片树。
5. 成功后原子写入 `app-release.json`；同版本再次准备返回 `current`，不重复备份。

安装器覆盖旧版本时还会尝试使用已安装 sidecar 创建升级前自动备份；即使安装器
采用先移除旧程序文件的路径，新版本首次启动仍必须执行上述数据级升级事务。

## 验证

```text
PLUGIN_NODE = 336/336 PASS
BACKEND_PYTEST = 116 passed
FRONTEND_VITEST = 66/66 PASS
TAURI_RUST_INTERNAL = 12/12 PASS
TAURI_RUST_FORMAL = 12/12 PASS
TAURI_RUST_CLIPPY = PASS (-D warnings)
FRONTEND_LINT_BUILD = PASS
NPM_PRODUCTION_AUDIT = 0 vulnerabilities
PROJECT_BRAIN_GRAPH = PASS
R4_INSTALLER_PACKAGE_SMOKE = PASS
R4_SAME_VERSION_OVERLAY = PASS
R4_SILENT_UNINSTALL = PASS
PACKAGED_FORMAL_WORKSPACE_START = PASS
PACKAGED_RELEASE_UPGRADE_BACKUP = PASS
PACKAGED_RELEASE_UPGRADE_ATOMIC = PASS
PACKAGED_RELEASE_PREPARE_IDEMPOTENT = PASS
M6_B3_AUTOMATED_FAILURE_RECOVERY_GATE = PASS
M6_B3_FOCUSED_PLUGIN = 14/14 PASS
M6_B3_FOCUSED_BACKEND = 27/27 PASS
```

`scripts/test-all.ps1` 和打包验证脚本均使用 `system/.cache` 下的随机隔离目录。
安装器 smoke 把程序安装到随机缓存目录，验证资源、同版本覆盖和静默卸载后清理；
没有启动 App，也没有创建正式数据目录。打包升级 smoke 直接使用候选包 sidecar，
在隔离 formal 布局中实际完成 `rc.1 -> rc.2` 的备份、原子升级和幂等复验。

## 候选产物

```text
INSTALLER = system/desktop/artifacts/m6-release-r4-0.1.0-rc.1/商海观澜-Setup-0.1.0-rc.1.exe
INSTALLER_SIZE = 26520790
INSTALLER_SHA256 = 677F98DA8B26C76C96DC9E96C8E6D598784966EB9E5190B432C9413BF49895B0
AUTHENTICODE_STATUS = NotSigned
SIDECAR_SHA256 = CEE2250662C9198B81A50A0ED81CD8320F7D6E5D47DCEABD567FA4349F4F39D4
EXTENSION_MANIFEST_SHA256 = 0C81C9C354C9373F21F481869176434B1A04AF89147E3AB1F5797408A5969486
CHANNEL = internal-test-rc
CUSTOMER_RELEASE = false
```

同目录 `release-manifest.json` 记录校验值和发布门槛；`acceptance/` 包含干净
Windows 交互式验收脚本与说明。源码内说明位于
`system/docs/release/M6_RELEASE_R4_RC1_ACCEPTANCE.md`。

## 数据保护

- KNOWN：最终验证后 `%LOCALAPPDATA%/Shanghaiguanlan` 仍不存在，没有创建、
  迁移或修改正式数据。
- KNOWN：`D:/work/012/system/data/012-system.db` SHA-256 保持为
  `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN：旧 `D:/work/012-system` 未修改、未清理。

## 未通过门槛

- UNKNOWN：`R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_RUN`。当前开发机没有可用
  Windows Sandbox，也没有另一台已验证的无 Python/Node/Rust/源码电脑证据。
- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST = NOT_RUN`。
- UNKNOWN：`M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = NOT_RUN`。
- KNOWN：`CHROME_WEB_STORE = NOT_PUBLISHED`，因此当前只能按内测版分发。
- KNOWN：`WINDOWS_CODE_SIGNING = NOT_AVAILABLE`；当前用户证书存储没有代码签名
  证书，安装包为 `NotSigned`，内部验收时可能出现 SmartScreen 警告。
- UNKNOWN：正式真实数据迁移仍未执行。

NEXT：完成独立干净 Windows 全流程和真实 Chrome M6-B.3 逐项证据。所有发布
门槛通过后，才生成真正的 `v0.1.0` 客户包和客户操作手册。
