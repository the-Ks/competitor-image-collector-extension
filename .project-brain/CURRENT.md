---
type: project-brain-current
project: "012"
status: "m1.2-partial-manual-validation-frontend-only"
---

# 当前事实

## KNOWN：当前正式项目范围

- 项目 012 只开发 Google Chrome 浏览器插件前端。
- 项目 012 不开发后端服务、数据库、服务端存储、服务端分析、AI 服务、服务器部署或运维。
- 如果未来实现 HTTP 上传，只实现插件端可配置的 HTTP 客户端；外部接收服务器不属于项目 012。
- DEC-001 仍是历史产品概念架构记录；项目 012 当前实际开发范围以 DEC-003 为准。

## KNOWN：M1 实现状态

- 已完成不依赖构建工具的 Chrome Manifest V3 Popup 扩展。
- 当前扩展版本为 0.1.0，实际权限为 activeTab、scripting、downloads。
- 用户点击扫描后，插件按需只读扫描当前活动页面。
- 已实现通用图片发现、候选去重、来源保留、疑似无意义分类、用户选择和 Chrome 默认下载目录保存。
- 已创建本地 test-fixtures/generic-image-fixture.html 和人工测试指南。
- 已完成 Manifest JSON、JavaScript 语法、fixture 标记、权限范围、网络上传逻辑和敏感值形态的离线检查。
- M1 候选模型是采集候选结构，不等于已经冻结的后端快照接口。

## KNOWN：M1 首次部分人工验证

- 用户提供的本地 Fixture 截图中，Popup 显示“发现29次资源”“去重后14个候选”和“1个疑似无意义图片”，并能够展示图片候选。
- 用户提供的真实淘宝商品页面截图中，Popup 显示“发现82次资源”和“去重后40个候选”，并能够展示缩略图和图片来源。
- Chrome 能够加载并打开扩展，Popup 能够打开和显示，按需扫描链路能够产生扫描结果。
- Popup 能够显示候选图片、来源、计数和疑似图片标记。
- 分类器标记了1个疑似图片；这不证明疑似图片判断已完全正确。
- 淘宝页面可记录为初步兼容，不代表淘宝完整兼容或图片已抓全。
- 截图存在于对话中，未归档到仓库；Codex 未访问真实网站或运行浏览器自动化。

## KNOWN：M1.1 下载链路部分人工验证

- 用户提供的本地 Fixture 下载截图显示 3 个下载项均为“完成”；用户明确反馈下载都成功了。
- 用户提供的一个真实淘宝商品页面截图显示 Popup 最终状态为“保存完成：成功 5，失败 0，状态未确认 0。”
- 截图显示下载文件位于 Chrome 默认下载目录下的 competitor-images/2026-08-04/；截图中的默认目录为 D:\1-下载-浏览器。
- Fixture data URL 产生的文件名没有被强制追加 .jpg；淘宝图片截图中可见 .jpg 和 .webp 等可识别扩展名。
- 文件名保留来源文件名特征，并包含时间戳和序号。
- 上述证据只覆盖本地 Fixture 的一批 3 个文件和一个淘宝商品页面的一批 5 个文件，不推导所有网页的下载成功率。
- 截图存在于对话中，未归档到仓库；Codex 未访问真实网站或运行浏览器自动化。

## KNOWN：M1.2 图标兼容性修复与离线验证

- 已完成 Chrome Manifest 图标兼容性修复；Manifest 的 `action.default_icon` 和 `icons` 均改为引用项目内 PNG 图标。
- 已新增 `extension/icons/icon-16.png`、`icon-32.png`、`icon-48.png` 和 `icon-128.png`；四个文件均已通过 PNG 签名、像素尺寸、RGBA 解码和透明背景检查。
- PNG 使用本机 Chrome 151 无头模式从项目内 `icon.svg` 离线栅格化生成，使用过独立临时 Profile；临时包装页、Profile 和日志已清理。
- `extension/icons/icon.svg` 保留为源文件，SHA-256 为 `DD208A3B585B0229C956615C562EF9A206193460A0F4629A1482929DCA5614E3`，内容未修改。
- Manifest JSON、图标引用路径和 `git diff --check` 离线检查已通过；Manifest 权限仍为 `activeTab`、`scripting`、`downloads`。
- 已在人工测试指南中补充 M1.2 图标检查和 Popup 交互检查步骤。
- M1.2 实现已提交为 `4c0bceadbf13fb862b7da18a925df790bb0ecfd8`；该提交已上传到 GitHub 私有仓库的开发分支。

