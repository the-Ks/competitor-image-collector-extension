(function attachProject012ContentBridge(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    api.register(root.chrome);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : root.Project012Core;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : root.Project012Platform;
  const adaptersApi = typeof module !== "undefined" && module.exports
    ? require("./adapters.js")
    : root.Project012Adapters;
  const taobaoApi = typeof module !== "undefined" && module.exports
    ? require("./taobao-adapter.js")
    : root.Project012TaobaoAdapter;
  const tmallApi = typeof module !== "undefined" && module.exports
    ? require("./tmall-adapter.js")
    : root.Project012TmallAdapter;
  const jdApi = typeof module !== "undefined" && module.exports
    ? require("./jd-adapter.js")
    : root.Project012JdAdapter;

  const MESSAGE_TYPE = "PROJECT_012_SCAN_PAGE";
  const PING_MESSAGE_TYPE = "PROJECT_012_CONTENT_BRIDGE_PING";
  const BRIDGE_NAME = "PROJECT_012_CONTENT_BRIDGE";
  const BRIDGE_VERSION = "2026-08-06.4";
  const LEGACY_BRIDGE_KEY = "__project012ContentBridgeRegistered";
  const BRIDGE_KEY = "__project012ContentBridgeState";

  function getMissingDependencies() {
    return [
      ["Project012Core.discoverPageImages", core?.discoverPageImages],
      ["Project012Platform.identifyPlatform", platformApi?.identifyPlatform],
      ["Project012Adapters.createAdapterRegistry", adaptersApi?.createAdapterRegistry],
      ["Project012Adapters.collectWithFallback", adaptersApi?.collectWithFallback],
      ["Project012TaobaoAdapter.adapter", taobaoApi?.adapter],
      ["Project012TmallAdapter.adapter", tmallApi?.adapter],
      ["Project012JdAdapter.adapter", jdApi?.adapter]
    ]
      .filter((entry) => !entry[1])
      .map((entry) => entry[0]);
  }

  function dependencyErrorResponse(missingDependencies = getMissingDependencies()) {
    return {
      ok: false,
      bridge: BRIDGE_NAME,
      version: BRIDGE_VERSION,
      code: "BRIDGE_DEPENDENCY_MISSING",
      error: "页面扫描桥依赖缺失。",
      missingDependencies
    };
  }

  function createDependencyError(missingDependencies) {
    const error = new Error("页面扫描桥依赖缺失：" + missingDependencies.join(", "));
    error.code = "BRIDGE_DEPENDENCY_MISSING";
    error.missingDependencies = missingDependencies;
    return error;
  }

  function createRegistry() {
    const registered = [];
    if (taobaoApi?.adapter) {
      registered.push(taobaoApi.adapter);
    }
    if (tmallApi?.adapter) {
      registered.push(tmallApi.adapter);
    }
    if (jdApi?.adapter) {
      registered.push(jdApi.adapter);
    }
    return adaptersApi.createAdapterRegistry(registered);
  }

  async function scanPage(documentRef = root.document, locationRef = root.location) {
    const missingDependencies = getMissingDependencies();
    if (missingDependencies.length > 0) {
      throw createDependencyError(missingDependencies);
    }
    if (!documentRef) {
      throw new Error("当前页面文档不可读取。");
    }
    const pageUrl = locationRef?.href || documentRef.baseURI || "";
    const platform = platformApi.identifyPlatform(pageUrl);
    const context = {
      pageTitle: documentRef.title || "",
      pageUrl,
      platform,
      hostname: platform.hostname,
      document: documentRef
    };
    const collection = await adaptersApi.collectWithFallback(
      context,
      createRegistry(),
      () => Promise.resolve(core.discoverPageImages()),
      { enrich: true }
    );
    return {
      ...collection,
      platform,
      hostname: platform.hostname,
      pageTitle: context.pageTitle,
      pageUrl
    };
  }

  function register(chromeApi = root.chrome) {
    if (!chromeApi?.runtime?.onMessage || typeof chromeApi.runtime.onMessage.addListener !== "function") {
      return false;
    }
    if (root[BRIDGE_KEY]?.version === BRIDGE_VERSION && root[BRIDGE_KEY]?.listenerRegistered === true) {
      return true;
    }
    chromeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || (message.type !== MESSAGE_TYPE && message.type !== PING_MESSAGE_TYPE)) {
        return false;
      }
      if (message.type === PING_MESSAGE_TYPE) {
        const missingDependencies = getMissingDependencies();
        if (missingDependencies.length > 0) {
          sendResponse(dependencyErrorResponse(missingDependencies));
          return false;
        }
        sendResponse({
          ok: true,
          bridge: BRIDGE_NAME,
          version: BRIDGE_VERSION
        });
        return false;
      }
      scanPage()
        .then((collection) => sendResponse({ ok: true, collection }))
        .catch((error) => sendResponse({
          ok: false,
          bridge: BRIDGE_NAME,
          version: BRIDGE_VERSION,
          code: error?.code || "SCAN_FAILED",
          error: error instanceof Error ? error.message : "当前页面扫描失败。",
          missingDependencies: Array.isArray(error?.missingDependencies) ? error.missingDependencies : undefined
        }));
      return true;
    });
    root[BRIDGE_KEY] = {
      version: BRIDGE_VERSION,
      listenerRegistered: true
    };
    root[LEGACY_BRIDGE_KEY] = true;
    return true;
  }

  return {
    BRIDGE_NAME,
    BRIDGE_KEY,
    BRIDGE_VERSION,
    LEGACY_BRIDGE_KEY,
    MESSAGE_TYPE,
    PING_MESSAGE_TYPE,
    createRegistry,
    dependencyErrorResponse,
    getMissingDependencies,
    register,
    scanPage
  };
});
