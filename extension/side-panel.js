(function attachProject012SidePanel(root) {
  const sidebar = typeof module !== "undefined" && module.exports
    ? require("./sidebar.js")
    : root.Project012Sidebar;
  const SCAN_MESSAGE_TYPE = "PROJECT_012_SCAN_PAGE";
  const PING_MESSAGE_TYPE = "PROJECT_012_CONTENT_BRIDGE_PING";
  const BRIDGE_NAME = "PROJECT_012_CONTENT_BRIDGE";
  const CONTENT_BRIDGE_FILES = Object.freeze([
    "core.js",
    "platform.js",
    "structured-adapter.js",
    "adapters.js",
    "taobao-adapter.js",
    "tmall-adapter.js",
    "content-bridge.js"
  ]);
  const state = {
    instance: null,
    chromeApi: root.chrome
  };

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

  function isNoReceivingEndError(error) {
    return /Receiving end does not exist|Could not establish connection|message port closed before a response/i.test(getErrorMessage(error));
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

  async function getActiveTab(chromeApi = state.chromeApi) {
    if (!chromeApi?.tabs?.query) {
      throw createScanBridgeError("TAB_NOT_FOUND", "当前 Chrome 不支持读取活动标签页。");
    }
    let tabs = await invokeChromeMethod(
      chromeApi.tabs.query.bind(chromeApi.tabs),
      [{ active: true, lastFocusedWindow: true }],
      chromeApi.runtime
    );
    if (!Array.isArray(tabs) || !tabs.some((item) => Number.isInteger(item?.id))) {
      tabs = await invokeChromeMethod(
        chromeApi.tabs.query.bind(chromeApi.tabs),
        [{ active: true, currentWindow: true }],
        chromeApi.runtime
      );
    }
    const tab = Array.isArray(tabs) ? tabs.find((item) => Number.isInteger(item?.id)) : null;
    if (!tab || typeof tab.id !== "number") {
      throw createScanBridgeError("TAB_NOT_FOUND", "没有可扫描的当前活动页面。");
    }
    return tab;
  }

  async function injectContentBridge(tabId, chromeApi = state.chromeApi) {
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
        throw createScanBridgeError("ACTIVE_TAB_ACCESS_MISSING", "当前页面暂未获得按需扫描授权。", error);
      }
      throw createScanBridgeError("INJECTION_FAILED", "页面扫描桥注入失败。", error);
    }
  }

  function sendTabMessage(tabId, message, chromeApi = state.chromeApi) {
    if (!chromeApi?.tabs?.sendMessage) {
      return Promise.reject(new Error("当前 Chrome 不支持页面消息通信。"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) {
          return;
        }
        settled = true;
        const runtimeError = chromeApi.runtime?.lastError;
        if (runtimeError) {
          reject(new Error(runtimeError.message));
          return;
        }
        callback(value);
      };
      try {
        const returned = chromeApi.tabs.sendMessage(tabId, message, (response) => finish(resolve, response));
        if (returned && typeof returned.then === "function") {
          returned.then((response) => finish(resolve, response), (error) => finish(reject, error));
        }
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  async function pingContentBridge(tabId, chromeApi = state.chromeApi) {
    const response = await sendTabMessage(tabId, { type: PING_MESSAGE_TYPE }, chromeApi);
    return validatePingResponse(response);
  }

  async function ensureContentBridge(tabId, chromeApi = state.chromeApi) {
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
      if (isNoReceivingEndError(error)) {
        throw createScanBridgeError("BRIDGE_UNREACHABLE", "页面扫描桥注入后仍不可达。", error);
      }
      throw error;
    }
  }

  async function scanActiveTab(chromeApi = state.chromeApi) {
    const tab = await getActiveTab(chromeApi);
    if (isRestrictedPage(tab.url)) {
      throw createScanBridgeError("RESTRICTED_URL", "当前页面不支持扫描。", tab.url);
    }
    await ensureContentBridge(tab.id, chromeApi);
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

  function clearIfActiveTabChanged(tabId, force = false) {
    if (!state.instance || state.instance.state.activeTabId === null) {
      return;
    }
    if ((force || state.instance.state.activeTabId !== tabId) && typeof state.instance.clearResults === "function") {
      state.instance.clearResults();
    }
  }

  function registerTabListeners(chromeApi) {
    if (!chromeApi?.tabs) {
      return;
    }
    chromeApi.tabs.onActivated?.addListener?.(({ tabId }) => clearIfActiveTabChanged(tabId));
    chromeApi.tabs.onUpdated?.addListener?.((tabId, changeInfo) => {
      if (changeInfo?.url) {
        clearIfActiveTabChanged(tabId, true);
      }
    });
  }

  function init(documentRef = root.document, chromeApi = state.chromeApi) {
    if (!documentRef || !sidebar || typeof sidebar.createSidebar !== "function") {
      throw new Error("Side Panel 工作台资源未能初始化。");
    }
    state.chromeApi = chromeApi;
    const rootElement = documentRef.getElementById("sidePanelRoot");
    if (!rootElement) {
      throw new Error("Side Panel 容器不存在。");
    }
    state.instance = sidebar.createSidebar(documentRef, chromeApi, {
      nativeSidePanel: true,
      scanProvider: (context) => scanActiveTab(chromeApi)
    });
    state.instance.mount(rootElement);
    registerTabListeners(chromeApi);
    return state.instance;
  }

  const api = {
    BRIDGE_NAME,
    CONTENT_BRIDGE_FILES,
    PING_MESSAGE_TYPE,
    SCAN_MESSAGE_TYPE,
    clearIfActiveTabChanged,
    createScanBridgeError,
    ensureContentBridge,
    getActiveTab,
    init,
    injectContentBridge,
    isNoReceivingEndError,
    isRestrictedPage,
    pingContentBridge,
    registerTabListeners,
    scanActiveTab,
    sendTabMessage,
    state
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else if (root.document?.addEventListener) {
    root.document.addEventListener("DOMContentLoaded", () => init(root.document, root.chrome));
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