## KNOWN：M1.2 本地 Fixture 部分人工验证

- 用户在 Chrome 中重新加载扩展后反馈“都正常，无意外”；截图显示工具栏图标、Popup 和本地 Fixture 页面正常工作。
- 本地 Fixture Popup 显示“发现29次资源”“去重后14个候选”“1个疑似无意义图片”。
- 用户完成人工交互：全选后“已选择”显示 14，取消全选后显示 0，仅选非疑似后显示 13；显示/隐藏疑似图片和手动勾选数量同步均未见异常。
- 用户从本地 Fixture 选择 3 个候选并保存；Chrome 下载记录和下载目录截图显示 3 个文件均已出现，用户反馈无异常。
- 本次下载目录截图显示为 Chrome 默认下载目录下的 `competitor-images/2026-08-05/`；文件名为 `svg__时间戳_序号` 一类，未强制追加 `.jpg`。
- 证据来源为用户提供的对话截图和用户明确反馈；截图未归档到仓库。
- 以上证据只覆盖本地 Fixture 的一次 M1.2 交互和 3 项下载，不推导所有网页、所有图片来源或 M1 完整验收通过。

## KNOWN：当前仓库状态

- 当前 Git 根目录为 D:/work/012。
- 当前分支为 codex/m1-generic-image-discovery。
- 当前 HEAD 为 4c0bceadbf13fb862b7da18a925df790bb0ecfd8。
- 当前工作区 clean，当前开发分支已跟踪 `origin/codex/m1-generic-image-discovery`。
- 已配置 GitHub `origin`：`https://github.com/the-Ks/competitor-image-collector-extension.git`。
- GitHub 仓库为 private；远程默认分支为 `main`。
- 远程 `main` 当前为 `8d4298c9df59da11be0c785e9defa20058b049ad`；远程开发分支当前为 `4c0bceadbf13fb862b7da18a925df790bb0ecfd8`；两个分支尚未合并。
- M1 实现没有后端、云端上传、商品价格/库存分析或定时监控。
- 第二大脑已初始化，并已记录 M1 实现、首次 Popup 验证、M1.1 下载验证和 M1.2 离线图标修复状态。

## KNOWN：已知技术问题与待人工确认

- `icon.svg` 仍是项目内原创 PNG 图标的源文件；当前 Manifest 不再直接引用 SVG。
- 离线检查证明 PNG 文件格式、尺寸和透明背景正确，但不等于已经由用户确认 Chrome 工具栏和扩展卡片中的实际显示效果。
- Chrome 具体版本、Windows 具体版本、图标实际显示和 Popup 完整交互仍等待用户人工验证。

## INFERRED：当前理解

- M1.1 下载链路已在本地 Fixture 和一个真实淘宝商品页面上被初步走通，但证据不足以推出所有网页、所有来源类型或所有批量下载场景的成功率。
- M1 候选模型可作为未来插件端功能设计输入，但不形成后端接口或服务端数据契约。

## UNKNOWN：仍需决定或验证的前端事项

- 正式项目名称。
- 插件端可配置 HTTP 客户端是否实现、何时实现，以及其接口契约、鉴权配置和用户交互方式。
- M1 之后的前端功能优先级。
- Chrome 具体版本和 Windows 具体版本。
- “允许多个文件下载”提示是否出现及用户选择。
- Chrome “下载前询问保存位置”设置。

## NOT_RUN：等待用户控制的 Chrome 人工验证

- 自然发生的下载失败、部分失败和状态未确认反馈；本次没有故意制造失败。
- Chrome 具体版本和 Windows 具体版本。
- “允许多个文件下载”提示是否出现及用户选择。
- Chrome “下载前询问保存位置”设置。
- 其他网站和其他图片来源的下载成功率。
- 下载文件内容与原始图片内容的逐项一致性。
- 图片发现完整率、滚动后动态创建的懒加载图片，以及每一种来源在真实页面中的准确率。
- 登录页和验证码页兼容性、风控表现、大量图片页面性能和其他网站兼容性。
- HTTP 上传、链接监控等后续插件功能。

本文件不读取或引入其他项目的技术细节、路径或历史事实。
