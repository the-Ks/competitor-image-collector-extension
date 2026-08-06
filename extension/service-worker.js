(function attachProject012ServiceWorker(root, factory) {
  if (typeof module === "undefined" && typeof importScripts === "function" && !root.Project012Core) {
    importScripts("core.js");
  }
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    api.registerSidePanelBehavior(root.chrome);
    api.registerMessageListener(root.chrome);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;
  const MESSAGE_TYPE = core.DOWNLOAD_MESSAGE_TYPE;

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

  function registerSidePanelBehavior(chromeApi) {
    if (!chromeApi?.sidePanel || typeof chromeApi.sidePanel.setPanelBehavior !== "function") {
      return false;
    }
    try {
      const result = chromeApi.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  function registerMessageListener(chromeApi) {
    if (!chromeApi || !chromeApi.runtime || !chromeApi.runtime.onMessage) {
      return false;
    }
    chromeApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || message.type !== MESSAGE_TYPE) {
        return false;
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
    downloadSelected,
    invokeChromeMethod,
    isValidDownloadCandidate,
    registerSidePanelBehavior,
    registerMessageListener,
    waitForDownload
  };
});
