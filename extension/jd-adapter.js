(function attachProject012JdAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012JdAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : globalThis.Project012Platform;
  const structured = typeof module !== "undefined" && module.exports
    ? require("./structured-adapter.js")
    : globalThis.Project012StructuredAdapter;
  const profile = typeof module !== "undefined" && module.exports
    ? require("./jd-selector-profile.js")
    : globalThis.Project012JdSelectorProfile;

  const ADAPTER_ID = "JD_IMAGE_ADAPTER";
  const CLASSIFICATION_SOURCE = "jd-selector-profile-v1";
  const EXCLUSION_REASON_TEXT = "疑似京东页面 UI、SKU 或跨商品推荐";
  const DETAIL_LAZY_LOAD_WARNING = "未检测到已加载的详情图。请手动滚动到商品详情区域后重新扫描。";

  function resolveUrl(rawValue, documentRef) {
    try {
      const url = new URL(String(rawValue || "").trim(), documentRef?.baseURI || location.href);
      return core.isAllowedDownloadUrl(url.href) ? url.href : null;
    } catch (_error) {
      return null;
    }
  }

  function evidencePriority(match) {
    if (!match) {
      return 0;
    }
    if (match.category === core.IMAGE_CATEGORIES.MAIN) {
      return 3;
    }
    if (match.category === core.IMAGE_CATEGORIES.DETAIL) {
      return 2;
    }
    return 1;
  }

  function addEvidence(evidence, documentRef, element, match) {
    structured.readElementValues(element).forEach((rawValue) => {
      const absoluteUrl = resolveUrl(rawValue, documentRef);
      if (!absoluteUrl) {
        return;
      }
      const key = typeof core.getExactImageDedupeKey === "function"
        ? core.getExactImageDedupeKey(absoluteUrl)
        : absoluteUrl;
      const previous = evidence.get(key);
      const priority = evidencePriority(match);
      if (!previous || priority > previous.priority) {
        evidence.set(key, {
          category: match.category,
          classificationSource: CLASSIFICATION_SOURCE,
          confidence: match.confidence,
          excluded: match.excluded === true,
          reasonCode: match.reasonCode,
          priority
        });
      }
    });
  }

  function collectJdEvidence(documentRef) {
    const evidence = new Map();
    if (!documentRef || typeof documentRef.querySelectorAll !== "function") {
      return evidence;
    }
    let elements = [];
    try {
      elements = Array.from(documentRef.querySelectorAll("*"));
    } catch (_error) {
      elements = [];
    }
    elements.forEach((element) => {
      const match = profile.classifyJdElement(element);
      if (match) {
        addEvidence(evidence, documentRef, element, match);
      }
    });
    return evidence;
  }

  function canHandle(context = {}) {
    const pageUrl = context.pageUrl || context.document?.baseURI || "";
    return context?.platform?.platform === "JD" &&
      context.hostname === "item.jd.com" &&
      platformApi.isJdProductUrl(pageUrl);
  }

  function discover(context = {}) {
    const documentRef = context.document || (typeof document !== "undefined" ? document : null);
    if (!documentRef) {
      throw new Error("京东适配器缺少当前页面文档。");
    }
    const report = core.discoverPageImages();
    const evidence = collectJdEvidence(documentRef);
    const candidates = report.candidates.map((candidate) => {
      const key = typeof core.getExactImageDedupeKey === "function"
        ? core.getExactImageDedupeKey(candidate.absoluteUrl)
        : candidate.absoluteUrl;
      const match = evidence.get(key);
      const suspiciousReasons = Array.from(new Set([
        ...(Array.isArray(candidate.suspiciousReasons) ? candidate.suspiciousReasons : []),
        ...(match?.excluded ? [EXCLUSION_REASON_TEXT] : [])
      ]));
      return core.enrichCandidate({
        ...candidate,
        category: match ? match.category : core.IMAGE_CATEGORIES.OTHER,
        classificationSource: match ? match.classificationSource : "jd-unclassified",
        adapterId: ADAPTER_ID,
        jdEvidenceReasonCode: match?.reasonCode || null,
        jdEvidenceConfidence: match?.confidence || null,
        suspiciousReasons,
        suspicious: suspiciousReasons.length > 0,
        qualityStatus: suspiciousReasons.length > 0 ? "LOW_QUALITY" : candidate.qualityStatus
      }, {
        category: match ? match.category : core.IMAGE_CATEGORIES.OTHER,
        classificationSource: match ? match.classificationSource : "jd-unclassified",
        adapterId: ADAPTER_ID
      });
    });
    const profileSummary = profile.getProfileSummary();
    const mainCount = candidates.filter((candidate) => candidate.category === core.IMAGE_CATEGORIES.MAIN).length;
    const detailCount = candidates.filter((candidate) => candidate.category === core.IMAGE_CATEGORIES.DETAIL).length;
    const warnings = [];
    if (mainCount === 0) {
      warnings.push("京东页面未检测到已冻结 Selector 支持的主图证据；未进行主图猜测。");
    }
    if (detailCount === 0) {
      warnings.push(DETAIL_LAZY_LOAD_WARNING);
    }
    return {
      ...report,
      adapterId: ADAPTER_ID,
      selectorProfile: profileSummary,
      candidates,
      warnings
    };
  }

  const adapter = {
    adapterId: ADAPTER_ID,
    supportedPlatform: "JD",
    id: ADAPTER_ID,
    platforms: ["JD"],
    canHandle,
    discover,
    collect: discover
  };

  return {
    ADAPTER_ID,
    CLASSIFICATION_SOURCE,
    DETAIL_LAZY_LOAD_WARNING,
    adapter,
    canHandle,
    collectJdEvidence,
    discover
  };
});
