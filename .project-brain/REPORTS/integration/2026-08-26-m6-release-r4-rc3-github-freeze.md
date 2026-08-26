---
type: project-brain-report
project: "012"
scope: "integration"
status: "m6-release-r4-rc3-github-prerelease-frozen"
date: "2026-08-26"
---

# M6-Release-R4 RC3 GitHub 内部版本冻结

## 冻结对象

- 分支：`codex/m6-release-r4-rc3-ascii-paths`
- tag：`v0.1.0-rc.3`
- tag 指向提交：`e0f179d4568fb90255384a925abf44a6b4e048e5`
- GitHub release：`https://github.com/the-Ks/competitor-image-collector-extension/releases/tag/v0.1.0-rc.3`
- 发布状态：`Pre-release = true`、`Draft = false`、`customer_release = false`

## 远端资产校验

| 资产 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `Guanlan-Setup-0.1.0-rc.3.exe` | 26535191 | `9C454A35E89B95CBBEA5298B369422DE39E6F343A529DB5DD3EC0EAD34728DD2` |
| `release-manifest.json` | 1743 | `C5FA808EB1CEAEFACDEA199FF6B1A389EF9C6E5CB742D28A163B5821B3F5AB55` |
| `M6_RELEASE_R4_RC3_ACCEPTANCE.md` | 9462 | `BFB930392EDA4F194C3D334FA23A7CB02AED6DD53C71DB53A70C29992B14C88E` |

- KNOWN: GitHub 返回的三个资产 digest、大小与本地冻结资产逐项一致。
- KNOWN: 安装器未在冻结过程中重建，其 SHA-256 保持 RC3 生命周期验收使用的值。
- KNOWN: `v0.1.0-rc.2` tag、release 和资产未移动、覆盖或删除。

## 清单门槛

- `PACKAGED_RUNTIME_INDEPENDENCE = PASS_PACKAGED_PROCESS_CHAIN`
- `LOCAL_WINDOWS_LIFECYCLE_CORE = PASS`
- `FORMAL_TRAY_EXIT_RECHECK = PASS`
- `M6_B3_REAL_CHROME = PASS_TARGETED_RC1_RC2`
- `RC3_LONG_ACCEPTANCE_SCRIPT = FAILED_FINAL_EXIT_CHECK`
- `CLEAN_WINDOWS_FULL_WORKFLOW = NOT_PROVEN`
- `WINDOWS_CODE_SIGNING = NOT_AVAILABLE`
- `CHROME_WEB_STORE = NOT_PUBLISHED`

原始长流程 JSON 的最终退出检查失败没有被改写；后续正式安装目录定向退出复验通过，只作为独立证据。当前主机存在开发工具不影响打包进程链通过，但不能自动提升独立干净 Windows 体验门槛。

## 冻结边界

- RC3 只能作为内部测试候选，不是客户正式 `v0.1.0`，也不是 Latest release。
- `v0.1.0-rc.3` tag 和三个资产不可移动、覆盖或替换。
- RC3 冻结后如需修改任何打包二进制或安装资源，必须使用新的 RC 版本号和新 tag。
- 正式发布前仍需明确 Windows 代码签名、Chrome 扩展分发方式和独立 Windows 全流程状态。
