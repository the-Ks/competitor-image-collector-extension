(function attachProject012Platform(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Platform = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const UNKNOWN_PLATFORM = "UNKNOWN";
  const PERMISSION_GROUPS = Object.freeze({
    TAOBAO_TMALL: "TAOBAO_TMALL",
    JD: "JD"
  });
  const AUTOSCAN_OPTIONAL_HOST_PERMISSIONS = Object.freeze([
    "*://*.taobao.com/*",
    "*://*.tmall.com/*"
  ]);
  const JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS = Object.freeze([
    "https://item.jd.com/*"
  ]);
  const OPTIONAL_HOST_PERMISSION_GROUPS = Object.freeze({
    [PERMISSION_GROUPS.TAOBAO_TMALL]: AUTOSCAN_OPTIONAL_HOST_PERMISSIONS,
    [PERMISSION_GROUPS.JD]: JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS
  });

  const PLATFORM_DOMAINS = Object.freeze([
    { platform: "TAOBAO", domains: ["taobao.com"] },
    { platform: "TMALL", domains: ["tmall.com"] },
    { platform: "ALIBABA_1688", domains: ["1688.com"] },
    { platform: "JD", domains: ["jd.com"] },
    { platform: "PINDUODUO", domains: ["pinduoduo.com"] },
    { platform: "DOUYIN_ECOMMERCE", domains: ["douyin.com"] },
    { platform: "AMAZON", domains: ["amazon.com", "amazon.cn"] },
    { platform: "EBAY", domains: ["ebay.com"] },
    { platform: "SHOPEE", domains: ["shopee.com"] },
    { platform: "TEMU", domains: ["temu.com"] },
    { platform: "ALIEXPRESS", domains: ["aliexpress.com"] }
  ]);

  function normalizeHostname(value) {
    const raw = String(value || "").trim().toLowerCase();
    if (!raw) {
      return "";
    }
    try {
      return new URL(raw.includes("://") ? raw : "https://" + raw).hostname.toLowerCase();
    } catch (error) {
      return "";
    }
  }

  function matchesDomain(hostname, domain) {
    return hostname === domain || hostname.endsWith("." + domain);
  }

  function identifyPlatform(input) {
    const raw = String(input || "").trim();
    let url = null;
    let hostname = "";

    try {
      url = new URL(raw);
      hostname = url.hostname.toLowerCase();
    } catch (error) {
      hostname = normalizeHostname(raw);
    }

    if (url && !["http:", "https:"].includes(url.protocol)) {
      return {
        platform: UNKNOWN_PLATFORM,
        hostname,
        matchedDomain: null,
        protocol: url.protocol,
        reason: "unsupported-protocol"
      };
    }

    for (const entry of PLATFORM_DOMAINS) {
      const matchedDomain = entry.domains.find((domain) => matchesDomain(hostname, domain));
      if (matchedDomain) {
        return {
          platform: entry.platform,
          hostname,
          matchedDomain,
          protocol: url ? url.protocol : "",
          reason: "known-domain"
        };
      }
    }

    return {
      platform: UNKNOWN_PLATFORM,
      hostname,
      matchedDomain: null,
      protocol: url ? url.protocol : "",
      reason: hostname ? "no-known-domain" : "invalid-or-empty-input"
    };
  }

  function getAutoscanOptionalHostPermission(input) {
    const hostname = normalizeHostname(input);
    if (matchesDomain(hostname, "taobao.com")) {
      return "*://*.taobao.com/*";
    }
    if (matchesDomain(hostname, "tmall.com")) {
      return "*://*.tmall.com/*";
    }
    return "";
  }

  function getJdCalibrationOptionalHostPermission(input) {
    return isJdProductUrl(input) ? JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS[0] : "";
  }

  function getPermissionGroupForUrl(input) {
    if (isJdProductUrl(input)) {
      return PERMISSION_GROUPS.JD;
    }
    const autoscanOrigin = getAutoscanOptionalHostPermission(input);
    return autoscanOrigin ? PERMISSION_GROUPS.TAOBAO_TMALL : "";
  }

  function extractProductIdFromUrl(input) {
    try {
      const parsed = new URL(String(input || ""));
      const platform = identifyPlatform(parsed.href).platform;
      if (platform === "TAOBAO" || platform === "TMALL") {
        const value = parsed.searchParams.get("id") ||
          parsed.searchParams.get("itemId") ||
          parsed.searchParams.get("item_id") ||
          "";
        // Keep the identity token URL-safe.  Production Taobao IDs are numeric,
        // while anonymous browser fixtures may use stable non-numeric tokens.
        // Reject separators so canonicalization can never copy query syntax into
        // the canonical URL.
        return /^[A-Za-z0-9_-]+$/.test(value) ? value : "";
      }
      if (platform === "JD") {
        const match = parsed.pathname.match(/^\/(\d+)\.html$/i);
        return match ? match[1] : "";
      }
    } catch (_error) {
      return "";
    }
    return "";
  }

  function getCanonicalProductUrl(input) {
    try {
      const parsed = new URL(String(input || ""));
      const platform = identifyPlatform(parsed.href).platform;
      const productId = extractProductIdFromUrl(parsed.href);
      if (!productId) {
        return "";
      }
      if (platform === "TAOBAO" && parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "item.taobao.com" &&
        parsed.pathname.toLowerCase() === "/item.htm") {
        return "https://item.taobao.com/item.htm?id=" + productId;
      }
      if (platform === "TMALL" && parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "detail.tmall.com" &&
        ["/item.htm", "/item"].includes(parsed.pathname.toLowerCase())) {
        return "https://detail.tmall.com/item.htm?id=" + productId;
      }
      if (platform === "JD" && parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "item.jd.com" &&
        /^\/\d+\.html$/i.test(parsed.pathname)) {
        return "https://item.jd.com/" + productId + ".html";
      }
    } catch (_error) {
      return "";
    }
    return "";
  }

  function getOptionalHostPermissionsForGroup(groupId) {
    return Array.from(OPTIONAL_HOST_PERMISSION_GROUPS[groupId] || []);
  }

  function isJdProductUrl(input) {
    if (!input || typeof input !== "string") {
      return false;
    }
    try {
      const parsed = new URL(input);
      return parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "item.jd.com" &&
        /^\/\d+\.html$/i.test(parsed.pathname);
    } catch (_error) {
      return false;
    }
  }

  function isSupportedAutoscanProductUrl(input) {
    if (!input || typeof input !== "string") {
      return false;
    }
    try {
      const parsed = new URL(input);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        return false;
      }
      const hostname = parsed.hostname.toLowerCase();
      const pathname = parsed.pathname.toLowerCase();
      if (hostname === "item.taobao.com" && pathname === "/item.htm" && getCanonicalProductUrl(input)) {
        return true;
      }
      if (hostname === "detail.tmall.com" && (pathname === "/item.htm" || pathname === "/item") && getCanonicalProductUrl(input)) {
        return true;
      }
      if (isJdProductUrl(input)) {
        return true;
      }
    } catch (_error) {
      return false;
    }
    return false;
  }

  return {
    AUTOSCAN_OPTIONAL_HOST_PERMISSIONS,
    JD_CALIBRATION_OPTIONAL_HOST_PERMISSIONS,
    OPTIONAL_HOST_PERMISSION_GROUPS,
    PERMISSION_GROUPS,
    PLATFORM_DOMAINS,
    UNKNOWN_PLATFORM,
    getAutoscanOptionalHostPermission,
    extractProductIdFromUrl,
    getCanonicalProductUrl,
    getJdCalibrationOptionalHostPermission,
    getOptionalHostPermissionsForGroup,
    getPermissionGroupForUrl,
    identifyPlatform,
    isJdProductUrl,
    isSupportedAutoscanProductUrl,
    matchesDomain,
    normalizeHostname
  };
});
