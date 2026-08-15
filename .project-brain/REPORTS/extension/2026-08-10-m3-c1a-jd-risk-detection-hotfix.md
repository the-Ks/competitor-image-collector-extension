---
type: project-brain-report
project: "012"
status: "jd-risk-detection-hotfix-automated-pass"
---

# M3-C.1A 京东风控误报热修复验证

## 范围

- KNOWN：本轮从 `9d1f3955a4e24c584141ec71071bedaf74cc76c1` 创建 `codex/m3-c1a-jd-risk-detection-hotfix` 分支。
- KNOWN：本轮只修复京东只读 DOM 校准中的登录、验证或风控误报，不实现京东正式图片分类，不冻结 selector，不进入 `M3-C.1B`。
- KNOWN：Codex 本轮未访问真实京东、淘宝或天猫页面，未控制真实 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## 真实发现

- KNOWN：用户在真实 Chrome 中打开正常 `https://item.jd.com/*` 商品页，页面主图、缩略图、标题、价格、SKU、店铺和加入购物车均正常显示。
- KNOWN：Side Panel 当时正确显示 `JD`、`京东只读 DOM 校准`、权限 `GRANTED`、校准状态 `READY`、有效样本 `0/3`、Selector 冻结 `否`。
- KNOWN：点击扫描后误报“当前京东页面可能处于登录、验证或风控状态，已停止只读校准。”，采样元素和可见元素均为 `0`。
- KNOWN：该样本不得计入有效样本，记录为 `M3-C.1A REAL JD DOM CALIBRATION = BLOCKED_BY_FALSE_POSITIVE_RISK_DETECTION`、`valid_sample_count = 0`、`real_selector_frozen = false`、`REAL CHROME REGRESSION = NOT_RUN`。

## 根因

- KNOWN：旧 `jd-calibration.js` 的 `detectRiskState()` 在当前 URL pathname 或前 300 个结构节点的 `id/class/name/type/role` 中发现任一 `login`、`passport`、`captcha`、`verify`、`slider`、`risk`、`auth` token 即返回 `LOGIN_OR_RISK_LIMITED`。
- KNOWN：旧逻辑未结合元素可见性、覆盖层结构、明确登录接管 URL、正常商品主区域证据或商品内容是否被覆盖，因此正常商品页的页头登录入口、隐藏模板或非阻断验证文案可触发误报。

## 修复事实

- KNOWN：风险检测改为结构化评估：明确登录接管 URL、可见验证码或安全验证主体、可见风险控制覆盖层、以及商品核心内容缺失或被覆盖时才阻止只读校准。
- KNOWN：正常京东商品页存在可见商品图片，以及标题、价格、SKU、购买区等商品结构证据时，不再因普通登录入口、非阻断验证文本或隐藏风险模板拦截。
- KNOWN：真实覆盖页面的验证码或风险控制层仍会阻止校准，即使后台仍残留商品 DOM。
- KNOWN：校准报告仅新增匿名 `risk_reason_codes` 与 `risk_signal_counts`；不保存完整匹配文本、完整 URL、完整 DOM、商品标题或页面正文。
- KNOWN：京东仍保持只读 `COLLECT` 校准，不产生正式 `MAIN` / `DETAIL` / `OTHER` 图片结果，不进入下载结果。

## 自动化验证

- KNOWN：开始前基线 `node --test tests\*.js` 为 `128/128 PASS`。
- KNOWN：本轮新增和调整 `tests/m3-c1-jd-dom-calibration.test.js`，覆盖普通登录入口不拦截、非阻断验证文本不拦截、隐藏验证码或风险节点不拦截、登录接管页继续拦截、可见验证码主体继续拦截、可见风险覆盖层继续拦截、商品 DOM 被验证码覆盖时继续拦截、COLLECT 仍只产出匿名校准证据且不产生正式分类结果。
- KNOWN：焦点测试 `node --test tests\m3-c1-jd-dom-calibration.test.js` 为 `20/20 PASS`。
- KNOWN：淘宝/天猫回归 `node --test tests\m3-b-1-workbench-ux-classification.test.js tests\m3-b-2c-tmall-classification.test.js` 为 `50/50 PASS`。
- KNOWN：完整自动化 `node --test tests\*.js` 为 `136/136 PASS`。
- KNOWN：全部 `extension/*.js` 与 `tests/*.js` 的 `node --check` 语法检查通过。
- KNOWN：Manifest 权限保持 `activeTab`、`scripting`、`downloads`、`sidePanel`；`optional_host_permissions` 保持 `*://*.taobao.com/*`、`*://*.tmall.com/*`、`https://item.jd.com/*`；仍无 `host_permissions`、`default_popup` 或 `<all_urls>`。
- KNOWN：生产敏感 API 扫描仅命中 `jd-calibration.js` 内部隐私校验正则本身，未发现 Cookie、浏览器存储、Profile、远程 AI、遥测或真实网站访问路径。

## 后续

- KNOWN：用户下一步应重新加载热修复分支扩展，在同一个真实京东商品页重新打开 Side Panel，确认权限仍为 `GRANTED` 后点击“扫描当前京东页面结构”。
- KNOWN：若能生成校准报告，再导出隐私安全 JSON；此前被误报阻塞的真实尝试仍不计入有效样本。
- UNKNOWN：真实京东 MAIN/DETAIL/OTHER selector、推荐区排除规则、跨商品通用性和正式适配器规则仍需等待有效真实校准样本后再判断。
