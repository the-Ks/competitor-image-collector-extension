(function attachProject012SidePanel(root) {
  const sidebar = typeof module !== "undefined" && module.exports
    ? require("./sidebar.js")
    : root.Project012Sidebar;
  const SCAN_MESSAGE_TYPE = "PROJECT_012_SCAN_PAGE";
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

  function isRestrictedPage(url) {
    if (!url) {
      return true;
    }
    return /^(chrome|edge|about|chrome-extension|view-source|devtools):/i.test(url);
  }

  async function getActiveTab(chromeApi = state.chromeApi) {
    if (!chromeApi?.tabs?.query) {
      throw new Error("当前 Chrome 不支持读取活动标签页。");
    }
    const tabs = await chromeApi.tabs.query({ active: true, currentWindow: true });
    const tab = Array.isArray(tabs) ? tabs[0] : null;
    if (!tab || typeof tab.id !== "number") {
      throw new Error("没有可扫描的当前活动页面。");
    }
    return tab;
  }

  async function injectContentBridge(tabId, chromeApi = state.chromeApi) {
    if (!chromeApi?.scripting?.executeScript) {
      throw new Error("当前扩展上下文不支持按需注入页面扫描桥。");
    }
    await chromeApi.scripting.executeScript({
      target: { tabId },
      files: Array.from(CONTENT_BRIDGE_FILES)
    });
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

  async function scanActiveTab(chromeApi = state.chromeApi) {
    const tab = await getActiveTab(chromeApi);
    if (isRestrictedPage(tab.url)) {
      throw new Error("当前页面不支持扫描，请打开普通网页后重试。");
    }
    await injectContentBridge(tab.id, chromeApi);
    const response = await sendTabMessage(tab.id, { type: SCAN_MESSAGE_TYPE }, chromeApi);
    if (!response || response.ok !== true || !response.collection) {
      throw new Error(response?.error || "当前页面未返回有效扫描结果。");
    }
    return {
      ...response.collection,
      tabId: tab.id,
      pageTitle: response.collection.pageTitle || tab.title || "",
      pageUrl: response.collection.pageUrl || tab.url || ""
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
    CONTENT_BRIDGE_FILES,
    SCAN_MESSAGE_TYPE,
    clearIfActiveTabChanged,
    getActiveTab,
    init,
    injectContentBridge,
    isRestrictedPage,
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
