(function attachProject012ServiceWorker(root, factory) {
  if (typeof module === "undefined" && typeof importScripts === "function") {
    if (!root.Project012Core) {
      importScripts("core.js");
    }
    if (!root.Project012Platform) {
      importScripts("platform.js");
    }
    if (!root.Project012ScanBridge) {
      importScripts("scan-bridge.js");
    }
    if (!root.Project012JdCalibration) {
      importScripts("jd-calibration.js");
    }
    if (!root.Project012JdSelectorProfile) {
      importScripts("jd-selector-profile.js");
    }
    if (!root.Project012ProductDataContract) {
      importScripts("product-data-contract.js");
    }
    if (!root.Project012ProductDataCalibration) {
      importScripts("product-data-calibration.js");
    }
  }
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    api.registerSidePanelBehavior(root.chrome);
    api.registerActionClick(root.chrome);
    api.registerTabLifecycleListeners(root.chrome);
    api.registerAutomaticCollectionListeners(root.chrome);
    api.registerMessageListener(root.chrome);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : globalThis.Project012Platform;
  const scanBridge = typeof module !== "undefined" && module.exports
    ? require("./scan-bridge.js")
    : globalThis.Project012ScanBridge;
  const jdCalibration = typeof module !== "undefined" && module.exports
    ? require("./jd-calibration.js")
    : globalThis.Project012JdCalibration;
  const jdSelectorProfile = typeof module !== "undefined" && module.exports
    ? require("./jd-selector-profile.js")
    : globalThis.Project012JdSelectorProfile;
  const productDataContract = typeof module !== "undefined" && module.exports
    ? require("./product-data-contract.js")
    : globalThis.Project012ProductDataContract;
  const productDataCalibration = typeof module !== "undefined" && module.exports
    ? require("./product-data-calibration.js")
    : globalThis.Project012ProductDataCalibration;
  const MESSAGE_TYPE = core.DOWNLOAD_MESSAGE_TYPE;
  const ANNOTATION_EXPORT_MESSAGE_TYPE = core.ANNOTATION_EXPORT_MESSAGE_TYPE;
  const SCAN_AUTHORIZED_TAB_MESSAGE_TYPE = "PROJECT_012_SCAN_AUTHORIZED_TAB";
  const JD_CALIBRATION_MESSAGE_TYPE = jdCalibration.REQUEST_MESSAGE_TYPE;
  const JD_CALIBRATION_EXPORT_MESSAGE_TYPE = jdCalibration.EXPORT_MESSAGE_TYPE;
  const PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE = productDataCalibration.REQUEST_MESSAGE_TYPE;
  const PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE = productDataCalibration.EXPORT_MESSAGE_TYPE;
  const PRODUCT_DATA_EXPORT_MESSAGE_TYPE = productDataContract.PRODUCT_DATA_EXPORT_MESSAGE_TYPE;
  const VISIBLE_PRODUCT_DATA_MESSAGE_TYPE = productDataCalibration.VISIBLE_PRODUCT_REQUEST_MESSAGE_TYPE;
  const LOCAL_SYSTEM_SAVE_MESSAGE_TYPE = "PROJECT_012_SAVE_TAOBAO_PRODUCT_TO_LOCAL_SYSTEM";
  const LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE = "PROJECT_012_SAVE_TAOBAO_PRODUCT_AND_IMAGES_TO_LOCAL_SYSTEM";
  const MANUAL_COLLECTION_TASK_MESSAGE_TYPE = "PROJECT_012_EXECUTE_MANUAL_TAOBAO_COLLECTION_TASK";
  const LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE = "PROJECT_012_TAOBAO_PRODUCT_IMAGE_UPLOAD_PROGRESS";
  const LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL = "http://127.0.0.1:18012/api/v1/local-connector/taobao/products";
  const LOCAL_SYSTEM_TAOBAO_TASK_CLAIM_URL = "http://127.0.0.1:18012/api/v1/local-connector/tasks/claim";
  const LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL = "http://127.0.0.1:18012/api/v1/local-connector/tasks/schedule-daily";
  const LOCAL_SYSTEM_TAOBAO_TASK_COMPLETE_URL = "http://127.0.0.1:18012/api/v1/local-connector/tasks";
  const LOCAL_SYSTEM_CONNECTOR_HEARTBEAT_URL = "http://127.0.0.1:18012/api/v1/local-connector/heartbeat";
  const DAILY_COLLECTION_ALARM_NAME = "project012-daily-taobao-monitoring";
  const CONNECTOR_HEARTBEAT_ALARM_NAME = "project012-connector-heartbeat";
  const AUTOMATIC_COLLECTION_DISPATCH_INTERVAL_MINUTES = 15;
  const CONNECTOR_HEARTBEAT_INTERVAL_MINUTES = 1;
  const CONNECTOR_EXTENSION_NAME = "观澜";
  const CONNECTOR_EXTENSION_VERSION = "0.2.0";
  const CONNECTOR_HEARTBEAT_SCHEMA = "local-connector-heartbeat.v1";
  const AUTOMATIC_COLLECTION_MAX_TASKS_PER_RUN = 50;
  const MANUAL_COLLECTION_MAX_TASKS_PER_RUN = 50;
  const LOCAL_SYSTEM_REQUEST_TIMEOUT_MS = 5000;
  const LOCAL_SYSTEM_MAX_PAYLOAD_BYTES = 64 * 1024;
  const LOCAL_SYSTEM_IMAGE_UPLOAD_TIMEOUT_MS = 15000;
  const LOCAL_SYSTEM_IMAGE_MAX_BYTES = 12 * 1024 * 1024;
  const LOCAL_SYSTEM_IMAGE_UPLOAD_CONCURRENCY = 2;
  const TAOBAO_IMAGE_CDN_PERMISSION = "https://*.alicdn.com/*";
  const TAOBAO_IMAGE_UPLOAD_ALLOWED_HOST_SUFFIX = ".alicdn.com";
  const PAGE_STATUS_MESSAGE_TYPE = jdCalibration.PAGE_STATUS_MESSAGE_TYPE;
  const OPTIONAL_HOST_PERMISSIONS = platformApi.AUTOSCAN_OPTIONAL_HOST_PERMISSIONS;
  const JD_OPTIONAL_HOST_PERMISSIONS = platformApi.JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS;
  const GRANT_TIMEOUT_MS = 5 * 60 * 1000;
  const MANUAL_TASK_TAB_READY_TIMEOUT_MS = 30000;
  const LOCAL_SYSTEM_TASK_LEASE_RENEW_INTERVAL_MS = 5 * 60 * 1000;
  const TAOBAO_LOGIN_HOSTS = Object.freeze([
    "login.taobao.com",
    "login.m.taobao.com",
    "passport.taobao.com"
  ]);
  const TAOBAO_VERIFICATION_HOSTS = Object.freeze([
    "sec.taobao.com",
    "captcha.taobao.com"
  ]);
  const MANUAL_TASK_FAILURES = Object.freeze({
    LOGIN_REQUIRED: Object.freeze({ retryable: false, userMessage: "需要登录淘宝后重试" }),
    RISK_CONTROL: Object.freeze({ retryable: false, userMessage: "需要完成页面验证" }),
    PERMISSION_DENIED: Object.freeze({ retryable: false, userMessage: "需要授予淘宝页面权限" }),
    UNSUPPORTED_PAGE: Object.freeze({ retryable: false, userMessage: "需要打开完整淘宝商品页后重新入队" }),
    INCOMPLETE_PAGE: Object.freeze({ retryable: false, userMessage: "页面信息不完整，未覆盖已有商品数据" }),
    PAGE_NOT_READY: Object.freeze({ retryable: true, userMessage: "页面尚未准备完成，请重新入队" }),
    BRIDGE_UNREACHABLE: Object.freeze({ retryable: true, userMessage: "页面连接暂时不可用，请重新入队" }),
    TASK_TIMEOUT: Object.freeze({ retryable: true, userMessage: "读取超时，请重新入队" }),
    STALE_TARGET: Object.freeze({ retryable: true, userMessage: "监控页面已切换，未覆盖当前商品" }),
    SYSTEM_UNAVAILABLE: Object.freeze({ retryable: true, userMessage: "本机系统暂不可用，请确认系统运行后重新入队" }),
    NETWORK_ERROR: Object.freeze({ retryable: true, userMessage: "网络暂时不可用，请重新入队" }),
    PRODUCT_SAVE_FAILED: Object.freeze({ retryable: true, userMessage: "商品数据暂未保存，请重新入队" }),
    TASK_LEASE_LOST: Object.freeze({ retryable: true, userMessage: "监控任务租约已失效，请重新入队" }),
    UNKNOWN_FAILURE: Object.freeze({ retryable: true, userMessage: "执行失败，可重试" })
  });
  const MANUAL_TASK_FAILURE_CODE_MAP = Object.freeze({
    PRODUCT_DATA_PERMISSION_MISSING: "PERMISSION_DENIED",
    ACTIVE_TAB_ACCESS_MISSING: "PERMISSION_DENIED",
    PERMISSION_DENIED: "PERMISSION_DENIED",
    PAGE_NOT_READY: "PAGE_NOT_READY",
    TAOBAO_VISIBLE_EXPORT_NOT_READY: "PAGE_NOT_READY",
    TAOBAO_VISIBLE_EXPORT_TRAVERSAL_TRUNCATED: "PAGE_NOT_READY",
    INCOMPLETE_PAGE: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_INCOMPLETE: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_PRIVACY_FAILED: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_CONTRACT_UNKNOWN: "INCOMPLETE_PAGE",
    TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE: "UNSUPPORTED_PAGE",
    UNSUPPORTED_PRODUCT_PAGE: "UNSUPPORTED_PAGE",
    RESTRICTED_URL: "UNSUPPORTED_PAGE",
    LOGIN_REQUIRED: "LOGIN_REQUIRED",
    RISK_CONTROL: "RISK_CONTROL",
    TASK_TIMEOUT: "TASK_TIMEOUT",
    LOCAL_SYSTEM_TIMEOUT: "TASK_TIMEOUT",
    LOCAL_SYSTEM_UNAVAILABLE: "SYSTEM_UNAVAILABLE",
    LOCAL_SYSTEM_HTTP_ERROR: "SYSTEM_UNAVAILABLE",
    LOCAL_SYSTEM_INVALID_RESPONSE: "SYSTEM_UNAVAILABLE",
    STALE_SCAN_RESULT: "STALE_TARGET",
    STALE_TARGET: "STALE_TARGET",
    TAB_NOT_FOUND: "PAGE_NOT_READY",
    SCAN_FAILED: "BRIDGE_UNREACHABLE",
    UNSUPPORTED_PAGE: "UNSUPPORTED_PAGE",
    PRODUCT_SAVE_FAILED: "PRODUCT_SAVE_FAILED",
    NETWORK_ERROR: "NETWORK_ERROR",
    BRIDGE_UNREACHABLE: "BRIDGE_UNREACHABLE",
    PRODUCT_DATA_BRIDGE_UNREACHABLE: "BRIDGE_UNREACHABLE",
    PRODUCT_DATA_BRIDGE_OUTDATED: "BRIDGE_UNREACHABLE",
    PRODUCT_DATA_INJECTION_FAILED: "BRIDGE_UNREACHABLE",
    INJECTION_FAILED: "BRIDGE_UNREACHABLE",
    BRIDGE_DEPENDENCY_MISSING: "BRIDGE_UNREACHABLE",
    LOCAL_SYSTEM_INVALID_PAYLOAD: "PRODUCT_SAVE_FAILED",
    LOCAL_SYSTEM_PAYLOAD_TOO_LARGE: "PRODUCT_SAVE_FAILED",
    TASK_LEASE_LOST: "TASK_LEASE_LOST",
    UNKNOWN_FAILURE: "UNKNOWN_FAILURE"
  });
  let authorizedScanContext = null;
  const pendingHostPermissionRequests = new Map();
  let manualTaskExecutionInFlight = null;
  let automaticTaskExecutionInFlight = null;
  let taobaoConnectorStatus = "NOT_VERIFIED";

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

  function getPageIdentity(url) {
    if (!url || typeof url !== "string") {
      return "";
    }
    const canonicalProductUrl = platformApi.identifyPlatform?.(url)?.platform === "TAOBAO"
      ? platformApi.getCanonicalProductUrl?.(url)
      : "";
    if (canonicalProductUrl) {
      return canonicalProductUrl;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin + parsed.pathname + parsed.search;
      }
      if (parsed.protocol === "file:") {
        return "file://" + parsed.pathname;
      }
      return parsed.protocol;
    } catch (_error) {
      return "";
    }
  }

  function createDownloadSourceResponse(code, error, diagnostic) {
    const response = { ok: false, code, error, results: [] };
    if (diagnostic) {
      response.diagnostic = diagnostic;
    }
    return response;
  }

  function isMarketplaceDownloadPlatform(platformId) {
    return platformId === "TAOBAO" || platformId === "TMALL" || platformId === "JD";
  }

  function isSupportedDownloadSourceUrl(platformId, url) {
    if (platformId === "JD") {
      return platformApi.isJdProductUrl(url);
    }
    if (platformId === "TAOBAO" || platformId === "TMALL") {
      return platformApi.isSupportedAutoscanProductUrl(url);
    }
    return false;
  }

  function normalizeDownloadSource(source) {
    if (!source || typeof source !== "object") {
      return null;
    }
    const tabId = Number.isInteger(source.tabId) ? source.tabId : null;
    const pageUrl = typeof source.pageUrl === "string" ? source.pageUrl : "";
    const platform = typeof source.platform === "string" ? source.platform : "";
    const scanGeneration = Number.isInteger(source.scanGeneration) ? source.scanGeneration : null;
    const windowId = Number.isInteger(source.windowId) ? source.windowId : null;
    const pageIdentity = getPageIdentity(pageUrl);
    if (!Number.isInteger(tabId) || !pageUrl || !pageIdentity || !platform) {
      return null;
    }
    return { tabId, pageUrl, pageIdentity, platform, scanGeneration, windowId };
  }

  function getDownloadSourcePlatform(url) {
    return platformApi.identifyPlatform(url).platform || platformApi.UNKNOWN_PLATFORM;
  }

  async function getActiveDownloadTab(chromeApi) {
    if (!chromeApi?.tabs || typeof chromeApi.tabs.query !== "function") {
      return null;
    }
    const tabs = await invokeChromeMethod(
      chromeApi.tabs.query.bind(chromeApi.tabs),
      [{ active: true, lastFocusedWindow: true }],
      chromeApi.runtime
    );
    return Array.isArray(tabs) && tabs.length > 0 ? tabs[0] : null;
  }

  async function validateDownloadSource(source, chromeApi) {
    const normalized = normalizeDownloadSource(source);
    if (!normalized) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_MISSING",
        "下载请求缺少页面来源。",
        "missing_or_invalid_source"
      );
    }
    if (!isMarketplaceDownloadPlatform(normalized.platform)) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_UNSUPPORTED_PLATFORM",
        "当前页面来源不支持图片下载。",
        "unsupported_source_platform:" + normalized.platform
      );
    }
    const sourcePlatform = getDownloadSourcePlatform(normalized.pageUrl);
    if (
      sourcePlatform !== normalized.platform ||
      !isSupportedDownloadSourceUrl(normalized.platform, normalized.pageUrl)
    ) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_PLATFORM_MISMATCH",
        "下载请求页面来源与平台不匹配。",
        "source_platform:" + sourcePlatform + ",message_platform:" + normalized.platform
      );
    }

    let activeTab;
    try {
      activeTab = await getActiveDownloadTab(chromeApi);
    } catch (error) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_UNVERIFIABLE",
        "无法验证当前下载页面来源，请重新扫描后再保存图片。",
        "active_tab_query_failed"
      );
    }
    if (!activeTab || activeTab.id !== normalized.tabId) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_TAB_MISMATCH",
        "当前标签页已变化，请重新扫描后再保存图片。",
        "active_tab_mismatch"
      );
    }
    if (
      normalized.windowId !== null &&
      Number.isInteger(activeTab.windowId) &&
      activeTab.windowId !== normalized.windowId
    ) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_TAB_MISMATCH",
        "当前窗口已变化，请重新扫描后再保存图片。",
        "active_window_mismatch"
      );
    }
    if (!activeTab.url || getPageIdentity(activeTab.url) !== normalized.pageIdentity) {
      return createDownloadSourceResponse(
        "STALE_DOWNLOAD_SOURCE",
        "页面已切换或刷新，请重新扫描后再保存图片。",
        "page_identity_mismatch"
      );
    }
    const activePlatform = getDownloadSourcePlatform(activeTab.url);
    if (
      activePlatform !== normalized.platform ||
      !isSupportedDownloadSourceUrl(normalized.platform, activeTab.url)
    ) {
      return createDownloadSourceResponse(
        "DOWNLOAD_SOURCE_PLATFORM_MISMATCH",
        "当前标签页平台与下载来源不匹配。",
        "active_platform:" + activePlatform + ",message_platform:" + normalized.platform
      );
    }
    return { ok: true, source: normalized };
  }

  function getOptionalHostPermissionPattern(url) {
    return platformApi.getAutoscanOptionalHostPermission(url);
  }

  async function containsOriginPermission(chromeApi, origin) {
    if (!origin || !chromeApi?.permissions || typeof chromeApi.permissions.contains !== "function") {
      return false;
    }
    return invokeChromeMethod(
      chromeApi.permissions.contains.bind(chromeApi.permissions),
      [{ origins: [origin] }],
      chromeApi.runtime
    ).then(Boolean, () => false);
  }

  async function containsOptionalHostPermission(chromeApi, url) {
    const origin = platformApi.isJdProductUrl(url || "")
      ? getJdOptionalHostPermissionPattern(url)
      : getOptionalHostPermissionPattern(url);
    return containsOriginPermission(chromeApi, origin);
  }

  function hasReadableTabUrl(tab) {
    return typeof tab?.url === "string" && tab.url.trim() !== "";
  }

  function getSafeUrlType(url) {
    if (!url || typeof url !== "string") {
      return "URL_UNAVAILABLE";
    }
    if (platformApi.isSupportedAutoscanProductUrl(url)) {
      const platform = platformApi.identifyPlatform(url);
      return platform.platform === "TMALL" ? "TMALL_PRODUCT" : platform.platform === "JD" ? "JD_PRODUCT" : "TAOBAO_PRODUCT";
    }
    if (platformApi.isJdProductUrl(url)) {
      return "JD_PRODUCT";
    }
    if (scanBridge.isRestrictedPage(url)) {
      return "RESTRICTED_URL";
    }
    const platform = platformApi.identifyPlatform(url);
    return platform.platform && platform.platform !== platformApi.UNKNOWN_PLATFORM
      ? platform.platform + "_NON_PRODUCT"
      : "UNSUPPORTED_URL";
  }

  function getJdOptionalHostPermissionPattern(url) {
    return platformApi.getJdCalibrationOptionalHostPermission(url);
  }

  async function containsJdCalibrationPermission(chromeApi, url) {
    const origin = getJdOptionalHostPermissionPattern(url);
    return containsOriginPermission(chromeApi, origin);
  }

  async function getJdCalibrationPermissionState(chromeApi, url) {
    const requestedOrigins = Array.from(JD_OPTIONAL_HOST_PERMISSIONS || []);
    if (!platformApi.isJdProductUrl(url || "")) {
      return {
        status: "UNSUPPORTED",
        granted: false,
        requestedOrigins,
        grantedOrigins: [],
        missingOrigins: requestedOrigins
      };
    }
    const granted = await containsJdCalibrationPermission(chromeApi, url);
    return {
      status: granted ? "GRANTED" : "NONE",
      granted,
      requestedOrigins,
      grantedOrigins: granted ? requestedOrigins : [],
      missingOrigins: granted ? [] : requestedOrigins
    };
  }

  async function getAutoscanPermissionState(chromeApi) {
    const grantedOrigins = [];
    if (!chromeApi?.permissions) {
      return {
        status: "NONE",
        granted: false,
        requestedOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS),
        grantedOrigins,
        missingOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS)
      };
    }
    for (const origin of OPTIONAL_HOST_PERMISSIONS) {
      if (await containsOriginPermission(chromeApi, origin)) {
        grantedOrigins.push(origin);
      }
    }
    const missingOrigins = OPTIONAL_HOST_PERMISSIONS.filter((origin) => !grantedOrigins.includes(origin));
    return {
      status: missingOrigins.length === 0 ? "GRANTED" : grantedOrigins.length > 0 ? "PARTIAL" : "NONE",
      granted: missingOrigins.length === 0,
      requestedOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS),
      grantedOrigins,
      missingOrigins
    };
  }

  async function requestOptionalHostPermissionForTab(chromeApi, tab) {
    const origin = getOptionalHostPermissionPattern(tab?.url);
    if (!origin || !chromeApi?.permissions || typeof chromeApi.permissions.request !== "function") {
      return {
        origin,
        status: "NONE",
        granted: false,
        requestedOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS),
        grantedOrigins: [],
        missingOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS)
      };
    }
    const requested = await invokeChromeMethod(
      chromeApi.permissions.request.bind(chromeApi.permissions),
      [{ origins: Array.from(OPTIONAL_HOST_PERMISSIONS) }],
      chromeApi.runtime
    );
    if (requested !== true) {
      return {
        origin,
        status: "DENIED",
        granted: false,
        requestedOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS),
        grantedOrigins: [],
        missingOrigins: Array.from(OPTIONAL_HOST_PERMISSIONS)
      };
    }
    return {
      origin,
      ...(await getAutoscanPermissionState(chromeApi))
    };
  }

  function createActiveTabAccessMissingError(diagnostic) {
    return scanBridge.createScanBridgeError(
      "ACTIVE_TAB_ACCESS_MISSING",
      "当前页面暂未获得按需扫描授权。请点击扩展工具栏图标授权当前页面后再扫描。",
      diagnostic
    );
  }

  function createUnsupportedPageError(diagnostic) {
    return scanBridge.createScanBridgeError(
      "UNSUPPORTED_PAGE",
      "当前页面暂不支持扫描，请打开淘宝或天猫商品页。",
      diagnostic
    );
  }

  function createPageUrlUnavailableError(diagnostic) {
    return scanBridge.createScanBridgeError(
      "PAGE_URL_UNAVAILABLE",
      "正在连接当前页面，请稍后重试读取。",
      diagnostic
    );
  }

  function createRestrictedUrlError(diagnostic) {
    return scanBridge.createScanBridgeError(
      "RESTRICTED_URL",
      "浏览器内部页面无法扫描。",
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
      pageIdentity: getPageIdentity(tab.url),
      optionalHostPermission: platformApi.isJdProductUrl(tab.url || "")
        ? getJdOptionalHostPermissionPattern(tab.url)
        : getOptionalHostPermissionPattern(tab.url),
      optionalHostPermissionGranted: false,
      restricted: scanBridge.isRestrictedPage(tab.url),
      grantedAt: now
    };
    return cloneAuthorizedScanContext();
  }

  function isGrantFresh(context, now = Date.now()) {
    return Boolean(context && Number.isInteger(context.grantedAt) && now - context.grantedAt <= GRANT_TIMEOUT_MS);
  }

  function assertSupportedScanPage(tab) {
    if (!hasReadableTabUrl(tab)) {
      throw createPageUrlUnavailableError("Active tab URL is not yet readable.");
    }
    if (scanBridge.isRestrictedPage(tab?.url)) {
      throw createRestrictedUrlError(tab?.url);
    }
    if (!platformApi.isSupportedAutoscanProductUrl(tab?.url || "")) {
      throw createUnsupportedPageError(tab?.url || "");
    }
    return true;
  }

  function rememberPendingHostPermission(tabId, promise) {
    if (!Number.isInteger(tabId) || !promise || typeof promise.then !== "function") {
      return null;
    }
    const tracked = promise
      .then((result) => {
        const context = cloneAuthorizedScanContext();
        if (context && context.tabId === tabId && result?.granted === true) {
          authorizedScanContext = {
            ...context,
            optionalHostPermissionGranted: true,
            optionalHostPermission: result.origin || context.optionalHostPermission
          };
        }
        return result;
      })
      .catch((error) => ({ granted: false, error: error instanceof Error ? error.message : String(error) }))
      .finally(() => {
        if (pendingHostPermissionRequests.get(tabId) === tracked) {
          pendingHostPermissionRequests.delete(tabId);
        }
      });
    pendingHostPermissionRequests.set(tabId, tracked);
    return tracked;
  }

  async function waitForPendingHostPermission(tabId) {
    const pending = pendingHostPermissionRequests.get(tabId);
    if (!pending) {
      return null;
    }
    return pending;
  }

  async function getCurrentActiveTab(chromeApi) {
    if (!chromeApi?.tabs || typeof chromeApi.tabs.query !== "function") {
      throw createActiveTabAccessMissingError("No authorized toolbar click context and chrome.tabs.query is unavailable.");
    }
    const tabs = await invokeChromeMethod(
      chromeApi.tabs.query.bind(chromeApi.tabs),
      [{ active: true, lastFocusedWindow: true }],
      chromeApi.runtime
    );
    const tab = Array.isArray(tabs) && tabs.length > 0 ? tabs[0] : null;
    if (!tab || !Number.isInteger(tab.id)) {
      throw scanBridge.createScanBridgeError("TAB_NOT_FOUND", "没有可扫描的当前活动页面。");
    }
    return tab;
  }

  function toScanTarget(tab, authorization, context = null) {
    return {
      tab: {
        id: tab.id,
        title: typeof tab.title === "string" ? tab.title : "",
        url: tab.url || context?.origin || ""
      },
      authorization,
      pageIdentity: getPageIdentity(tab.url || context?.pageIdentity || context?.origin || ""),
      windowId: Number.isInteger(tab.windowId) ? tab.windowId : context?.windowId ?? null
    };
  }

  async function resolveAuthorizedScanTarget(chromeApi, now = Date.now()) {
    const context = cloneAuthorizedScanContext();
    if (isGrantFresh(context, now)) {
      if (context.restricted) {
        throw createRestrictedUrlError(context.origin || context.pageIdentity);
      }

      const fallbackTab = {
        id: context.tabId,
        windowId: context.windowId,
        title: "",
        url: context.origin || ""
      };

      if (!chromeApi?.tabs || typeof chromeApi.tabs.get !== "function") {
        return toScanTarget(fallbackTab, "activeTab", context);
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
      assertSupportedScanPage(tab);
      const liveOrigin = getSafeOrigin(tab.url);
      if (context.origin && liveOrigin && liveOrigin !== context.origin) {
        clearAuthorizedScanContext(context.tabId);
        throw createActiveTabAccessMissingError("Authorized tab navigated to a different origin.");
      }
      if (context.pageIdentity && tab.url && getPageIdentity(tab.url) !== context.pageIdentity) {
        clearAuthorizedScanContext(context.tabId);
        throw createActiveTabAccessMissingError("Authorized tab URL changed.");
      }

      return toScanTarget(tab, "activeTab", context);
    }

    authorizedScanContext = null;
    const tab = await getCurrentActiveTab(chromeApi);
    assertSupportedScanPage(tab);
    await waitForPendingHostPermission(tab.id);
    if (await containsOptionalHostPermission(chromeApi, tab.url)) {
      return toScanTarget(tab, "optional_host_permission");
    }
    throw createActiveTabAccessMissingError("No fresh toolbar action grant or marketplace optional host permission is available.");
  }

  async function resolveAuthorizedTab(chromeApi, now = Date.now()) {
    return (await resolveAuthorizedScanTarget(chromeApi, now)).tab;
  }

  async function assertScanTargetStillCurrent(chromeApi, target, options = {}) {
    if (!target || !chromeApi?.tabs || typeof chromeApi.tabs.get !== "function") {
      return true;
    }
    let tab;
    try {
      tab = await invokeChromeMethod(
        chromeApi.tabs.get.bind(chromeApi.tabs),
        [target.tab.id],
        chromeApi.runtime
      );
    } catch (error) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧扫描结果。", error);
    }
    if (!tab || tab.id !== target.tab.id) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧扫描结果。");
    }
    if (target.windowId !== null && Number.isInteger(tab.windowId) && tab.windowId !== target.windowId) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧扫描结果。");
    }
    if (target.pageIdentity && tab.url && getPageIdentity(tab.url) !== target.pageIdentity) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧扫描结果。");
    }
    if (options.exactUrl === true && tab.url !== target.tab.url) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧扫描结果。");
    }
    return true;
  }

  async function scanAuthorizedTab(chromeApi, options = {}) {
    const target = await resolveAuthorizedScanTarget(chromeApi, options.now);
    try {
      const collection = await scanBridge.scanTab(chromeApi, target.tab, options);
      await assertScanTargetStillCurrent(chromeApi, target);
      return {
        ...collection,
        tabId: target.tab.id,
        windowId: target.windowId,
        pageUrl: collection.pageUrl || target.tab.url || ""
      };
    } catch (error) {
      if (error?.code === "ACTIVE_TAB_ACCESS_MISSING") {
        clearAuthorizedScanContext(target.tab.id);
      }
      throw error;
    }
  }

  function getUserFacingPageStatus(tab, jdPermissionState = null, autoscanPermissionState = null) {
    const url = tab?.url || "";
    if (!hasReadableTabUrl(tab)) {
      return {
        ok: true,
        pageType: "PAGE_URL_UNAVAILABLE",
        platform: platformApi.UNKNOWN_PLATFORM,
        permissionState: "UNKNOWN",
        calibrationState: "CONNECTING",
        userMessage: "正在连接当前页面，请稍后重试读取。"
      };
    }
    if (scanBridge.isRestrictedPage(url)) {
      return {
        ok: true,
        pageType: "RESTRICTED_URL",
        platform: platformApi.UNKNOWN_PLATFORM,
        permissionState: "UNSUPPORTED",
        calibrationState: "BLOCKED",
        userMessage: "浏览器内部页面无法扫描。"
      };
    }
    const platform = platformApi.identifyPlatform(url);
    if (platformApi.isJdProductUrl(url)) {
      const granted = jdPermissionState?.granted === true;
      const profileSummary = jdSelectorProfile.getProfileSummary();
      return {
        ok: true,
        pageType: "JD_PRODUCT",
        platform: "JD",
        permissionGroup: platformApi.PERMISSION_GROUPS.JD,
        permissionState: granted ? "GRANTED" : "NONE",
        calibrationState: "FORMAL_SCAN_READY",
        selectorProfileState: profileSummary.selectorProfileState,
        selectorProfileVersion: profileSummary.profileVersion,
        reviewedEvidenceSampleCount: profileSummary.reviewedEvidenceSampleCount,
        requiredEvidenceSampleCount: profileSummary.requiredEvidenceSampleCount,
        productCategoryCoverage: profileSummary.productCategoryCoverage,
        realChromeClassificationRetest: profileSummary.realChromeClassificationRetest,
        userMessage: granted
          ? "京东 Selector Profile 已冻结，可进行正式图片采集。"
          : "当前为京东商品页；可点击扩展图标临时授权，或允许京东商品页权限后扫描。",
        requestedOrigins: Array.from(JD_OPTIONAL_HOST_PERMISSIONS || [])
      };
    }
    if (platform.platform === "JD") {
      return {
        ok: true,
        pageType: "JD_NON_PRODUCT",
        platform: "JD",
        permissionState: "UNSUPPORTED",
        calibrationState: "BLOCKED",
        userMessage: "当前为京东页面，但不是本轮支持的京东商品页。"
      };
    }
    if (platformApi.isSupportedAutoscanProductUrl(url)) {
      const permissionGranted = autoscanPermissionState?.granted === true;
      return {
        ok: true,
        pageType: "AUTOSCAN_PRODUCT",
        platform: platform.platform,
        permissionGroup: platformApi.PERMISSION_GROUPS.TAOBAO_TMALL,
        permissionState: permissionGranted ? "GRANTED" : "NONE",
        calibrationState: "NOT_APPLICABLE",
        userMessage: permissionGranted
          ? "当前为淘宝/天猫商品页，正在连接当前页面。"
          : "当前为淘宝/天猫商品页；请点击重新扫描或授权后读取。"
      };
    }
    return {
      ok: true,
      pageType: "UNSUPPORTED_URL",
      platform: platform.platform || platformApi.UNKNOWN_PLATFORM,
      permissionState: "UNSUPPORTED",
      calibrationState: "BLOCKED",
      userMessage: "当前页面暂不支持扫描。"
    };
  }

  async function getCurrentPageStatus(chromeApi) {
    const tab = await getCurrentActiveTab(chromeApi);
    const jdPermissionState = platformApi.isJdProductUrl(tab.url || "")
      ? await getJdCalibrationPermissionState(chromeApi, tab.url)
      : null;
    const autoscanPermissionState = platformApi.isSupportedAutoscanProductUrl(tab.url || "")
      ? { granted: await containsOptionalHostPermission(chromeApi, tab.url) }
      : null;
    const status = getUserFacingPageStatus(tab, jdPermissionState, autoscanPermissionState);
    return {
      ...status,
      tabId: tab.id,
      pageUrl: hasReadableTabUrl(tab) ? tab.url : "",
      pageTitle: typeof tab.title === "string" ? tab.title : "",
      diagnostic: {
        urlType: getSafeUrlType(tab.url || ""),
        originPermissionState: autoscanPermissionState
          ? (autoscanPermissionState.granted ? "GRANTED" : "NONE")
          : jdPermissionState
            ? (jdPermissionState.granted ? "GRANTED" : "NONE")
            : "NOT_APPLICABLE",
        bridgePingState: "NOT_CHECKED",
        reinjectionAttempted: false,
        readyState: "UNKNOWN",
        attemptCount: 0,
        generation: 0,
        reasonCode: status.pageType,
        host: (() => {
          try {
            return new URL(tab.url || "").hostname.toLowerCase();
          } catch (_error) {
            return "";
          }
        })(),
        code: status.pageType
      }
    };
  }

  async function calibrateCurrentJdTab(chromeApi) {
    const tab = await getCurrentActiveTab(chromeApi);
    if (!platformApi.isJdProductUrl(tab.url || "")) {
      throw jdCalibration.createJdCalibrationError(
        "UNSUPPORTED_URL",
        "当前不是本轮支持的京东商品页。",
        tab.url || ""
      );
    }
    if (!(await containsJdCalibrationPermission(chromeApi, tab.url))) {
      throw jdCalibration.createJdCalibrationError(
        "JD_PERMISSION_MISSING",
        "当前为京东商品页，需要先授权只读校准。",
        "Missing optional host permission: " + (JD_OPTIONAL_HOST_PERMISSIONS || []).join(", ")
      );
    }
    const target = toScanTarget(tab, "jd_optional_host_permission");
    const report = await jdCalibration.calibrateTab(chromeApi, tab);
    await assertScanTargetStillCurrent(chromeApi, target);
    return {
      ok: true,
      report,
      tabId: tab.id,
      pageTitle: typeof tab.title === "string" ? tab.title : ""
    };
  }

  async function calibrateCurrentProductDataTab(chromeApi, options = {}) {
    const target = await resolveAuthorizedScanTarget(chromeApi);
    const tab = target.tab;
    const platform = platformApi.identifyPlatform(tab.url || "");
    if (!productDataCalibration.isSupportedProductPage(platform, tab.url || "")) {
      throw productDataCalibration.createProductDataCalibrationError(
        "UNSUPPORTED_PRODUCT_PAGE",
        "当前页面不是已支持的商品页，不能生成商品数据校准证据。",
        platform.platform || platformApi.UNKNOWN_PLATFORM
      );
    }
    const report = await productDataCalibration.calibrateTab(chromeApi, tab, options);
    await assertScanTargetStillCurrent(chromeApi, target);
    return {
      ok: true,
      report,
      tabId: tab.id,
      pageTitle: typeof tab.title === "string" ? tab.title : ""
    };
  }

  function createLocalSystemSaveError(code, userMessage, diagnostic) {
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = diagnostic || "";
    return error;
  }

  function getUtf8ByteLength(value) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(value).length;
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.byteLength(value, "utf8");
    }
    return unescape(encodeURIComponent(value)).length;
  }

  function createManualTaskError(code, userMessage, diagnostic) {
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = diagnostic || "";
    return error;
  }

  async function requestLocalSystemTaskJson(url, init = {}, options = {}) {
    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (typeof fetchFn !== "function") {
      throw createManualTaskError("LOCAL_SYSTEM_UNAVAILABLE", "本机工作台未启动，请先启动商海观澜", "fetch_unavailable");
    }
    const timeoutMs = Number.isInteger(options.timeoutMs) ? options.timeoutMs : LOCAL_SYSTEM_REQUEST_TIMEOUT_MS;
    const AbortControllerCtor = options.AbortControllerCtor || (typeof AbortController !== "undefined" ? AbortController : null);
    const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
    let timeoutId = null;
    if (controller && timeoutMs > 0 && typeof setTimeout === "function") {
      timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    }
    let response;
    try {
      response = await fetchFn(url, {
        ...init,
        credentials: "omit",
        signal: controller?.signal
      });
    } catch (error) {
      const aborted = error?.name === "AbortError" || controller?.signal?.aborted === true;
      throw createManualTaskError(
        aborted ? "LOCAL_SYSTEM_TIMEOUT" : "LOCAL_SYSTEM_UNAVAILABLE",
        aborted ? "本机工作台响应超时，请确认商海观澜已启动。" : "本机工作台未启动，请先启动商海观澜",
        error instanceof Error ? error.message : String(error || "")
      );
    } finally {
      if (timeoutId !== null && typeof clearTimeout === "function") {
        clearTimeout(timeoutId);
      }
    }
    if (!response || response.ok !== true) {
      throw createManualTaskError(
        "LOCAL_SYSTEM_HTTP_ERROR",
        "本机系统暂时无法处理监控任务，请稍后重试。",
        "http_status:" + String(response?.status || "unknown")
      );
    }
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw createManualTaskError(
        "LOCAL_SYSTEM_INVALID_RESPONSE",
        "本机系统返回格式无效，请稍后重试。",
        error instanceof Error ? error.message : String(error || "")
      );
    }
    if (!payload || typeof payload !== "object") {
      throw createManualTaskError("LOCAL_SYSTEM_INVALID_RESPONSE", "本机系统返回格式无效，请稍后重试。", "invalid_json_object");
    }
    return payload;
  }

  async function sendConnectorHeartbeat(options = {}) {
    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (typeof fetchFn !== "function") {
      return { ok: false, code: "FETCH_UNAVAILABLE" };
    }
    const body = JSON.stringify({
      schema: CONNECTOR_HEARTBEAT_SCHEMA,
      extension_name: CONNECTOR_EXTENSION_NAME,
      extension_version: CONNECTOR_EXTENSION_VERSION,
      taobao_status: taobaoConnectorStatus
    });
    try {
      const response = await fetchFn(LOCAL_SYSTEM_CONNECTOR_HEARTBEAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        credentials: "omit"
      });
      if (!response || response.ok !== true) {
        return { ok: false, code: "LOCAL_SYSTEM_HTTP_ERROR" };
      }
      const payload = await response.json();
      return payload && payload.status === "accepted"
        ? { ok: true, connector: payload.connector }
        : { ok: false, code: "LOCAL_SYSTEM_INVALID_RESPONSE" };
    } catch (error) {
      return { ok: false, code: "LOCAL_SYSTEM_UNAVAILABLE", diagnostic: error?.message || String(error || "") };
    }
  }

  function setTaobaoConnectorStatus(status) {
    if (["NOT_VERIFIED", "AVAILABLE", "LOGIN_EXPIRED"].includes(status)) {
      taobaoConnectorStatus = status;
    }
    return taobaoConnectorStatus;
  }

  async function ensureConnectorHeartbeatAlarm(chromeApi) {
    if (!chromeApi?.alarms || typeof chromeApi.alarms.create !== "function") {
      return false;
    }
    try {
      const result = chromeApi.alarms.create(
        CONNECTOR_HEARTBEAT_ALARM_NAME,
        { periodInMinutes: CONNECTOR_HEARTBEAT_INTERVAL_MINUTES }
      );
      if (result && typeof result.then === "function") {
        await result;
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  async function collectCurrentVisibleProductDataTab(chromeApi, options = {}) {
    const target = await resolveAuthorizedScanTarget(chromeApi, options.now);
    const tab = target.tab;
    const platform = platformApi.identifyPlatform(tab.url || "");
    if (platform.platform !== "TAOBAO" || !productDataCalibration.isTaobaoSelectorContractApplicable(platform.platform, tab.url || "")) {
      throw productDataCalibration.createProductDataCalibrationError(
        "TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE",
        "当前页面暂不支持商品数据导出。",
        platform.platform || platformApi.UNKNOWN_PLATFORM
      );
    }
    const report = await productDataCalibration.collectVisibleProductDataTab(chromeApi, tab, {
      ...options,
      isCurrent: async () => {
        await assertScanTargetStillCurrent(chromeApi, target, { exactUrl: true });
        return true;
      }
    });
    await assertScanTargetStillCurrent(chromeApi, target, { exactUrl: true });
    const targetProductId = productDataContract.extractProductId("TAOBAO", tab.url || "");
    if (
      !targetProductId ||
      report?.product_id !== targetProductId ||
      report?.product_url !== tab.url
    ) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。");
    }
    return {
      ok: true,
      report,
      tabId: tab.id,
      windowId: Number.isInteger(tab.windowId) ? tab.windowId : null,
      pageUrl: tab.url || "",
      pageTitle: typeof tab.title === "string" ? tab.title : "",
      productId: targetProductId
    };
  }

  async function assertVisibleProductSaveTargetStillCurrent(chromeApi, collected) {
    const tab = await getCurrentActiveTab(chromeApi);
    if (!tab || tab.id !== collected?.tabId) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。");
    }
    if (
      Number.isInteger(collected?.windowId) &&
      Number.isInteger(tab.windowId) &&
      tab.windowId !== collected.windowId
    ) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。");
    }
    if (collected?.pageUrl && tab.url !== collected.pageUrl) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。");
    }
    const activeProductId = productDataContract.extractProductId("TAOBAO", tab.url || "");
    if (!activeProductId || activeProductId !== collected?.productId) {
      throw scanBridge.createScanBridgeError("STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。");
    }
    return true;
  }

  function validateLocalSystemSaveResponse(payload) {
    return Boolean(
      payload &&
      typeof payload === "object" &&
      payload.status === "accepted" &&
      payload.schema_version === productDataContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION &&
      typeof payload.created === "boolean" &&
      Number.isInteger(payload.product_id) &&
      Number.isInteger(payload.snapshot_id)
    );
  }

  async function postTaobaoVisibleProductToLocalSystem(report, options = {}) {
    const validation = productDataContract.validateTaobaoVisibleProductExport(report);
    if (!validation.ok) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_INVALID_PAYLOAD",
        "商品数据未通过本机系统保存校验。",
        validation.violations.join(", ")
      );
    }

    let body;
    try {
      body = JSON.stringify(report);
    } catch (error) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_INVALID_PAYLOAD",
        "商品数据无法序列化，未发送到本机系统。",
        error instanceof Error ? error.message : String(error || "")
      );
    }
    const maxBytes = Number.isInteger(options.maxPayloadBytes) ? options.maxPayloadBytes : LOCAL_SYSTEM_MAX_PAYLOAD_BYTES;
    if (!body || getUtf8ByteLength(body) > maxBytes) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_PAYLOAD_TOO_LARGE",
        "商品数据超过本机系统接收上限，未发送。",
        "max_bytes:" + String(maxBytes)
      );
    }

    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (typeof fetchFn !== "function") {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_UNAVAILABLE",
        "本机工作台未启动，请先启动商海观澜",
        "fetch_unavailable"
      );
    }

    const timeoutMs = Number.isInteger(options.timeoutMs) ? options.timeoutMs : LOCAL_SYSTEM_REQUEST_TIMEOUT_MS;
    const AbortControllerCtor = options.AbortControllerCtor || (typeof AbortController !== "undefined" ? AbortController : null);
    const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
    let timeoutId = null;
    if (controller && timeoutMs > 0 && typeof setTimeout === "function") {
      timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    }

    let response;
    try {
      response = await fetchFn(LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        credentials: "omit",
        signal: controller?.signal
      });
    } catch (error) {
      const aborted = error?.name === "AbortError" || controller?.signal?.aborted === true;
      throw createLocalSystemSaveError(
        aborted ? "LOCAL_SYSTEM_TIMEOUT" : "LOCAL_SYSTEM_UNAVAILABLE",
        aborted ? "本机工作台响应超时，请确认商海观澜已启动。" : "本机工作台未启动，请先启动商海观澜",
        error instanceof Error ? error.message : String(error || "")
      );
    } finally {
      if (timeoutId !== null && typeof clearTimeout === "function") {
        clearTimeout(timeoutId);
      }
    }

    if (!response || response.ok !== true) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_HTTP_ERROR",
        "本机系统保存失败（HTTP " + String(response?.status || "unknown") + "）。",
        "http_status:" + String(response?.status || "")
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_INVALID_RESPONSE",
        "本机系统返回格式无效。",
        error instanceof Error ? error.message : String(error || "")
      );
    }
    if (!validateLocalSystemSaveResponse(payload)) {
      throw createLocalSystemSaveError(
        "LOCAL_SYSTEM_INVALID_RESPONSE",
        "本机系统返回格式无效。",
        "invalid_local_connector_response"
      );
    }

    setTaobaoConnectorStatus("AVAILABLE");
    return {
      ok: true,
      created: payload.created,
      product_id: payload.product_id,
      snapshot_id: payload.snapshot_id,
      received_at: typeof payload.received_at === "string" ? payload.received_at : "",
      schema_version: payload.schema_version,
      message: payload.created ? "已保存到本机系统" : "数据没有变化，本机系统中已存在"
    };
  }

  async function saveCurrentVisibleProductToLocalSystem(chromeApi, options = {}) {
    const collected = await collectCurrentVisibleProductDataTab(chromeApi);
    await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
    const localSystem = await postTaobaoVisibleProductToLocalSystem(collected.report, options);
    await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
    return {
      ...localSystem,
      report: collected.report,
      tabId: collected.tabId,
      windowId: collected.windowId,
      pageUrl: collected.pageUrl,
      pageTitle: collected.pageTitle,
      productId: collected.productId
    };
  }

  function createImageUploadError(code, userMessage, diagnostic) {
    return createLocalSystemSaveError(code, userMessage, diagnostic);
  }

  function isAllowedTaobaoImageUploadHost(hostname) {
    const host = String(hostname || "").toLowerCase();
    return host === "alicdn.com" || host.endsWith(TAOBAO_IMAGE_UPLOAD_ALLOWED_HOST_SUFFIX);
  }

  function normalizeImageUploadSourceUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) {
      return { ok: false, code: "IMAGE_UPLOAD_INVALID_URL", error: "图片地址为空。" };
    }
    let parsed;
    try {
      parsed = raw.startsWith("//")
        ? new URL("https:" + raw)
        : new URL(raw);
    } catch (_error) {
      return { ok: false, code: "IMAGE_UPLOAD_INVALID_URL", error: "图片地址无效。" };
    }
    if (parsed.protocol !== "https:") {
      return { ok: false, code: "IMAGE_UPLOAD_NON_HTTPS_URL", error: "仅支持 HTTPS 图片地址。" };
    }
    if (!isAllowedTaobaoImageUploadHost(parsed.hostname)) {
      return { ok: false, code: "IMAGE_UPLOAD_HOST_NOT_ALLOWED", error: "图片来源不在已授权的淘宝图片 CDN 范围内。" };
    }
    for (const key of parsed.searchParams.keys()) {
      if (/cookie|token|auth|authorization|password|session/i.test(key)) {
        return { ok: false, code: "IMAGE_UPLOAD_SENSITIVE_URL", error: "图片地址包含敏感查询字段，未上传。" };
      }
    }
    parsed.username = "";
    parsed.password = "";
    parsed.hash = "";
    return { ok: true, url: parsed.href, hostname: parsed.hostname.toLowerCase() };
  }

  function normalizeImageUploadCategory(candidate) {
    const explicit = String(candidate?.uploadCategory || candidate?.productImageCategory || "").toLowerCase();
    if (["main", "sku", "detail", "other"].includes(explicit)) {
      return explicit;
    }
    const category = String(candidate?.category || "").toUpperCase();
    if (category === "MAIN") return "main";
    if (category === "SKU") return "sku";
    if (category === "DETAIL") return "detail";
    if (category === "OTHER") return "other";
    return "";
  }

  function buildImageUploadFailure(candidate, code, error, index = 0) {
    return {
      absoluteUrl: typeof candidate?.absoluteUrl === "string" ? candidate.absoluteUrl : "",
      source_url: typeof candidate?.source_url === "string" ? candidate.source_url : "",
      category: typeof candidate?.category === "string" ? candidate.category : "",
      sort_order: Number.isInteger(candidate?.sort_order) ? candidate.sort_order : index + 1,
      status: "failed",
      code,
      error
    };
  }

  function normalizeImageUploadQueue(candidates) {
    const seen = new Set();
    const queue = [];
    const failures = [];
    const list = Array.isArray(candidates) ? candidates.slice(0, 300) : [];
    list.forEach((candidate, index) => {
      const normalizedUrl = normalizeImageUploadSourceUrl(candidate?.source_url || candidate?.sourceUrl || candidate?.absoluteUrl);
      if (!normalizedUrl.ok) {
        failures.push(buildImageUploadFailure(candidate, normalizedUrl.code, normalizedUrl.error, index));
        return;
      }
      if (seen.has(normalizedUrl.url)) {
        return;
      }
      const category = normalizeImageUploadCategory(candidate);
      if (!category) {
        failures.push(buildImageUploadFailure(candidate, "IMAGE_UPLOAD_INVALID_CATEGORY", "图片分类无法映射到本机系统。", index));
        return;
      }
      seen.add(normalizedUrl.url);
      queue.push({
        absoluteUrl: normalizedUrl.url,
        source_url: normalizedUrl.url,
        category,
        sort_order: Number.isInteger(candidate?.sort_order) && candidate.sort_order > 0 ? candidate.sort_order : queue.length + 1,
        filename: typeof candidate?.filename === "string" ? candidate.filename : ""
      });
    });
    return { queue, failures };
  }

  async function ensureTaobaoImageCdnPermission(chromeApi) {
    if (!chromeApi?.permissions || typeof chromeApi.permissions.contains !== "function") {
      throw createImageUploadError(
        "IMAGE_UPLOAD_PERMISSION_UNAVAILABLE",
        "当前扩展上下文不支持校验图片 CDN 权限。",
        "permissions_api_unavailable"
      );
    }
    const contains = await containsOriginPermission(chromeApi, TAOBAO_IMAGE_CDN_PERMISSION);
    if (contains) {
      return true;
    }
    throw createImageUploadError(
      "IMAGE_UPLOAD_PERMISSION_DENIED",
      "未获得淘宝图片 CDN 权限，图片未上传。",
      TAOBAO_IMAGE_CDN_PERMISSION
    );
  }

  function detectUploadImageMime(bytes, clientMime = "") {
    const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
    let detected = "";
    if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
      detected = "image/jpeg";
    } else if (
      data.length >= 8 &&
      data[0] === 0x89 &&
      data[1] === 0x50 &&
      data[2] === 0x4e &&
      data[3] === 0x47 &&
      data[4] === 0x0d &&
      data[5] === 0x0a &&
      data[6] === 0x1a &&
      data[7] === 0x0a
    ) {
      detected = "image/png";
    } else if (
      data.length >= 12 &&
      data[0] === 0x52 &&
      data[1] === 0x49 &&
      data[2] === 0x46 &&
      data[3] === 0x46 &&
      data[8] === 0x57 &&
      data[9] === 0x45 &&
      data[10] === 0x42 &&
      data[11] === 0x50
    ) {
      detected = "image/webp";
    }
    if (!detected) {
      return { ok: false, code: "IMAGE_UPLOAD_UNSUPPORTED_SIGNATURE", error: "图片格式不支持。" };
    }
    const mime = String(clientMime || "").split(";")[0].trim().toLowerCase();
    if (mime && ["image/jpeg", "image/png", "image/webp"].includes(mime) && mime !== detected) {
      return { ok: false, code: "IMAGE_UPLOAD_MIME_MISMATCH", error: "图片 MIME 与内容签名不一致。" };
    }
    if (mime && !["image/jpeg", "image/png", "image/webp"].includes(mime)) {
      return { ok: false, code: "IMAGE_UPLOAD_UNSUPPORTED_MIME", error: "图片 MIME 不支持。" };
    }
    return { ok: true, mime: detected };
  }

  function extensionForMime(mime) {
    if (mime === "image/jpeg") return "jpg";
    if (mime === "image/png") return "png";
    if (mime === "image/webp") return "webp";
    return "bin";
  }

  async function fetchImageBinaryForUpload(item, options = {}) {
    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (typeof fetchFn !== "function") {
      throw createImageUploadError("IMAGE_FETCH_UNAVAILABLE", "当前扩展上下文不支持获取图片二进制。", "fetch_unavailable");
    }
    const timeoutMs = Number.isInteger(options.imageTimeoutMs) ? options.imageTimeoutMs : LOCAL_SYSTEM_IMAGE_UPLOAD_TIMEOUT_MS;
    const AbortControllerCtor = options.AbortControllerCtor || (typeof AbortController !== "undefined" ? AbortController : null);
    const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
    let timeoutId = null;
    if (controller && timeoutMs > 0 && typeof setTimeout === "function") {
      timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    }
    let response;
    try {
      response = await fetchFn(item.absoluteUrl, {
        method: "GET",
        credentials: "omit",
        signal: controller?.signal
      });
    } catch (error) {
      const aborted = error?.name === "AbortError" || controller?.signal?.aborted === true;
      throw createImageUploadError(
        aborted ? "IMAGE_FETCH_TIMEOUT" : "IMAGE_FETCH_FAILED",
        aborted ? "图片获取超时。" : "图片获取失败。",
        error instanceof Error ? error.message : String(error || "")
      );
    } finally {
      if (timeoutId !== null && typeof clearTimeout === "function") {
        clearTimeout(timeoutId);
      }
    }
    if (!response || response.ok !== true) {
      throw createImageUploadError(
        "IMAGE_FETCH_HTTP_ERROR",
        "图片获取失败（HTTP " + String(response?.status || "unknown") + "）。",
        "http_status:" + String(response?.status || "")
      );
    }
    const contentLength = Number(response.headers?.get?.("content-length"));
    const maxBytes = Number.isInteger(options.maxImageBytes) ? options.maxImageBytes : LOCAL_SYSTEM_IMAGE_MAX_BYTES;
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw createImageUploadError("IMAGE_TOO_LARGE", "图片超过本机系统单张大小上限。", "content_length:" + String(contentLength));
    }
    let arrayBuffer;
    if (typeof response.arrayBuffer === "function") {
      arrayBuffer = await response.arrayBuffer();
    } else if (typeof response.blob === "function") {
      arrayBuffer = await (await response.blob()).arrayBuffer();
    } else {
      throw createImageUploadError("IMAGE_FETCH_INVALID_RESPONSE", "图片响应格式无效。", "missing_array_buffer");
    }
    const bytes = new Uint8Array(arrayBuffer || []);
    if (bytes.length === 0) {
      throw createImageUploadError("IMAGE_EMPTY", "图片内容为空。", "empty_image");
    }
    if (bytes.length > maxBytes) {
      throw createImageUploadError("IMAGE_TOO_LARGE", "图片超过本机系统单张大小上限。", "bytes:" + String(bytes.length));
    }
    const mimeCheck = detectUploadImageMime(bytes, response.headers?.get?.("content-type") || "");
    if (!mimeCheck.ok) {
      throw createImageUploadError(mimeCheck.code, mimeCheck.error, item.absoluteUrl);
    }
    const BlobCtor = options.BlobCtor || (typeof Blob !== "undefined" ? Blob : null);
    if (typeof BlobCtor !== "function") {
      throw createImageUploadError("IMAGE_BLOB_UNAVAILABLE", "当前扩展上下文不支持图片 Blob 上传。", "blob_unavailable");
    }
    return {
      blob: new BlobCtor([bytes], { type: mimeCheck.mime }),
      mime: mimeCheck.mime,
      size: bytes.length
    };
  }

  function validateLocalSystemImageUploadResponse(payload) {
    return Boolean(
      payload &&
      typeof payload === "object" &&
      payload.status === "accepted" &&
      payload.image &&
      typeof payload.image === "object" &&
      typeof payload.image.created === "boolean"
    );
  }

  async function postTaobaoProductImageToLocalSystem(productId, item, binary, options = {}) {
    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (typeof fetchFn !== "function") {
      throw createImageUploadError("LOCAL_SYSTEM_UNAVAILABLE", "本机工作台未启动，请先启动商海观澜", "fetch_unavailable");
    }
    const FormDataCtor = options.FormDataCtor || (typeof FormData !== "undefined" ? FormData : null);
    if (typeof FormDataCtor !== "function") {
      throw createImageUploadError("IMAGE_FORMDATA_UNAVAILABLE", "当前扩展上下文不支持 multipart 上传。", "formdata_unavailable");
    }
    const form = new FormDataCtor();
    form.append("file", binary.blob, "image." + extensionForMime(binary.mime));
    form.append("category", item.category);
    form.append("sort_order", String(item.sort_order));
    form.append("source_url", item.source_url);
    const timeoutMs = Number.isInteger(options.imageTimeoutMs) ? options.imageTimeoutMs : LOCAL_SYSTEM_IMAGE_UPLOAD_TIMEOUT_MS;
    const AbortControllerCtor = options.AbortControllerCtor || (typeof AbortController !== "undefined" ? AbortController : null);
    const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
    let timeoutId = null;
    if (controller && timeoutMs > 0 && typeof setTimeout === "function") {
      timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    }
    let response;
    try {
      response = await fetchFn(
        LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL + "/" + encodeURIComponent(productId) + "/images",
        {
          method: "POST",
          body: form,
          credentials: "omit",
          signal: controller?.signal
        }
      );
    } catch (error) {
      const aborted = error?.name === "AbortError" || controller?.signal?.aborted === true;
      throw createImageUploadError(
        aborted ? "IMAGE_UPLOAD_TIMEOUT" : "IMAGE_UPLOAD_FAILED",
        aborted ? "图片上传超时。" : "图片上传失败。",
        error instanceof Error ? error.message : String(error || "")
      );
    } finally {
      if (timeoutId !== null && typeof clearTimeout === "function") {
        clearTimeout(timeoutId);
      }
    }
    if (!response || response.ok !== true) {
      throw createImageUploadError(
        "IMAGE_UPLOAD_HTTP_ERROR",
        "图片上传失败（HTTP " + String(response?.status || "unknown") + "）。",
        "http_status:" + String(response?.status || "")
      );
    }
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw createImageUploadError(
        "IMAGE_UPLOAD_INVALID_RESPONSE",
        "图片上传返回格式无效。",
        error instanceof Error ? error.message : String(error || "")
      );
    }
    if (!validateLocalSystemImageUploadResponse(payload)) {
      throw createImageUploadError("IMAGE_UPLOAD_INVALID_RESPONSE", "图片上传返回格式无效。", "invalid_image_upload_response");
    }
    return {
      absoluteUrl: item.absoluteUrl,
      source_url: item.source_url,
      category: item.category,
      sort_order: item.sort_order,
      status: payload.image.created ? "created" : "existing",
      created: payload.image.created,
      image: payload.image
    };
  }

  function notifyImageUploadProgress(chromeApi, clientRequestId, progress) {
    if (!clientRequestId || !chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
      return;
    }
    try {
      chromeApi.runtime.sendMessage({
        type: LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE,
        clientRequestId,
        ...progress
      }, () => {
        const _runtimeError = chromeApi.runtime.lastError;
      });
    } catch (_error) {
      // Progress is best-effort; final response remains authoritative.
    }
  }

  function respondAsyncOnce(sendResponse, promise, toErrorResponse) {
    let responded = false;
    const safeSend = (response) => {
      if (responded) {
        return;
      }
      responded = true;
      try {
        sendResponse(response);
      } catch (_error) {
        // The sender may have gone away; the async branch has still completed.
      }
    };
    Promise.resolve(promise)
      .then(safeSend)
      .catch((error) => safeSend(toErrorResponse(error)));
    return true;
  }

  function summarizeImageUploadResults(results) {
    const createdCount = results.filter((item) => item.status === "created").length;
    const existingCount = results.filter((item) => item.status === "existing").length;
    const failedCount = results.filter((item) => item.status === "failed").length;
    return {
      total: results.length,
      completedCount: createdCount + existingCount + failedCount,
      successCount: createdCount + existingCount,
      createdCount,
      existingCount,
      failedCount,
      results,
      failures: results.filter((item) => item.status === "failed")
    };
  }

  async function uploadTaobaoProductImages(chromeApi, collected, candidates, options = {}, clientRequestId = "") {
    const normalized = normalizeImageUploadQueue(candidates);
    const results = normalized.failures.slice();
    const queue = normalized.queue;
    if (queue.length === 0) {
      return summarizeImageUploadResults(results);
    }
    let nextIndex = 0;
    let stopped = false;
    const total = results.length + queue.length;
    notifyImageUploadProgress(chromeApi, clientRequestId, { completed: results.length, total });
    try {
      await ensureTaobaoImageCdnPermission(chromeApi);
    } catch (error) {
      queue.forEach((item) => {
        results.push(buildImageUploadFailure(
          item,
          error?.code || "IMAGE_UPLOAD_PERMISSION_DENIED",
          error?.userMessage || error?.message || "未获得淘宝图片 CDN 权限，图片未上传。",
          item.sort_order - 1
        ));
      });
      notifyImageUploadProgress(chromeApi, clientRequestId, { completed: results.length, total });
      return summarizeImageUploadResults(results);
    }
    const worker = async () => {
      while (!stopped && nextIndex < queue.length) {
        const item = queue[nextIndex];
        nextIndex += 1;
        try {
          await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
          const binary = await fetchImageBinaryForUpload(item, options);
          await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
          const uploaded = await postTaobaoProductImageToLocalSystem(collected.productId, item, binary, options);
          results.push(uploaded);
        } catch (error) {
          if (error?.code === "STALE_SCAN_RESULT") {
            stopped = true;
          }
          results.push(buildImageUploadFailure(
            item,
            error?.code || "IMAGE_UPLOAD_FAILED",
            error?.userMessage || error?.message || "图片上传失败。",
            item.sort_order - 1
          ));
        } finally {
          notifyImageUploadProgress(chromeApi, clientRequestId, { completed: results.length, total });
        }
      }
    };
    const concurrency = Math.max(1, Math.min(
      Number.isInteger(options.imageUploadConcurrency) ? options.imageUploadConcurrency : LOCAL_SYSTEM_IMAGE_UPLOAD_CONCURRENCY,
      LOCAL_SYSTEM_IMAGE_UPLOAD_CONCURRENCY
    ));
    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
    if (stopped && nextIndex < queue.length) {
      queue.slice(nextIndex).forEach((item) => {
        results.push(buildImageUploadFailure(item, "STALE_SCAN_RESULT", "页面已经切换，请等待重新扫描。", item.sort_order - 1));
      });
    }
    return summarizeImageUploadResults(results);
  }

  async function saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, message = {}, options = {}) {
    if (!message || message.type !== LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE || !Array.isArray(message.candidates)) {
      throw createLocalSystemSaveError("LOCAL_SYSTEM_INVALID_REQUEST", "保存商品与图片请求格式无效。", "invalid_save_with_images_message");
    }
    const collected = await collectCurrentVisibleProductDataTab(chromeApi);
    await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
    const localSystem = await postTaobaoVisibleProductToLocalSystem(collected.report, options);
    await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
    const imageUpload = await uploadTaobaoProductImages(
      chromeApi,
      collected,
      message.candidates,
      options,
      typeof message.clientRequestId === "string" ? message.clientRequestId : ""
    );
    await assertVisibleProductSaveTargetStillCurrent(chromeApi, collected);
    return {
      ...localSystem,
      report: collected.report,
      tabId: collected.tabId,
      windowId: collected.windowId,
      pageUrl: collected.pageUrl,
      pageTitle: collected.pageTitle,
      productId: collected.productId,
      imageUpload
    };
  }

  function getManualTaskProductId(url) {
    try {
      const parsed = new URL(String(url || ""));
      if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "item.taobao.com" || parsed.pathname.toLowerCase() !== "/item.htm") {
        return "";
      }
       const values = parsed.searchParams.getAll("id");
       if (values.length !== 1 || !/^\d{5,80}$/.test(values[0])) {
         return "";
       }
       return values[0];
    } catch (_error) {
      return "";
    }
  }

  function normalizeManualTask(task) {
    if (!task || typeof task !== "object" || !Number.isInteger(task.id) || typeof task.lease_token !== "string") {
      throw createManualTaskError("LOCAL_SYSTEM_INVALID_RESPONSE", "本机系统返回的监控任务无效，请稍后重试。", "invalid_task_shape");
    }
    const targetUrl = typeof task.target_url === "string" ? task.target_url : "";
    const productId = String(task.target_product_id || task.product_id || task.product?.external_product_id || "");
    const urlProductId = getManualTaskProductId(targetUrl);
    if (!urlProductId || !productId || urlProductId !== productId || task.platform !== "TAOBAO" || task.task_type !== "TAOBAO_PRODUCT_SNAPSHOT") {
      throw createManualTaskError("UNSUPPORTED_PAGE", "监控任务链接无效，未打开商品页面。", "task_target_validation_failed");
    }
    const scope = task.collection_scope;
    if (!scope || scope.product_data !== true || !Array.isArray(scope.image_categories) || scope.image_categories.length !== 2 || !scope.image_categories.includes("MAIN") || !scope.image_categories.includes("DETAIL")) {
      throw createManualTaskError("UNSUPPORTED_PAGE", "监控任务采集范围不可用，未执行。", "task_scope_validation_failed");
    }
    return {
      id: task.id,
      leaseToken: task.lease_token,
      targetUrl,
      productId,
      task
    };
  }

  async function claimManualCollectionTask(chromeApi, options = {}) {
    const health = await requestLocalSystemTaskJson(
      LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL.replace("/taobao/products", "/health"),
      { method: "GET" },
      options
    );
    if (health.status !== "ok") {
      throw createManualTaskError("LOCAL_SYSTEM_UNAVAILABLE", "本机工作台未启动，请先启动商海观澜", "invalid_health_response");
    }
    const payload = await requestLocalSystemTaskJson(
      LOCAL_SYSTEM_TAOBAO_TASK_CLAIM_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schema: "local-collection-task-claim.v1",
          executor: "PROJECT_012_EXTENSION",
          platforms: ["TAOBAO"],
          task_types: ["TAOBAO_PRODUCT_SNAPSHOT"]
        })
      },
      options
    );
    if (payload.task === null) {
      return { ok: false, code: "NO_PENDING_TASK", userMessage: "暂无待执行任务" };
    }
    return { ok: true, task: normalizeManualTask(payload.task) };
  }

  async function scheduleDailyCollectionTasks(chromeApi, options = {}) {
    const payload = await requestLocalSystemTaskJson(
      LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      },
      options
    );
    if (
      typeof payload.run_date !== "string" ||
      !Number.isInteger(payload.target_count) ||
      !Number.isInteger(payload.created_count) ||
      !Number.isInteger(payload.existing_count) ||
      !Array.isArray(payload.tasks)
    ) {
      throw createManualTaskError(
        "LOCAL_SYSTEM_INVALID_RESPONSE",
        "本机系统返回的每日监控任务格式无效，请稍后重试。",
        "invalid_daily_schedule_response"
      );
    }
    return payload;
  }

  function toManualTaskFailure(error) {
    const rawCode = typeof error?.code === "string" ? error.code.trim().toUpperCase() : "";
    const code = MANUAL_TASK_FAILURE_CODE_MAP[rawCode] || "UNKNOWN_FAILURE";
    const definition = MANUAL_TASK_FAILURES[code] || MANUAL_TASK_FAILURES.UNKNOWN_FAILURE;
    return {
      code,
      retryable: definition.retryable,
      userMessage: definition.userMessage
    };
  }

  async function failManualCollectionTask(task, error, options = {}) {
    if (!task || !Number.isInteger(task.id) || typeof task.leaseToken !== "string") {
      return null;
    }
    const failure = toManualTaskFailure(error);
    try {
      await requestLocalSystemTaskJson(
        LOCAL_SYSTEM_TAOBAO_TASK_COMPLETE_URL + "/" + encodeURIComponent(String(task.id)) + "/fail",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lease_token: task.leaseToken,
            error_code: failure.code,
            retryable: failure.retryable,
            message: failure.userMessage
          })
        },
        options
      );
    } catch (_releaseError) {
      // The lease is bounded on the system side; do not expose release diagnostics to users.
    }
    return failure;
  }

  async function completeManualCollectionTask(task, result, options = {}) {
    const payload = await requestLocalSystemTaskJson(
      LOCAL_SYSTEM_TAOBAO_TASK_COMPLETE_URL + "/" + encodeURIComponent(String(task.id)) + "/complete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lease_token: task.leaseToken, result })
      },
      options
    );
    if (payload.status !== "SUCCEEDED" || !payload.task) {
      throw createManualTaskError("LOCAL_SYSTEM_INVALID_RESPONSE", "本机系统未确认监控任务完成。", "invalid_task_completion_response");
    }
    return payload;
  }

  async function renewManualCollectionTask(task, options = {}) {
    const payload = await requestLocalSystemTaskJson(
      LOCAL_SYSTEM_TAOBAO_TASK_COMPLETE_URL + "/" + encodeURIComponent(String(task.id)) + "/renew",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lease_token: task.leaseToken })
      },
      options
    );
    if (payload.status !== "LEASED" || !payload.task) {
      throw createManualTaskError(
        "TASK_LEASE_LOST",
        "监控任务租约已失效，请重新入队",
        "invalid_task_renewal_response"
      );
    }
    return payload;
  }

  function startManualTaskLeaseRenewal(task, options = {}) {
    const intervalMs = Number.isInteger(options.leaseRenewIntervalMs)
      ? options.leaseRenewIntervalMs
      : LOCAL_SYSTEM_TASK_LEASE_RENEW_INTERVAL_MS;
    const schedule = options.setTimeoutFn || setTimeout;
    const cancel = options.clearTimeoutFn || clearTimeout;
    let stopped = false;
    let timer = null;
    let leaseError = null;

    const tick = async () => {
      if (stopped) return;
      try {
        await renewManualCollectionTask(task, options);
      } catch (error) {
        leaseError = error?.code === "TASK_LEASE_LOST"
          ? error
          : createManualTaskError(
            "TASK_LEASE_LOST",
            "监控任务租约已失效，请重新入队",
            "task_lease_renewal_failed"
          );
      } finally {
        if (!stopped && intervalMs > 0) timer = schedule(tick, intervalMs);
      }
    };

    if (intervalMs > 0) timer = schedule(tick, intervalMs);
    return {
      assertHealthy() {
        if (leaseError) throw leaseError;
      },
      stop() {
        stopped = true;
        if (timer !== null) cancel(timer);
        timer = null;
      }
    };
  }

  async function waitForManualTaskTabReady(chromeApi, tab, options = {}) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createManualTaskError("PAGE_NOT_READY", "监控页面尚未打开，请重试。", "created_tab_missing_id");
    }
    const timeoutMs = Number.isInteger(options.tabReadyTimeoutMs) ? options.tabReadyTimeoutMs : MANUAL_TASK_TAB_READY_TIMEOUT_MS;
    if (tab.status === "complete" && tab.url) {
      return tab;
    }
    if (!chromeApi?.tabs?.onUpdated?.addListener) {
      if (tab.url) return tab;
      throw createManualTaskError("PAGE_NOT_READY", "监控页面尚未准备完成，请稍后重试。", "tab_update_listener_unavailable");
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        if (chromeApi.tabs.onUpdated?.removeListener) chromeApi.tabs.onUpdated.removeListener(onUpdated);
        if (chromeApi.tabs.onRemoved?.removeListener) chromeApi.tabs.onRemoved.removeListener(onRemoved);
        if (timer !== null) clearTimeout(timer);
      };
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback(value);
      };
      const onUpdated = (tabId, changeInfo, updatedTab) => {
        if (tabId === tab.id && changeInfo?.status === "complete") {
          finish(resolve, updatedTab || { ...tab, ...changeInfo, status: "complete" });
        }
      };
      const onRemoved = (tabId) => {
        if (tabId === tab.id) {
          finish(reject, createManualTaskError("STALE_TARGET", "监控页面已关闭，任务未完成。", "task_tab_removed"));
        }
      };
      const timer = setTimeout(() => finish(reject, createManualTaskError("TASK_TIMEOUT", "监控页面加载超时，请重试。", "task_tab_ready_timeout")), timeoutMs);
      chromeApi.tabs.onUpdated.addListener(onUpdated);
      chromeApi.tabs.onRemoved?.addListener?.(onRemoved);
    });
  }

  function getManualTaskRedirectFailure(url) {
    try {
      const hostname = new URL(String(url || "")).hostname.toLowerCase();
      if (TAOBAO_LOGIN_HOSTS.includes(hostname)) {
        return createManualTaskError("LOGIN_REQUIRED", "需要登录淘宝后重试", "task_tab_redirected_to_taobao_login");
      }
      if (TAOBAO_VERIFICATION_HOSTS.includes(hostname)) {
        return createManualTaskError("RISK_CONTROL", "需要完成页面验证", "task_tab_redirected_to_taobao_verification");
      }
    } catch (_error) {
      // The regular identity guard handles unreadable or malformed tab URLs.
    }
    return null;
  }

  async function assertManualTaskTabStillCurrent(chromeApi, tabId, targetUrl, productId) {
    if (!chromeApi?.tabs?.get) return true;
    let tab;
    try {
      tab = await invokeChromeMethod(chromeApi.tabs.get.bind(chromeApi.tabs), [tabId], chromeApi.runtime);
    } catch (error) {
      throw createManualTaskError("STALE_TARGET", "监控页面已切换，任务未覆盖当前商品。", error);
    }
    const redirectFailure = getManualTaskRedirectFailure(tab?.url);
    if (redirectFailure) {
      throw redirectFailure;
    }
    const liveProductId = getManualTaskProductId(tab?.url || "");
    if (!tab || tab.id !== tabId || !liveProductId || liveProductId !== productId || getPageIdentity(tab.url) !== getPageIdentity(targetUrl)) {
      throw createManualTaskError("STALE_TARGET", "监控页面已切换，任务未覆盖当前商品。", "task_page_identity_changed");
    }
    return true;
  }

  async function closeOpenedManualTaskTab(chromeApi, tab) {
    const tabId = tab?.id;
    if (!Number.isInteger(tabId) || typeof chromeApi?.tabs?.remove !== "function") {
      return false;
    }
    try {
      await invokeChromeMethod(
        chromeApi.tabs.remove.bind(chromeApi.tabs),
        [tabId],
        chromeApi.runtime
      );
      return true;
    } catch (_error) {
      // A cleanup failure must not turn an already recorded task result into a second result.
      return false;
    }
  }

  function taskImageCandidates(collection) {
    const candidates = Array.isArray(collection?.report?.candidates)
      ? collection.report.candidates
      : [];
    return candidates.filter((candidate) => {
      const category = String(candidate?.category || candidate?.productImageCategory || candidate?.uploadCategory || "").toUpperCase();
      return category === "MAIN" || category === "DETAIL";
    });
  }

  async function uploadManualTaskImages(chromeApi, task, tabId, candidates, options = {}) {
    const normalized = normalizeImageUploadQueue(candidates);
    const results = normalized.failures.slice();
    if (normalized.queue.length === 0) return summarizeImageUploadResults(results);
    try {
      await ensureTaobaoImageCdnPermission(chromeApi);
    } catch (error) {
      normalized.queue.forEach((item) => results.push(buildImageUploadFailure(item, "IMAGE_UPLOAD_PERMISSION_DENIED", "未获得淘宝图片访问权限，图片未上传。", item.sort_order - 1)));
      return summarizeImageUploadResults(results);
    }
    let nextIndex = 0;
    const concurrency = Math.max(1, Math.min(LOCAL_SYSTEM_IMAGE_UPLOAD_CONCURRENCY, normalized.queue.length));
    const worker = async () => {
      while (nextIndex < normalized.queue.length) {
        const item = normalized.queue[nextIndex++];
        try {
          await assertManualTaskTabStillCurrent(chromeApi, tabId, task.targetUrl, task.productId);
          const binary = await fetchImageBinaryForUpload(item, options);
          await assertManualTaskTabStillCurrent(chromeApi, tabId, task.targetUrl, task.productId);
          results.push(await postTaobaoProductImageToLocalSystem(task.productId, item, binary, options));
        } catch (error) {
          results.push(buildImageUploadFailure(item, error?.code || "IMAGE_UPLOAD_FAILED", error?.userMessage || "图片上传失败。", item.sort_order - 1));
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
    return summarizeImageUploadResults(results);
  }

  async function executeClaimedCollectionTask(chromeApi, claimedTask, options = {}) {
    let openedTab = null;
    const leaseRenewal = startManualTaskLeaseRenewal(claimedTask, options);
    try {
      leaseRenewal.assertHealthy();
      if (
        options.automatic === true &&
        !(await containsOptionalHostPermission(chromeApi, claimedTask.targetUrl))
      ) {
        throw createManualTaskError(
          "PERMISSION_DENIED",
          "未获得淘宝页面访问权限，自动监控任务未执行。",
          "automatic_taobao_permission_missing"
        );
      }
      openedTab = await invokeChromeMethod(
        chromeApi.tabs.create.bind(chromeApi.tabs),
        [{ url: claimedTask.targetUrl, active: true }],
        chromeApi.runtime
      );
      openedTab = await waitForManualTaskTabReady(chromeApi, openedTab, options);
      leaseRenewal.assertHealthy();
      await assertManualTaskTabStillCurrent(chromeApi, openedTab.id, claimedTask.targetUrl, claimedTask.productId);
      const collection = await scanBridge.scanTab(chromeApi, openedTab, {
        bridgeRetryDelaysMs: [0, 250, 500, 1000],
        sleep: options.sleep
      });
      leaseRenewal.assertHealthy();
      await assertManualTaskTabStillCurrent(chromeApi, openedTab.id, claimedTask.targetUrl, claimedTask.productId);
      const report = await productDataCalibration.collectVisibleProductDataTab(chromeApi, openedTab, {
        visibleProductReadRetryDelaysMs: [0, 250, 500, 1000],
        bridgeRetryDelaysMs: [0, 250, 500, 1000],
        sleep: options.sleep,
        isCurrent: () => assertManualTaskTabStillCurrent(chromeApi, openedTab.id, claimedTask.targetUrl, claimedTask.productId)
      });
      leaseRenewal.assertHealthy();
      if (!report || report.product_id !== claimedTask.productId) {
        throw createManualTaskError("INCOMPLETE_PAGE", "页面信息不完整，未覆盖已有商品数据。", "task_product_id_mismatch");
      }
      const savedReport = { ...report, product_url: claimedTask.targetUrl };
      const localSystem = await postTaobaoVisibleProductToLocalSystem(savedReport, options);
      leaseRenewal.assertHealthy();
      await assertManualTaskTabStillCurrent(chromeApi, openedTab.id, claimedTask.targetUrl, claimedTask.productId);
      const imageUpload = await uploadManualTaskImages(chromeApi, claimedTask, openedTab.id, taskImageCandidates(collection), options);
      leaseRenewal.assertHealthy();
      await completeManualCollectionTask(
        claimedTask,
        {
          product_id: claimedTask.productId,
          snapshot_id: localSystem.snapshot_id,
          images: {
            succeeded: imageUpload.successCount,
            failed: imageUpload.failedCount,
            existing: imageUpload.existingCount
          }
        },
        options
      );
      const noChange = localSystem.created === false;
      const partialImageFailure = imageUpload.failedCount > 0;
      const status = partialImageFailure ? "PARTIAL_IMAGE_FAILURE" : noChange ? "NO_CHANGE" : "SUCCEEDED";
      let userMessage = "监控任务已完成";
      if (partialImageFailure) {
        userMessage = noChange
          ? "商品数据没有变化，部分图片失败，可在商品页重试"
          : "商品已保存，部分图片失败，可在商品页重试";
      } else if (noChange) {
        userMessage = imageUpload.successCount > 0
          ? "商品数据没有变化，图片已处理"
          : "本次读取成功，商品数据没有变化";
      }
      return {
        ok: true,
        status,
        dataStatus: noChange ? "NO_CHANGE" : "CREATED",
        userMessage,
        images: {
          succeeded: imageUpload.successCount,
          failed: imageUpload.failedCount,
          existing: imageUpload.existingCount
        }
      };
    } catch (error) {
      const failure = toManualTaskFailure(error);
      if (failure.code === "LOGIN_REQUIRED") {
        setTaobaoConnectorStatus("LOGIN_EXPIRED");
      }
      await failManualCollectionTask(claimedTask, failure, options);
      return { ok: false, code: failure.code, userMessage: failure.userMessage };
    } finally {
      leaseRenewal.stop();
      await closeOpenedManualTaskTab(chromeApi, openedTab);
      openedTab = null;
    }
  }

  function executeManualCollectionTask(chromeApi, options = {}) {
    if (manualTaskExecutionInFlight) return manualTaskExecutionInFlight;
    if (automaticTaskExecutionInFlight) {
      return Promise.resolve({ ok: false, code: "TASK_EXECUTION_BUSY", userMessage: "已有监控任务正在执行" });
    }
    manualTaskExecutionInFlight = (async () => {
      try {
        const claim = await claimManualCollectionTask(chromeApi, options);
        if (!claim.ok) return claim;
        return executeClaimedCollectionTask(chromeApi, claim.task, options);
      } catch (error) {
        const failure = toManualTaskFailure(error);
        return { ok: false, code: failure.code, userMessage: failure.userMessage };
      }
    })().finally(() => {
      manualTaskExecutionInFlight = null;
    });
    return manualTaskExecutionInFlight;
  }

  function createManualCollectionTaskBatchSummary() {
    return {
      ok: true,
      status: "NO_TASKS",
      processedCount: 0,
      successCount: 0,
      noChangeCount: 0,
      partialImageFailureCount: 0,
      failedCount: 0,
      imageSucceededCount: 0,
      imageExistingCount: 0,
      imageFailedCount: 0
    };
  }

  function nonNegativeInteger(value) {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : 0;
  }

  function applyManualCollectionTaskBatchResult(summary, result) {
    summary.processedCount += 1;
    if (result.ok) {
      summary.successCount += 1;
      if (result.status === "NO_CHANGE") summary.noChangeCount += 1;
      if (result.status === "PARTIAL_IMAGE_FAILURE") summary.partialImageFailureCount += 1;
      summary.imageSucceededCount += nonNegativeInteger(result.images?.succeeded);
      summary.imageExistingCount += nonNegativeInteger(result.images?.existing);
      summary.imageFailedCount += nonNegativeInteger(result.images?.failed);
    } else {
      summary.failedCount += 1;
      summary.ok = false;
    }
    summary.status = summary.failedCount > 0
      ? "PARTIAL_FAILURE"
      : summary.partialImageFailureCount > 0
        ? "PARTIAL_IMAGE_FAILURE"
        : "COMPLETED";
    return summary;
  }

  function formatManualCollectionTaskBatchMessage(summary) {
    if (summary.failedCount > 0) {
      return "监控任务部分完成：成功 " + String(summary.successCount) + " 条，失败 " + String(summary.failedCount) + " 条，可重试失败任务";
    }
    if (summary.partialImageFailureCount > 0) {
      return "监控任务完成：已处理 " + String(summary.processedCount) + " 条；图片成功 " + String(summary.imageSucceededCount) + " 张，失败 " + String(summary.imageFailedCount) + " 张，可重新入队补采";
    }
    if (summary.noChangeCount > 0) {
      return "监控任务完成：已处理 " + String(summary.processedCount) + " 条，其中 " + String(summary.noChangeCount) + " 条数据没有变化";
    }
    return "监控任务完成：已处理 " + String(summary.processedCount) + " 条";
  }

  async function executeManualCollectionTaskBatch(chromeApi, options = {}) {
    const summary = createManualCollectionTaskBatchSummary();
    let claimFailure = null;
    for (let index = 0; index < MANUAL_COLLECTION_MAX_TASKS_PER_RUN; index += 1) {
      let claim;
      try {
        claim = await claimManualCollectionTask(chromeApi, options);
      } catch (error) {
        const failure = toManualTaskFailure(error);
        claimFailure = failure;
        summary.ok = false;
        summary.status = "CLAIM_FAILED";
        summary.code = failure.code;
        summary.userMessage = failure.userMessage;
        break;
      }
      if (!claim.ok) {
        if (summary.processedCount === 0) {
          return claim;
        }
        break;
      }
      const result = await executeClaimedCollectionTask(chromeApi, claim.task, options);
      applyManualCollectionTaskBatchResult(summary, result);
    }
    if (claimFailure) {
      return summary;
    }
    if (summary.processedCount >= MANUAL_COLLECTION_MAX_TASKS_PER_RUN) {
      summary.status = "BATCH_LIMIT_REACHED";
      summary.userMessage = "本次已顺序处理 " + String(summary.processedCount) + " 条任务，仍有待处理任务时请再次执行";
      return summary;
    }
    summary.userMessage = formatManualCollectionTaskBatchMessage(summary);
    return summary;
  }

  function executeManualCollectionTasks(chromeApi, options = {}) {
    if (manualTaskExecutionInFlight) return manualTaskExecutionInFlight;
    if (automaticTaskExecutionInFlight) {
      return Promise.resolve({ ok: false, code: "TASK_EXECUTION_BUSY", userMessage: "已有监控任务正在执行" });
    }
    manualTaskExecutionInFlight = (async () => {
      try {
        return await executeManualCollectionTaskBatch(chromeApi, options);
      } catch (error) {
        const failure = toManualTaskFailure(error);
        return { ok: false, code: failure.code, userMessage: failure.userMessage };
      }
    })().finally(() => {
      manualTaskExecutionInFlight = null;
    });
    return manualTaskExecutionInFlight;
  }

  function executeAutomaticCollectionTasks(chromeApi, options = {}) {
    if (automaticTaskExecutionInFlight) return automaticTaskExecutionInFlight;
    if (manualTaskExecutionInFlight) {
      return Promise.resolve({ ok: false, code: "TASK_EXECUTION_BUSY", userMessage: "已有监控任务正在执行" });
    }
    automaticTaskExecutionInFlight = (async () => {
      let schedule;
      try {
        schedule = await scheduleDailyCollectionTasks(chromeApi, options);
      } catch (error) {
        const failure = toManualTaskFailure(error);
        return { ok: false, code: failure.code, userMessage: failure.userMessage };
      }
      const summary = {
        ok: true,
        status: "NO_TASKS",
        runDate: schedule.run_date,
        targetCount: schedule.target_count,
        createdCount: schedule.created_count,
        existingCount: schedule.existing_count,
        processedCount: 0,
        failedCount: 0
      };
      for (let index = 0; index < AUTOMATIC_COLLECTION_MAX_TASKS_PER_RUN; index += 1) {
        let claim;
        try {
          claim = await claimManualCollectionTask(chromeApi, options);
        } catch (error) {
          const failure = toManualTaskFailure(error);
          summary.ok = false;
          summary.status = "CLAIM_FAILED";
          summary.code = failure.code;
          summary.userMessage = failure.userMessage;
          break;
        }
        if (!claim.ok) {
          break;
        }
        const result = await executeClaimedCollectionTask(chromeApi, claim.task, {
          ...options,
          automatic: true
        });
        summary.processedCount += 1;
        if (!result.ok) {
          summary.failedCount += 1;
          summary.ok = false;
        }
        summary.status = summary.failedCount > 0 ? "PARTIAL_FAILURE" : "COMPLETED";
      }
      return summary;
    })().finally(() => {
      automaticTaskExecutionInFlight = null;
    });
    return automaticTaskExecutionInFlight;
  }

  function buildProductDataCalibrationReportFilename(now = new Date()) {
    return productDataCalibration.buildCalibrationReportFilename(now);
  }

  function buildProductDataReportFilename(now = new Date()) {
    return productDataContract.buildProductDataExportFilename(now);
  }

  function buildProductDataReportFilenameForReport(report, now = new Date()) {
    return productDataContract.isTaobaoVisibleProductExport?.(report)
      ? productDataContract.buildTaobaoVisibleProductExportFilename(report, now)
      : buildProductDataReportFilename(now);
  }

  function isValidProductDataCalibrationExportMessage(message) {
    return Boolean(
      message &&
      message.type === PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE &&
      message.report &&
      message.report.reportType === productDataCalibration.REPORT_TYPE &&
      message.report.privacy?.validation?.ok === true &&
      core.isSafeRelativeFilename(message.filename || buildProductDataCalibrationReportFilename()) &&
      /\.json$/i.test(message.filename || ".json")
    );
  }

  function isValidProductDataExportMessage(message) {
    const visibleProduct = productDataContract.isTaobaoVisibleProductExport?.(message?.report) === true;
    if (visibleProduct) {
      const validation = productDataContract.validateTaobaoVisibleProductExport(message.report);
      return Boolean(
        message &&
        message.type === PRODUCT_DATA_EXPORT_MESSAGE_TYPE &&
        validation.ok === true &&
        core.isSafeRelativeFilename(message.filename || buildProductDataReportFilenameForReport(message.report)) &&
        /\.json$/i.test(message.filename || ".json")
      );
    }
    return Boolean(
      message &&
      message.type === PRODUCT_DATA_EXPORT_MESSAGE_TYPE &&
      message.report &&
      message.report.reportType === productDataContract.PRODUCT_DATA_REPORT_TYPE &&
      productDataContract.validateExportPrivacy(message.report).ok === true &&
      productDataContract.hasTrustedIdentity(message.report) === true &&
      productDataContract.hasExportableSection(message.report) === true &&
      message.report.availability === productDataContract.SECTION_STATUS.READY &&
      core.isSafeRelativeFilename(message.filename || buildProductDataReportFilename()) &&
      /\.json$/i.test(message.filename || ".json")
    );
  }

  async function downloadJsonReport(message, chromeApi, fallbackFilename, invalidMessage, unsupportedMessage) {
    const filename = message?.filename || fallbackFilename;
    if (!chromeApi?.downloads || typeof chromeApi.downloads.download !== "function") {
      return { ok: false, error: unsupportedMessage };
    }
    let reportJson;
    try {
      reportJson = JSON.stringify(message.report, null, 2);
    } catch (_error) {
      return { ok: false, error: "JSON 报告无法序列化。" };
    }
    if (!reportJson || reportJson.length > 5 * 1024 * 1024) {
      return { ok: false, error: "JSON 报告内容为空或过大。" };
    }
    if (!core.isSafeRelativeFilename(filename) || !/\.json$/i.test(filename)) {
      return { ok: false, error: invalidMessage };
    }
    const downloadId = await invokeChromeMethod(
      chromeApi.downloads.download.bind(chromeApi.downloads),
      [{
        url: "data:application/json;charset=utf-8," + encodeURIComponent(reportJson),
        filename,
        conflictAction: "uniquify",
        saveAs: false
      }],
      chromeApi.runtime
    );
    if (!Number.isInteger(downloadId)) {
      throw new Error("浏览器未返回有效的 JSON 报告下载编号。");
    }
    return { ok: true, downloadId, filename };
  }

  async function downloadProductDataCalibrationReport(message, chromeApi) {
    const filename = message?.filename || buildProductDataCalibrationReportFilename();
    const checkedMessage = { ...message, filename };
    if (!isValidProductDataCalibrationExportMessage(checkedMessage)) {
      return { ok: false, error: "商品数据校准报告导出请求格式无效或隐私校验未通过。" };
    }
    const privacy = productDataCalibration.validateReportPrivacy(checkedMessage.report);
    if (!privacy.ok) {
      return { ok: false, error: "商品数据校准报告隐私校验未通过。", violations: privacy.violations };
    }
    return downloadJsonReport(
      checkedMessage,
      chromeApi,
      filename,
      "商品数据校准报告导出请求格式无效。",
      "当前扩展上下文不支持本地下载商品数据校准报告。"
    );
  }

  async function downloadProductDataReport(message, chromeApi) {
    const filename = message?.filename || buildProductDataReportFilenameForReport(message?.report);
    const checkedMessage = { ...message, filename };
    if (!isValidProductDataExportMessage(checkedMessage)) {
      return { ok: false, error: "商品数据导出请求格式无效或隐私校验未通过。" };
    }
    const privacy = productDataContract.isTaobaoVisibleProductExport?.(checkedMessage.report)
      ? productDataContract.validateTaobaoVisibleProductExport(checkedMessage.report)
      : productDataContract.validateExportPrivacy(checkedMessage.report);
    if (!privacy.ok) {
      return { ok: false, error: "商品数据导出隐私校验未通过。", violations: privacy.violations };
    }
    return downloadJsonReport(
      checkedMessage,
      chromeApi,
      filename,
      "商品数据导出请求格式无效。",
      "当前扩展上下文不支持本地下载商品数据。"
    );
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
    const sourceValidation = await validateDownloadSource(message.source, chromeApi);
    if (sourceValidation.ok !== true) {
      return sourceValidation;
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

  function buildJdCalibrationReportFilename(now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    return "competitor-images/" + core.getLocalDatePath(now) + "/jd_dom_calibration_report.v1." + timestamp + ".json";
  }

  function isValidJdCalibrationExportMessage(message) {
    return Boolean(
      message &&
      message.type === JD_CALIBRATION_EXPORT_MESSAGE_TYPE &&
      message.report &&
      message.report.reportType === jdCalibration.REPORT_TYPE &&
      message.report.privacy?.validation?.ok === true &&
      core.isSafeRelativeFilename(message.filename || buildJdCalibrationReportFilename()) &&
      /\.json$/i.test(message.filename || ".json")
    );
  }

  async function downloadJdCalibrationReport(message, chromeApi) {
    const filename = message?.filename || buildJdCalibrationReportFilename();
    const checkedMessage = { ...message, filename };
    if (!isValidJdCalibrationExportMessage(checkedMessage)) {
      return { ok: false, error: "京东校准报告导出请求格式无效或隐私校验未通过。" };
    }
    const privacy = jdCalibration.validateReportPrivacy(checkedMessage.report);
    if (!privacy.ok) {
      return { ok: false, error: "京东校准报告隐私校验未通过。", violations: privacy.violations };
    }
    if (!chromeApi?.downloads || typeof chromeApi.downloads.download !== "function") {
      return { ok: false, error: "当前扩展上下文不支持本地下载京东校准报告。" };
    }
    const reportJson = JSON.stringify(checkedMessage.report, null, 2);
    if (!reportJson || reportJson.length > 5 * 1024 * 1024) {
      return { ok: false, error: "京东校准报告内容为空或过大。" };
    }
    const downloadId = await invokeChromeMethod(
      chromeApi.downloads.download.bind(chromeApi.downloads),
      [{
        url: "data:application/json;charset=utf-8," + encodeURIComponent(reportJson),
        filename,
        conflictAction: "uniquify",
        saveAs: false
      }],
      chromeApi.runtime
    );
    if (!Number.isInteger(downloadId)) {
      throw new Error("浏览器未返回有效的京东校准报告下载编号。");
    }
    return { ok: true, downloadId, filename };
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
      rememberPendingHostPermission(
        context.tabId,
        requestOptionalHostPermissionForTab(chromeApi, tab)
      );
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

  async function ensureDailyCollectionAlarm(chromeApi) {
    if (!chromeApi?.alarms || typeof chromeApi.alarms.create !== "function") {
      return false;
    }
    try {
      const result = chromeApi.alarms.create(
        DAILY_COLLECTION_ALARM_NAME,
        { periodInMinutes: AUTOMATIC_COLLECTION_DISPATCH_INTERVAL_MINUTES }
      );
      if (result && typeof result.then === "function") {
        await result;
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  function registerAutomaticCollectionListeners(chromeApi) {
    if (!chromeApi?.alarms?.onAlarm?.addListener) {
      return false;
    }
    void ensureDailyCollectionAlarm(chromeApi);
    void ensureConnectorHeartbeatAlarm(chromeApi);
    void sendConnectorHeartbeat();
    chromeApi.alarms.onAlarm.addListener((alarm) => {
      if (alarm?.name === CONNECTOR_HEARTBEAT_ALARM_NAME) {
        void sendConnectorHeartbeat();
        return;
      }
      if (alarm?.name !== DAILY_COLLECTION_ALARM_NAME) {
        return;
      }
      void executeAutomaticCollectionTasks(chromeApi);
    });
    if (chromeApi.runtime?.onStartup?.addListener) {
      chromeApi.runtime.onStartup.addListener(() => {
        void ensureDailyCollectionAlarm(chromeApi);
        void ensureConnectorHeartbeatAlarm(chromeApi);
        void sendConnectorHeartbeat();
        void executeAutomaticCollectionTasks(chromeApi);
      });
    }
    if (chromeApi.runtime?.onInstalled?.addListener) {
      chromeApi.runtime.onInstalled.addListener(() => {
        void ensureDailyCollectionAlarm(chromeApi);
        void ensureConnectorHeartbeatAlarm(chromeApi);
        void sendConnectorHeartbeat();
        void executeAutomaticCollectionTasks(chromeApi);
      });
    }
    return true;
  }

  function registerMessageListener(chromeApi) {
    if (!chromeApi || !chromeApi.runtime || !chromeApi.runtime.onMessage) {
      return false;
    }
    chromeApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
      const knownMessageTypes = [
        MESSAGE_TYPE,
        SCAN_AUTHORIZED_TAB_MESSAGE_TYPE,
        ANNOTATION_EXPORT_MESSAGE_TYPE,
        PAGE_STATUS_MESSAGE_TYPE,
        JD_CALIBRATION_MESSAGE_TYPE,
        JD_CALIBRATION_EXPORT_MESSAGE_TYPE,
        PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE,
        PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE,
        VISIBLE_PRODUCT_DATA_MESSAGE_TYPE,
        PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
        LOCAL_SYSTEM_SAVE_MESSAGE_TYPE,
        LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
        MANUAL_COLLECTION_TASK_MESSAGE_TYPE
      ];
      if (!message || !knownMessageTypes.includes(message.type)) {
        return false;
      }
      if (message.type === PAGE_STATUS_MESSAGE_TYPE) {
        getCurrentPageStatus(chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({
            ok: false,
            code: error?.code || "PAGE_STATUS_FAILED",
            error: error?.userMessage || "无法识别当前页面状态。",
            diagnostic: error?.diagnosticMessage || (error instanceof Error ? error.message : String(error || ""))
          }));
        return true;
      }
      if (message.type === SCAN_AUTHORIZED_TAB_MESSAGE_TYPE) {
        scanAuthorizedTab(chromeApi)
          .then((collection) => sendResponse({ ok: true, collection }))
          .catch((error) => sendResponse(scanBridge.toErrorResponse(error)));
        return true;
      }
      if (message.type === JD_CALIBRATION_MESSAGE_TYPE) {
        calibrateCurrentJdTab(chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse(jdCalibration.toErrorResponse(error)));
        return true;
      }
      if (message.type === JD_CALIBRATION_EXPORT_MESSAGE_TYPE) {
        downloadJdCalibrationReport(message, chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
      }
      if (message.type === PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE) {
        calibrateCurrentProductDataTab(chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse(productDataCalibration.toErrorResponse(error)));
        return true;
      }
      if (message.type === PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE) {
        downloadProductDataCalibrationReport(message, chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
      }
      if (message.type === VISIBLE_PRODUCT_DATA_MESSAGE_TYPE) {
        collectCurrentVisibleProductDataTab(chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse(productDataCalibration.toErrorResponse(error)));
        return true;
      }
      if (message.type === PRODUCT_DATA_EXPORT_MESSAGE_TYPE) {
        downloadProductDataReport(message, chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
      }
      if (message.type === LOCAL_SYSTEM_SAVE_MESSAGE_TYPE) {
        saveCurrentVisibleProductToLocalSystem(chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse(productDataCalibration.toErrorResponse(error)));
        return true;
      }
      if (message.type === LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE) {
        return respondAsyncOnce(
          sendResponse,
          saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, message),
          (error) => productDataCalibration.toErrorResponse(error)
        );
      }
      if (message.type === MANUAL_COLLECTION_TASK_MESSAGE_TYPE) {
        return respondAsyncOnce(
          sendResponse,
          executeManualCollectionTasks(chromeApi),
          (error) => ({ ok: false, code: error?.code || "UNKNOWN_FAILURE", userMessage: error?.userMessage || "执行失败，可重试" })
        );
      }
      if (message.type === ANNOTATION_EXPORT_MESSAGE_TYPE) {
        downloadAnnotationReport(message, chromeApi)
          .then(sendResponse)
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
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
    JD_CALIBRATION_EXPORT_MESSAGE_TYPE,
    JD_CALIBRATION_MESSAGE_TYPE,
    PAGE_STATUS_MESSAGE_TYPE,
    PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE,
    PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE,
    PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
    LOCAL_SYSTEM_SAVE_MESSAGE_TYPE,
    LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    MANUAL_COLLECTION_TASK_MESSAGE_TYPE,
    LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE,
    LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL,
    LOCAL_SYSTEM_CONNECTOR_HEARTBEAT_URL,
    LOCAL_SYSTEM_TAOBAO_TASK_CLAIM_URL,
    LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL,
    LOCAL_SYSTEM_TAOBAO_TASK_COMPLETE_URL,
    LOCAL_SYSTEM_TASK_LEASE_RENEW_INTERVAL_MS,
    DAILY_COLLECTION_ALARM_NAME,
    CONNECTOR_HEARTBEAT_ALARM_NAME,
    CONNECTOR_EXTENSION_NAME,
    CONNECTOR_EXTENSION_VERSION,
    CONNECTOR_HEARTBEAT_SCHEMA,
    AUTOMATIC_COLLECTION_DISPATCH_INTERVAL_MINUTES,
    CONNECTOR_HEARTBEAT_INTERVAL_MINUTES,
    AUTOMATIC_COLLECTION_MAX_TASKS_PER_RUN,
    LOCAL_SYSTEM_REQUEST_TIMEOUT_MS,
    LOCAL_SYSTEM_MAX_PAYLOAD_BYTES,
    LOCAL_SYSTEM_IMAGE_UPLOAD_TIMEOUT_MS,
    LOCAL_SYSTEM_IMAGE_MAX_BYTES,
    LOCAL_SYSTEM_IMAGE_UPLOAD_CONCURRENCY,
    TAOBAO_IMAGE_CDN_PERMISSION,
    VISIBLE_PRODUCT_DATA_MESSAGE_TYPE,
    SCAN_AUTHORIZED_TAB_MESSAGE_TYPE,
    buildJdCalibrationReportFilename,
    buildProductDataCalibrationReportFilename,
    buildProductDataReportFilename,
    buildProductDataReportFilenameForReport,
    calibrateCurrentProductDataTab,
    collectCurrentVisibleProductDataTab,
    createLocalSystemSaveError,
    calibrateCurrentJdTab,
    clearAuthorizedScanContext,
    containsJdCalibrationPermission,
    downloadAnnotationReport,
    downloadJdCalibrationReport,
    downloadProductDataCalibrationReport,
    downloadProductDataReport,
    downloadSelected,
    getCurrentPageStatus,
    getJdCalibrationPermissionState,
    getSafeOrigin,
    getPageIdentity,
    getJdOptionalHostPermissionPattern,
    getOptionalHostPermissionPattern,
    cloneAuthorizedScanContext,
    containsOptionalHostPermission,
    invokeChromeMethod,
    isValidJdCalibrationExportMessage,
    isValidProductDataCalibrationExportMessage,
    isValidProductDataExportMessage,
    normalizeImageUploadQueue,
    normalizeImageUploadSourceUrl,
    postTaobaoProductImageToLocalSystem,
    postTaobaoVisibleProductToLocalSystem,
    isValidDownloadCandidate,
    normalizeDownloadSource,
    JD_OPTIONAL_HOST_PERMISSIONS,
    OPTIONAL_HOST_PERMISSIONS,
    requestOptionalHostPermissionForTab,
    registerActionClick,
    registerAutomaticCollectionListeners,
    sendConnectorHeartbeat,
    setTaobaoConnectorStatus,
    ensureConnectorHeartbeatAlarm,
    registerSidePanelBehavior,
    registerTabLifecycleListeners,
    rememberActionGrant,
    waitForPendingHostPermission,
    registerMessageListener,
    resolveAuthorizedScanTarget,
    resolveAuthorizedTab,
    saveCurrentTaobaoProductAndImagesToLocalSystem,
    claimManualCollectionTask,
    scheduleDailyCollectionTasks,
    completeManualCollectionTask,
    renewManualCollectionTask,
    startManualTaskLeaseRenewal,
    executeAutomaticCollectionTasks,
    createManualCollectionTaskBatchSummary,
    applyManualCollectionTaskBatchResult,
    formatManualCollectionTaskBatchMessage,
    executeManualCollectionTask,
    executeManualCollectionTasks,
    MANUAL_COLLECTION_MAX_TASKS_PER_RUN,
    failManualCollectionTask,
    getManualTaskProductId,
    normalizeManualTask,
    uploadManualTaskImages,
    waitForManualTaskTabReady,
    saveCurrentVisibleProductToLocalSystem,
    scanAuthorizedTab,
    validateLocalSystemSaveResponse,
    validateDownloadSource,
    waitForDownload,
    ensureDailyCollectionAlarm
  };
});
