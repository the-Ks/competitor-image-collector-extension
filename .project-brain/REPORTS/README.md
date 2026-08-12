---
type: project-brain-reports-index
project: "012"
status: "active"
---

# 报告

本目录只保存项目 012 的事实性报告。

- [[initial-baseline|初始化基线]]：只记录本次初始化事实。
- [[2026-08-04-m1-initial-user-verification|M1 初次用户人工验证]]：记录扫描与 Popup 展示链路的部分人工验证，不代表 M1 完整验收。
- [[2026-08-04-m1.1-download-validation|M1.1 下载链路人工验证]]：记录本地 Fixture 和一个真实淘宝商品页面的下载结果。
- [[2026-08-05-m1.2-interaction-validation|M1.2 图标与 Popup 交互人工验证]]：记录本地 Fixture 的图标、交互和 3 项下载结果，不代表 M1 完整验收。
- [[2026-08-05-real-product-page-validation|M1 真实商品页人工验证与关闭记录]]：记录真实商品页的发现、筛选、选择和 3 个 WebP 文件逐项验证，支持 M1 按冻结标准关闭。
- [[2026-08-05-m2-image-quality-hardening-verification|M2 图片候选质量加固实现与本地自动化验证]]：记录极小装饰图标记规则的生产实现、Node 内置自动化测试和仍待人工复验的项目。
- [[2026-08-05-ecommerce-platform-product-direction-migration|电商平台运营侧边栏产品方向迁移]]：记录只读核验、产品定位迁移、架构方向和仍未确定的产品事项；不代表平台适配或侧边浮窗已实现。
- [[2026-08-06-m3-a-code-architecture-survey|M3-A 现有代码架构勘察]]：记录 M1/M2 代码入口、数据流、可复用边界、迁移风险和推荐测试范围；不代表 M3-A 已实现。
- [[2026-08-06-m3-a-implementation-verification|M3-A 电商侧边浮窗基础架构实现与本地自动化验证]]：记录首轮代码实现、29/29 本地自动化测试和等待用户执行的 Chrome/Fixture/普通商品页人工验收；不代表 M3-A 已关闭。
- [[2026-08-06-m3-b-image-workbench-taobao-implementation-verification|M3-B 图片采集工作台与淘宝适配实现验证]]：记录工作台、淘宝保守适配器、两项 M3-A 缺陷修复和 40/40 本地自动化验证；新版本 Chrome、Fixture 和真实淘宝商品页人工验证仍为 `NOT_RUN`。
- [[2026-08-06-m3-b-1-workbench-ux-classification-implementation-verification|M3-B.1 真实商品分类与图片工作台交互修正实现验证]]：记录淘宝/天猫分类、右侧工作台交互、图片卡片选择与 Shadow DOM 预览、Popup 启动确认和 `54/54` 本地自动化验证；真实 Chrome 交互为 `NOT_RUN`，真实淘宝分类为 `FAILED/NOT_RUN`。
- [[2026-08-06-m3-b-1-native-side-panel-migration-verification|M3-B.1 第 3 轮原生 Side Panel 迁移与交互验证]]：记录网页覆盖层移除、原生 Side Panel、按需内容桥、六方向拖拽、图片卡片选择与预览的 `57/57` 离线回归；真实 Chrome 交互为 `NOT_RUN`，真实淘宝分类仍为 `FAILED/NOT_RUN`。
- [[2026-08-06-m3-b-1-side-panel-scan-bridge-repair-verification|M3-B.1 第 4 轮 Side Panel 扫描桥接修复验证]]：记录真实 Chrome 中 Side Panel 打开和并排为 `PASS`、扫描为 `FAIL` 的人工事实，以及 `lastFocusedWindow`、PING/注入/PING/SCAN 桥接修复和 `60/60` 本地自动化回归；真实 Chrome 重新扫描仍为 `NOT_RUN`。
- [[2026-08-07-m3-b-1-active-tab-grant-repair-verification|M3-B.1 第 5 轮 activeTab 授权入口修复验证]]：记录第 4 轮后真实 Chrome 显示 `ACTIVE_TAB_ACCESS_MISSING` 的人工事实，以及显式 `chrome.action.onClicked(tab)` 授权入口、Service Worker 绑定授权 tabId、`scan-bridge.js` 正式接入和 `64/64` 本地自动化回归；真实 Chrome 重新扫描仍为 `NOT_RUN`。
- [[2026-08-07-m3-b-2a-taobao-annotation-mode-verification|M3-B.2A 淘宝全量候选图片人工标注模式验证]]：记录真实 Chrome 重新扫描已为 `MANUAL PASS`、真实淘宝分类和噪声过滤为 `MANUAL FAILED`，以及“全部候选 / 标注模式”、脱敏 JSON 导出和 `68/68` 本地自动化回归；后续用户已提供真实标注导出 JSON，M3-B.2A 标注模式和真实 JSON 导出更新为 `MANUAL PASS`。
- [[2026-08-07-m3-b-2b-taobao-first-calibration-verification|M3-B.2B 淘宝图片分类首次校准验证]]：记录人工标注报告只读核验、主图/详情图高精度 DOM 规则、平台素材保护、明确 UI 噪声标记、精确安全 URL 去重和 `76/76` 本地自动化回归；真实淘宝首次校准复验为 `NOT_RUN`，跨商品通用性为 `NOT_VERIFIED`。
- [[2026-08-07-m3-b-2c-tmall-first-calibration-verification|M3-B.2C 天猫分类路由首次校准与人工验收封板]]：记录天猫复用淘宝系同构分类器、推荐模块排除、`82/82` 本地自动化回归，以及用户真实 Chrome 人工复验通过；原天猫商品页最终基准为 5 张 MAIN、17 张 DETAIL、跨商品推荐保持 OTHER，跨商品通用性为 `MANUAL PASS（4个真实商品样本）`。
- [[2026-08-07-m3-b-2d-taobao-rich-detail-calibration-verification|M3-B.2D 淘宝富文本详情图新结构校准实现与自动验证]]：记录一份真实淘宝标注报告的只读核验、`richImg + descV8-richtext`、`richImg + hlg_list_*`、淘宝详情结构内 `tps` URL 边界收窄、天猫封板回归保护、无文字低质量开关收尾和 `85/85` 本地自动化验证；此前两个淘宝 `DETAIL` 失败商品真实复验为 `MANUAL PASS`，淘宝全站永久通用性为 `NOT CLAIMED`。
- [[2026-08-08-side-panel-workbench-interaction-redesign-verification|Side Panel 图片工作台布局与动画校准验证]]：记录 `e4fda31` 真实 Chrome 视觉复验中的 `MAIN` 固定宽度留空、内部 `scale()` 破坏手风琴、`DETAIL` 长图被压成细条、卡片感残留和筛选抽屉瞬间出现等 `MANUAL FAIL`；记录 `3df9074` 最终静态布局正确但动画过程仍 `MANUAL FAIL`；以及可见动画插值修复、画廊重排 FLIP 跟进、用户真实 DevTools 证明的 `:host` token 作用域根因、普通 document `:root` token 修复、隔离 Chromium 中间帧采样、`108/108` 本地自动化验证和用户重新加载扩展后的真实 Chrome 再次视觉复验 `MANUAL PASS`。
- [[2026-08-10-m3-b-side-panel-optional-host-permission-autoscan|M3-B Side Panel 淘宝/天猫可选主机授权与自动扫描验证]]：记录新增淘宝/天猫 `optional_host_permissions`、工具栏与 Side Panel 首次授权入口、Side Panel 初始化/标签切换/页面刷新自动扫描、普通 HTTPS 页面友好提示、MAIN 最后悬停保持、迟到结果隔离和 `115/115` 本地自动化验证；用户已完成真实 Chrome 回归复验并确认通过，远程开发分支已同步到 `0a7dd78a3812d7d13edc22d1f99fa23571cb899c`。
- [[2026-08-10-m3-c1a-jd-readonly-dom-calibration|M3-C.1A 京东只读 DOM 校准准备验证]]：记录京东权限组隔离、`https://item.jd.com/*` optional host permission、独立只读 `jd-calibration.js` 桥、隐私安全 JSON 校准报告、`128/128` 本地自动化验证和 `REAL_JD_DOM_CALIBRATION = NOT_RUN`；真实京东 selector 仍未冻结。
- [[2026-08-10-m3-c1a-jd-risk-detection-hotfix|M3-C.1A 京东风控误报热修复验证]]：记录首次真实京东校准被误报为登录、验证或风控页面的阻塞事实、有效样本仍为 `0`、旧单点关键词风险检测根因、多信号风控判断热修复、`136/136` 本地自动化验证和 `REAL_CHROME_REGRESSION = NOT_RUN`。
- [[2026-08-10-m3-c1a-taobao-tmall-download-source-hotfix|M3-C.1A 淘宝/天猫下载来源热修复验证]]：记录京东风控热修复真实 Chrome 复测通过并导出 1 份隐私安全样本、淘宝/天猫真实下载提示“下载请求缺少页面来源”的回归、原生 Side Panel 下载消息缺少显式来源且 Service Worker 误依赖 `sender.tab` 的根因、`message.source` 快照来源协议、跨标签页/导航/平台不匹配 fail closed，以及 `141/141` 本地自动化验证；淘宝/天猫真实 Chrome 下载复测仍为 `NOT_RUN`。
- [[2026-08-10-m3-c1b-jd-selector-freeze-classification|M3-C.1B JD selector freeze and formal image classification]]: records four read-only JD calibration JSON evidence files, frozen jd-selector-profile-v1, formal JD MAIN/DETAIL/OTHER adapter, download isolation, 151/151 automated validation, user-confirmed real Chrome JD classification pass (`MAIN = 5`, `DETAIL_BEFORE_SCROLL = 0`, `DETAIL_AFTER_SCROLL = 6`), user-confirmed JD download pass, and same-tab navigation manual retest as `NOT_RUN`.

