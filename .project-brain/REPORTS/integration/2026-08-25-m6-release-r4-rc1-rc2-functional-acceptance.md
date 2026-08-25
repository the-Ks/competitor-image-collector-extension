---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R4-RC1-RC2"
status: "local-functional-flow-pass-release-gates-pending"
date: "2026-08-25"
---

# M6-Release-R4 RC1 到 RC2 本机功能验收

## 结论

- KNOWN: RC1 安装、业务流程、M6-B.3 失败恢复、RC2 覆盖升级、卸载保留数据、重装恢复和最终退出均已在同一轮人工验收中完成。
- KNOWN: 验收脚本证据 `C:\Users\25308\Desktop\商海观澜-R4-验收证据-RC1-RC2\r4-clean-windows-acceptance.json` 的 `status = COMPLETE`、`last_checkpoint = complete`、`failure = null`。
- KNOWN: 验收结束后 `127.0.0.1:18012` 无监听，`商海观澜` 与 `guanlan-backend` 无残留进程。
- INFERRED: 本轮可以判定 RC1 到 RC2 的本机功能闭环通过；不能把它提升为已签名客户包或独立干净 Windows 证明。

## 安装包与运行链

- KNOWN: 当前 RC2 安装包为 `0.1.0-rc.2`，SHA-256 为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`，Authenticode 为 `NotSigned`。
- KNOWN: WebView2 `151.0.4129.101`、打包资源、桌面快捷方式、开始菜单入口和当前用户安装均通过验收。
- KNOWN: `127.0.0.1:18012` 的监听者来自安装目录中的 `guanlan-backend.exe`；App、sidecar 父子进程和端口监听者构成打包运行链，未发现外部 Python、Node、Cargo 或 Rust 进程。
- KNOWN: 主机存在 Python、Node、Cargo 和 Rust，`development_tools_absent = false`；这只记录主机事实。按打包运行链判定，`dependency_isolation = PASS`，依据为 `packaged_sidecar_and_port_owner`。

## 业务与数据保护

- KNOWN: 证据中的业务摘要为商品 `5`、历史 `5`、图片 `85`、任务 `9`，插件连接 `connected`、版本 `0.2.0`、淘宝状态 `AVAILABLE`。
- KNOWN: 备份导出已完成，导出文件 SHA-256 为 `D19C276009F1DFC177EA0EEE9D321176C5208F00D2B677A17E945557B91E5F44`；RC2 覆盖升级通过，升级期间备份数量增量为 `3`。
- KNOWN: 中间卸载保持数据通过，重装后商品与图片计数恢复通过；最终卸载退出也通过。卸载流程中用户明确选择了借用电脑的清理操作，不能解释为默认删除数据。
- KNOWN: 本轮验收有意使用并改变了 `%LOCALAPPDATA%\\Shanghaiguanlan\\data` 下的本机验收数据；当前本机数据目录不应被描述为“未触碰”，也未自动删除。
- FROZEN: 验收没有读取或保存 Cookie、Token、Storage、Profile，也没有修改仓库中的真实 `system\\data` 或旧 `D:\\work\\012-system`。

## M6-B.3

- KNOWN: 任务页中途关闭后失败、重新入队和成功执行通过。
- KNOWN: 页面信息未就绪时任务 fail-closed，不写入成功结果；重试后可执行通过。
- KNOWN: 淘宝登录失效/权限失败会阻断任务且不写入成功；重新登录后原任务恢复成功，淘宝状态恢复为 `AVAILABLE`。
- KNOWN: 租约过期回收后任务回到待执行，重新领取后成功，未产生重复活动任务。
- KNOWN: RC2 安装目录中的插件在重新加载后心跳返回名称“观澜”、版本 `0.2.0`、连接 `connected`、版本状态 `current`；本次定向检查未新增任务。

## 尚未达到的发布条件

- UNKNOWN: 当前主机不是严格无 Python、Node、Rust 和源码的独立干净 Windows，因此“干净环境全流程”仍未取得独立证据；这不否定本机打包运行链结论。
- KNOWN: Windows 代码签名不可用，Chrome Web Store 尚未公开发布；RC2 只能标记为内部候选/内测版，不能生成客户正式 `v0.1.0`。
- NEXT: 在签名、分发渠道和需要的独立干净 Windows 证据明确后，才生成正式客户包和操作手册；在线自动更新仍不在本轮范围。

