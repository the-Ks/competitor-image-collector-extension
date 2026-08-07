---
type: project-brain-report
project: "012"
milestone: "M3-B.2D"
status: "implemented-automated-pass-real-taobao-not-run"
date: "2026-08-07"
---

# M3-B.2D 淘宝富文本详情图新结构校准实现与自动验证

## KNOWN：输入报告

- 用户提供的真实淘宝人工标注报告已只读核验：`taobao-image-labels-20260807093342.json`。
- 文件大小：`79423` bytes。
- SHA-256：`2DDB9498ADE750E689DA052BDE550CC788CF78A8CD4E2D76AF3DBE2B20730ADC`。
- 原始 JSON 未修改、未复制进仓库、未提交。
- 报告候选总数：55。
- 修复前自动分类：`MAIN` 5、`DETAIL` 0、`OTHER` 50。
- 人工标注：`MAIN` 5、`DETAIL` 14、`NOISE` 33、`UNKNOWN` 3。

## 根因

- `descV8-richtext` 内的 `richImg` 未命中既有 `DETAIL` 规则，因为 M3-B.2B 初版只接受 `descV8-singleImage-image` + 详情祖先组合，不识别富文本图片类。
- `hlg_list_*` 样本具备稳定前缀和详情富文本图片关系；本轮只采用 `richImg + hlg_list_*` 的组合，不绑定完整动态 ID。
- 本次 `descV8-singleImage-image` 漏判不是证据提取格式不兼容；报告中已有完整详情祖先摘要。实际阻断点是此前对淘宝系 `tps` 路径的全局排除过宽。
- 当前淘宝与天猫都通过 `classifyTaobaoFamilyElement()` 复用淘宝系共享分类器；因此本轮修改必须同时回归淘宝和天猫路径。

## 实现

- 修改位置：`extension/taobao-adapter.js`。
- 新增 `richImg + descV8-richtext` 详情证据。
- 新增 `richImg + hlg_list_*` 详情证据，动态后缀不参与绑定。
- `richImg` 单独出现时仍保持 `OTHER`。
- 推荐模块 `recommend--*` 先于详情正向规则判断；推荐内即使出现 `richImg` 或详情相似类名也保持 `OTHER`。
- 淘宝 `item.taobao.com` 的完整详情结构不再被 `tps` URL 单独覆盖；天猫 `tmall.com` 继续保留 M3-B.2C 封板所需的平台素材保护。
- 未修改主图规则、图片发现、排序、去重、下载、Side Panel 布局、标注交互、Manifest 或权限。

## 自动化验证

- 修改前全量测试：`82/82 PASS`。
- 新增测试数量：2。
- 最终全量测试：`node --test tests\*.js` -> `84/84 PASS`。
- 受影响回归：淘宝旧主图、旧详情图、富文本详情图、`hlg_list_*`、推荐模块排除、SKU/头像/UI 噪声边界、天猫主图/详情图/推荐排除、Manifest 权限均通过自动化验证。
- Manifest 权限仍为：`activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。

## 安全边界

- 本轮未访问真实淘宝、天猫或其他网站。
- 未控制用户浏览器，未执行真实下载。
- 未读取 Cookie、Token、密码、LocalStorage、SessionStorage 或浏览器 Profile。
- 未新增网络请求、遥测、远程 AI、后端、数据库、云端上传或商品监控。
- 测试和第二大脑未写入完整商品 URL、完整图片 URL、完整页面 HTML 或原始标注 JSON。

## NOT_RUN / UNKNOWN

- 真实淘宝复验：`NOT_RUN`。
- 淘宝跨商品通用性：`NOT_VERIFIED / FAILED SAMPLES REQUIRE REVERIFICATION`。
- 当前只能记录：淘宝跨商品验证发现 2 个 `DETAIL` 失败样本；其中 1 个样本取得标注报告并完成自动化校准，另 1 个失败样本尚无 DOM 标注证据。
- 不得记录淘宝跨商品通用性 `PASS`、两个失败商品均已修复、真实页面复验 `PASS` 或淘宝全站通用性 `PASS`。
