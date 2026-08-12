(function attachProject012ProductDataCalibration(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012ProductDataCalibration = api;
    if (root.document && root.chrome?.runtime?.onMessage) {
      api.registerContentBridge(root.chrome);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const contract = typeof module !== "undefined" && module.exports
    ? require("./product-data-contract.js")
    : root.Project012ProductDataContract;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : root.Project012Platform;

  const BRIDGE_NAME = "PROJECT_012_PRODUCT_DATA_CALIBRATION_BRIDGE";
  const BRIDGE_VERSION = "2026-08-12.1";
  const BRIDGE_KEY = "__project012ProductDataCalibrationBridge";
  const PING_MESSAGE_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_PING";
  const COLLECT_MESSAGE_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_COLLECT";
  const REQUEST_MESSAGE_TYPE = "PROJECT_012_REQUEST_PRODUCT_DATA_CALIBRATION";
  const EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_PRODUCT_DATA_CALIBRATION_REPORT";
  const REPORT_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT";
  const STAGE = "M4-A.5_PRODUCT_DATA_CALIBRATION";
  const CONTENT_BRIDGE_FILES = Object.freeze([
    "platform.js",
    "product-data-contract.js",
    "product-data-calibration.js"
  ]);
  const MAX_ELEMENTS = 500;
  const MAX_SECTION_EVIDENCE = 24;
  const MAX_TOKENS = 8;
  const MAX_ANCESTORS = 3;
  const MAX_ATTR_NAMES = 12;
  const TOKEN_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]{1,48}$/;
  const HASH_LIKE_PATTERN = /^[a-f0-9]{12,}$/i;
  const FORBIDDEN_PRIVACY_PATTERN = /cookie|localStorage|sessionStorage|indexedDB|authorization|password|passwd|secret|bearer|access[_-]?token|auth[_-]?token|innerHTML|outerHTML|fullHtml|pageText|profile|avatar|nickname|userId|user_id/i;
  const FORBIDDEN_STRING_PATTERN = /<html|<body|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=|<script|<\/[a-z][^>]*>/i;

  const SECTION_DEFINITIONS = Object.freeze({
    productInfo: {
      label: "商品相关",
      patterns: [
        /title|sku-name|product-title|item-title|iteminfo|summary|price|promotion|promo|coupon|sale|sold|stock|store|shop|seller|freight|delivery/i
      ]
    },
    params: {
      label: "商品参数",
      patterns: [
        /param|parameter|attribute|attributes|props|property|properties|spec|specification|detail-attr|item-detail|goods-attr/i
      ]
    },
    reviews: {
      label: "评论",
      patterns: [
        /review|reviews|comment|comments|rate|rates|evaluate|evaluation|feedback|impression/i
      ]
    }
  });

  function getErrorMessage(error) {
    if (!error) {
      return "";
    }
    if (typeof error === "string") {
      return error;
    }
    return typeof error.message === "string" ? error.message : String(error);
  }

  function createProductDataCalibrationError(code, userMessage, diagnostic) {
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = getErrorMessage(diagnostic).trim();
    return error;
  }

  function toErrorResponse(error) {
    return {
      ok: false,
      code: error?.code || "PRODUCT_DATA_CALIBRATION_FAILED",
      error: error?.userMessage || "商品数据只读校准失败。",
      diagnostic: error?.diagnosticMessage || getErrorMessage(error)
    };
  }

  function invokeChromeMethod(method, args, runtime) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) {
          return;
        }
        settled = true;
        const runtimeError = runtime?.lastError;
        if (runtimeError) {
          reject(new Error(runtimeError.message));
          return;
        }
        callback(value);
      };
      try {
        const returned = method(...args, (value) => finish(resolve, value));
        if (returned && typeof returned.then === "function") {
          returned.then((value) => finish(resolve, value), (error) => finish(reject, error));
        }
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  function isNoReceivingEndError(error) {
    return /Receiving end does not exist|Could not establish connection|message port closed before a response/i.test(getErrorMessage(error));
  }

  function isPermissionError(error) {
    return /Cannot access contents of url|Extension manifest must request permission|activeTab|host permission|permissions/i.test(getErrorMessage(error));
  }

  function getLocationHref(locationRef) {
    if (typeof locationRef === "string") {
      return locationRef;
    }
    return locationRef?.href || "";
  }

  function getPlatform(locationRef) {
    const href = getLocationHref(locationRef);
    if (platformApi?.identifyPlatform) {
      return platformApi.identifyPlatform(href);
    }
    try {
      const host = new URL(href).hostname.toLowerCase();
      if (host.endsWith("taobao.com")) return { platform: "TAOBAO", hostname: host };
      if (host.endsWith("tmall.com")) return { platform: "TMALL", hostname: host };
      if (host === "item.jd.com") return { platform: "JD", hostname: host };
    } catch (_error) {
      // Unknown platform is handled by caller.
    }
    return { platform: "UNKNOWN", hostname: "" };
  }

  function isSupportedProductPage(platform, href) {
    const platformId = platform?.platform || "UNKNOWN";
    if (platformId === "JD") {
      return typeof platformApi?.isJdProductUrl === "function"
        ? platformApi.isJdProductUrl(href)
        : /https:\/\/item\.jd\.com\/\d+\.html/i.test(href);
    }
    if (platformId === "TAOBAO" || platformId === "TMALL") {
      return typeof platformApi?.isSupportedAutoscanProductUrl === "function"
        ? platformApi.isSupportedAutoscanProductUrl(href)
        : /item\.taobao\.com|detail\.tmall\.com/i.test(href);
    }
    return false;
  }

  function toFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
  }

  function isVisible(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      return false;
    }
    const rect = element.getBoundingClientRect();
    const width = Number(rect?.width);
    const height = Number(rect?.height);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      return false;
    }
    const style = element.style || {};
    if (String(style.display || "").toLowerCase() === "none" || String(style.visibility || "").toLowerCase() === "hidden" || Number(style.opacity) === 0) {
      return false;
    }
    return true;
  }

  function readAttribute(element, name) {
    return element && typeof element.getAttribute === "function" ? element.getAttribute(name) : null;
  }

  function sanitizeToken(value) {
    const token = contract.clampText(value, 64);
    if (!token || !TOKEN_PATTERN.test(token)) {
      return "";
    }
    if (HASH_LIKE_PATTERN.test(token) || /\d{8,}/.test(token)) {
      return "";
    }
    if (FORBIDDEN_PRIVACY_PATTERN.test(token) || /^https?$/i.test(token)) {
      return "";
    }
    return token;
  }

  function classTokens(element) {
    return String(readAttribute(element, "class") || "")
      .split(/\s+/)
      .map(sanitizeToken)
      .filter(Boolean)
      .slice(0, MAX_TOKENS);
  }

  function elementTokens(element) {
    const tokens = [];
    const id = sanitizeToken(readAttribute(element, "id"));
    if (id) {
      tokens.push(id);
    }
    tokens.push(...classTokens(element));
    return Array.from(new Set(tokens)).slice(0, MAX_TOKENS);
  }

  function attributeNames(element) {
    const attrs = Array.from(element?.attributes || []);
    return attrs
      .map((attribute) => sanitizeToken(attribute.name))
      .filter((name) => name && !/^(src|href|alt|title|value|style)$/i.test(name))
      .slice(0, MAX_ATTR_NAMES);
  }

  function textLength(element) {
    const text = typeof element?.innerText === "string"
      ? element.innerText
      : typeof element?.textContent === "string"
        ? element.textContent
        : "";
    return contract.clampText(text, 5000).length;
  }

  function childImageCount(element) {
    if (!element || typeof element.querySelectorAll !== "function") {
      return 0;
    }
    try {
      return Array.from(element.querySelectorAll("img, source")).length;
    } catch (_error) {
      return 0;
    }
  }

  function ancestorSummary(element) {
    const ancestors = [];
    let current = element?.parentElement || element?.parentNode || null;
    for (let depth = 0; current && depth < MAX_ANCESTORS; depth += 1) {
      const tagName = String(current.tagName || "node").toLowerCase();
      const tokens = elementTokens(current);
      ancestors.push({
        depth: depth + 1,
        tagName,
        tokens
      });
      current = current.parentElement || current.parentNode || null;
    }
    return ancestors;
  }

  function fieldSignalsFor(element) {
    const combined = [
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
    return Object.entries(SECTION_DEFINITIONS)
      .filter(([_section, definition]) => definition.patterns.some((pattern) => pattern.test(combined)))
      .map(([section]) => section);
  }

  function inspectElement(element, index) {
    const rect = typeof element?.getBoundingClientRect === "function"
      ? element.getBoundingClientRect()
      : null;
    const tagName = String(element?.tagName || "node").toLowerCase();
    return {
      evidenceId: "E" + String(index).padStart(3, "0"),
      tagName,
      role: contract.clampText(readAttribute(element, "role"), 40),
      tokens: elementTokens(element),
      attributeNames: attributeNames(element),
      visible: isVisible(element),
      rect: {
        width: rect ? toFiniteNumber(rect.width) : null,
        height: rect ? toFiniteNumber(rect.height) : null
      },
      textLength: textLength(element),
      childImageCount: childImageCount(element),
      fieldSignals: fieldSignalsFor(element),
      ancestors: ancestorSummary(element)
    };
  }

  function collectElements(documentRef) {
    if (!documentRef || typeof documentRef.querySelectorAll !== "function") {
      return [];
    }
    try {
      return Array.from(documentRef.querySelectorAll("*")).filter(Boolean).slice(0, MAX_ELEMENTS);
    } catch (_error) {
      return [];
    }
  }

  function buildSectionEvidence(elements) {
    const inspected = elements.map((element, index) => inspectElement(element, index + 1));
    const sections = {};
    Object.keys(SECTION_DEFINITIONS).forEach((section) => {
      const matches = inspected.filter((item) => item.fieldSignals.includes(section));
      sections[section] = {
        status: contract.SECTION_STATUS.NOT_CALIBRATED,
        reasonCode: "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
        candidateElementCount: matches.length,
        visibleCandidateElementCount: matches.filter((item) => item.visible).length,
        evidence: matches.slice(0, MAX_SECTION_EVIDENCE)
      };
    });
    return sections;
  }

  function getPathnamePattern(locationRef) {
    const href = getLocationHref(locationRef);
    try {
      const url = new URL(href);
      return url.pathname.replace(/\d{4,}/g, ":number");
    } catch (_error) {
      return "";
    }
  }

  function buildCalibrationReport(documentRef = root.document, locationRef = root.location, options = {}) {
    const href = getLocationHref(locationRef) || documentRef?.baseURI || "";
    const platform = getPlatform(href);
    if (!isSupportedProductPage(platform, href)) {
      throw createProductDataCalibrationError("UNSUPPORTED_PRODUCT_PAGE", "当前页面不是已支持的商品页，不能生成商品数据校准证据。", platform.platform);
    }
    const elements = collectElements(documentRef);
    const sections = buildSectionEvidence(elements);
    const generatedAt = (options.now instanceof Date ? options.now : new Date()).toISOString();
    const report = {
      reportType: REPORT_TYPE,
      schema_version: 1,
      stage: STAGE,
      evidence_schema_version: contract.EVIDENCE_PROFILE_VERSION,
      generated_at: generatedAt,
      platform: platform.platform,
      page: {
        host: contract.clampText(platform.hostname, 120),
        canonical_url: contract.getCanonicalUrl(href),
        pathname_pattern: getPathnamePattern(href),
        product_id: contract.extractProductId(platform.platform, href),
        page_title_length: contract.clampText(documentRef?.title || "", 500).length,
        page_title_fingerprint: contract.hashString(documentRef?.title || ""),
        selector_frozen: false
      },
      calibration: {
        real_selector_frozen: false,
        product_selector_frozen: false,
        params_selector_frozen: false,
        reviews_selector_frozen: false,
        status: "WAITING_FOR_MANUAL_CALIBRATION"
      },
      element_counts: {
        sampled: elements.length,
        visible: elements.map((element) => inspectElement(element, 0)).filter((item) => item.visible).length,
        truncated: elements.length >= MAX_ELEMENTS
      },
      sections,
      privacy: {
        max_elements: MAX_ELEMENTS,
        max_section_evidence: MAX_SECTION_EVIDENCE,
        token_limit: MAX_TOKENS,
        ancestor_depth_limit: MAX_ANCESTORS,
        text_policy: "length_and_hash_only_no_full_text"
      }
    };
    report.privacy.validation = validateReportPrivacy(report);
    if (!report.privacy.validation.ok) {
      throw createProductDataCalibrationError("PRODUCT_DATA_PRIVACY_VALIDATION_FAILED", "商品数据校准报告隐私校验未通过。", report.privacy.validation.violations.join(", "));
    }
    return report;
  }

  function validateReportPrivacy(value) {
    const violations = [];
    function visit(node, path) {
      if (node === null || node === undefined) {
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item, index) => visit(item, path + "[" + index + "]"));
        return;
      }
      if (typeof node === "object") {
        Object.entries(node).forEach(([key, child]) => {
          const nextPath = path ? path + "." + key : key;
          if (FORBIDDEN_PRIVACY_PATTERN.test(key)) {
            violations.push("forbidden_key:" + nextPath);
          }
          visit(child, nextPath);
        });
        return;
      }
      if (typeof node === "string" && FORBIDDEN_STRING_PATTERN.test(node)) {
        violations.push("forbidden_string:" + path);
      }
    }
    visit(value, "");
    return { ok: violations.length === 0, violations: Array.from(new Set(violations)) };
  }

  function validatePingResponse(response) {
    if (response?.ok === true && response.bridge === BRIDGE_NAME) {
      return response;
    }
    throw createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "商品数据校准桥未响应。", "PING returned no valid bridge response.");
  }

  function sendTabMessage(tabId, message, chromeApi) {
    if (!chromeApi?.tabs?.sendMessage) {
      return Promise.reject(createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "当前 Chrome 不支持页面消息通信。"));
    }
    return invokeChromeMethod(chromeApi.tabs.sendMessage.bind(chromeApi.tabs), [tabId, message], chromeApi.runtime);
  }

  async function pingContentBridge(tabId, chromeApi) {
    return validatePingResponse(await sendTabMessage(tabId, { type: PING_MESSAGE_TYPE }, chromeApi));
  }

  async function injectContentBridge(tabId, chromeApi) {
    if (!chromeApi?.scripting?.executeScript) {
      throw createProductDataCalibrationError("PRODUCT_DATA_INJECTION_FAILED", "当前扩展上下文不支持商品数据只读校准。");
    }
    try {
      await invokeChromeMethod(
        chromeApi.scripting.executeScript.bind(chromeApi.scripting),
        [{ target: { tabId }, files: Array.from(CONTENT_BRIDGE_FILES) }],
        chromeApi.runtime
      );
    } catch (error) {
      if (isPermissionError(error)) {
        throw createProductDataCalibrationError("PRODUCT_DATA_PERMISSION_MISSING", "当前商品页需要先授权只读校准。", error);
      }
      throw createProductDataCalibrationError("PRODUCT_DATA_INJECTION_FAILED", "商品数据只读校准桥注入失败。", error);
    }
  }

  async function ensureContentBridge(tabId, chromeApi) {
    try {
      return await pingContentBridge(tabId, chromeApi);
    } catch (error) {
      if (!isNoReceivingEndError(error)) {
        throw error;
      }
    }
    await injectContentBridge(tabId, chromeApi);
    try {
      return await pingContentBridge(tabId, chromeApi);
    } catch (error) {
      throw createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "商品数据校准桥注入后仍不可达。", error);
    }
  }

  async function calibrateTab(chromeApi, tab) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createProductDataCalibrationError("TAB_NOT_FOUND", "没有可校准的当前活动页面。");
    }
    await ensureContentBridge(tab.id, chromeApi);
    const response = await sendTabMessage(tab.id, { type: COLLECT_MESSAGE_TYPE }, chromeApi);
    if (response?.ok === true && response.report) {
      return response.report;
    }
    throw createProductDataCalibrationError(
      response?.code || "PRODUCT_DATA_CALIBRATION_FAILED",
      response?.error || "商品数据只读校准失败。",
      response?.diagnostic
    );
  }

  function registerContentBridge(chromeApi = root.chrome) {
    if (!chromeApi?.runtime?.onMessage || typeof chromeApi.runtime.onMessage.addListener !== "function") {
      return false;
    }
    if (root[BRIDGE_KEY]?.version === BRIDGE_VERSION && root[BRIDGE_KEY]?.listenerRegistered === true) {
      return true;
    }
    chromeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || (message.type !== PING_MESSAGE_TYPE && message.type !== COLLECT_MESSAGE_TYPE)) {
        return false;
      }
      if (message.type === PING_MESSAGE_TYPE) {
        sendResponse({ ok: true, bridge: BRIDGE_NAME, version: BRIDGE_VERSION });
        return false;
      }
      try {
        const report = buildCalibrationReport(root.document, root.location);
        sendResponse({ ok: true, bridge: BRIDGE_NAME, version: BRIDGE_VERSION, report });
      } catch (error) {
        sendResponse(toErrorResponse(error));
      }
      return false;
    });
    root[BRIDGE_KEY] = { version: BRIDGE_VERSION, listenerRegistered: true };
    return true;
  }

  function buildCalibrationReportFilename(now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return "competitor-images/" + year + "-" + month + "-" + day + "/product-data-calibration-" + timestamp + ".json";
  }

  return {
    BRIDGE_KEY,
    BRIDGE_NAME,
    BRIDGE_VERSION,
    COLLECT_MESSAGE_TYPE,
    CONTENT_BRIDGE_FILES,
    EXPORT_MESSAGE_TYPE,
    PING_MESSAGE_TYPE,
    REPORT_TYPE,
    REQUEST_MESSAGE_TYPE,
    STAGE,
    buildCalibrationReport,
    buildCalibrationReportFilename,
    calibrateTab,
    createProductDataCalibrationError,
    inspectElement,
    isSupportedProductPage,
    registerContentBridge,
    toErrorResponse,
    validateReportPrivacy
  };
});
