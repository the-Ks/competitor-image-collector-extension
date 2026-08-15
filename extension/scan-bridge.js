(function attachProject012ScanBridge(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012ScanBridge = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCAN_MESSAGE_TYPE = "PROJECT_012_SCAN_PAGE";
  const PING_MESSAGE_TYPE = "PROJECT_012_CONTENT_BRIDGE_PING";
  const BRIDGE_NAME = "PROJECT_012_CONTENT_BRIDGE";
  const DEFAULT_BRIDGE_RETRY_DELAYS_MS = Object.freeze([0, 250, 500, 1000]);
  const CONTENT_BRIDGE_FILES = Object.freeze([
    "core.js",
    "platform.js",
    "structured-adapter.js",
    "adapters.js",
    "taobao-adapter.js",
    "tmall-adapter.js",
    "jd-selector-profile.js",
    "jd-adapter.js",
    "content-bridge.js"
  ]);

  function getErrorMessage(error) {
    if (!error) {
      return "";
    }
    if (typeof error === "string") {
      return error;
    }
    return typeof error.message === "string" ? error.message : String(error);
  }

  function createScanBridgeError(code, userMessage, diagnostic) {
    const detail = getErrorMessage(diagnostic).trim();
    const message = userMessage + "（" + code + "）" + (detail ? " 诊断：" + detail : "");
    const error = new Error(message);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = detail;
    return error;
  }

  function toErrorResponse(error) {
    const code = error?.code || "SCAN_FAILED";
    const diagnostic = typeof error?.diagnosticMessage === "string" && error.diagnosticMessage
      ? error.diagnosticMessage
      : code === "SCAN_FAILED"
        ? getErrorMessage(error)
        : "";
    return {
      ok: false,
      code,
      error: typeof error?.userMessage === "string" && error.userMessage
        ? error.userMessage
        : "当前页面扫描失败。",
      diagnostic
    };
  }

  function isNoReceivingEndError(error) {
    return /Receiving end does not exist|Could not establish connection|message port closed before a response/i.test(getErrorMessage(error));
  }

  function normalizeRetryDelays(options) {
    const source = Array.isArray(options?.bridgeRetryDelaysMs)
      ? options.bridgeRetryDelaysMs
      : Array.isArray(options?.retryDelaysMs)
        ? options.retryDelaysMs
        : DEFAULT_BRIDGE_RETRY_DELAYS_MS;
    const normalized = source
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value >= 0)
      .slice(0, 4);
    return normalized.length > 0 ? normalized : [0];
  }

  function waitForRetryDelay(delayMs, options = {}) {
    if (!delayMs) {
      return Promise.resolve();
    }
    if (typeof options.sleep === "function") {
      return options.sleep(delayMs);
    }
    const scheduler = typeof setTimeout === "function" ? setTimeout : null;
    if (!scheduler) {
      return Promise.resolve();
    }
    return new Promise((resolve) => scheduler(resolve, delayMs));
  }

  function isActiveTabAccessError(error) {
    return /Cannot access contents of url|Extension manifest must request permission|activeTab|host permission|permissions/i.test(getErrorMessage(error));
  }

  function isRestrictedInjectionError(error) {
    return /Cannot access a chrome:\/\/ URL|Cannot access contents of url "chrome:|extensions gallery cannot be scripted|chrome-extension:|edge:\/\//i.test(getErrorMessage(error));
  }

  function isRestrictedPage(url) {
    if (!url) {
      return false;
    }
    return /^(chrome|edge|about|chrome-extension|view-source|devtools):/i.test(String(url));
  }

  function normalizeBridgeFailure(response, fallbackCode, fallbackMessage) {
    const code = typeof response?.code === "string" && response.code.trim()
      ? response.code.trim()
      : fallbackCode;
    const errorMessage = response?.error || response?.message || fallbackMessage;
    if (code === "BRIDGE_DEPENDENCY_MISSING") {
      const missing = Array.isArray(response?.missingDependencies) && response.missingDependencies.length > 0
        ? " 缺失依赖：" + response.missingDependencies.join(", ")
        : "";
      return createScanBridgeError(code, "页面扫描桥依赖缺失。", String(errorMessage || "") + missing);
    }
    if (code === "SCAN_FAILED") {
      return createScanBridgeError(code, "当前页面扫描失败。", errorMessage);
    }
    return createScanBridgeError(code, fallbackMessage, errorMessage);
  }

  function validatePingResponse(response) {
    if (response && response.ok === true && response.bridge === BRIDGE_NAME) {
      return response;
    }
    if (response && response.ok === false) {
      throw normalizeBridgeFailure(response, "BRIDGE_UNREACHABLE", "页面扫描桥握手失败。");
    }
    throw createScanBridgeError("BRIDGE_UNREACHABLE", "页面扫描桥未响应握手。", "PING returned no valid bridge response.");
  }

  function validateScanResponse(response) {
    if (response && response.ok === true && response.collection) {
      return response.collection;
    }
    if (response && response.ok === false) {
      throw normalizeBridgeFailure(response, "SCAN_FAILED", "当前页面扫描失败。");
    }
    throw createScanBridgeError("SCAN_FAILED", "当前页面未返回有效扫描结果。", "SCAN returned no collection.");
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

  async function injectContentBridge(tabId, chromeApi) {
    if (!chromeApi?.scripting?.executeScript) {
      throw createScanBridgeError("INJECTION_FAILED", "当前扩展上下文不支持按需注入页面扫描桥。");
    }
    try {
      await invokeChromeMethod(
        chromeApi.scripting.executeScript.bind(chromeApi.scripting),
        [{
          target: { tabId },
          files: Array.from(CONTENT_BRIDGE_FILES)
        }],
        chromeApi.runtime
      );
    } catch (error) {
      if (isRestrictedInjectionError(error)) {
        throw createScanBridgeError("RESTRICTED_URL", "当前页面不支持扫描。", error);
      }
      if (isActiveTabAccessError(error)) {
        throw createScanBridgeError(
          "ACTIVE_TAB_ACCESS_MISSING",
          "当前页面暂未获得按需扫描授权。请点击扩展工具栏图标授权当前页面后再扫描。",
          error
        );
      }
      throw createScanBridgeError("INJECTION_FAILED", "页面扫描桥注入失败。", error);
    }
  }

  function sendTabMessage(tabId, message, chromeApi) {
    if (!chromeApi?.tabs?.sendMessage) {
      return Promise.reject(createScanBridgeError("BRIDGE_UNREACHABLE", "当前 Chrome 不支持页面消息通信。"));
    }
    return invokeChromeMethod(
      chromeApi.tabs.sendMessage.bind(chromeApi.tabs),
      [tabId, message],
      chromeApi.runtime
    );
  }

  async function pingContentBridge(tabId, chromeApi) {
    const response = await sendTabMessage(tabId, { type: PING_MESSAGE_TYPE }, chromeApi);
    return validatePingResponse(response);
  }

  async function ensureContentBridge(tabId, chromeApi, options = {}) {
    try {
      return await pingContentBridge(tabId, chromeApi);
    } catch (error) {
      if (!isNoReceivingEndError(error)) {
        throw error;
      }
    }
    await injectContentBridge(tabId, chromeApi);
    const delays = normalizeRetryDelays(options);
    let lastError = null;
    for (let attempt = 0; attempt < delays.length; attempt += 1) {
      await waitForRetryDelay(delays[attempt], options);
      try {
        return await pingContentBridge(tabId, chromeApi);
      } catch (error) {
        lastError = error;
        if (!isNoReceivingEndError(error)) {
          throw error;
        }
      }
    }
    throw createScanBridgeError("BRIDGE_UNREACHABLE", "正在连接当前页面，请稍后重试读取。", lastError || "content bridge retry exhausted");
  }

  async function scanTab(chromeApi, tab, options = {}) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createScanBridgeError("TAB_NOT_FOUND", "没有可扫描的当前活动页面。");
    }
    if (isRestrictedPage(tab.url)) {
      throw createScanBridgeError("RESTRICTED_URL", "当前页面不支持扫描。", tab.url);
    }
    await ensureContentBridge(tab.id, chromeApi, options);
    let response;
    try {
      response = await sendTabMessage(tab.id, { type: SCAN_MESSAGE_TYPE }, chromeApi);
    } catch (error) {
      if (isNoReceivingEndError(error)) {
        throw createScanBridgeError("BRIDGE_UNREACHABLE", "页面扫描桥扫描请求不可达。", error);
      }
      throw createScanBridgeError("SCAN_FAILED", "当前页面扫描失败。", error);
    }
    const collection = validateScanResponse(response);
    return {
      ...collection,
      tabId: tab.id,
      pageTitle: collection.pageTitle || tab.title || "",
      pageUrl: collection.pageUrl || tab.url || ""
    };
  }

  return {
    BRIDGE_NAME,
    CONTENT_BRIDGE_FILES,
    DEFAULT_BRIDGE_RETRY_DELAYS_MS,
    PING_MESSAGE_TYPE,
    SCAN_MESSAGE_TYPE,
    createScanBridgeError,
    ensureContentBridge,
    getErrorMessage,
    injectContentBridge,
    invokeChromeMethod,
    isNoReceivingEndError,
    isRestrictedPage,
    pingContentBridge,
    scanTab,
    sendTabMessage,
    toErrorResponse
  };
});
