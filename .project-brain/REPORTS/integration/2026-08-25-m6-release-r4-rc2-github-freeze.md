---
type: project-brain-integration-report
project: "012"
stage: "M6-Release-R4-RC2-GitHub-Freeze"
status: "internal-release-frozen-release-gates-pending"
date: "2026-08-25"
---

# M6-Release-R4 RC2 GitHub 内部版本冻结

## 冻结结果

- KNOWN: RC2 已在私有仓库 `the-Ks/competitor-image-collector-extension` 创建 GitHub Pre-release：<https://github.com/the-Ks/competitor-image-collector-extension/releases/tag/v0.1.0-rc.2>。
- KNOWN: release tag 为 `v0.1.0-rc.2`，是非草稿 Pre-release，不标记为正式版本；annotated tag 指向验收记录 commit `56cfab5dc9e5b1f463ed1ff4556a35330d2c24a0`。
- KNOWN: 安装器资产 `Shanghaiguanlan-Setup-0.1.0-rc.2.exe` 大小 `26536843` 字节，GitHub digest 与本地 SHA-256 均为 `8962D5781075A85E4D2366FBB1900634C2B926627BFA8912BA30463C30533F1C`。
- KNOWN: 同一 release 还包含 `release-manifest.json` 和 `M6_RELEASE_R4_RC2_ACCEPTANCE.md`；资产未包含客户数据。
- INFERRED: 当前 tag、安装器哈希和 release manifest 共同构成 RC2 的内部冻结基线；后续构建不得覆盖该版本文件或复用 `v0.1.0-rc.2` tag。

## 仍未满足的正式发布条件

- KNOWN: 安装包 Authenticode 为 `NotSigned`，Chrome Web Store 尚未发布；release 说明已明确可能触发 SmartScreen，仅限内部测试。
- UNKNOWN: Windows 代码签名、正式插件分发渠道和客户正式 `v0.1.0` 仍未完成。
- FROZEN: 不把此 Pre-release 标记为 Latest 或客户正式包；在线更新仍关闭。
- NEXT: 完成签名、插件分发和最终发布验收后，使用新版本号生成正式客户包，不移动或覆盖当前 RC2 tag。

