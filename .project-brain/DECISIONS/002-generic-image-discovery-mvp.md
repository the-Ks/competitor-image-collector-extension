---
type: project-brain-decision
project: "012"
id: "DEC-002"
status: "accepted"
date: "2026-08-04"
---

# DEC-002：通用网页图片发现与本地保存 M1

## 决策状态

这是本次 M1 实现依据的用户确认决策。它记录已实现的 Chrome 扩展边界，不代表后端快照接口、云端上传或商品监控已经确定。

## KNOWN：M1 已确认并实现

- 扫描核心面向任意普通 HTTP/HTTPS 网页，不使用电商平台白名单，也不编写平台专用选择器。
- 目标运行环境是 Google Chrome 的 Manifest V3 扩展。
- 用户通过工具栏 popup 打开界面，点击“扫描当前页面”后才按需读取当前活动页面。
- 实际 Manifest 权限只有 activeTab、scripting、downloads。
- 扫描通过 chrome.scripting.executeScript 注入单次只读函数，不使用常驻内容脚本。
- 图片发现覆盖 img src、currentSrc、srcset、picture/source、常见懒加载 data-*、video poster、SVG image href/xlink:href、og:image、twitter:image、CSS background-image、::before、::after 和开放 Shadow DOM。
- 相对 URL 基于当前页面 baseURI 解析为绝对 URL。
- 只排除空值、无法解析值、不安全协议、明确不是图片地址的普通文本和完全相同的绝对 URL 重复项。
- 疑似图标、装饰图、追踪图和小尺寸图片只分类标记，不因疑似无意义而永久丢弃。
- 用户可以查看全部候选、隐藏/显示疑似候选、全选、取消全选、仅选择非疑似图片，并手动勾选保存对象。
- 保存只在用户点击“保存选中图片”后执行，使用 chrome.downloads.download，目标为 Chrome 默认下载目录下的 competitor-images/YYYY-MM-DD/。
- 文件名清理 Windows 非法字符；能可靠识别的图片扩展名会保留，不能识别时不强制添加 .jpg。
- 本阶段只实现本地保存，不实现后端、HTTP 云端上传、商品价格/库存分析或定时监控。
- 项目内提供本地 generic-image-fixture.html 和人工测试指南。

## KNOWN：M1 候选模型实际字段

| 字段 | 实际含义 |
| --- | --- |
| absoluteUrl | 基于当前页面解析后的绝对图片 URL，也是去重键。 |
| rawValue | 发现该候选时的原始属性值或 CSS URL 值，保留第一次发现的值。 |
| sourceType | 第一次发现的来源类型，例如 img-src、img-srcset、lazy-data-attribute、css-background、pseudo-before、svg-image-href、video-poster、meta-og:image。 |
| tagName | 第一次发现所在元素的标签名，小写；文档级 meta 仍记录 meta。 |
| attributeName | 第一次发现使用的属性名，CSS 或伪元素来源使用对应的背景样式说明。 |
| alt | 第一次非空的 alt 文本，没有时为 null。 |
| title | 第一次非空的 title 文本，没有时为 null。 |
| ariaLabel | 第一次非空的 aria-label 文本，没有时为 null。 |
| naturalWidth | 发现过程中可获得的最大原生宽度，没有时为 null。 |
| naturalHeight | 发现过程中可获得的最大原生高度，没有时为 null。 |
| renderedWidth | 发现过程中可获得的最大页面渲染宽度，没有时为 null。 |
| renderedHeight | 发现过程中可获得的最大页面渲染高度，没有时为 null。 |
| occurrenceCount | 该绝对 URL 在当前文档中被发现的次数。 |
| suspicious | 是否被分类为疑似无意义图片。 |
| suspiciousReasons | 疑似分类原因数组，例如疑似追踪像素、疑似图标或疑似装饰图。 |
| previewSupported | 根据 URL 协议判断是否可以尝试在 popup 预览，不保证实际加载成功。 |
| downloadPossible | 根据 URL 协议判断是否可以尝试下载，不保证实际下载成功。 |
| scope | 第一次发现所在范围，document 或 open-shadow-root。 |
| sources | 去重后保留的来源数组；每项包含 sourceType、tagName、attributeName、rawValue、scope。 |

该模型是 M1 采集候选结构，不等于已经冻结的后端快照接口。页面扫描结果另外包含 pageTitle、pageUrl、pageHost、totalOccurrences、uniqueCount、suspiciousCount 和 candidates。

## INFERRED：实现后的非绑定理解

- 同一绝对 URL 的多来源合并可以为未来快照和人工选择提供证据，但来源数组格式仍可在后续设计中调整。
- blob、file、带签名查询参数和受防盗链影响的 URL 只能做协议和 DOM 层面的可尝试判断，不能由本地扫描保证预览或下载成功。
- 当前实现没有自动滚动、跨域 iframe 读取、Closed Shadow DOM 读取、Canvas 原始 URL 恢复或页面私有变量读取能力。

## UNKNOWN：本决策不确定的内容

- 真实网页上的图片发现数量、详情图覆盖率、登录页面兼容性、真实下载成功率和风控表现。
- Chrome 以外浏览器的兼容性。
- 后端快照接口、云端上传、用户体系、通知方式和商品监控策略。
- 是否以及如何复用 008 的非浏览器自动化代码。

## NOT_RUN：等待用户人工验证

- 真实淘宝页面图片数量。
- 真实详情图发现效果。
- 登录页面兼容性。
- 图片真实下载成功率。
- 页面风控表现。
