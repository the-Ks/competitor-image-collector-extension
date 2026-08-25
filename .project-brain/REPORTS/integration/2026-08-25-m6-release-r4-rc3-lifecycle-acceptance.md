---
type: project-brain-report
project: "012"
scope: "integration"
status: "m6-release-r4-rc3-lifecycle-core-gates-passed-final-script-recheck-recorded"
date: "2026-08-25"
---

# M6-Release-R4 RC3 安装生命周期验收

## 范围

本轮使用 RC3 安装包在当前 Windows 用户下完成安装、覆盖安装、默认保留数据卸载和重装恢复。当前用户已有正式数据，因此第一步实际是 RC2 到 RC3 的覆盖安装，不是空数据首次安装。

- 分支：`codex/m6-release-r4-rc3-ascii-paths`
- 验收提交：`c8fdf71af13751ebdba708110be5f5d7350ecd0d`
- 安装包：`system/desktop/artifacts/m6-release-r4-0.1.0-rc.3/Guanlan-Setup-0.1.0-rc.3.exe`
- 安装包 SHA-256：`9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2`
- 安装目录：`D:\APPcs\商海观澜`
- 正式数据目录：`%LOCALAPPDATA%\Shanghaiguanlan\data`

## 长流程结果

验收脚本证据：`C:\Users\25308\Desktop\Guanlan-RC3-Lifecycle-Evidence\r4-clean-windows-acceptance.json`。

- KNOWN: 安装资源、WebView2、桌面快捷方式、开始菜单入口和打包运行链检查通过。
- KNOWN: 业务摘要检查通过：5 个商品、6 条历史、85 张图片、14 个任务；插件连接为 `connected`，版本为 `0.2.0`。
- KNOWN: RC3 第二次覆盖安装通过，商品数和图片数保持不变，并新增 1 份升级自动备份。
- KNOWN: 中间卸载保持“同时永久删除商品、图片和备份”未勾选；正式数据库和商品图片校验通过，数据保留。
- KNOWN: 重装同一 RC 后商品数和图片数恢复，外部导出备份仍存在。
- KNOWN: 四项 M6-B.3 输入沿用用户在 RC1/RC2 已确认的失败恢复、页面未就绪、权限/登录阻断和租约恢复证据；本轮没有把它们伪装成新的 Chrome 现场复验。
- KNOWN: 原始长流程脚本最终状态为 `FAILED`，失败点是最后一次 `Wait-PortStopped` 在 20 秒窗口内仍发现 `127.0.0.1:18012`；因此该 JSON 不能标记为 `COMPLETE`。

## 独立退出复验

为区分产品退出行为和长流程脚本编排状态，`system/desktop/test-tray-exit.ps1` 增加了可指定安装目录、正式数据库和退出超时的参数，默认 internal 用法保持不变。

- KNOWN: 当前 RC3 正式安装目录自动测试：单实例 `PASS`；退出请求后桌面进程、sidecar 父子进程和 `18012` 在 `1.43` 秒内停止；正式数据库哈希为 `2C8AA340D89055C72AA2B50B1D48C8D5D3B9C66FA9395DB914A238DD98094CE7`，未因退出测试变化。
- KNOWN: 默认 internal 托盘测试仍通过，退出耗时 `1.44` 秒，原 `system/data` 数据库哈希保持 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN: 独立复验结束后当前用户无 `guanlan.exe`/`guanlan-backend.exe` 残留，`127.0.0.1:18012` 无监听。
- INFERRED: 长流程失败更可能是多阶段安装/重装过程中的旧实例或监听状态竞态，而不是 RC3 单次托盘退出持续泄漏；该推断不替代一次从全新状态重跑长流程。

## 当前判定

- `RC3_INSTALL_RESOURCES = PASS`
- `RC3_OVERLAY_UPGRADE = PASS`
- `RC3_UNINSTALL_PRESERVE = PASS`
- `RC3_REINSTALL_RESTORE = PASS`
- `RC3_PACKAGED_RUNTIME = PASS`
- `RC3_AUTOMATED_FORMAL_TRAY_EXIT = PASS`
- `RC3_LONG_SCRIPT_JSON = FAILED_AT_FINAL_EXIT_CHECK`
- `R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN`：本轮仍在已有开发工具的本机用户下完成，不能替代无源码/无 Python、Node、Rust 的独立 Windows 体验验收。

## 发布边界

RC3 仍为内部候选包。Authenticode 为 `NotSigned`，Chrome Web Store/正式插件分发未完成；不得生成客户正式 `v0.1.0`。当前正式数据目录保留，未执行删除清理。
