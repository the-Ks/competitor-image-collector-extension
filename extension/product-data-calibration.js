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
  const MAX_EXPORT_EVIDENCE = 500;
  const MAX_TRAVERSAL_ELEMENTS = 5000;
  const MAX_SECTION_EVIDENCE = 24;
  const MAX_TOKENS = 8;
  const MAX_ANCESTORS = 3;
  const MAX_ATTR_NAMES = 12;
  const TOKEN_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]{1,48}$/;
  const HASH_LIKE_PATTERN = /^[a-f0-9]{12,}$/i;
  const FORBIDDEN_PRIVACY_PATTERN = /cookie|localStorage|sessionStorage|indexedDB|authorization|password|passwd|secret|bearer|access[_-]?token|auth[_-]?token|innerHTML|outerHTML|fullHtml|pageText|profile|avatar|nickname|userId|user_id/i;
  const FORBIDDEN_STRING_PATTERN = /<html|<body|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=|<script|<\/[a-z][^>]*>/i;
  const NON_RENDERED_TAGS = Object.freeze(["head", "title", "meta", "link", "script", "style", "template", "noscript"]);
  const GLOBAL_NAV_PATTERN = /(^|[-_])(site-nav|navigation|navbar|header|footer|login|cart|search|menu|topbar|toolbar|shortcut|breadcrumb)([-_]|$)|j_sitenav|sitenav/i;
  const RECOMMENDATION_PATTERN = /recommend|related|guess|similar|also|hot-sale|hotsale|may-like|interest|shop-rec|recmd|feed/i;
  const REVIEW_IDENTITY_PATTERN = /avatar|head|portrait|nick|nickname|user-name|username|user-info|userprofile|profile|member|buyer|user-id|userid/i;
  const TEXT_SHAPES = Object.freeze(["EMPTY", "SHORT_LABEL", "PRICE_LIKE", "PERCENT_LIKE", "COUNT_LIKE", "DATE_LIKE", "LONG_TEXT", "MULTILINE_TEXT"]);
  const SEMANTIC_HINTS = Object.freeze([
    "PRODUCT_TITLE_CANDIDATE",
    "PRICE_MARKER",
    "ORIGINAL_PRICE_MARKER",
    "SALES_MARKER",
    "STORE_MARKER",
    "STOCK_MARKER",
    "PARAMS_HEADING",
    "PARAM_NAME_CANDIDATE",
    "PARAM_VALUE_CANDIDATE",
    "REVIEWS_HEADING",
    "REVIEWS_SUMMARY",
    "RATING_MARKER",
    "REVIEW_ITEM_CANDIDATE"
  ]);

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

  function readAttribute(element, name) {
    return element && typeof element.getAttribute === "function" ? element.getAttribute(name) : null;
  }

  function hasAttribute(element, name) {
    if (!element) {
      return false;
    }
    if (typeof element.hasAttribute === "function") {
      return element.hasAttribute(name);
    }
    return readAttribute(element, name) !== null;
  }

  function toFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
  }

  function getElementDocument(element, fallbackDocument) {
    return element?.ownerDocument || fallbackDocument || root.document || null;
  }

  function getComputedStyleSafe(element, documentRef) {
    const ownerDocument = getElementDocument(element, documentRef);
    const view = ownerDocument?.defaultView || root;
    if (view && typeof view.getComputedStyle === "function") {
      try {
        return view.getComputedStyle(element);
      } catch (_error) {
        // Fall through to inline style for test fixtures and restricted nodes.
      }
    }
    return element?.style || {};
  }

  function getRect(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      return null;
    }
    try {
      return element.getBoundingClientRect();
    } catch (_error) {
      return null;
    }
  }

  function getViewport(documentRef) {
    const view = documentRef?.defaultView || root;
    const width = Number(view?.innerWidth);
    const height = Number(view?.innerHeight);
    return {
      width: Number.isFinite(width) && width > 0 ? width : 1024,
      height: Number.isFinite(height) && height > 0 ? height : 768
    };
  }

  function rectIntersectsViewport(rect, viewport) {
    if (!rect) {
      return false;
    }
    const width = Number(rect.width);
    const height = Number(rect.height);
    const left = Number(rect.left || 0);
    const top = Number(rect.top || 0);
    const right = Number.isFinite(Number(rect.right)) ? Number(rect.right) : left + width;
    const bottom = Number.isFinite(Number(rect.bottom)) ? Number(rect.bottom) : top + height;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      return false;
    }
    return right > 0 && bottom > 0 && left < viewport.width && top < viewport.height;
  }

  function elementIsInDocument(element, documentRef) {
    if (!element) {
      return false;
    }
    if (typeof element.isConnected === "boolean") {
      return element.isConnected;
    }
    const ownerDocument = getElementDocument(element, documentRef);
    if (ownerDocument?.documentElement && typeof ownerDocument.documentElement.contains === "function") {
      try {
        return ownerDocument.documentElement.contains(element);
      } catch (_error) {
        return true;
      }
    }
    return true;
  }

  function hasAriaHiddenAncestor(element) {
    let current = element;
    for (let depth = 0; current && depth < 12; depth += 1) {
      if (String(readAttribute(current, "aria-hidden") || "").toLowerCase() === "true") {
        return true;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return false;
  }

  function inspectVisibility(element, documentRef) {
    const tagName = String(element?.tagName || "node").toLowerCase();
    const rect = getRect(element);
    const width = Number(rect?.width);
    const height = Number(rect?.height);
    const hiddenReasons = [];
    const inDocument = elementIsInDocument(element, documentRef);
    if (!inDocument) {
      hiddenReasons.push("DETACHED");
    }
    if (NON_RENDERED_TAGS.includes(tagName)) {
      hiddenReasons.push("NON_RENDERED_TAG");
    }
    if (hasAttribute(element, "hidden")) {
      hiddenReasons.push("HIDDEN_ATTRIBUTE");
    }
    if (hasAriaHiddenAncestor(element)) {
      hiddenReasons.push("ARIA_HIDDEN_ANCESTOR");
    }
    const style = getComputedStyleSafe(element, documentRef);
    const display = String(style?.display || "").toLowerCase();
    if (display === "none") {
      hiddenReasons.push("DISPLAY_NONE");
    }
    const visibility = String(style?.visibility || "").toLowerCase();
    if (visibility === "hidden" || visibility === "collapse") {
      hiddenReasons.push("VISIBILITY_HIDDEN");
    }
    const opacity = String(style?.opacity ?? "").trim();
    if (opacity && Number(opacity) === 0) {
      hiddenReasons.push("OPACITY_ZERO");
    }
    const hasLayoutBox = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
    if (!hasLayoutBox) {
      hiddenReasons.push("NO_LAYOUT_BOX");
    }
    const cssRendered = hiddenReasons.length === 0;
    return {
      inDocument,
      cssRendered,
      inViewport: cssRendered && rectIntersectsViewport(rect, getViewport(documentRef)),
      hiddenReasons: cssRendered ? [] : Array.from(new Set(hiddenReasons))
    };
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

  function isSuspectedDynamicClassToken(value) {
    const token = String(value || "");
    return HASH_LIKE_PATTERN.test(token) ||
      /\d{8,}/.test(token) ||
      /--[A-Za-z0-9_-]{6,}$/.test(token) ||
      /__[A-Za-z0-9_-]{6,}$/.test(token);
  }

  function stablePrefixForToken(value) {
    const token = String(value || "");
    const match = token.match(/^([A-Za-z][A-Za-z0-9_-]*?(?:--|__))[A-Za-z0-9_-]{6,}$/);
    return match ? sanitizeToken(match[1]) : "";
  }

  function classTokens(element) {
    return String(readAttribute(element, "class") || "")
      .split(/\s+/)
      .map(sanitizeToken)
      .filter(Boolean)
      .slice(0, MAX_TOKENS);
  }

  function classTokenEvidence(element) {
    return String(readAttribute(element, "class") || "")
      .split(/\s+/)
      .map((rawToken) => {
        const token = sanitizeToken(rawToken);
        if (!token) {
          return null;
        }
        const suspectedDynamic = isSuspectedDynamicClassToken(token);
        return {
          token,
          suspectedDynamic,
          stablePrefix: suspectedDynamic ? stablePrefixForToken(token) : ""
        };
      })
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

  function readElementText(element) {
    const text = typeof element?.innerText === "string"
      ? element.innerText
      : typeof element?.textContent === "string"
        ? element.textContent
        : "";
    return contract.clampText(text, 5000);
  }

  function textLength(element) {
    const text = readElementText(element);
    return contract.clampText(text, 5000).length;
  }

  function normalizeTextForEvidence(text) {
    return contract.clampText(text, 5000).replace(/\s+/g, " ").trim();
  }

  function opaqueTextFingerprint(text) {
    const normalized = normalizeTextForEvidence(text);
    if (!normalized) {
      return "";
    }
    const forward = contract.hashString("project012-calibration-v2:" + normalized);
    const reverse = contract.hashString("project012-calibration-v2:" + normalized.split("").reverse().join("") + ":" + normalized.length);
    return forward + reverse;
  }

  function textShape(text) {
    const raw = String(text || "");
    const normalized = normalizeTextForEvidence(raw);
    if (!normalized) {
      return "EMPTY";
    }
    if (/\n|\r/.test(raw) && raw.split(/\r?\n/).filter((line) => line.trim()).length > 1) {
      return "MULTILINE_TEXT";
    }
    if (/^[¥￥$€]?\s*\d+(?:[.,]\d+)?(?:\s*[-~]\s*[¥￥$€]?\s*\d+(?:[.,]\d+)?)?$/.test(normalized)) {
      return "PRICE_LIKE";
    }
    if (/^\d+(?:\.\d+)?%$/.test(normalized)) {
      return "PERCENT_LIKE";
    }
    if (/(?:\d+\s*(?:万\+?|k\+?|条|件|人|次|\+)|已售|销量|评价|评论)/i.test(normalized)) {
      return "COUNT_LIKE";
    }
    if (/^\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(normalized)) {
      return "DATE_LIKE";
    }
    if (normalized.length > 80) {
      return "LONG_TEXT";
    }
    return normalized.length <= 16 ? "SHORT_LABEL" : "LONG_TEXT";
  }

  function semanticHintsFor(element, fieldSignals) {
    const text = normalizeTextForEvidence(readElementText(element));
    const combined = [
      text,
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
    const hints = [];
    const tagName = String(element?.tagName || "").toLowerCase();
    if (fieldSignals.includes("productInfo")) {
      if (/^(h1|h2)$/.test(tagName) || /title|sku-name|subject|name/i.test(combined)) hints.push("PRODUCT_TITLE_CANDIDATE");
      if (/[¥￥$€]|\bprice\b|价格|券后|到手/i.test(combined)) hints.push("PRICE_MARKER");
      if (/original|old-price|strike|划线|原价/i.test(combined)) hints.push("ORIGINAL_PRICE_MARKER");
      if (/sold|sale|sales|已售|销量/i.test(combined)) hints.push("SALES_MARKER");
      if (/store|shop|seller|店铺|商家/i.test(combined)) hints.push("STORE_MARKER");
      if (/stock|库存|有货|无货/i.test(combined)) hints.push("STOCK_MARKER");
    }
    if (fieldSignals.includes("params")) {
      if (/param|parameter|attribute|props|property|spec|参数|属性|规格/i.test(combined)) hints.push("PARAMS_HEADING");
      if (/name|label|key|参数|属性|材质|品牌|型号/i.test(combined)) hints.push("PARAM_NAME_CANDIDATE");
      if (/value|content|desc|值|棉|涤|尺寸|颜色/i.test(combined)) hints.push("PARAM_VALUE_CANDIDATE");
    }
    if (fieldSignals.includes("reviews")) {
      if (/review|comment|rate|evaluate|评价|评论/i.test(combined)) hints.push("REVIEWS_HEADING");
      if (/summary|positive|好评|评分|星|rating/i.test(combined)) hints.push("REVIEWS_SUMMARY");
      if (/rating|star|score|评分|星/i.test(combined)) hints.push("RATING_MARKER");
      if (/review|comment|rate|评价|评论|sku|media|晒图/i.test(combined)) hints.push("REVIEW_ITEM_CANDIDATE");
    }
    return SEMANTIC_HINTS.filter((hint) => hints.includes(hint));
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

  function contextTextForElement(element) {
    return [
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
  }

  function rawDiagnosticContextForElement(element) {
    const rawClass = contract.clampText(readAttribute(element, "class"), 500);
    const rawId = contract.clampText(readAttribute(element, "id"), 120);
    const rawRole = contract.clampText(readAttribute(element, "role"), 80);
    const ancestorClasses = [];
    let current = element?.parentElement || element?.parentNode || null;
    for (let depth = 0; current && depth < MAX_ANCESTORS; depth += 1) {
      ancestorClasses.push(contract.clampText(readAttribute(current, "class"), 240));
      current = current.parentElement || current.parentNode || null;
    }
    return [rawClass, rawId, rawRole, ...ancestorClasses].join(" ");
  }

  function contextTypeFor(element) {
    const tagName = String(element?.tagName || "").toLowerCase();
    const context = contextTextForElement(element);
    if (NON_RENDERED_TAGS.includes(tagName)) return "NON_RENDERED";
    if (/^(header|nav|footer)$/.test(tagName) || GLOBAL_NAV_PATTERN.test(context) || String(readAttribute(element, "role") || "").toLowerCase() === "navigation") {
      return "GLOBAL_NAVIGATION";
    }
    if (RECOMMENDATION_PATTERN.test(context)) return "RECOMMENDATION";
    return "PAGE_CONTENT";
  }

  function inspectElement(element, index, options = {}) {
    const rect = getRect(element);
    const tagName = String(element?.tagName || "node").toLowerCase();
    const fieldSignals = fieldSignalsFor(element);
    const semanticHints = semanticHintsFor(element, fieldSignals);
    const visibility = inspectVisibility(element, options.documentRef);
    const text = readElementText(element);
    return {
      evidenceId: "E" + String(index).padStart(3, "0"),
      originalIndex: index,
      tagName,
      role: contract.clampText(readAttribute(element, "role"), 40),
      tokens: elementTokens(element),
      classTokens: classTokenEvidence(element),
      attributeNames: attributeNames(element),
      visible: visibility.cssRendered,
      visibleMeaning: "cssRendered",
      visibility,
      rect: {
        width: rect ? toFiniteNumber(rect.width) : null,
        height: rect ? toFiniteNumber(rect.height) : null,
        top: rect ? toFiniteNumber(rect.top) : null,
        left: rect ? toFiniteNumber(rect.left) : null
      },
      textLength: text.length,
      textShape: textShape(text),
      childImageCount: childImageCount(element),
      fieldSignals,
      semanticHints,
      contextType: contextTypeFor(element),
      ancestors: ancestorSummary(element)
    };
  }

  function collectElements(documentRef) {
    if (!documentRef || typeof documentRef.querySelectorAll !== "function") {
      return {
        elements: [],
        totalCount: 0,
        examinedCount: 0,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: false
      };
    }
    if (typeof documentRef.createTreeWalker === "function" && (documentRef.documentElement || documentRef.body)) {
      try {
        const elements = [];
        const rootNode = documentRef.documentElement || documentRef.body;
        const showElement = root.NodeFilter?.SHOW_ELEMENT || 1;
        const walker = documentRef.createTreeWalker(rootNode, showElement);
        let current = rootNode;
        let totalCount = 0;
        while (current) {
          totalCount += 1;
          if (elements.length < MAX_TRAVERSAL_ELEMENTS) {
            elements.push(current);
          }
          if (elements.length >= MAX_TRAVERSAL_ELEMENTS) {
            const hasMore = Boolean(walker.nextNode());
            return {
              elements,
              totalCount: totalCount + (hasMore ? 1 : 0),
              examinedCount: elements.length,
              traversalBudget: MAX_TRAVERSAL_ELEMENTS,
              traversalTruncated: hasMore
            };
          }
          current = walker.nextNode();
        }
        return {
          elements,
          totalCount,
          examinedCount: elements.length,
          traversalBudget: MAX_TRAVERSAL_ELEMENTS,
          traversalTruncated: false
        };
      } catch (_error) {
        // Fall back to querySelectorAll for fixture documents or restricted DOMs.
      }
    }
    try {
      const allElements = Array.from(documentRef.querySelectorAll("*")).filter(Boolean);
      const elements = allElements.slice(0, MAX_TRAVERSAL_ELEMENTS);
      return {
        elements,
        totalCount: allElements.length,
        examinedCount: elements.length,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: allElements.length > MAX_TRAVERSAL_ELEMENTS
      };
    } catch (_error) {
      return {
        elements: [],
        totalCount: 0,
        examinedCount: 0,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: false
      };
    }
  }

  function incrementCounter(map, reason) {
    const key = contract.clampText(reason, 80) || "UNKNOWN";
    map[key] = (map[key] || 0) + 1;
  }

  function sectionExcludedReasons(item, section) {
    const reasons = [];
    if (!item.visibility.cssRendered) {
      reasons.push(...item.visibility.hiddenReasons);
    }
    if (item.contextType === "NON_RENDERED") {
      reasons.push("NON_RENDERED_TAG");
    }
    if (item.contextType === "GLOBAL_NAVIGATION") {
      reasons.push("GLOBAL_NAVIGATION");
    }
    if (item.contextType === "RECOMMENDATION") {
      reasons.push("RECOMMENDATION");
    }
    const context = [
      item.tokens.join(" "),
      item.classTokens.map((entry) => entry.token).join(" "),
      item.ancestors.map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      item.attributeNames.join(" "),
      rawDiagnosticContextForElement(item.elementRef)
    ].join(" ");
    if (section === "reviews" && REVIEW_IDENTITY_PATTERN.test(context)) {
      reasons.push("COMMENT_IDENTITY");
    }
    return Array.from(new Set(reasons));
  }

  function sectionScore(item, section) {
    let score = 0;
    if (item.visibility.cssRendered) score += 30;
    if (item.visibility.inViewport) score += 8;
    if (item.textLength > 0) score += Math.min(12, Math.ceil(item.textLength / 20));
    if (item.childImageCount > 0) score += Math.min(6, item.childImageCount);
    if (item.semanticHints.length > 0) score += item.semanticHints.length * 6;
    if (item.contextType === "PAGE_CONTENT") score += 12;
    if (section === "productInfo" && item.semanticHints.includes("PRODUCT_TITLE_CANDIDATE")) score += 18;
    if (section === "productInfo" && item.semanticHints.includes("PRICE_MARKER")) score += 16;
    if (section === "params" && item.semanticHints.includes("PARAMS_HEADING")) score += 18;
    if (section === "reviews" && item.semanticHints.includes("REVIEWS_HEADING")) score += 18;
    return score;
  }

  function evidenceCandidateType(item, section) {
    const mapping = {
      productInfo: [
        ["PRODUCT_TITLE_CANDIDATE", "PRODUCT_TITLE"],
        ["PRICE_MARKER", "CURRENT_PRICE_OR_PRICE_AREA"],
        ["ORIGINAL_PRICE_MARKER", "ORIGINAL_PRICE_AREA"],
        ["SALES_MARKER", "SALES_AREA"],
        ["STORE_MARKER", "STORE_AREA"],
        ["STOCK_MARKER", "STOCK_AREA"]
      ],
      params: [
        ["PARAMS_HEADING", "PARAMS_AREA"],
        ["PARAM_NAME_CANDIDATE", "PARAM_NAME"],
        ["PARAM_VALUE_CANDIDATE", "PARAM_VALUE"]
      ],
      reviews: [
        ["REVIEWS_HEADING", "REVIEWS_AREA"],
        ["REVIEWS_SUMMARY", "REVIEWS_SUMMARY"],
        ["RATING_MARKER", "RATING_AREA"],
        ["REVIEW_ITEM_CANDIDATE", "REVIEW_ITEM_BOUNDARY"]
      ]
    };
    const pair = (mapping[section] || []).find(([hint]) => item.semanticHints.includes(hint));
    return pair ? pair[1] : "STRUCTURAL_CANDIDATE";
  }

  function toEvidence(item, section, rank) {
    const text = readElementText(item.elementRef);
    return {
      evidenceId: section + "-" + String(rank).padStart(3, "0"),
      sourceIndex: item.originalIndex,
      section,
      candidateType: evidenceCandidateType(item, section),
      tagName: item.tagName,
      role: item.role,
      tokens: item.tokens,
      classTokens: item.classTokens,
      attributeNames: item.attributeNames,
      visibility: item.visibility,
      visible: item.visibility.cssRendered,
      visibleMeaning: "cssRendered",
      rect: item.rect,
      textLength: item.textLength,
      opaqueTextFingerprint: opaqueTextFingerprint(text),
      textShape: item.textShape,
      semanticHints: item.semanticHints,
      childImageCount: item.childImageCount,
      score: item.score,
      inclusionReasons: [
        item.visibility.cssRendered ? "CSS_RENDERED" : "",
        item.visibility.inViewport ? "IN_VIEWPORT" : "OUT_OF_VIEWPORT",
        item.semanticHints.length > 0 ? "SEMANTIC_HINTS" : "STRUCTURAL_SIGNAL"
      ].filter(Boolean),
      fieldSignals: item.fieldSignals,
      contextType: item.contextType,
      ancestors: item.ancestors
    };
  }

  function buildSectionEvidence(collection, documentRef) {
    const inspected = collection.elements.map((element, index) => ({
      ...inspectElement(element, index + 1, { documentRef }),
      elementRef: element
    }));
    const sections = {};
    Object.keys(SECTION_DEFINITIONS).forEach((section) => {
      const matches = inspected.filter((item) => item.fieldSignals.includes(section));
      const excludedByReason = {};
      const included = [];
      matches.forEach((item) => {
        const excludedReasons = sectionExcludedReasons(item, section);
        if (excludedReasons.length > 0) {
          excludedReasons.forEach((reason) => incrementCounter(excludedByReason, reason));
          return;
        }
        included.push({
          ...item,
          score: sectionScore(item, section)
        });
      });
      const sorted = included
        .sort((left, right) => {
          if (right.score !== left.score) return right.score - left.score;
          if (Number(right.visibility.cssRendered) !== Number(left.visibility.cssRendered)) return Number(right.visibility.cssRendered) - Number(left.visibility.cssRendered);
          if (Number(right.visibility.inViewport) !== Number(left.visibility.inViewport)) return Number(right.visibility.inViewport) - Number(left.visibility.inViewport);
          return left.originalIndex - right.originalIndex;
        });
      const evidence = sorted
        .slice(0, MAX_SECTION_EVIDENCE)
        .map((item, index) => toEvidence(item, section, index + 1));
      sections[section] = {
        status: contract.SECTION_STATUS.NOT_CALIBRATED,
        reasonCode: "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
        examinedCount: inspected.length,
        candidateCount: matches.length,
        candidateElementCount: matches.length,
        renderedCount: matches.filter((item) => item.visibility.cssRendered).length,
        inViewportCount: matches.filter((item) => item.visibility.inViewport).length,
        hiddenCount: matches.filter((item) => !item.visibility.cssRendered).length,
        exportedCount: evidence.length,
        truncated: sorted.length > MAX_SECTION_EVIDENCE,
        traversalTruncated: collection.traversalTruncated,
        traversalRisk: collection.traversalTruncated ? "SECTION_MAY_BE_INCOMPLETE" : "",
        excludedCount: matches.length - included.length,
        excludedByReason,
        visibleCandidateElementCount: matches.filter((item) => item.visibility.cssRendered).length,
        visibleCandidateElementMeaning: "cssRendered",
        evidence
      };
    });
    return { sections, inspected };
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
    const collection = collectElements(documentRef);
    const sectionEvidence = buildSectionEvidence(collection, documentRef);
    const sections = sectionEvidence.sections;
    const inspected = sectionEvidence.inspected;
    const generatedAt = (options.now instanceof Date ? options.now : new Date()).toISOString();
    const report = {
      reportType: REPORT_TYPE,
      schema_version: 2,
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
        totalElementCount: collection.totalCount,
        examinedCount: collection.examinedCount,
        traversalBudget: collection.traversalBudget,
        traversalTruncated: collection.traversalTruncated,
        exportEvidenceBudget: MAX_EXPORT_EVIDENCE,
        renderedCount: inspected.filter((item) => item.visibility.cssRendered).length,
        inViewportCount: inspected.filter((item) => item.visibility.inViewport).length,
        hiddenCount: inspected.filter((item) => !item.visibility.cssRendered).length,
        exportedCount: Object.values(sections).reduce((sum, section) => sum + (Number(section.exportedCount) || 0), 0)
      },
      sections,
      privacy: {
        max_traversal_elements: MAX_TRAVERSAL_ELEMENTS,
        max_export_evidence: MAX_EXPORT_EVIDENCE,
        max_section_evidence: MAX_SECTION_EVIDENCE,
        token_limit: MAX_TOKENS,
        ancestor_depth_limit: MAX_ANCESTORS,
        text_policy: "length_shape_opaque_fingerprint_and_enum_hints_no_full_text"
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
