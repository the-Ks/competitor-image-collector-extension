---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R4-RC2"
status: "real-chrome-targeted-pass-awaiting-clean-windows-release-gates"
date: "2026-08-24"
---

# M6-Release-R4 RC.2 真实 Chrome 与观澜扩展品牌收口

## 结论

KNOWN：RC.2 本机隔离真实 Chrome 定向复验通过。RC.1 的租约过期回收、
重新领取和无重复活动任务证据继续有效；RC.2 进一步确认真实图片入库与展示、
权限拒绝恢复、淘宝状态保持、登录失效和同任务恢复。

KNOWN：Chrome 扩展客户显示名称统一为“观澜”，四档图标使用桌面 App 的
观澜 Logo。最终 `0.1.0-rc.2` 仍未签名，Chrome Web Store 未发布，且没有
独立干净 Windows 全流程证据，因此仍是内部候选包。

## 真实 Chrome 结果

- 首次暴露的图片权限缺口位于 Side Panel 手动入口：用户点击时只请求淘宝
  页面权限，没有同时请求 `https://*.alicdn.com/*`，后台任务因此无法读取
  已扫描到的图片二进制。
- 修复后，手动入口在 claim 前一次性检查淘宝页面和图片 CDN 权限；拒绝任一
  必要权限时不领取任务。
- 授权任务保存 `9` 张图片：`MAIN=4`、`DETAIL=5`。所有本机图片内容接口
  返回 HTTP 200 且内容非空；用户确认数据总览封面和商品图库显示正常。
- 同一商品幂等重试为 `succeeded=9`、`existing=9`、`failed=0`，没有增加
  快照、图片或重复任务。
- 成功后的 `AVAILABLE` 和退出淘宝后的 `LOGIN_EXPIRED` 都能跨扩展重新加载
  与新心跳保持；重新登录后复用原任务成功完成并恢复 `AVAILABLE`。
- 部分图片失败现在显示任务完成 warning 和精确数量，不再显示整体失败；
  `succeeded` 已包含 `existing`，汇总不会重复相加。

完整机器证据位于：

```text
system/.cache/m6-r4-rc2-real-chrome-retest/20260824-095227/final-summary.json
```

## 扩展品牌

```text
MANIFEST_NAME = 观澜
SHORT_NAME = 观澜
ACTION_TITLE = 观澜
EXTENSION_VERSION = 0.2.0
ICON_16_SHA256 = 12EDE804C3C97F8A5ED7B12616EB8C43A8CDFDB7F17CBB5F4488443F911E82B4
ICON_32_SHA256 = 60426141013751988E52F1919DE510CC761F294801E34AC421CFB30CA5C74A50
ICON_48_SHA256 = 213570F27397F1079E252FF81C2B4AF8ED6663AD4763E8895DBF0344BE532522
ICON_128_SHA256 = 0790DBCBE67B049A839B239037248683601D591F71ECC077E73B39E9B1AF0C42
```

源码与内部产物的 Manifest、Service Worker、Side Panel、Popup 和四档图标
逐项哈希一致。客户可见旧名称 `Project 012`、`012-system`、`采集伴侣` 与旧
通用图片图标未进入产物；内部 `PROJECT_012_*` 通信标识保持不变。

## 自动化与打包验证

```text
PLUGIN_NODE = 344/344 PASS
BACKEND_PYTEST = 118/118 PASS
FRONTEND_VITEST = 66/66 PASS
FRONTEND_LINT_BUILD = PASS
ALEMBIC_UPGRADE = PASS
PROJECT_BRAIN_GRAPH = PASS
PACKAGED_TASK_IMAGE_UPLOAD = PASS
PACKAGED_PRODUCT_COVER = PASS
PACKAGED_IMAGE_GALLERY_CONTENT = PASS
R4_INSTALLER_PACKAGE_SMOKE = PASS
DESKTOP_SINGLE_INSTANCE = PASS
TRAY_EXIT_STOPS_SIDECAR = PASS
```

## 最终内部候选产物

```text
INTERNAL_EXE_SHA256 = 0C62ED1C8AC2DA7576EAAE64E278F5E88B852B4AE24FA286AB941320E2185C09
INTERNAL_SIDECAR_SHA256 = 2F7A6F853DDB029A20F3DBDF4B9C962598F424A1D67DADC053B3CCF8BCBD8453
INSTALLER = system/desktop/artifacts/m6-release-r4-0.1.0-rc.2/商海观澜-Setup-0.1.0-rc.2.exe
INSTALLER_SIZE = 26530603
INSTALLER_SHA256 = FA91EE4F9985745E310B86C16A868C03E5696720BE8A6B6233C63AA51CC244D4
BUNDLED_FORMAL_SIDECAR_SHA256 = 2F7A6F853DDB029A20F3DBDF4B9C962598F424A1D67DADC053B3CCF8BCBD8453
AUTHENTICODE_STATUS = NotSigned
CHANNEL = internal-test-rc
CUSTOMER_RELEASE = false
```

## 数据与清理

- KNOWN：App、sidecar、`127.0.0.1:18012` 和隔离 Chrome 均已关闭。
- KNOWN：原 internal 数据已恢复为 `193` 个文件、`37825624` 字节，数据库
  SHA-256 为 `E8AA7A37F424B2EBF18FC16A6FBB5BE421338BAA950864A9D077A2F5752BE04A`。
