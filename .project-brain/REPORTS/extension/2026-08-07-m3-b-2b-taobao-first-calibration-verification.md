---
type: project-brain-report
project: "012"
milestone: "M3-B.2B"
status: "implemented-awaiting-real-page-reverification"
date: "2026-08-07"
---

# M3-B.2B 淘宝图片分类首次校准验证

## 结论

M3-B.2B 首次校准已完成代码实现和本地自动化验证，但不关闭 M3-B.1，也不宣布真实淘宝分类通过。

```text
淘宝分类：FIRST CALIBRATION IMPLEMENTED / MANUAL NOT_RUN
淘宝噪声过滤：FIRST CALIBRATION IMPLEMENTED / MANUAL NOT_RUN
淘宝跨商品通用性：NOT_VERIFIED
M3-B.1：IMPLEMENTED / MANUAL ACCEPTANCE FAILED
```

## KNOWN：人工标注报告证据

用户提供的真实人工标注报告仅作只读输入：

- 文件名：`taobao-image-labels-20260807030519.json`
- 文件大小：`92159` bytes
- SHA-256：`148e1cc9fa3667ff5b48e051ae9ef18d21027304ff70cb81474782e462864529`
- 报告未修改，完整报告未复制或提交到仓库。

报告事实：

- 候选记录：61
- 人工主图：5，编号 `#009–#013`
- 人工详情图：13，编号 `#022–#034`
- 人工噪声：25
- 暂不确定：18
- 原自动分类：61 张均为 `OTHER`
- 去除用户名、密码、query 和 fragment 后的唯一安全 URL：60
- 唯一重复组：`#016/#017`

## KNOWN：实现位置与规则

- `extension/taobao-adapter.js` 使用可测试的 DOM 证据解析：
  - `MAIN`：图片自身包含 `thumbnailPic--*`，并且祖先同时包含 `thumbnailItem--*` 与 `thumbnails--*`。
  - `DETAIL`：图片自身为 `descV8-singleImage-image`，祖先命中 `descV8-singleImage` / `descV8-container`，并且同时位于 `imageTextInfo-content` / `desc-root` 详情区域。
  - 详情图片命中 `!!<数字>-tps-<宽>-<高>` 平台素材路径时保持 `OTHER`；不按整个 CDN 域名排除合法商品图片。
  - `mainPicImageEl`、`mainPic--*`、缩放背景、`valueItemImg--*` 和缺少完整结构证据的候选保持 `OTHER`。
- `extension/structured-adapter.js` 支持适配器提供 DOM 证据解析器，并使用同一精确去重键匹配候选与证据。
- `extension/core.js` 增加精确安全 URL 去重键：HTTP/HTTPS/file/blob URL 去除用户名、密码、query 和 fragment；data URL 保持原始内容，避免不同内联资源被过度合并。
- 去重后保留首个候选的下载 URL，合并来源列表、`occurrenceCount`、自然/渲染尺寸和已有元数据；不同路径变体不做激进合并。
- `extension/core.js` 补充淘宝页面 UI 语义的低质量原因；普通工作台继续使用既有 `suspicious` 隐藏机制，标注模式不从候选集合删除噪声或 `OTHER`。
- `leftAvatar--` 对应的 #020 在报告中为暂不确定，本轮不把它单独提升为明确噪声。

## KNOWN：测试与离线验证

新增匿名化行为测试：

```text
tests/m3-b-2b-taobao-classification.test.js：8 项
```

覆盖：

- 5 张主图结构样本；
- 主图随机 class 后缀、缺少轮播祖先、800×800 单点尺寸、`mainPic--*` 和 13 张 `valueItemImg--*`；
- 13 张详情图结构样本；
- #035 平台素材保护；
- 不依赖固定店铺 ID、尺寸或长宽比；
- 明确 UI 素材的普通模式隐藏与标注模式保留；
- #020 `leftAvatar--` 暂不确定边界；
- 精确安全 URL 去重、来源合并、occurrenceCount、尺寸保留和不同路径变体不合并。

已有 `tests/m3-b-image-workbench.test.js` 中的淘宝适配器样本已改为新的稳定 DOM 证据结构，未删除既有能力断言。

实际执行结果：

- `node --test tests\*.js`：`76/76 PASS`
- extension 下全部 JavaScript `node --check`：`PASS`
- Manifest JSON 解析和权限检查：`PASS`
- 敏感数据、远程脚本和主机权限边界扫描：`PASS`
- `git diff --check`：`PASS`

最终 Manifest 权限仍只有：

```text
activeTab
scripting
downloads
sidePanel
```

## INFERRED：下一次复验

- 当前规则能够覆盖本轮人工报告抽取出的主图/详情图结构样本，但还不能推出淘宝全站或不同版本 DOM 的通用性。
- 原商品页复验应重点检查 #009–#013、#022–#034、#035、#014/#015、#036–#048 以及 #016/#017 的候选数量和分类。

## UNKNOWN / NOT_RUN

- 用户控制的原真实淘宝商品页首次校准复验：`NOT_RUN`。
- 2–3 个不同淘宝商品页的跨商品通用性：`NOT_VERIFIED`。
- 本地 Fixture、Chrome 新版本、真实下载逐项确认、动态懒加载完整率、跨域 iframe、CSP、防盗链和大图性能：保持既有 `NOT_RUN` 或 `UNKNOWN`，未被本轮自动化替代。

## 安全边界

本轮未访问真实网站、未控制浏览器、未产生真实下载、未使用视觉模型/OCR/远程 AI、未修改 activeTab 授权链路和 PING → 注入 → PING → SCAN 顺序，未读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
