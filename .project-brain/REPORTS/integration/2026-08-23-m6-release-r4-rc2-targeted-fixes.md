---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R4-RC2"
status: "implemented-awaiting-targeted-real-chrome-and-clean-windows"
date: "2026-08-23"
---

# M6-Release-R4 RC.2 定向修复与候选包

## 结论

KNOWN：RC.1 真实 Chrome 预验收确认“插件有图、App 无图”。根因不是图片
下载、后端文件保存或前端图库，而是监控任务读取了错误的扫描结果层级：生产合同
返回 `collection.report.candidates`，任务执行器读取 `collection.candidates`，因此
所有任务都得到零候选。RC.2 已直接按生产合同修复，并保持 `MAIN + DETAIL` 范围。

KNOWN：RC.1 的淘宝状态也会被 MV3 Service Worker 重启后的 `NOT_VERIFIED`
心跳覆盖。RC.2 改为由 FastAPI 在当前 App 会话内保留最近一次真实业务结果：
商品接收/任务完成为 `AVAILABLE`，`LOGIN_REQUIRED` 为 `LOGIN_EXPIRED`；普通
未验证心跳不能清空真实结果，连接超时仍安全显示尚未验证。

KNOWN：用户当时用于“页面未就绪”的无参数链接可能缺少必要商品信息，所以
`INCOMPLETE_PAGE` 是正确的 fail-closed 结果。真正临时读取失败继续映射为可重试
`PAGE_NOT_READY`；本轮只补强测试，没有扩大采集或放松完整性门槛。

## 测试先行证据

- 插件回归构造生产嵌套结构，并同时提供 `MAIN`、`DETAIL`、`OTHER`。
- 修复前该回归稳定失败为 0 次图片上传。
- 修复后只上传 `MAIN` 与 `DETAIL`，任务结果为 `succeeded=2`、`failed=0`、
  `existing=0`。
- 后端回归证明真实成功与 `LOGIN_REQUIRED` 状态在后续 `NOT_VERIFIED` 心跳后
  仍分别保持 `AVAILABLE` 与 `LOGIN_EXPIRED`。
- 页面分类回归同时覆盖不可支持、信息不完整、合同未知与 traversal truncated。

## 打包后二进制图片闭环

`system/desktop/test-packaged-task-image-loop.ps1` 使用 `system/.cache` 下随机目录
启动 PyInstaller sidecar，写入匿名商品和一张 MAIN PNG、一张 DETAIL JPEG，验证：

```text
PACKAGED_TASK_IMAGE_UPLOAD = PASS
PACKAGED_PRODUCT_COVER = PASS
PACKAGED_IMAGE_GALLERY_CONTENT = PASS
PRODUCT_IMAGE_COUNT = 2
IMAGE_CATEGORIES = main,detail
FORMAL_DATA_ROOT_CREATED = false
```

烟测同时从图片内容 API 回读两张图片并核对 SHA-256，确认数据库记录、商品关联、
文件持久化、封面选择与图库读取不是仅靠 mock 通过。

## 自动化验证

```text
PLUGIN_NODE = 338/338 PASS
BACKEND_PYTEST = 118 passed
FRONTEND_VITEST = 66/66 PASS
TAURI_RUST = 12/12 PASS
FRONTEND_LINT_BUILD = PASS
ALEMBIC_UPGRADE = PASS
PROJECT_BRAIN_GRAPH = PASS
PACKAGED_BACKUP_CREATE_EXPORT_RESTORE = PASS
PACKAGED_RC1_TO_RC2_UPGRADE = PASS
M6_B3_AUTOMATED_FAILURE_RECOVERY_GATE = PASS
DESKTOP_SINGLE_INSTANCE = PASS
TRAY_EXIT_STOPS_SIDECAR = PASS
R4_INSTALLER_PACKAGE_SMOKE = PASS
```

安装器 smoke 在随机缓存目录实际完成安装、同版本覆盖和静默卸载，不启动正式
App，不创建正式数据目录。升级 smoke 保留 RC.1 作为旧版本输入，实际验证
RC.1→RC.2 的自动备份、原子升级与同版本幂等。

## RC.2 产物

```text
INSTALLER = system/desktop/artifacts/m6-release-r4-0.1.0-rc.2/商海观澜-Setup-0.1.0-rc.2.exe
INSTALLER_SIZE = 26521785
INSTALLER_SHA256 = 16014172487CEEE0FF2F7E52A1151930DEA78140A7166C3C000A596D64B4C076
AUTHENTICODE_STATUS = NotSigned
SIDECAR_SHA256 = 37C499DB0C34190537800B2769B507094E5797FB7AA73C2F73D0B70862B73CEC
EXTENSION_MANIFEST_SHA256 = 0C81C9C354C9373F21F481869176434B1A04AF89147E3AB1F5797408A5969486
CHANNEL = internal-test-rc
CUSTOMER_RELEASE = false
```

验收说明位于 `system/docs/release/M6_RELEASE_R4_RC2_ACCEPTANCE.md`，并已复制到
产物的 `acceptance/` 目录。manifest 继续明确记录未签名、Chrome Web Store
未发布、干净 Windows 和真实 Chrome 门槛未通过。

## 数据边界

- KNOWN：`%LOCALAPPDATA%/Shanghaiguanlan` 不存在，未创建或迁移正式数据。
- KNOWN：真实 `system/data/012-system.db` SHA-256 保持
  `AB66CE306D05BEBA0DCC3F68805D07D476DF8C21D00CAF8EB6E9CD6EEE118EF0`。
- KNOWN：最终 `127.0.0.1:18012` 无监听，桌面和 sidecar 无残留进程。
- KNOWN：旧 `D:/work/012-system` 未修改、未清理。

## 未通过门槛

- UNKNOWN：`RC2_REAL_CHROME_IMAGE_LOOP = NOT_RUN`。
- UNKNOWN：`M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_NOT_RUN`。
- UNKNOWN：`R4_CLEAN_WINDOWS_FULL_WORKFLOW = NOT_RUN`。
- KNOWN：`CHROME_WEB_STORE = NOT_PUBLISHED`。
- KNOWN：`WINDOWS_CODE_SIGNING = NOT_AVAILABLE`，安装包为 `NotSigned`。

NEXT：先在本机隔离环境只复验 RC.2 受影响的真实 Chrome 图片、成功/登录失效
状态和页面边界。通过后，再在借用的无开发依赖 Windows 电脑执行完整安装、升级、
备份恢复、卸载和重装验收。