- KNOWN：RC.2 测试数据另存档保留，没有覆盖原 internal 数据。
- KNOWN：`%LOCALAPPDATA%/Shanghaiguanlan` 仍不存在；真实数据库 SHA-256
  保持 `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。

## 剩余门槛

- UNKNOWN：`R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_RUN`。
- KNOWN：`WINDOWS_CODE_SIGNING = NOT_AVAILABLE`。
- KNOWN：`CHROME_WEB_STORE = NOT_PUBLISHED`。

## 外部 Windows 脚本兼容修复

- KNOWN：首次外部 Windows 执行验收脚本时，Windows PowerShell 5.1 将 UTF-8
  无 BOM 中文错误解码并在解析阶段失败；安装包本体尚未启动，不属于 App
  安装或运行故障。
- KNOWN：`r4-clean-windows-acceptance.ps1` 已改为 UTF-8 BOM；RC 构建阶段会
  拒绝缺少 BOM 的脚本，并已通过真实 Windows PowerShell `5.1.26100.8875`
  语法解析。
- KNOWN：验收脚本会 trim 安装包、升级包和证据目录参数，命令尾部意外加入的
  纯空白参数不再触发无效升级路径。
- KNOWN：该外部电脑终端显示 `(base)`，可用于人工功能测试，但在确认无
  Python/Node/Rust 前不能提升为最终干净 Windows 证据。
- KNOWN：用户决定继续使用该电脑；验收脚本新增显式
  `-AllowDeveloperTools` 功能模式。默认严格门槛不变；显式启用后脚本继续
  全流程，并在 JSON 中记录检测到的工具路径、
  `development_tools_absent=false` 与 `dependency_isolation=NOT_PROVEN`。
- KNOWN：外部功能验收完成人工首次引导、商品采集、图片、失败重试、备份
  创建/恢复和四项 M6-B.3 输入确认。用户提供的六张截图已复制到
  `system/.cache/m6-r4-external-functional-acceptance/20260824`，逐文件哈希和
  状态判定见 `summary.json`。
- KNOWN：用户为了清理借用电脑，在中间卸载时主动勾选永久删除；默认复选框
  原本未勾选，卸载器按用户明确选择删除数据，不属于默认删除缺陷。脚本因
  无法验证默认保留而正确停止，借用电脑最终清理已完成。
- KNOWN：外部 `.guanlan-backup` 在脚本接收该路径并继续执行时存在，但清理后
  按原路径复查为不存在，最终 JSON 未生成。因此外部备份清理后留存和默认
  保留数据后的卸载重装均保持未证明，不得由人工回忆或截图补写为通过。
- KNOWN：代码复核确认导出使用临时文件复制并原子替换目标，恢复先复制外部
  来源到临时目录，卸载删除范围只限 `%LOCALAPPDATA%/Shanghaiguanlan`；没有
  移动或删除 OneDrive 外部备份的实现路径。该文件后来不存在的原因保持
  UNKNOWN，不能归因于 App，也不能作为留存通过证据。
- KNOWN：截图显示备份恢复成功、恢复前自动备份已校验，并包含商品 `2`、历史
  `2`、图片 `47`。另一次截图出现“数据维护返回了无法读取的结果”，后续恢复
  成功且用户未报告数据丢失；当前作为瞬时提示观察项保留，最终干净 Windows
  流程需关注是否复现。
- KNOWN：中间卸载现在增加 `KEEP` 明确确认，并说明 JSON 生成后才执行最终
  勾选删除，防止把数据保留验收和借用电脑清理混为同一步。

## 2026-08-25 验收可靠性修订

- KNOWN：Tauri 维护响应解析不再因为 stdout 中任意非 UTF-8 前置噪声而直接报
  “无法读取”；现在从输出末尾寻找有效 JSON 行，仍严格校验 `ok`、`data` 和
  失败消息。新增 3 个 Rust 单元测试，桌面测试共 `15/15 PASS`。
- KNOWN：PowerShell 验收脚本新增阶段性 JSON checkpoint。`initialized`、安装、
  业务、外部备份、M6-B.3、托盘、升级、保留卸载和重装阶段会持续落盘；任何
  断言失败会记录 `status=FAILED`、`last_checkpoint` 和错误，只有全部终点才
  记录 `status=COMPLETE`。Windows PowerShell `5.1.26100.8875` 解析通过，
  隔离失败演练通过。
- KNOWN：同版本修订 RC.2 已重建；安装器 package smoke 与隔离 formal sidecar
  升级、自动备份、原子交换和幂等检查通过。该包仍未签名，且干净 Windows
  全流程仍未执行。
- KNOWN：`test-m6-b3-release-gate.ps1` 聚焦回归通过：插件 `16/16 PASS`、
  任务队列 `29 passed`；该自动化结果不替代真实 Chrome 或干净 Windows 证据。

```text
FUNCTIONAL_ACCEPTANCE_SCRIPT_SHA256 = D0E81088DE2EA445E5216FC313E108D273D211CEF5F2A442C187FCC807DEC36A
INSTALLER_SHA256 = FA91EE4F9985745E310B86C16A868C03E5696720BE8A6B6233C63AA51CC244D4
WINDOWS_POWERSHELL_5_1_FUNCTIONAL_ZIP_PARSE = PASS
```

NEXT：在借用的无开发依赖 Windows 电脑完成安装、首次启动、插件、业务任务、
备份恢复、托盘退出、覆盖升级、卸载和重装全流程。外部门槛通过前不得生成
客户正式 `v0.1.0`。

## 关联

- [[REPORTS/integration/2026-08-23-m6-release-r4-rc2-targeted-fixes|RC.2 定向修复与初始候选包]]
- [[REPORTS/integration/2026-08-22-m6-release-r4-windows-installer-upgrade-protection|R4 Windows 安装包与升级保护]]
- [[NEXT|下一步]]
