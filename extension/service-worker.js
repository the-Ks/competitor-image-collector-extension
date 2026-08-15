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
  const LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL = "http://127.0.0.1:18012/api/v1/local-connector/taobao/products";
  const LOCAL_SYSTEM_REQUEST_TIMEOUT_MS = 5000;
  const LOCAL_SYSTEM_MAX_PAYLOAD_BYTES = 64 * 1024;
  const PAGE_STATUS_MESSAGE_TYPE = jdCalibration.PAGE_STATUS_MESSAGE_TYPE;
  const OPTIONAL_HOST_PERMISSIONS = platformApi.AUTOSCAN_OPTIONAL_HOST_PERMISSIONS;
  const JD_OPTIONAL_HOST_PERMISSIONS = platformApi.JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS;
  const GRANT_TIMEOUT_MS = 5 * 60 * 1000;
  let authorizedScanContext = null;
  const pendingHostPermissionRequests = new Map();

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

  async function assertScanTargetStillCurrent(chromeApi, target) {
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
    return true;
  }

  async function scanAuthorizedTab(chromeApi, options = {}) {
    const target = await resolveAuthorizedScanTarget(chromeApi, options.now);
    try {
      const collection = await scanBridge.scanTab(chromeApi, target.tab);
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

  function getUserFacingPageStatus(tab, jdPermissionState = null) {
    const url = tab?.url || "";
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
      return {
        ok: true,
        pageType: "AUTOSCAN_PRODUCT",
        platform: platform.platform,
        permissionGroup: platformApi.PERMISSION_GROUPS.TAOBAO_TMALL,
        calibrationState: "NOT_APPLICABLE",
        userMessage: "当前为淘宝/天猫商品页，可使用图片扫描。"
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
    return {
      ...getUserFacingPageStatus(tab, jdPermissionState),
      tabId: tab.id,
      pageTitle: typeof tab.title === "string" ? tab.title : "",
      diagnostic: {
        host: (() => {
          try {
            return new URL(tab.url || "").hostname.toLowerCase();
          } catch (_error) {
            return "";
          }
        })(),
        code: getUserFacingPageStatus(tab, jdPermissionState).pageType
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

  async function calibrateCurrentProductDataTab(chromeApi) {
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
    const report = await productDataCalibration.calibrateTab(chromeApi, tab);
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

  async function collectCurrentVisibleProductDataTab(chromeApi) {
    const target = await resolveAuthorizedScanTarget(chromeApi);
    const tab = target.tab;
    const platform = platformApi.identifyPlatform(tab.url || "");
    if (platform.platform !== "TAOBAO" || !productDataCalibration.isTaobaoSelectorContractApplicable(platform.platform, tab.url || "")) {
      throw productDataCalibration.createProductDataCalibrationError(
        "TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE",
        "当前页面暂不支持商品数据导出。",
        platform.platform || platformApi.UNKNOWN_PLATFORM
      );
    }
    const report = await productDataCalibration.collectVisibleProductDataTab(chromeApi, tab);
    await assertScanTargetStillCurrent(chromeApi, target);
    const targetProductId = productDataContract.extractProductId("TAOBAO", tab.url || "");
    if (!targetProductId || report?.product_id !== targetProductId) {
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
    if (collected?.pageUrl && tab.url && getPageIdentity(tab.url) !== getPageIdentity(collected.pageUrl)) {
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
        "本机系统未启动，请先启动 012-system",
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
        aborted ? "本机系统响应超时，请确认 012-system 已启动。" : "本机系统未启动，请先启动 012-system",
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
        LOCAL_SYSTEM_SAVE_MESSAGE_TYPE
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
    LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL,
    LOCAL_SYSTEM_REQUEST_TIMEOUT_MS,
    LOCAL_SYSTEM_MAX_PAYLOAD_BYTES,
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
    postTaobaoVisibleProductToLocalSystem,
    isValidDownloadCandidate,
    normalizeDownloadSource,
    JD_OPTIONAL_HOST_PERMISSIONS,
    OPTIONAL_HOST_PERMISSIONS,
    requestOptionalHostPermissionForTab,
    registerActionClick,
    registerSidePanelBehavior,
    registerTabLifecycleListeners,
    rememberActionGrant,
    waitForPendingHostPermission,
    registerMessageListener,
    resolveAuthorizedScanTarget,
    resolveAuthorizedTab,
    saveCurrentVisibleProductToLocalSystem,
    scanAuthorizedTab,
    validateLocalSystemSaveResponse,
    validateDownloadSource,
    waitForDownload
  };
});
