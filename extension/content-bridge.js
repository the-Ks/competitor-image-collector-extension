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

  const MESSAGE_TYPE = "PROJECT_012_SCAN_PAGE";
  const BRIDGE_KEY = "__project012ContentBridgeRegistered";

  function createRegistry() {
    const registered = [];
    if (taobaoApi?.adapter) {
      registered.push(taobaoApi.adapter);
    }
    if (tmallApi?.adapter) {
      registered.push(tmallApi.adapter);
    }
    return adaptersApi.createAdapterRegistry(registered);
  }

  async function scanPage(documentRef = root.document, locationRef = root.location) {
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
    if (root[BRIDGE_KEY]) {
      return true;
    }
    chromeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || message.type !== MESSAGE_TYPE) {
        return false;
      }
      scanPage()
        .then((collection) => sendResponse({ ok: true, collection }))
        .catch((error) => sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : "当前页面扫描失败。"
        }));
      return true;
    });
    root[BRIDGE_KEY] = true;
    return true;
  }

  return {
    BRIDGE_KEY,
    MESSAGE_TYPE,
    createRegistry,
    register,
    scanPage
  };
});
