---
type: project-brain-report
project: "012"
status: "jd-readonly-dom-calibration-ready"
---

# M3-C.1A 京东只读 DOM 校准准备验证

## 范围

- KNOWN：本轮从 `a3821297a3f7942ef0f174d0d90ac05e9b69128a` 新建本地分支 `codex/m3-c1-jd-dom-calibration` 后实施。
- KNOWN：本轮只授权现有架构审查、平台权限组最小隔离、京东 `optional_host_permissions`、京东只读 DOM 校准工作流、隐私安全校准报告、自动化测试和第二大脑记录。
- KNOWN：本轮不实现京东正式图片适配器，不冻结真实京东 selector，不开始 1688、拼多多或其他平台，不绕过登录、验证码或频控，不破坏淘宝/天猫现有链路。
- KNOWN：Codex 本轮未访问真实京东、淘宝或天猫页面，未控制真实 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## 架构审查结论

- KNOWN：当前正式图片扫描链路仍为 Side Panel → Service Worker → `scan-bridge.js` → 内容桥，且 `scan-bridge.js` 只注入现有淘宝/天猫与通用图片发现依赖。
- KNOWN：京东在本轮不进入正式 `MAIN` / `DETAIL` / `OTHER` 分类结果；京东商品页在 Side Panel 中进入 `JD_READONLY_DOM_CALIBRATION` 模式。
- KNOWN：京东只读校准使用独立 `jd-calibration.js`，Service Worker 仅在用户已授予京东可选主机权限后向当前京东商品页注入该校准桥。
- KNOWN：Side Panel 不直接执行 `chrome.scripting.executeScript()` 或 `chrome.tabs.sendMessage()`；京东页面注入、PING 和采样仍由 Service Worker 统一执行。

## 实现事实

- KNOWN：Manifest `permissions` 保持为 `activeTab`、`scripting`、`downloads`、`sidePanel`。
- KNOWN：Manifest `optional_host_permissions` 当前为：`*://*.taobao.com/*`、`*://*.tmall.com/*`、`https://item.jd.com/*`。
- KNOWN：Manifest 仍无 `host_permissions`，未新增 `tabs`、`cookies`、`storage`、`webRequest`、`webNavigation`、`history`、`identity`、`<all_urls>` 或 `*://*.jd.com/*`。
- KNOWN：`platform.js` 将可选主机权限拆分为 `TAOBAO_TMALL` 与 `JD` 两个组；京东组仅包含 `https://item.jd.com/*`。
- KNOWN：`side-panel.js` 新增京东页面状态查询、用户点击触发的“允许京东只读校准”、京东只读校准请求和京东校准样本导出消息。
- KNOWN：京东可选权限请求在 Side Panel 用户点击处理链中直接调用 `chrome.permissions.request({ origins: ["https://item.jd.com/*"] })`，并用 `permissions.contains()` 验证授权结果；初始化、标签切换和页面刷新不会自动弹出京东授权请求。
- KNOWN：Service Worker 对京东只读校准执行 `PING → 注入 jd-calibration.js → PING → COLLECT`；该流程与淘宝/天猫正式扫描的 `PING → 注入依赖 → PING → SCAN` 分离。
- KNOWN：`jd-calibration.js` 只读取当前 document 的图片元素、有限 class/id token、有限祖先摘要、可见性、尺寸、发现属性和路径模式；不点击、不滚动、不输入、不修改 DOM、不发起网络请求。
- KNOWN：校准报告会移除完整 URL、query、fragment 和敏感 query 参数名，仅保留 host、路径泛化、属性名、结构摘要、计数和哈希；报告隐私校验失败时拒绝导出。
- KNOWN：明确登录接管页、可见验证码或安全验证主体、可见风控阻断层会返回 `JD_RISK_CONTROL_DETECTED` 并停止校准；普通商品页中的通用登录入口、隐藏模板或非阻断验证文本不应构成拦截证据。

## 状态

- KNOWN：`M3-C.1A_JD_READONLY_DOM_CALIBRATION = IMPLEMENTED / AUTOMATED PASS`。
- KNOWN：`JD_CALIBRATION_WORKFLOW_READY`。
- KNOWN：`REAL_JD_DOM_CALIBRATION = NOT_RUN`。
- KNOWN：`REAL_CHROME_REGRESSION = NOT_RUN`。
- KNOWN：`REAL_JD_SELECTOR_FROZEN = false`。
- KNOWN：`target_valid_sample_count = 3`，`valid_sample_count = 0`。
- KNOWN：首次真实京东校准在正常商品页被误报为登录、验证或风控页面，已在后续热修复报告中记录为 `BLOCKED_BY_FALSE_POSITIVE_RISK_DETECTION`；该次样本仍不计入有效样本。
- UNKNOWN：真实京东商品页 MAIN/DETAIL/OTHER 结构、图片候选噪声边界、推荐区排除规则和跨商品通用性仍需用户导出至少 3 份真实校准样本后判断。

## 自动化验证

- KNOWN：新增 `tests/m3-c1-jd-dom-calibration.test.js`，覆盖京东权限组隔离、Manifest 权限边界、Side Panel 用户点击授权、缺权不注入、JD 校准桥 PING/注入/PING/COLLECT 顺序、二次 PING 失败、迟到结果隔离、隐私报告、风险阻断、内容桥幂等和导出隐私校验。
- KNOWN：扩展 `tests/m3-b-1-workbench-ux-classification.test.js`，覆盖京东校准模式不进入正式图片分组、不调用正式扫描 provider、无下载候选。
- KNOWN：完整自动化 `node --test tests\*.js` 结果为 `128/128 PASS`。
- KNOWN：后续风控误报热修复完成后，完整自动化更新为 `136/136 PASS`；详见 [[2026-08-10-m3-c1a-jd-risk-detection-hotfix|M3-C.1A 京东风控误报热修复验证]]。
- KNOWN：全部 `extension/*.js` 与 `tests/*.js` 的 `node --check` 语法检查通过。
- KNOWN：Manifest JSON 与权限检查通过；生产敏感 API 扫描未发现 Cookie、浏览器存储、Profile、远程 AI、遥测或真实网站访问路径。

## 用户下一步

- KNOWN：下一步不是实现京东正式分类规则，而是用户在真实 Chrome 中重新加载当前分支扩展，打开 `https://item.jd.com/*` 京东桌面商品页，点击“允许京东只读校准”，点击“扫描当前京东页面结构”，再导出隐私安全 JSON 校准样本。
- KNOWN：目标是收集至少 3 个有效京东商品校准样本后，再进入后续 `M3-C.1B` 进行真实 DOM 规则归纳；当前不得冻结 selector 或宣布京东分类通过。