- [[2026-08-11-m4-a-ecommerce-assistant-product-workbench|M4-A Ecommerce Assistant Product Workbench Verification]]: records first-level assistant navigation, Product Page Workbench image/product-data tabs, planned module fail-closed behavior, product-data selector not-frozen empty states, safe export protocol boundary, 157/157 local automation, and real Chrome M4-A UI retest as NOT_RUN.
- [[2026-08-11-m4-a1-full-viewport-push-navigation|M4-A.1 Full-Viewport Push Navigation Verification]]: records user-confirmed M4-A image display/download pass, real Chrome UI fail entering M4-A.1, the full-viewport route-page push navigation correction, module button layout fix, local controlled Chrome visual QA PASS, 162/162 automation PASS, and real Chrome M4-A.1 UI retest as NOT_RUN.
- [[2026-08-11-m4-a2-staggered-menu-visual-fidelity|M4-A.2 Staggered Menu Visual Fidelity Verification]]: records user-confirmed M4-A.1 visual-fidelity fail entering M4-A.2, the three-layer pink/purple/white home reveal, independent module text clipping windows, immediate hover/focus feedback, 170/170 automation PASS, local controlled Chrome visual QA PASS, and real Chrome M4-A.2 UI retest as NOT_RUN.

- [[2026-08-11-m4-a3-procedural-silk-background|M4-A.3 Procedural Silk Background Verification]]: records the local reference-video analysis, WebGL-generated black/grey silk first-level background, dark text adaptation, canvas lifecycle/fallback/performance boundaries, focused 91/91 validation, full 175/175 automation PASS, local controlled Chrome visual QA PASS, and real Chrome M4-A.3 UI retest as NOT_RUN.
- [[2026-08-11-m4-a3r-real-visual-tempo-correction|M4-A.3R Real Visual Tempo Correction Verification]]: records user real Chrome feedback failure on visual tempo and silk presence, removal of the visible first-level `电商智能助手` label, slower reveal/text/route timings, stronger curved silk shader fields without increasing time speed, local V1-V20 visual QA PASS, full 175/175 automation PASS, and real Chrome M4-A.3R retest as NOT_RUN.
- [[2026-08-11-m4-a3r2-full-frame-silk-tuning|M4-A.3R2 Full-Frame Silk Tuning Verification]]: records user real Chrome feedback that M4-A.3R silk remained too right/right-bottom-biased and weak, the removal of right-side and text-area attenuation, full-frame low-frequency silk fields, `u_time * 0.054`, darker `#010103` base, local T+0/T+3/T+6/T+9/T+12 visual QA PASS, full 175/175 automation PASS, and real Chrome M4-A.3R2 retest as NOT_RUN.
- [[2026-08-11-m4-a4r1-restore-original-gallery-structure|M4-A.4R1 Restore Original Gallery Structure Verification]]: records user-confirmed M4-A.4 real Chrome failure from severe presentation structure regression, the new R1 branch from safe `a5080c0` instead of patching failed `c66fb2`, restored MAIN accordion and DETAIL masonry contracts, limited light Workbench skin tokens, 178/178 automation PASS, local fixture structure QA PASS, real Chrome R1 retest as NOT_RUN, and remote push as NOT_RUN_BY_DESIGN.
- [[2026-08-11-m4-a4r2-silk-detail-readability-status-colors|M4-A.4R2 Silk, DETAIL Readability, and Status Color Verification]]: records three targeted repairs only: homepage shader material fidelity toward black/grey/silver silk, scoped DETAIL 320px readable masonry column target, top notice semantic text colors, 182/182 automation PASS, local Chrome screenshot material QA PASS, real Chrome R2 retest as NOT_RUN, and remote push as NOT_RUN_BY_DESIGN.
- [[2026-08-12-m4-a4r3-dark-workbench-detail-rollback|M4-A.4R3 Dark Workbench and DETAIL Rollback Verification]]: records user rejection of R2 DETAIL 320px enlargement, restoration of R1 DETAIL masonry density, fragment-shader-only black silk refinement, dark unified Workbench tokens, 183/183 automation PASS, real Chrome retest as NOT_RUN, and remote push as NOT_RUN_BY_DESIGN.
