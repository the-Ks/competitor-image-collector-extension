(function attachProject012ServiceWorker(root, factory) {
  if (typeof module === "undefined" && typeof importScripts === "function") {
    if (!root.Project012Core) {
      importScripts("core.js");
    }
    if (!root.Project012ScanBridge) {
      importScripts("scan-bridge.js");
    }
  }
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    api.registerSidePanelBehavior(root.chrome);
    api.registerActionClick(root.chrome);
    api.registerTabLifecycleListeners(root.chrome);
    api.registerMessageListener(root.chrome);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;
  const scanBridge = typeof module !== "undefined" && module.exports
    ? require("./scan-bridge.js")
    : globalThis.Project012ScanBridge;
  const MESSAGE_TYPE = core.DOWNLOAD_MESSAGE_TYPE;
  const ANNOTATION_EXPORT_MESSAGE_TYPE = core.ANNOTATION_EXPORT_MESSAGE_TYPE;
  const SCAN_AUTHORIZED_TAB_MESSAGE_TYPE = "PROJECT_012_SCAN_AUTHORIZED_TAB";
  const GRANT_TIMEOUT_MS = 5 * 60 * 1000;
  let authorizedScanContext = null;

  function invokeChromeMethod(method, args, runtime) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) {
          return;
        }
        settled = true;
        const runtimeError = runtime && runtime.lastError;
        if (runtimeError) {
          reject(new Error(runtimeError.message));
          return;
        }
        callback(value);
      };
      const callback = (value) => finish(resolve, value);

      try {
        const returned = method(...args, callback);
        if (returned && typeof returned.then === "function") {
          returned.then((value) => finish(resolve, value), (error) => finish(reject, error));
        }
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  function isValidDownloadCandidate(candidate) {
    return candidate &&
      typeof candidate.absoluteUrl === "string" &&
      core.isAllowedDownloadUrl(candidate.absoluteUrl) &&
      core.isSafeRelativeFilename(candidate.filename);
  }

  function getSafeOrigin(url) {
    if (!url || typeof url !== "string") {
      return "";
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
      if (parsed.protocol === "file:") {
        return "file://";
      }
      return parsed.protocol;
    } catch (_error) {
      return "";
    }
  }

  function createActiveTabAccessMissingError(diagnostic) {
    return scanBridge.createScanBridgeError(
      "ACTIVE_TAB_ACCESS_MISSING",
      "当前页面暂未获得按需扫描授权。请点击扩展工具栏图标授权当前页面后再扫描。",
      diagnostic
    );
  }

  function cloneAuthorizedScanContext() {
    return authorizedScanContext ? { ...authorizedScanContext } : null;
  }

  function clearAuthorizedScanContext(tabId) {
    if (tabId === undefined || authorizedScanContext?.tabId === tabId) {
      authorizedScanContext = null;
      return true;
    }
    return false;
  }

  function rememberActionGrant(tab, now = Date.now()) {
    if (!tab || !Number.isInteger(tab.id)) {
      authorizedScanContext = null;
      return null;
    }
    authorizedScanContext = {
      tabId: tab.id,
      windowId: Number.isInteger(tab.windowId) ? tab.windowId : null,
      origin: getSafeOrigin(tab.url),
      restricted: scanBridge.isRestrictedPage(tab.url),
      grantedAt: now
    };
    return cloneAuthorizedScanContext();
  }

  function isGrantFresh(context, now = Date.now()) {
    return Boolean(context && Number.isInteger(context.grantedAt) && now - context.grantedAt <= GRANT_TIMEOUT_MS);
  }

  async function resolveAuthorizedTab(chromeApi, now = Date.now()) {
    const context = cloneAuthorizedScanContext();
    if (!isGrantFresh(context, now)) {
      authorizedScanContext = null;
      throw createActiveTabAccessMissingError("No fresh toolbar action grant is available in the service worker.");
    }
    if (context.restricted) {
      throw scanBridge.createScanBridgeError("RESTRICTED_URL", "当前页面不支持扫描。");
    }

    const fallbackTab = {
      id: context.tabId,
      title: "",
      url: context.origin || ""
    };

    if (!chromeApi?.tabs || typeof chromeApi.tabs.get !== "function") {
      return fallbackTab;
    }

    let tab;
    try {
      tab = await invokeChromeMethod(
        chromeApi.tabs.get.bind(chromeApi.tabs),
        [context.tabId],
        chromeApi.runtime
      );
    } catch (error) {
      clearAuthorizedScanContext(context.tabId);
      throw createActiveTabAccessMissingError(error);
    }

    if (!tab || tab.id !== context.tabId) {
      clearAuthorizedScanContext(context.tabId);
      throw createActiveTabAccessMissingError("Authorized tab no longer exists.");
    }
    if (context.windowId !== null && Number.isInteger(tab.windowId) && tab.windowId !== context.windowId) {
      clearAuthorizedScanContext(context.tabId);
      throw createActiveTabAccessMissingError("Authorized tab moved to a different window.");
    }
    if (scanBridge.isRestrictedPage(tab.url)) {
      clearAuthorizedScanContext(context.tabId);
      throw scanBridge.createScanBridgeError("RESTRICTED_URL", "当前页面不支持扫描。");
    }
    const liveOrigin = getSafeOrigin(tab.url);
    if (context.origin && liveOrigin && liveOrigin !== context.origin) {
      clearAuthorizedScanContext(context.tabId);
      throw createActiveTabAccessMissingError("Authorized tab navigated to a different origin.");
    }

    return {
      id: context.tabId,
      title: typeof tab.title === "string" ? tab.title : "",
      url: tab.url || context.origin || ""
    };
  }

  async function scanAuthorizedTab(chromeApi, options = {}) {
    const tab = await resolveAuthorizedTab(chromeApi, options.now);
    try {
      return await scanBridge.scanTab(chromeApi, tab);
    } catch (error) {
      if (error?.code === "ACTIVE_TAB_ACCESS_MISSING") {
        clearAuthorizedScanContext(tab.id);
      }
      throw error;
    }
  }

  async function waitForDownload(chromeApi, downloadId, options = {}) {
    const maxAttempts = Number.isInteger(options.maxAttempts) ? options.maxAttempts : 80;
    const delayMs = Number.isInteger(options.delayMs) ? options.delayMs : 250;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const items = await invokeChromeMethod(
        chromeApi.downloads.search.bind(chromeApi.downloads),
        [{ id: downloadId }],
        chromeApi.runtime
      );
      const item = Array.isArray(items) && items.length > 0 ? items[0] : null;
      if (item && item.state !== "in_progress") {
        return item;
      }
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    return { state: "unknown", error: "等待下载状态超时" };
  }

  async function downloadSelected(message, chromeApi, options = {}) {
    if (!message || message.type !== MESSAGE_TYPE || !Array.isArray(message.candidates)) {
      return { ok: false, error: "下载请求格式无效。", results: [] };
    }
    if (message.candidates.length === 0 || message.candidates.length > 200) {
      return { ok: false, error: "下载请求中的图片数量无效。", results: [] };
    }

    const results = [];
    for (const candidate of message.candidates) {
      if (!isValidDownloadCandidate(candidate)) {
        results.push({
          absoluteUrl: candidate && candidate.absoluteUrl,
          filename: candidate && candidate.filename,
          status: "failed",
          error: "图片地址或下载文件名不符合安全规则。"
        });
        continue;
      }

      try {
        const downloadId = await invokeChromeMethod(
          chromeApi.downloads.download.bind(chromeApi.downloads),
          [{
            url: candidate.absoluteUrl,
            filename: candidate.filename,
            conflictAction: "uniquify",
            saveAs: false
          }],
          chromeApi.runtime
        );
        if (!Number.isInteger(downloadId)) {
          throw new Error("浏览器未返回有效下载编号。"
          );
        }
        const item = await waitForDownload(chromeApi, downloadId, options);
        if (item.state === "complete") {
          results.push({ absoluteUrl: candidate.absoluteUrl, filename: candidate.filename, status: "success" });
        } else if (item.state === "interrupted") {
          results.push({
            absoluteUrl: candidate.absoluteUrl,
            filename: candidate.filename,
            status: "failed",
            error: item.error || "下载被中断。"
          });
        } else {
          results.push({
            absoluteUrl: candidate.absoluteUrl,
            filename: candidate.filename,
            status: "unconfirmed",
            error: item.error || "已发起下载，但未确认最终状态。"
          });
        }
      } catch (error) {
        results.push({
          absoluteUrl: candidate.absoluteUrl,
          filename: candidate.filename,
          status: "failed",
          error: error instanceof Error ? error.message : "下载请求失败。"
        });
      }
    }

    return {
      ok: true,
      results,
      successCount: results.filter((item) => item.status === "success").length,
      failedCount: results.filter((item) => item.status === "failed").length,
      unconfirmedCount: results.filter((item) => item.status === "unconfirmed").length
    };
  }

  function isValidAnnotationExportMessage(message) {
    return Boolean(
      message &&
      message.type === ANNOTATION_EXPORT_MESSAGE_TYPE &&
      message.report &&
      typeof message.report === "object" &&
      Array.isArray(message.report.candidates) &&
      message.report.candidates.length > 0 &&
      message.report.candidates.length <= 500 &&
      core.isSafeRelativeFilename(message.filename) &&
      /\.json$/i.test(message.filename)
    );
  }

  async function downloadAnnotationReport(message, chromeApi) {
    if (!isValidAnnotationExportMessage(message)) {
      return { ok: false, error: "标注报告导出请求格式无效。" };
    }
    if (!chromeApi?.downloads || typeof chromeApi.downloads.download !== "function") {
      return { ok: false, error: "当前扩展上下文不支持本地下载标注报告。" };
    }

    let reportJson;
    try {
      reportJson = JSON.stringify(message.report, null, 2);
    } catch (_error) {
      return { ok: false, error: "标注报告无法序列化。" };
    }
    if (!reportJson || reportJson.length > 5 * 1024 * 1024) {
      return { ok: false, error: "标注报告内容为空或过大。" };
    }

    const downloadId = await invokeChromeMethod(
      chromeApi.downloads.download.bind(chromeApi.downloads),
      [{
        url: "data:application/json;charset=utf-8," + encodeURIComponent(reportJson),
        filename: message.filename,
        conflictAction: "uniquify",
        saveAs: false
      }],
      chromeApi.runtime
    );
    if (!Number.isInteger(downloadId)) {
      throw new Error("浏览器未返回有效的标注报告下载编号。");
    }
    return {
      ok: true,
      downloadId,
      filename: message.filename,
      candidateCount: message.report.candidates.length
    };
  }

  function registerSidePanelBehavior(chromeApi) {
    if (!chromeApi?.sidePanel || typeof chromeApi.sidePanel.setPanelBehavior !== "function") {
      return false;
    }
    try {
      const result = chromeApi.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  function registerActionClick(chromeApi) {
    if (!chromeApi?.action?.onClicked || typeof chromeApi.action.onClicked.addListener !== "function") {
      return false;
    }
    if (!chromeApi?.sidePanel || typeof chromeApi.sidePanel.open !== "function") {
      return false;
    }
    chromeApi.action.onClicked.addListener((tab) => {
      const context = rememberActionGrant(tab);
      if (!context) {
        return;
      }
      try {
        const result = chromeApi.sidePanel.open({ tabId: context.tabId });
        if (result && typeof result.catch === "function") {
          result.catch(() => {});
        }
      } catch (_error) {
        // The next explicit user click can recreate the short-lived grant.
      }
    });
    return true;
  }

  function registerTabLifecycleListeners(chromeApi) {
    if (!chromeApi?.tabs) {
      return false;
    }
    let registered = false;
    if (typeof chromeApi.tabs.onActivated?.addListener === "function") {
      chromeApi.tabs.onActivated.addListener((activeInfo) => {
        const context = cloneAuthorizedScanContext();
        if (
          context &&
          activeInfo &&
          activeInfo.tabId !== context.tabId &&
          (context.windowId === null || activeInfo.windowId === context.windowId)
        ) {
          clearAuthorizedScanContext(context.tabId);
        }
      });
      registered = true;
    }
    if (typeof chromeApi.tabs.onUpdated?.addListener === "function") {
      chromeApi.tabs.onUpdated.addListener((tabId, changeInfo) => {
        if (changeInfo?.url) {
          clearAuthorizedScanContext(tabId);
        }
      });
      registered = true;
    }
    if (typeof chromeApi.tabs.onRemoved?.addListener === "function") {
      chromeApi.tabs.onRemoved.addListener((tabId) => {
        clearAuthorizedScanContext(tabId);
      });
      registered = true;
    }
    return registered;
  }

  function registerMessageListener(chromeApi) {
    if (!chromeApi || !chromeApi.runtime || !chromeApi.runtime.onMessage) {
      return false;
    }
    chromeApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || (message.type !== MESSAGE_TYPE && message.type !== SCAN_AUTHORIZED_TAB_MESSAGE_TYPE && message.type !== ANNOTATION_EXPORT_MESSAGE_TYPE)) {
        return false;
      }
      if (message.type === SCAN_AUTHORIZED_TAB_MESSAGE_TYPE) {
        scanAuthorizedTab(chromeApi)
          .then((collection) => sendResponse({ ok: true, collection }))
          .catch((error) => sendResponse(scanBridge.toErrorResponse(error)));
        return true;
      }
      if (message.type === ANNOTATION_EXPORT_MESSAGE_TYPE) {
        downloadAnnotationReport(message, chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
      }
      if (!sender || !sender.tab || typeof sender.tab.id !== "number") {
        sendResponse({ ok: false, error: "下载请求缺少页面来源。", results: [] });
        return false;
      }
      downloadSelected(message, chromeApi)
        .then(sendResponse)
        .catch((error) => sendResponse({ ok: false, error: error.message, results: [] }));
      return true;
    });
    return true;
  }

  return {
    GRANT_TIMEOUT_MS,
    SCAN_AUTHORIZED_TAB_MESSAGE_TYPE,
    clearAuthorizedScanContext,
    downloadAnnotationReport,
    downloadSelected,
    getSafeOrigin,
    cloneAuthorizedScanContext,
    invokeChromeMethod,
    isValidDownloadCandidate,
    registerActionClick,
    registerSidePanelBehavior,
    registerTabLifecycleListeners,
    rememberActionGrant,
    registerMessageListener,
    resolveAuthorizedTab,
    scanAuthorizedTab,
    waitForDownload
  };
});
