(function attachProject012Platform(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Platform = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const UNKNOWN_PLATFORM = "UNKNOWN";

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

  return {
    PLATFORM_DOMAINS,
    UNKNOWN_PLATFORM,
    identifyPlatform,
    matchesDomain,
    normalizeHostname
  };
});
