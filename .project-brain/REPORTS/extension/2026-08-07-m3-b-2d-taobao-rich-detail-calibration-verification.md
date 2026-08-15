---
type: project-brain-report
project: "012"
milestone: "M3-B.2D"
status: "implemented-automated-pass-real-taobao-manual-pass-ui-reload-not-run"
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

## 收尾：无文字开关处理（2026-08-08）

- 真实用途：Side Panel 普通模式中的 `ui.showSuspicious` 低质量候选显示开关，文案为“包含低质量图片”；它通过 `change` 事件切换 `state.showSuspicious`，用于把默认隐藏的低质量/疑似候选重新纳入普通结果视图。
- 事件链：`input[type=checkbox]` -> `ui.showSuspicious.addEventListener("change", ...)` -> `state.showSuspicious = ui.showSuspicious.checked` -> `render()` -> `getVisibleCandidates(state)`。
- 与标注模式关系：它不是“全部候选 / 标注模式”入口，也不是“导出标注报告”入口；标注模式入口仍是顶部 `ui.annotationToggle`，导出入口仍是顶部 `ui.exportAnnotations`。删除该开关会破坏普通模式找回低质量候选的能力。
- 根因：该控件功能仍有效，但在窄 Side Panel 中 checkbox 与文字排列不够稳健，容易呈现为右侧残留的无文字开关。
- 最终处理：保留功能，改为左侧可见中文标签、右侧 checkbox 的全宽控件，并为 checkbox 增加 `aria-label="包含低质量图片"`；未修改分类、发现、去重、排序、下载或 Manifest。
- 新增自动化覆盖：验证该控件有可见标签和可访问名称，切换后只恢复普通模式低质量候选显示，且标注模式仍通过独立按钮显示全部候选。

## 真实淘宝人工复验（2026-08-08）

- 用户已重新加载插件并复验此前两个淘宝 `DETAIL` 失败商品。
- 用户反馈：两个商品目前均能正常取得详情图，原先 `DETAIL` 全部落入 `OTHER` 的问题未再出现，当前未发现新的图片分类问题。
- 记录状态：`M3-B.2D真实淘宝复验：MANUAL PASS`。
- 适用边界：此前两个 `DETAIL` 失败商品的修复回归通过；不声明淘宝全站永久通用，不声明所有淘宝 DOM 结构均已覆盖，不声明所有 `OTHER` 候选都已经逐张人工确认。
- 用户未重新逐张核对原标注报告中的 `14 DETAIL / 33 NOISE / 3 UNKNOWN` 全部边界；本报告不把这些数量写成已再次逐项验收。

## 收尾自动化验证（2026-08-08）

- 收尾修改前全量测试：`84/84 PASS`。
- 本轮新增测试数量：1。
- 收尾后最终全量测试：`node --test tests\*.js` -> `85/85 PASS`。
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

- 修复后的 Side Panel 无文字开关真实界面重新加载确认：`NOT_RUN`。
- 淘宝全站永久通用性：`NOT CLAIMED`。
- 不得记录淘宝全站通用性 `PASS`、所有淘宝 DOM 结构均已覆盖、所有 `OTHER` 候选均已逐项确认，或修复后的无文字开关真实界面已人工通过。
