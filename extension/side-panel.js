(function attachProject012SidePanel(root) {
  const sidebar = typeof module !== "undefined" && module.exports
    ? require("./sidebar.js")
    : root.Project012Sidebar;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : root.Project012Platform;

  const SCAN_AUTHORIZED_TAB_MESSAGE_TYPE = "PROJECT_012_SCAN_AUTHORIZED_TAB";
  const JD_PAGE_STATUS_MESSAGE_TYPE = "PROJECT_012_GET_PAGE_STATUS";
  const JD_CALIBRATION_MESSAGE_TYPE = "PROJECT_012_REQUEST_JD_CALIBRATION";
  const JD_CALIBRATION_EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_JD_CALIBRATION_REPORT";
  const PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE = "PROJECT_012_REQUEST_PRODUCT_DATA_CALIBRATION";
  const PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_PRODUCT_DATA_CALIBRATION_REPORT";
  const PRODUCT_DATA_EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_PRODUCT_DATA_REPORT";
  const VISIBLE_PRODUCT_DATA_MESSAGE_TYPE = "PROJECT_012_REQUEST_TAOBAO_VISIBLE_PRODUCT_EXPORT";
  const LOCAL_SYSTEM_SAVE_MESSAGE_TYPE = "PROJECT_012_SAVE_TAOBAO_PRODUCT_TO_LOCAL_SYSTEM";
  const LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE = "PROJECT_012_SAVE_TAOBAO_PRODUCT_AND_IMAGES_TO_LOCAL_SYSTEM";
  const MANUAL_COLLECTION_TASK_MESSAGE_TYPE = "PROJECT_012_EXECUTE_MANUAL_TAOBAO_COLLECTION_TASK";
  const LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE = "PROJECT_012_TAOBAO_PRODUCT_IMAGE_UPLOAD_PROGRESS";
  const TAOBAO_MANUAL_TASK_PERMISSION = "*://*.taobao.com/*";
  const TAOBAO_IMAGE_CDN_PERMISSION = "https://*.alicdn.com/*";
  const TAOBAO_IMAGE_UPLOAD_ALLOWED_HOST_SUFFIX = ".alicdn.com";
  const AUTOSCAN_OPTIONAL_HOST_PERMISSIONS = platformApi.AUTOSCAN_OPTIONAL_HOST_PERMISSIONS || [];
  const JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS = platformApi.JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS || [];
  const state = {
    instance: null,
    chromeApi: root.chrome,
    autoScanTimer: null,
    pendingRefreshTabId: null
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
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = detail;
    return error;
  }

  function classifyRuntimeMessageError(error, fallbackCode = "RUNTIME_MESSAGE_FAILED") {
    const message = getErrorMessage(error);
    if (/message port closed/i.test(message)) {
      return {
        code: "IMAGE_UPLOAD_MESSAGE_PORT_CLOSED",
        userMessage: "图片上传消息通道已关闭，请重新加载扩展后重试。"
      };
    }
    if (/receiving end does not exist|could not establish connection|extension context invalidated/i.test(message)) {
      return {
        code: "IMAGE_UPLOAD_SERVICE_WORKER_UNAVAILABLE",
        userMessage: "图片上传后台服务暂不可用，请重新加载扩展后重试。"
      };
    }
    if (/timeout|timed out/i.test(message)) {
      return {
        code: "IMAGE_UPLOAD_TIMEOUT",
        userMessage: "图片上传请求超时，请稍后重试。"
      };
    }
    return {
      code: fallbackCode,
      userMessage: "图片上传请求失败，请稍后重试。"
    };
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

  async function sendRuntimeMessage(message, chromeApi = state.chromeApi) {
    if (!chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
      throw createScanRequestError("BRIDGE_UNREACHABLE", "当前扩展上下文不支持向后台发送消息。");
    }
    try {
      return await invokeChromeMethod(
        chromeApi.runtime.sendMessage.bind(chromeApi.runtime),
        [message],
        chromeApi.runtime
      );
    } catch (error) {
      if (message?.type === LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE) {
        const classified = classifyRuntimeMessageError(error, "IMAGE_UPLOAD_RESPONSE_INVALID");
        throw createScanRequestError(classified.code, classified.userMessage, error);
      }
      throw error;
    }
  }

  async function getCurrentPageStatus(chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({ type: JD_PAGE_STATUS_MESSAGE_TYPE }, chromeApi);
    if (!response || response.ok !== true) {
      throw createScanRequestError(
        response?.code || "PAGE_STATUS_FAILED",
        response?.error || "无法识别当前页面状态。",
        response?.diagnostic
      );
    }
    return response;
  }

  async function requestJdCalibration(chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({ type: JD_CALIBRATION_MESSAGE_TYPE }, chromeApi);
    if (response && response.ok === true && response.report) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "JD_CALIBRATION_FAILED",
      response?.error || "京东只读校准失败。",
      response?.diagnostic
    );
  }

  async function exportJdCalibrationReport(report, chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({
      type: JD_CALIBRATION_EXPORT_MESSAGE_TYPE,
      report
    }, chromeApi);
    if (response && response.ok === true) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "JD_CALIBRATION_EXPORT_FAILED",
      response?.error || "京东校准报告导出失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function requestProductDataCalibration(chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({ type: PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE }, chromeApi);
    if (response && response.ok === true && response.report) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "PRODUCT_DATA_CALIBRATION_FAILED",
      response?.error || "商品数据只读校准失败。",
      response?.diagnostic
    );
  }

  async function exportProductDataCalibrationReport(report, chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({
      type: PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE,
      report
    }, chromeApi);
    if (response && response.ok === true) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "PRODUCT_DATA_CALIBRATION_EXPORT_FAILED",
      response?.error || "商品数据校准证据导出失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function requestVisibleProductDataExport(chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({ type: VISIBLE_PRODUCT_DATA_MESSAGE_TYPE }, chromeApi);
    if (response && response.ok === true && response.report) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "TAOBAO_VISIBLE_PRODUCT_EXPORT_FAILED",
      response?.error || "商品数据导出失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function exportProductDataReport(report, chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({
      type: PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
      report
    }, chromeApi);
    if (response && response.ok === true) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "PRODUCT_DATA_EXPORT_FAILED",
      response?.error || "商品数据导出失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function saveTaobaoProductToLocalSystem(chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({ type: LOCAL_SYSTEM_SAVE_MESSAGE_TYPE }, chromeApi);
    if (response && response.ok === true && response.report) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "LOCAL_SYSTEM_SAVE_FAILED",
      response?.error || "保存到本机系统失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function saveTaobaoProductAndImagesToLocalSystem(request = {}, chromeApi = state.chromeApi) {
    const response = await sendRuntimeMessage({
      type: LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
      clientRequestId: request.clientRequestId,
      candidates: Array.isArray(request.candidates) ? request.candidates : [],
      imageImportMode: request.imageImportMode || "MAIN_DETAIL"
    }, chromeApi);
    if (response && response.ok === true && response.report) {
      return response;
    }
    throw createScanRequestError(
      response?.code || "LOCAL_SYSTEM_IMAGE_SAVE_FAILED",
      response?.error || "保存商品与图片失败。",
      response?.diagnostic || response?.violations
    );
  }

  async function requestManualCollectionTaskPermissions(chromeApi = state.chromeApi) {
    const requestedOrigins = [TAOBAO_MANUAL_TASK_PERMISSION, TAOBAO_IMAGE_CDN_PERMISSION];
    const permissionState = await getAutoscanPermissionState(chromeApi, requestedOrigins);
    if (permissionState.granted) {
      return permissionState;
    }
    if (!chromeApi?.permissions || typeof chromeApi.permissions.request !== "function") {
      throw createScanRequestError("BRIDGE_UNREACHABLE", "当前扩展上下文不支持请求监控任务权限。");
    }
    try {
      await invokeChromeMethod(
        chromeApi.permissions.request.bind(chromeApi.permissions),
        [{ origins: permissionState.missingOrigins }],
        chromeApi.runtime
      );
    } catch (error) {
      return { ...permissionState, requestError: getErrorMessage(error) };
    }
    return getAutoscanPermissionState(chromeApi, requestedOrigins);
  }

  async function executeManualCollectionTask(chromeApi = state.chromeApi) {
    try {
      const permissionState = await requestManualCollectionTaskPermissions(chromeApi);
      if (!permissionState.grantedOrigins.includes(TAOBAO_MANUAL_TASK_PERMISSION)) {
        return { ok: false, code: "PERMISSION_DENIED", userMessage: "未获得淘宝页面访问权限" };
      }
      if (!permissionState.grantedOrigins.includes(TAOBAO_IMAGE_CDN_PERMISSION)) {
        return { ok: false, code: "IMAGE_PERMISSION_DENIED", userMessage: "未获得淘宝图片访问权限" };
      }
      const response = await sendRuntimeMessage({ type: MANUAL_COLLECTION_TASK_MESSAGE_TYPE }, chromeApi);
      return response && typeof response === "object"
        ? response
        : { ok: false, code: "MANUAL_TASK_RESPONSE_INVALID", userMessage: "执行失败，可重试" };
    } catch (error) {
      return {
        ok: false,
        code: error?.code || "MANUAL_TASK_FAILED",
        userMessage: error?.userMessage || error?.message || "执行失败，可重试"
      };
    }
  }

  function isAllowedTaobaoImageUploadHost(hostname) {
    const host = String(hostname || "").toLowerCase();
    return host === "alicdn.com" || host.endsWith(TAOBAO_IMAGE_UPLOAD_ALLOWED_HOST_SUFFIX);
  }

  function hasTaobaoImageCdnUploadCandidate(candidates) {
    if (!Array.isArray(candidates)) {
      return false;
    }
    return candidates.some((candidate) => {
      const source = candidate?.absoluteUrl || candidate?.source_url || "";
      if (!source || typeof source !== "string") {
        return false;
      }
      try {
        const parsed = new URL(source, "https://item.taobao.com/");
        return parsed.protocol === "https:" && isAllowedTaobaoImageUploadHost(parsed.hostname);
      } catch (_error) {
        return false;
      }
    });
  }

  async function requestTaobaoImageCdnPermissionForUpload(request = {}, chromeApi = state.chromeApi) {
    const candidates = Array.isArray(request.candidates) ? request.candidates : [];
    if (!hasTaobaoImageCdnUploadCandidate(candidates)) {
      return { granted: true, requested: false, code: "IMAGE_PERMISSION_NOT_REQUIRED" };
    }
    if (!chromeApi?.permissions || typeof chromeApi.permissions.request !== "function") {
      return {
        granted: false,
        requested: false,
        code: "IMAGE_PERMISSION_REQUEST_FAILED",
        error: "当前扩展上下文不支持请求图片访问权限。"
      };
    }
    try {
      const granted = await invokeChromeMethod(
        chromeApi.permissions.request.bind(chromeApi.permissions),
        [{ origins: [TAOBAO_IMAGE_CDN_PERMISSION] }],
        chromeApi.runtime
      );
      if (granted === true) {
        return { granted: true, requested: true, code: "IMAGE_PERMISSION_GRANTED" };
      }
      return {
        granted: false,
        requested: true,
        code: "IMAGE_PERMISSION_DENIED",
        error: "图片访问权限未授权。"
      };
    } catch (error) {
      return {
        granted: false,
        requested: true,
        code: "IMAGE_PERMISSION_REQUEST_FAILED",
        error: "图片访问权限请求失败。",
        diagnostic: getErrorMessage(error)
      };
    }
  }

  async function containsOriginPermission(chromeApi, origin) {
    if (!origin || !chromeApi?.permissions || typeof chromeApi.permissions.contains !== "function") {
      return false;
    }
    return (await invokeChromeMethod(
      chromeApi.permissions.contains.bind(chromeApi.permissions),
      [{ origins: [origin] }],
      chromeApi.runtime
    )) === true;
  }

  function isChromeApiLike(value) {
    return Boolean(value && (value.runtime || value.permissions || value.tabs));
  }

  function normalizeAutoscanPermissionArgs(requestOrChromeApi, maybeChromeApi) {
    if (isChromeApiLike(requestOrChromeApi) && !maybeChromeApi) {
      return { request: {}, chromeApi: requestOrChromeApi };
    }
    return {
      request: requestOrChromeApi && !isChromeApiLike(requestOrChromeApi) ? requestOrChromeApi : {},
      chromeApi: maybeChromeApi || state.chromeApi
    };
  }

  function getAutoscanPermissionOriginsForRequest(request = {}) {
    const preciseOrigin = platformApi.getAutoscanOptionalHostPermission(
      request.pageUrl || request.url || request.href || ""
    );
    if (request.reason === "manual-rescan" && preciseOrigin) {
      return [preciseOrigin];
    }
    return Array.from(AUTOSCAN_OPTIONAL_HOST_PERMISSIONS);
  }

  async function getAutoscanPermissionState(chromeApi = state.chromeApi, requestedOriginsInput = AUTOSCAN_OPTIONAL_HOST_PERMISSIONS) {
    const requestedOrigins = Array.from(requestedOriginsInput || AUTOSCAN_OPTIONAL_HOST_PERMISSIONS);
    const grantedOrigins = [];
    for (const origin of requestedOrigins) {
      if (await containsOriginPermission(chromeApi, origin)) {
        grantedOrigins.push(origin);
      }
    }
    const missingOrigins = requestedOrigins.filter((origin) => !grantedOrigins.includes(origin));
    return {
      status: missingOrigins.length === 0 ? "GRANTED" : grantedOrigins.length > 0 ? "PARTIAL" : "NONE",
      granted: missingOrigins.length === 0,
      requestedOrigins,
      grantedOrigins,
      missingOrigins
    };
  }

  async function requestAutoscanPermission(requestOrChromeApi = {}, maybeChromeApi = null) {
    const { request, chromeApi } = normalizeAutoscanPermissionArgs(requestOrChromeApi, maybeChromeApi);
    const requestedOrigins = getAutoscanPermissionOriginsForRequest(request);
    if (!chromeApi?.permissions || typeof chromeApi.permissions.request !== "function") {
      throw createScanRequestError("BRIDGE_UNREACHABLE", "当前扩展上下文不支持请求淘宝/天猫自动扫描权限。");
    }
    const requested = await invokeChromeMethod(
      chromeApi.permissions.request.bind(chromeApi.permissions),
      [{ origins: requestedOrigins }],
      chromeApi.runtime
    );
    if (requested !== true) {
      return {
        status: "DENIED",
        granted: false,
        requestedOrigins,
        grantedOrigins: [],
        missingOrigins: requestedOrigins
      };
    }
    return getAutoscanPermissionState(chromeApi, requestedOrigins);
  }

  async function getJdCalibrationPermissionState(chromeApi = state.chromeApi) {
    const requestedOrigins = Array.from(JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS);
    const grantedOrigins = [];
    for (const origin of requestedOrigins) {
      if (await containsOriginPermission(chromeApi, origin)) {
        grantedOrigins.push(origin);
      }
    }
    const missingOrigins = requestedOrigins.filter((origin) => !grantedOrigins.includes(origin));
    return {
      status: missingOrigins.length === 0 ? "GRANTED" : "NONE",
      granted: missingOrigins.length === 0,
      requestedOrigins,
      grantedOrigins,
      missingOrigins
    };
  }

  async function requestJdCalibrationPermission(chromeApi = state.chromeApi) {
    const requestedOrigins = Array.from(JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS);
    if (!chromeApi?.permissions || typeof chromeApi.permissions.request !== "function") {
      throw createScanRequestError("BRIDGE_UNREACHABLE", "当前扩展上下文不支持请求京东只读校准权限。");
    }
    const requested = await invokeChromeMethod(
      chromeApi.permissions.request.bind(chromeApi.permissions),
      [{ origins: requestedOrigins }],
      chromeApi.runtime
    );
    if (requested !== true) {
      return {
        status: "DENIED",
        granted: false,
        requestedOrigins,
        grantedOrigins: [],
        missingOrigins: requestedOrigins
      };
    }
    return getJdCalibrationPermissionState(chromeApi);
  }

  function clearIfActiveTabChanged(tabId, force = false) {
    if (!state.instance || state.instance.state.activeTabId === null) {
      return false;
    }
    if ((force || state.instance.state.activeTabId !== tabId) && typeof state.instance.clearResults === "function") {
      state.instance.clearResults();
      return true;
    }
    return false;
  }

  function triggerPanelScan(reason = "auto") {
    if (!state.instance || typeof state.instance.requestScan !== "function") {
      return false;
    }
    if (state.instance.state?.busy) {
      return false;
    }
    state.instance.requestScan({ reason });
    return true;
  }

  function schedulePanelScan(reason = "auto") {
    const scheduler = typeof root.setTimeout === "function"
      ? root.setTimeout.bind(root)
      : setTimeout;
    const clearer = typeof root.clearTimeout === "function"
      ? root.clearTimeout.bind(root)
      : clearTimeout;
    if (state.autoScanTimer !== null) {
      clearer(state.autoScanTimer);
      state.autoScanTimer = null;
    }
    state.autoScanTimer = scheduler(() => {
      state.autoScanTimer = null;
      triggerPanelScan(reason);
    }, 0);
    return true;
  }

  function registerTabListeners(chromeApi) {
    if (!chromeApi?.tabs) {
      return;
    }
    chromeApi.tabs.onActivated?.addListener?.(({ tabId }) => {
      clearIfActiveTabChanged(tabId);
      state.pendingRefreshTabId = tabId;
      schedulePanelScan("tab-activated");
    });
    chromeApi.tabs.onUpdated?.addListener?.((tabId, changeInfo) => {
      if (changeInfo?.url) {
        if (clearIfActiveTabChanged(tabId, true)) {
          state.pendingRefreshTabId = tabId;
        }
      }
      if (changeInfo?.status === "complete" && (state.pendingRefreshTabId === tabId || state.instance?.state?.activeTabId === tabId)) {
        state.pendingRefreshTabId = null;
        schedulePanelScan("tab-updated");
      }
    });
  }

  function registerImageUploadProgressListener(chromeApi) {
    if (!chromeApi?.runtime?.onMessage || typeof chromeApi.runtime.onMessage.addListener !== "function") {
      return false;
    }
    chromeApi.runtime.onMessage.addListener((message) => {
      if (!message || message.type !== LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE) {
        return false;
      }
      if (state.instance && typeof state.instance.applyProductImageUploadProgress === "function") {
        state.instance.applyProductImageUploadProgress(message);
      }
      return false;
    });
    return true;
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
      autoScanPermissionProvider: (request) => requestAutoscanPermission(request, chromeApi),
      jdCalibrationExportProvider: (report) => exportJdCalibrationReport(report, chromeApi),
      jdCalibrationProvider: () => requestJdCalibration(chromeApi),
      jdPermissionProvider: () => requestJdCalibrationPermission(chromeApi),
      pageStatusProvider: () => getCurrentPageStatus(chromeApi),
      productDataCalibrationExportProvider: (report) => exportProductDataCalibrationReport(report, chromeApi),
      productDataCalibrationProvider: () => requestProductDataCalibration(chromeApi),
      productDataVisibleExportProvider: () => requestVisibleProductDataExport(chromeApi),
      productDataExportProvider: (report) => exportProductDataReport(report, chromeApi),
      productDataLocalSystemSaveProvider: () => saveTaobaoProductToLocalSystem(chromeApi),
      productDataLocalSystemImageSaveProvider: (request) => saveTaobaoProductAndImagesToLocalSystem(request, chromeApi),
      productImageCdnPermissionProvider: (request) => requestTaobaoImageCdnPermissionForUpload(request, chromeApi),
      manualCollectionTaskProvider: () => executeManualCollectionTask(chromeApi),
      scanProvider: () => requestAuthorizedScan(chromeApi)
    });
    state.instance.mount(rootElement);
    registerTabListeners(chromeApi);
    registerImageUploadProgressListener(chromeApi);
    schedulePanelScan("init");
    return state.instance;
  }

  const api = {
    SCAN_AUTHORIZED_TAB_MESSAGE_TYPE,
    JD_CALIBRATION_EXPORT_MESSAGE_TYPE,
    JD_CALIBRATION_MESSAGE_TYPE,
    JD_PAGE_STATUS_MESSAGE_TYPE,
    PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE,
    PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE,
    PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
    LOCAL_SYSTEM_SAVE_MESSAGE_TYPE,
    LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    MANUAL_COLLECTION_TASK_MESSAGE_TYPE,
    LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE,
    TAOBAO_IMAGE_CDN_PERMISSION,
    VISIBLE_PRODUCT_DATA_MESSAGE_TYPE,
    clearIfActiveTabChanged,
    containsOriginPermission,
    createScanRequestError,
    errorFromScanResponse,
    getAutoscanPermissionState,
    getCurrentPageStatus,
    getJdCalibrationPermissionState,
    getErrorMessage,
    init,
    invokeChromeMethod,
    registerTabListeners,
    registerImageUploadProgressListener,
    requestAuthorizedScan,
    requestAutoscanPermission,
    requestManualCollectionTaskPermissions,
    executeManualCollectionTask,
    requestJdCalibration,
    requestJdCalibrationPermission,
    exportJdCalibrationReport,
    requestProductDataCalibration,
    exportProductDataCalibrationReport,
    requestVisibleProductDataExport,
    exportProductDataReport,
    saveTaobaoProductToLocalSystem,
    saveTaobaoProductAndImagesToLocalSystem,
    requestTaobaoImageCdnPermissionForUpload,
    schedulePanelScan,
    state
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else if (root.document?.addEventListener) {
    root.document.addEventListener("DOMContentLoaded", () => init(root.document, root.chrome));
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
