---
type: project-brain-report
project: "012"
date: "2026-08-05"
status: "partial-validation"
---

# M2 图片候选质量加固实现与本地自动化验证报告

## 报告状态

M2 代码实现和本地自动化验证已完成，Popup 完整人工回归和真实商品页复验仍为 `NOT_RUN`，因此 M2 尚未关闭。

## 验证基线

- 项目：012
- 分支：`codex/m2-image-quality-hardening`
- 实现前 HEAD：`a6dd35c2c9c6df6b061a0d926c1460df5b9bce0f`
- 代码提交：`57a8dfc4bffb9ee9f8c385e19ea93e8dd2fe68bd`（`feat(extension): mark tiny decorative image candidates`）
- Node.js：`v24.15.0`
- Chrome 具体版本：`UNKNOWN`
- Windows 具体版本：`UNKNOWN`
- 本次未运行 Chrome，不访问真实网站，不读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## PASS：本地实现和自动化验证

### 生产实现

- `extension/popup.js` 新增可测试的 `getEffectiveDimension`、`classifyCandidate` 和 `classifyReport`。
- 扫描注入函数继续负责候选发现、绝对 URL 解析、去重、来源和尺寸采集；Popup 侧对扫描结果执行生产分类函数。
- 原生尺寸为正数时优先使用原生尺寸；对应原生尺寸缺失或无效时回退到对应的渲染尺寸。
- 有效宽高均为正数且均不大于 24 时追加原因“疑似极小装饰图”。任一轴缺失、为零、为负数或无效时，不因该规则标记。
- 新规则只增加疑似标记和原因，不删除候选；既有疑似原因保留，URL 规范化、去重、选择和本地下载字段未被改写。

### 自动化测试

执行命令：

```text
node --check extension/popup.js
node --check tests/m2-image-quality.test.js
node --test tests/m2-image-quality.test.js
```

结果：`18` 个测试全部通过，`0` 个失败。

覆盖内容：

- `15×14`、`16×16`、`24×24` 被标记；`25×24`、`24×25` 不因新规则标记。
- `15×40`、`40×15`、`800×800`、`750×1200` 不因新规则标记。
- 原生尺寸缺失时回退到渲染尺寸；原生尺寸有效时不会被更小的渲染尺寸覆盖。
- 缺失、零值、负值和非数字尺寸不会触发新规则。
- 既有疑似原因与“疑似极小装饰图”并存。
- 疑似候选仍保留在报告中，正常候选仍保留 `downloadPossible`。
- 相同绝对 URL 仍去重为一个候选，并保留 `occurrenceCount`。

### 离线检查

- `manifest.json` JSON 解析：`PASS`。
- Manifest 权限仍为 `activeTab`、`scripting`、`downloads`：`PASS`。
- Manifest 引用的 PNG 图标路径存在：`PASS`。
- 本地 Fixture 的普通图片、`srcset`、`picture/source`、懒加载属性、CSS 背景、伪元素、SVG image、video poster、meta 图片、无效值和开放 Shadow DOM 标记仍存在：`PASS`（源文件静态回归）。
- UTF-8 replacement character、敏感值形态和禁止网络上传 API 扫描：`PASS`。
- `git diff --check`：`PASS`。

## NOT_RUN：等待用户控制的验证

- 未在 Chrome 中运行本地 Fixture 的完整 Popup 人工回归；本次仅完成源文件静态回归和无第三方依赖的伪 DOM 去重/分类测试。
- Popup 显示/隐藏疑似图片、全选、仅选非疑似图片和数量同步的完整人工回归。
- M1 原有自动化回归测试；当前仓库没有独立的既有 M1 自动化测试入口。
- 用户控制的真实商品页小尺寸装饰图标记、正常图片筛选选择和至少 3 张正常图片下载逐项确认。
- 真实页面误判边界、动态懒加载完整率、其他网站兼容性和真实下载表现。

## M2 关闭标准当前状态

1. 新增自动化测试覆盖明显极小装饰图识别：`PASS`。
2. `15×14`、`16×16` 等边界在生产分类函数中可被标记：`PASS`。
3. 正常主图和详情图不会因新规则从候选集合删除：`PASS`（本地逻辑测试）。
4. Popup 显示/隐藏、全选、仅选非疑似和数量同步：`NOT_RUN`，等待人工回归。
5. M1 原有自动化测试全部通过：`NOT_RUN`，仓库当前没有独立的既有 M1 自动化测试入口。
6. 真实商品页复验和至少 3 张正常图片逐项下载确认：`NOT_RUN`。
7. 已知误判边界记录：`UNKNOWN`，真实页面复验前尚无新的 M2 误判证据；M1 已知的极小装饰图漏判背景已记录在 `CURRENT.md` 和 M1 报告中。

M2 当前状态：开放，等待用户完成人工复验；本报告不宣布 M2 关闭。

## 范围边界

本次未实现 HTTP 或云端上传、后端、商品链接监控、自动登录、平台专属解析、AI 判断或其他 M1 `NOT_RUN` 项。未修改 `main`，未创建 PR。
