(function attachProject012SidePanel(root) {
  const sidebar = typeof module !== "undefined" && module.exports
    ? require("./sidebar.js")
    : root.Project012Sidebar;

  const SCAN_AUTHORIZED_TAB_MESSAGE_TYPE = "PROJECT_012_SCAN_AUTHORIZED_TAB";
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

  function createScanRequestError(code, userMessage, diagnostic) {
    const detail = getErrorMessage(diagnostic).trim();
    const message = userMessage + "（" + code + "）" + (detail ? " 诊断：" + detail : "");
    const error = new Error(message);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = detail;
    return error;
  }

  function errorFromScanResponse(response) {
    if (response && response.ok === false) {
      return createScanRequestError(
        typeof response.code === "string" && response.code ? response.code : "SCAN_FAILED",
        typeof response.error === "string" && response.error ? response.error : "当前页面扫描失败。",
        response.diagnostic
      );
    }
    return createScanRequestError("SCAN_FAILED", "当前页面扫描失败。", "Service Worker returned no valid scan response.");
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

  async function requestAuthorizedScan(chromeApi = state.chromeApi) {
    if (!chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
      throw createScanRequestError("BRIDGE_UNREACHABLE", "当前扩展上下文不支持向后台请求页面扫描。");
    }
    const response = await invokeChromeMethod(
      chromeApi.runtime.sendMessage.bind(chromeApi.runtime),
      [{ type: SCAN_AUTHORIZED_TAB_MESSAGE_TYPE }],
      chromeApi.runtime
    );
    if (response && response.ok === true && response.collection) {
      return response.collection;
    }
    throw errorFromScanResponse(response);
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
      scanProvider: () => requestAuthorizedScan(chromeApi)
    });
    state.instance.mount(rootElement);
    registerTabListeners(chromeApi);
    return state.instance;
  }

  const api = {
    SCAN_AUTHORIZED_TAB_MESSAGE_TYPE,
    clearIfActiveTabChanged,
    createScanRequestError,
    errorFromScanResponse,
    getErrorMessage,
    init,
    invokeChromeMethod,
    registerTabListeners,
    requestAuthorizedScan,
    state
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else if (root.document?.addEventListener) {
    root.document.addEventListener("DOMContentLoaded", () => init(root.document, root.chrome));
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
