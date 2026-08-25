---
type: project-brain-report
project: "012"
scope: "integration"
status: "m6-release-r4-rc3-internal-path-normalization-complete"
date: "2026-08-25"
---

# M6-Release-R4 RC3 ASCII 路径规范化

## 结论

RC3 在 RC2 冻结基线之上完成 Windows 内部路径规范化。内部可执行文件、最终安装包和验收脚本使用 ASCII 名称；客户可见的产品名、窗口标题、Logo、桌面快捷方式显示名和正式数据目录保持原有合同。RC3 仍是内部候选包，不是客户正式版。

## 基线与产物

- 分支：`codex/m6-release-r4-rc3-ascii-paths`
- 实现提交：`87967c0d65c0113aa1a3ed9c84367083609e5482`
- RC2 冻结 tag：`v0.1.0-rc.2` 保持不变，未移动、覆盖或重新打标签。
- RC3 版本：`0.1.0-rc.3`
- 安装包：`system/desktop/artifacts/m6-release-r4-0.1.0-rc.3/Guanlan-Setup-0.1.0-rc.3.exe`
- 安装包 SHA-256：`9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`
- Authenticode：`NotSigned`

## 路径合同

- 主程序：`guanlan.exe`
- FastAPI sidecar：`guanlan-backend.exe`
- 最终安装包：`Guanlan-Setup-0.1.0-rc.3.exe`
- 开始菜单目录：`Guanlan`；快捷方式的客户显示文字仍为“商海观澜”。
- 客户可见产品名、窗口标题和 Logo：继续使用“商海观澜”。
- 正式数据目录：`%LOCALAPPDATA%\\Shanghaiguanlan\\data`，未改名。
- 插件释放目录：`%LOCALAPPDATA%\\Shanghaiguanlan\\browser-extension`，未改名。

## 验证结果

- `scripts/test-all.ps1`：插件 `344/344 PASS`，后端 `120 passed`，前端 `66/66 PASS`；lint、前端构建、compileall、Alembic、Manifest 和项目第二大脑图谱均通过。
- `tests/m6-release-r4-windows-installer-upgrade-protection.test.js`：`4/4 PASS`。
- `build-release-candidate.ps1`：RC3 NSIS 安装包生成成功，清单指向 RC3 验收说明。
- `build-internal.ps1`：修正主程序文件名引用后，内部 `guanlan.exe` 构建成功。
- `test-tray-exit.ps1`：单实例和托盘退出停止 sidecar `PASS`。
- `test-packaged-release-upgrade.ps1`：RC2→RC3 自动备份、恢复前安全备份、原子升级和重复准备幂等均 `PASS`。
- `test-packaged-formal-acl.ps1`：隔离 formal 目录下当前用户读写、恢复后 sidecar 重启、升级备份和幂等均 `PASS`。
- `test-m6-b3-release-gate.ps1`：插件 `16/16 PASS`，后端 `29 passed`，自动化失败恢复门槛 `PASS`；真实 Chrome 证据继续继承 RC1/RC2 已记录结果。

## 未声称通过的门槛

- `test-release-installer.ps1` 在本机被安全拒绝，因为 `%LOCALAPPDATA%\\Shanghaiguanlan` 正式目录已经存在；没有删除、改名或覆盖该目录来绕过保护。
- 打包图片 smoke 同样不能在这台已有正式目录的环境中强行运行；隔离升级和 ACL smoke 已通过。
- 因此本报告不把本机 RC3 安装、覆盖升级、卸载保留和重装恢复写成新的完整安装通过证据。
- `CLEAN_WINDOWS_FULL_WORKFLOW` 仍为 `NOT_RUN`；代码签名仍不可用；Chrome Web Store/正式插件分发仍未完成。

## 数据与发布边界

本轮自动化只使用 `system/.cache` 隔离目录。仓库 `system/data`、旧 `D:\\work\\012-system` 和已有正式数据目录未被迁移、删除或改名。RC3 尚未上传 GitHub；RC2 的私有 Pre-release 继续冻结。下一步是使用独立安装环境或明确隔离的安装生命周期完成 RC3 安装/升级/卸载人工验收，再决定是否发布 RC3 内部资产。

