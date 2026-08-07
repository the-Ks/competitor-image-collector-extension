---
type: project-brain-report
project: "012"
status: "m3-b-2c-tmall-first-calibration-implemented-manual-not-run"
date: "2026-08-07"
---

# M3-B.2C 天猫分类路由首次校准验证

## KNOWN

- 本轮目标：让 `detail.tmall.com` 天猫适配器复用已校准的淘宝系图片结构规则，并排除跨商品推荐候选。
- 起始实现基线：`dc9e7bd6e5411cf6ef2b892b3a1a8cf35a30e751`，分支 `codex/m3-b-1-workbench-ux-classification`，工作区 clean。
- 新天猫人工标注导出已只读核验：`taobao-image-labels-20260807071108.json`，大小 `156815` bytes，SHA-256 `081c101799240b024c9efb2210581f6fa516661ba2ef3c6f1e992de55658c457`；原 JSON 未修改、未提交。
- 旧天猫报告 `taobao-image-labels-20260807060430.json` 仍作为分类口径基准：`#010-#014` 为 5 张 MAIN，`#023-#038` 为 16 张 DETAIL，`#039/#040` 为 OTHER/跨商品推荐或非当前商品。
- 新报告用于补充稳定 DOM 证据：推荐商品模块包含 `recommend--*`，卡片包含 `card--*`，图片包含 `cardPic--*`。

## 实现

- 根因：`TMALL_IMAGE_ADAPTER` 仍使用旧 selector 列表，未进入 M3-B.2B 已校准的淘宝系同构 DOM 分类逻辑，因此天猫同构主图/详情图全部保留为 `OTHER`。
- 共享分类器：`extension/taobao-adapter.js` 暴露 `classifyTaobaoFamilyElement()`，保留淘宝原有 `classifyTaobaoElement()` 兼容入口。
- 天猫接入：`extension/tmall-adapter.js` 继续保持 `TMALL_IMAGE_ADAPTER`、`TMALL` 和 `detail.tmall.com`，但将 `evidenceResolver` 指向共享分类器。
- MAIN 规则：图片自身命中 `thumbnailPic--*`，祖先同时命中 `thumbnailItem--*` 与 `thumbnails--*`。
- DETAIL 规则：图片自身命中 `descV8-singleImage-image`，并位于详情容器与详情根区域；平台素材 `!!<数字>-tps-<宽>-<高>` 保持 `OTHER`。
- 推荐排除：`recommend--*` + `card--*` / `cardPic--*` 的负向证据优先于详情图正向证据；普通模式可由现有低质量机制隐藏，标注模式仍保留候选。

## 验证

- 新增测试文件：`tests/m3-b-2c-tmall-classification.test.js`。
- 新增测试数量：5。
- 全量自动化测试：`node --test tests\*.js` -> `82/82 PASS`。
- JavaScript 语法检查：`node --check extension,tests 全部 JS` -> PASS。
- Manifest 权限：`activeTab`、`scripting`、`downloads`、`sidePanel`；无 `host_permissions` / `optional_host_permissions`。
- 安全边界：未访问真实天猫/淘宝网站，未控制 Chrome，未执行真实下载，未读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## NOT_RUN / UNKNOWN

- 天猫分类原商品页真实 Chrome 复验：`MANUAL NOT_RUN`。
- 天猫推荐商品排除原商品页真实 Chrome 复验：`MANUAL NOT_RUN`。
- 天猫跨商品通用性：`NOT_VERIFIED`。
- 不得记录天猫分类 `MANUAL PASS` 或天猫全站通用性 `PASS`，等待用户在原天猫页面复验。
