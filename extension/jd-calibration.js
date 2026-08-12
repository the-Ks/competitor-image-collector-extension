(function attachProject012JdCalibration(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012JdCalibration = api;
    if (root.document && root.chrome?.runtime?.onMessage) {
      api.registerContentBridge(root.chrome);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const BRIDGE_NAME = "PROJECT_012_JD_DOM_CALIBRATION_BRIDGE";
  const BRIDGE_VERSION = "2026-08-10.1";
  const BRIDGE_KEY = "__project012JdDomCalibrationBridge";
  const PING_MESSAGE_TYPE = "PROJECT_012_JD_CALIBRATION_PING";
  const CALIBRATE_MESSAGE_TYPE = "PROJECT_012_JD_CALIBRATION_COLLECT";
  const REQUEST_MESSAGE_TYPE = "PROJECT_012_REQUEST_JD_CALIBRATION";
  const EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_JD_CALIBRATION_REPORT";
  const PAGE_STATUS_MESSAGE_TYPE = "PROJECT_012_GET_PAGE_STATUS";
  const CONTENT_BRIDGE_FILES = Object.freeze(["jd-calibration.js"]);
  const STAGE = "M3-C.1A_JD_READONLY_DOM_CALIBRATION";
  const REPORT_TYPE = "PROJECT_012_JD_DOM_CALIBRATION_REPORT";
  const MAX_CANDIDATES = 120;
  const MAX_CLASS_TOKENS = 8;
  const MAX_ANCESTORS = 4;
  const FORBIDDEN_PRIVACY_PATTERN = /cookie|localStorage|sessionStorage|indexedDB|authorization|password|passwd|secret|bearer|access[_-]?token|auth[_-]?token|innerHTML|outerHTML|document\.body|fullHtml|pageText/i;

  function getErrorMessage(error) {
    if (!error) {
      return "";
    }
    if (typeof error === "string") {
      return error;
    }
    return typeof error.message === "string" ? error.message : String(error);
  }

  function createJdCalibrationError(code, userMessage, diagnostic) {
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = getErrorMessage(diagnostic).trim();
    return error;
  }

  function toErrorResponse(error) {
    return {
      ok: false,
      code: error?.code || "JD_CALIBRATION_FAILED",
      error: error?.userMessage || "京东只读校准失败。",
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
    return /Cannot access contents of url|Extension manifest must request permission|host permission|permissions/i.test(getErrorMessage(error));
  }

  function sanitizeText(value, maxLength = 80) {
    return String(value || "")
      .replace(/[\u0000-\u001f]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength);
  }

  function isStableToken(token) {
    const value = String(token || "").trim();
    if (value.length < 2 || value.length > 32) {
      return false;
    }
    if (/^[a-f0-9]{8,}$/i.test(value)) {
      return false;
    }
    const digits = (value.match(/\d/g) || []).length;
    if (digits > 4 || digits / value.length > 0.35) {
      return false;
    }
    if (!/^[a-z][a-z0-9_-]*$/i.test(value)) {
      return false;
    }
    return true;
  }

  function stableTokens(value, limit = MAX_CLASS_TOKENS) {
    return Array.from(new Set(String(value || "").split(/\s+/).filter(isStableToken))).slice(0, limit);
  }

  function hashExactValue(value) {
    let hash = 2166136261;
    const text = String(value || "");
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return "fnv1a-" + (hash >>> 0).toString(16).padStart(8, "0");
  }

  function getAttribute(element, name) {
    return element && typeof element.getAttribute === "function" ? element.getAttribute(name) : null;
  }

  function getPositiveNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
  }

  function extensionFromPath(pathname) {
    const match = String(pathname || "").toLowerCase().match(/\.([a-z0-9]{1,5})$/);
    return match ? match[1] : "unknown";
  }

  function generalizePathname(pathname) {
    const parts = String(pathname || "/").split("/").filter(Boolean);
    if (parts.length === 0) {
      return "/";
    }
    return "/" + parts.slice(0, 8).map((part) => {
      const decoded = sanitizeText(part, 64);
      const extension = extensionFromPath(decoded);
      if (extension !== "unknown") {
        return ":file." + extension;
      }
      if (/^\d+$/.test(decoded)) {
        return ":number";
      }
      if (/^[a-f0-9]{8,}$/i.test(decoded) || /[a-z]/i.test(decoded) && /\d/.test(decoded) && decoded.length > 10) {
        return ":token";
      }
      return isStableToken(decoded) ? decoded.toLowerCase() : ":segment";
    }).join("/");
  }

  function safeUrlEvidence(rawValue, baseURI) {
    const raw = String(rawValue || "").trim();
    if (!raw) {
      return null;
    }
    if (/^data:image\//i.test(raw)) {
      const formatMatch = raw.match(/^data:image\/([a-z0-9.+-]+)/i);
      return {
        scheme: "data",
        host: "",
        format: formatMatch ? formatMatch[1].toLowerCase() : "unknown",
        pathPattern: "data:image/*",
        queryParamNames: [],
        exactValueHash: hashExactValue(raw)
      };
    }
    let url;
    try {
      url = new URL(raw, baseURI || root.location?.href || "");
    } catch (_error) {
      return null;
    }
    if (!["http:", "https:", "blob:"].includes(url.protocol)) {
      return null;
    }
    return {
      scheme: url.protocol.replace(":", ""),
      host: url.protocol === "blob:" ? "" : url.hostname.toLowerCase(),
      format: extensionFromPath(url.pathname),
      pathPattern: url.protocol === "blob:" ? "blob:*" : generalizePathname(url.pathname),
      queryParamNames: Array.from(url.searchParams.keys())
        .map((name) => sanitizeText(name, 40))
        .filter((name) => name && !FORBIDDEN_PRIVACY_PATTERN.test(name))
        .slice(0, 12),
      exactValueHash: hashExactValue(url.href)
    };
  }

  function getRect(element) {
    try {
      const rect = typeof element?.getBoundingClientRect === "function" ? element.getBoundingClientRect() : null;
      return rect ? {
        width: getPositiveNumber(rect.width),
        height: getPositiveNumber(rect.height),
        top: Number.isFinite(rect.top) ? Math.round(rect.top) : null,
        left: Number.isFinite(rect.left) ? Math.round(rect.left) : null
      } : { width: null, height: null, top: null, left: null };
    } catch (_error) {
      return { width: null, height: null, top: null, left: null };
    }
  }

  function visibilityEvidence(element) {
    const rect = getRect(element);
    const style = getElementStyle(element);
    const hiddenByStyle = Boolean(style && (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0));
    const visibleByRect = Boolean(rect.width && rect.height);
    return {
      visibleByRect,
      hiddenByStyle,
      renderedWidth: rect.width,
      renderedHeight: rect.height,
      pagePosition: rect.top === null ? "unknown" : rect.top < 800 ? "above_fold" : rect.top < 2400 ? "middle" : "lower"
    };
  }

  function getElementStyle(element) {
    try {
      if (root.getComputedStyle) {
        return root.getComputedStyle(element);
      }
    } catch (_error) {
      // Fall through to inline style for deterministic tests and constrained DOMs.
    }
    return element?.style || null;
  }

  function elementSummary(element) {
    return {
      tagName: sanitizeText(element?.tagName || "", 24).toLowerCase(),
      role: sanitizeText(getAttribute(element, "role"), 40) || null,
      classTokens: stableTokens(getAttribute(element, "class")),
      idTokens: stableTokens(getAttribute(element, "id"), 3)
    };
  }

  function ancestorsOf(element) {
    const ancestors = [];
    let current = element?.parentElement || null;
    for (let depth = 0; current && depth < MAX_ANCESTORS; depth += 1) {
      ancestors.push(elementSummary(current));
      current = current.parentElement;
    }
    return ancestors;
  }

  function readImageAttributes(element) {
    const attributes = [];
    const values = [];
    const add = (name, rawValue) => {
      const evidence = safeUrlEvidence(rawValue, element?.ownerDocument?.baseURI || root.location?.href || "");
      if (!evidence) {
        return;
      }
      attributes.push(name);
      values.push({ attributeName: name, url: evidence });
    };
    ["src", "currentSrc", "srcset", "data-src", "data-lazy-img", "data-original", "data-img", "data-url"].forEach((name) => {
      const rawValue = name === "currentSrc" ? element?.currentSrc : getAttribute(element, name);
      if (name === "srcset" && rawValue) {
        String(rawValue).split(",").map((item) => item.trim().split(/\s+/)[0]).filter(Boolean).forEach((item) => add(name, item));
        return;
      }
      add(name, rawValue);
    });
    return { attributes: Array.from(new Set(attributes)), values };
  }

  function inspectImageElement(element, index) {
    const imageAttributes = readImageAttributes(element);
    const visibility = visibilityEvidence(element);
    const summary = elementSummary(element);
    return {
      index,
      tagName: summary.tagName,
      role: summary.role,
      classTokens: summary.classTokens,
      idTokens: summary.idTokens,
      imageAttributeNames: imageAttributes.attributes,
      urlEvidence: imageAttributes.values.slice(0, 4),
      naturalWidth: getPositiveNumber(element?.naturalWidth),
      naturalHeight: getPositiveNumber(element?.naturalHeight),
      renderedWidth: visibility.renderedWidth,
      renderedHeight: visibility.renderedHeight,
      visible: visibility.visibleByRect && !visibility.hiddenByStyle,
      visibility,
      ancestors: ancestorsOf(element)
    };
  }

  function queryAll(documentRef, selector) {
    try {
      return typeof documentRef?.querySelectorAll === "function" ? Array.from(documentRef.querySelectorAll(selector)).filter(Boolean) : [];
    } catch (_error) {
      return [];
    }
  }

  function rawElementTokens(element) {
    return [
      element?.tagName || "",
      getAttribute(element, "id"),
      getAttribute(element, "class"),
      getAttribute(element, "name"),
      getAttribute(element, "type"),
      getAttribute(element, "role"),
      getAttribute(element, "aria-label")
    ].filter(Boolean).join(" ").toLowerCase();
  }

  function limitedVisibleText(element, visibility) {
    if (!visibility.visibleByRect || visibility.hiddenByStyle) {
      return "";
    }
    try {
      const text = String(element?.textContent || element?.innerText || "");
      return text.length > 240 ? "" : text.toLowerCase();
    } catch (_error) {
      return "";
    }
  }

  function isVisibleElement(element) {
    const visibility = visibilityEvidence(element);
    return visibility.visibleByRect && !visibility.hiddenByStyle;
  }

  function hasMeaningfulImageSize(element) {
    const visibility = visibilityEvidence(element);
    const width = visibility.renderedWidth || getPositiveNumber(element?.naturalWidth) || 0;
    const height = visibility.renderedHeight || getPositiveNumber(element?.naturalHeight) || 0;
    return isVisibleElement(element) && width >= 80 && height >= 80;
  }

  function isOverlayLike(element, visibility) {
    const style = getElementStyle(element);
    const position = String(style?.position || "").toLowerCase();
    const width = visibility.renderedWidth || 0;
    const height = visibility.renderedHeight || 0;
    const area = width * height;
    const viewportWidth = getPositiveNumber(root.innerWidth) || 1280;
    const viewportHeight = getPositiveNumber(root.innerHeight) || 720;
    const viewportArea = viewportWidth * viewportHeight;
    const top = getRect(element).top;
    const nearViewportTop = top === null || top <= 220;
    return Boolean(
      visibility.visibleByRect &&
      !visibility.hiddenByStyle &&
      nearViewportTop &&
      (
        (/fixed|sticky/.test(position) && width >= 240 && height >= 120) ||
        (area >= viewportArea * 0.22) ||
        (width >= 480 && height >= 260)
      )
    );
  }

  function collectProductEvidence(documentRef) {
    const imageElements = queryAll(documentRef, "img, source");
    const structureElements = queryAll(documentRef, "h1, h2, h3, span, div, section, article, button, input, a").slice(0, 500);
    const productStructurePattern = /(sku|price|summary|choose|buy|cart|title|name|iteminfo|item-info|product|preview|gallery|spec|crumb|shop)/i;
    const visibleProductImageCount = imageElements.filter((element) => hasMeaningfulImageSize(element)).length;
    const visibleProductStructureCount = structureElements.filter((element) => (
      isVisibleElement(element) && productStructurePattern.test(rawElementTokens(element))
    )).length;
    return {
      hasCoreProductEvidence: visibleProductImageCount >= 1 && visibleProductStructureCount >= 2,
      visibleProductImageCount,
      visibleProductStructureCount
    };
  }

  function assessRiskState(documentRef = root.document, locationRef = root.location) {
    const host = String(locationRef?.hostname || "").toLowerCase();
    const pathname = String(locationRef?.pathname || "").toLowerCase();
    const reasonCodes = [];
    const productEvidence = collectProductEvidence(documentRef);
    const signalCounts = {
      visibleProductImageCount: productEvidence.visibleProductImageCount,
      visibleProductStructureCount: productEvidence.visibleProductStructureCount,
      visibleChallengeSignalCount: 0,
      hiddenChallengeSignalCount: 0,
      visibleLoginTakeoverSignalCount: 0,
      blockingOverlaySignalCount: 0
    };
    const loginTakeoverUrl = (
      /(^|\.)passport\.jd\.com$/.test(host) ||
      /\/(login|passport)(\/|\.|$)/i.test(pathname)
    );
    const challengeUrl = /\/(captcha|verify|risk)(\/|\.|$)/i.test(pathname);
    if (loginTakeoverUrl || challengeUrl) {
      return {
        state: "LOGIN_OR_RISK_LIMITED",
        reasonCodes: [loginTakeoverUrl ? "LOGIN_TAKEOVER_PAGE" : "CHALLENGE_PAGE_URL"],
        signalCounts
      };
    }

    const riskElements = queryAll(documentRef, "form, input, iframe, div, section, dialog, article, main, aside").slice(0, 500);
    const challengeTokenPattern = /(captcha|verify|verification|validator|slider|risk|challenge|safe-?verify)/i;
    const challengeTextPattern = /(验证码|安全验证|滑块验证|拖动滑块|访问频繁|风险验证|安全校验|人机验证)/i;
    const loginTakeoverTokenPattern = /(passport|login-form|loginbox|login-box|qr-login|account-login|pwd-login|password-login)/i;
    riskElements.forEach((element) => {
      const visibility = visibilityEvidence(element);
      const visible = visibility.visibleByRect && !visibility.hiddenByStyle;
      const tokens = rawElementTokens(element);
      const text = limitedVisibleText(element, visibility);
      const hasChallengeSignal = challengeTokenPattern.test(tokens) || challengeTextPattern.test(text);
      const hasLoginTakeoverSignal = loginTakeoverTokenPattern.test(tokens) || (element?.tagName === "INPUT" && /password/i.test(getAttribute(element, "type")));
      if (hasChallengeSignal && visible) {
        signalCounts.visibleChallengeSignalCount += 1;
        const overlayLike = isOverlayLike(element, visibility);
        const visibleChallengeBody = (visibility.renderedWidth || 0) >= 180 && (visibility.renderedHeight || 0) >= 80;
        if (overlayLike) {
          signalCounts.blockingOverlaySignalCount += 1;
          reasonCodes.push("BLOCKING_CHALLENGE_OVERLAY");
        } else if (!productEvidence.hasCoreProductEvidence && visibleChallengeBody) {
          reasonCodes.push("VISIBLE_CHALLENGE_BODY");
        }
      } else if (hasChallengeSignal && !visible) {
        signalCounts.hiddenChallengeSignalCount += 1;
      }
      if (hasLoginTakeoverSignal && visible) {
        signalCounts.visibleLoginTakeoverSignalCount += 1;
        if (!productEvidence.hasCoreProductEvidence && (visibility.renderedWidth || 0) >= 180 && (visibility.renderedHeight || 0) >= 80) {
          reasonCodes.push("VISIBLE_LOGIN_TAKEOVER");
        }
      }
    });
    return {
      state: reasonCodes.length ? "LOGIN_OR_RISK_LIMITED" : "NONE_DETECTED",
      reasonCodes: Array.from(new Set(reasonCodes)),
      signalCounts
    };
  }

  function detectRiskState(documentRef = root.document, locationRef = root.location) {
    try {
      return assessRiskState(documentRef, locationRef).state;
    } catch (_error) {
      return "UNKNOWN";
    }
  }

  function getPathnamePattern(locationRef = root.location) {
    return generalizePathname(locationRef?.pathname || "/");
  }

  function summarizeGroups(candidates) {
    const groups = new Map();
    candidates.forEach((candidate) => {
      const key = [
        candidate.tagName,
        candidate.classTokens.slice(0, 3).join("."),
        candidate.ancestors.flatMap((ancestor) => ancestor.classTokens.slice(0, 2)).slice(0, 4).join(".")
      ].filter(Boolean).join("|") || "unclassified";
      const current = groups.get(key) || {
        keyHash: hashExactValue(key),
        count: 0,
        visibleCount: 0,
        classTokens: [],
        ancestorTokens: [],
        attributeNames: []
      };
      current.count += 1;
      if (candidate.visible) {
        current.visibleCount += 1;
      }
      current.classTokens = Array.from(new Set(current.classTokens.concat(candidate.classTokens))).slice(0, 12);
      current.ancestorTokens = Array.from(new Set(current.ancestorTokens.concat(candidate.ancestors.flatMap((ancestor) => ancestor.classTokens)))).slice(0, 16);
      current.attributeNames = Array.from(new Set(current.attributeNames.concat(candidate.imageAttributeNames))).slice(0, 12);
      groups.set(key, current);
    });
    return Array.from(groups.values()).sort((a, b) => b.count - a.count).slice(0, 20);
  }

  function validateReportPrivacy(report) {
    const json = JSON.stringify(report);
    const violations = [];
    if (FORBIDDEN_PRIVACY_PATTERN.test(json)) {
      violations.push("forbidden-sensitive-keyword");
    }
    if (/https?:\/\/[^"\s]+[?#][^"\s]+/.test(json)) {
      violations.push("complete-url-with-query-or-fragment");
    }
    if (/<\/?[a-z][\s\S]*>/i.test(json)) {
      violations.push("html-fragment");
    }
    return {
      ok: violations.length === 0,
      violations
    };
  }

  function buildCalibrationReport(documentRef = root.document, locationRef = root.location, options = {}) {
    if (!documentRef || typeof documentRef.querySelectorAll !== "function") {
      throw createJdCalibrationError("INSUFFICIENT_STRUCTURE_EVIDENCE", "当前京东页面结构证据不足，请更换正常商品页后重试。");
    }
    const riskAssessment = assessRiskState(documentRef, locationRef);
    const riskState = riskAssessment.state;
    if (riskState === "LOGIN_OR_RISK_LIMITED") {
      throw createJdCalibrationError(
        "JD_RISK_CONTROL_DETECTED",
        "当前京东页面可能处于登录、验证或风控状态，已停止只读校准。",
        "risk_state=" + riskState + "; reason_codes=" + riskAssessment.reasonCodes.join("|") + "; signal_counts=" + JSON.stringify(riskAssessment.signalCounts)
      );
    }
    const images = Array.from(documentRef.querySelectorAll("img, source")).filter(Boolean);
    const truncated = images.length > MAX_CANDIDATES;
    const candidates = images.slice(0, MAX_CANDIDATES).map((element, index) => inspectImageElement(element, index + 1));
    const visibleCount = candidates.filter((candidate) => candidate.visible).length;
    const report = {
      reportType: REPORT_TYPE,
      schema_version: 1,
      stage: STAGE,
      extension_version: options.extensionVersion || "0.1.0",
      generated_at: (options.now instanceof Date ? options.now : new Date()).toISOString(),
      page: {
        page_type: "JD_PRODUCT_UNCALIBRATED",
        host: sanitizeText(locationRef?.hostname || "", 80),
        pathname_pattern: getPathnamePattern(locationRef),
        permission_state: options.permissionState || "GRANTED",
        calibration_state: "READY_FOR_EXPORT",
        risk_state: riskState,
        risk_reason_codes: riskAssessment.reasonCodes,
        risk_signal_counts: riskAssessment.signalCounts
      },
      calibration: {
        target_valid_sample_count: 3,
        valid_sample_count: 0,
        real_selector_frozen: false
      },
      frames: {
        iframe_count: typeof documentRef.querySelectorAll === "function" ? Array.from(documentRef.querySelectorAll("iframe")).length : 0,
        frame_scope: "current_document_only"
      },
      image_candidate_counts: {
        total_image_elements: images.length,
        sampled_count: candidates.length,
        visible_count: visibleCount
      },
      candidate_groups: summarizeGroups(candidates),
      image_candidates: candidates,
      privacy: {
        truncated,
        max_candidates: MAX_CANDIDATES,
        class_token_limit: MAX_CLASS_TOKENS,
        ancestor_depth_limit: MAX_ANCESTORS
      }
    };
    report.privacy.validation = validateReportPrivacy(report);
    if (!report.privacy.validation.ok) {
      throw createJdCalibrationError("JD_PRIVACY_VALIDATION_FAILED", "京东校准报告隐私校验未通过。", report.privacy.validation.violations.join(", "));
    }
    return report;
  }

  function validatePingResponse(response) {
    if (response?.ok === true && response.bridge === BRIDGE_NAME) {
      return response;
    }
    throw createJdCalibrationError("JD_BRIDGE_UNREACHABLE", "京东只读校准桥未响应。", "PING returned no valid bridge response.");
  }

  function sendTabMessage(tabId, message, chromeApi) {
    if (!chromeApi?.tabs?.sendMessage) {
      return Promise.reject(createJdCalibrationError("JD_BRIDGE_UNREACHABLE", "当前 Chrome 不支持页面消息通信。"));
    }
    return invokeChromeMethod(
      chromeApi.tabs.sendMessage.bind(chromeApi.tabs),
      [tabId, message],
      chromeApi.runtime
    );
  }

  async function pingContentBridge(tabId, chromeApi) {
    return validatePingResponse(await sendTabMessage(tabId, { type: PING_MESSAGE_TYPE }, chromeApi));
  }

  async function injectContentBridge(tabId, chromeApi) {
    if (!chromeApi?.scripting?.executeScript) {
      throw createJdCalibrationError("JD_INJECTION_FAILED", "当前扩展上下文不支持京东只读校准。");
    }
    try {
      await invokeChromeMethod(
        chromeApi.scripting.executeScript.bind(chromeApi.scripting),
        [{ target: { tabId }, files: Array.from(CONTENT_BRIDGE_FILES) }],
        chromeApi.runtime
      );
    } catch (error) {
      if (isPermissionError(error)) {
        throw createJdCalibrationError("JD_PERMISSION_MISSING", "当前为京东商品页，需要先授权只读校准。", error);
      }
      throw createJdCalibrationError("JD_INJECTION_FAILED", "京东只读校准桥注入失败。", error);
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
      throw createJdCalibrationError("JD_BRIDGE_UNREACHABLE", "京东只读校准桥注入后仍不可达。", error);
    }
  }

  async function calibrateTab(chromeApi, tab) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createJdCalibrationError("TAB_NOT_FOUND", "没有可校准的当前活动页面。");
    }
    await ensureContentBridge(tab.id, chromeApi);
    const response = await sendTabMessage(tab.id, { type: CALIBRATE_MESSAGE_TYPE }, chromeApi);
    if (response?.ok === true && response.report) {
      return response.report;
    }
    throw createJdCalibrationError(
      response?.code || "JD_CALIBRATION_FAILED",
      response?.error || "京东只读校准失败。",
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
      if (!message || (message.type !== PING_MESSAGE_TYPE && message.type !== CALIBRATE_MESSAGE_TYPE)) {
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

  return {
    BRIDGE_KEY,
    BRIDGE_NAME,
    BRIDGE_VERSION,
    CALIBRATE_MESSAGE_TYPE,
    CONTENT_BRIDGE_FILES,
    EXPORT_MESSAGE_TYPE,
    PAGE_STATUS_MESSAGE_TYPE,
    PING_MESSAGE_TYPE,
    REPORT_TYPE,
    REQUEST_MESSAGE_TYPE,
    STAGE,
    buildCalibrationReport,
    calibrateTab,
    createJdCalibrationError,
    assessRiskState,
    detectRiskState,
    generalizePathname,
    hashExactValue,
    isStableToken,
    registerContentBridge,
    safeUrlEvidence,
    stableTokens,
    toErrorResponse,
    validateReportPrivacy
  };
});
