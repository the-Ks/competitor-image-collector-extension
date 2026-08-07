(function attachProject012TaobaoAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012TaobaoAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const structured = typeof module !== "undefined" && module.exports
    ? require("./structured-adapter.js")
    : globalThis.Project012StructuredAdapter;

  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;

  const CLASS_PREFIXES = Object.freeze({
    thumbnail: "thumbnail--",
    thumbnailItem: "thumbnailItem--",
    thumbnailPic: "thumbnailPic--",
    thumbnails: "thumbnails--",
    detailImage: "descV8-singleImage-image",
    detailItem: "descV8-singleImage",
    detailContainer: "descV8-container",
    detailContent: "imageTextInfo-content",
    detailRoot: "desc-root",
    recommendationCard: "card--",
    recommendationImage: "cardPic--",
    recommendationRoot: "recommend--"
  });

  function classTokens(element) {
    return String(element?.getAttribute?.("class") || "")
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean);
  }

  function hasClassPrefix(element, prefix) {
    return classTokens(element).some((token) => token.startsWith(prefix));
  }

  function hasClassToken(element, token) {
    return classTokens(element).includes(token);
  }

  function hasAncestorClassPrefix(element, prefix) {
    let current = element?.parentElement || element?.parentNode || null;
    while (current) {
      if (hasClassPrefix(current, prefix) || hasClassToken(current, prefix)) {
        return true;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return false;
  }

  function hasSelfOrAncestorClassPrefix(element, prefix) {
    return hasClassPrefix(element, prefix) || hasClassToken(element, prefix) || hasAncestorClassPrefix(element, prefix);
  }

  function hasAnyAncestorClass(element, prefixes) {
    return prefixes.some((prefix) => hasAncestorClassPrefix(element, prefix));
  }

  function isTaobaoPlatformMaterialUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return /!!\d{6,}(?:-\d+)?-tps-\d+-\d+(?:[._-]|$)/i.test(url.pathname);
    } catch (_error) {
      return false;
    }
  }

  function elementHasPlatformMaterial(element) {
    return structured.readElementValues(element).some(isTaobaoPlatformMaterialUrl);
  }

  function isTaobaoMainEvidence(element) {
    if (String(element?.tagName || "").toLowerCase() !== "img") {
      return false;
    }
    return hasClassPrefix(element, CLASS_PREFIXES.thumbnailPic) &&
      hasAncestorClassPrefix(element, CLASS_PREFIXES.thumbnailItem) &&
      hasAncestorClassPrefix(element, CLASS_PREFIXES.thumbnails);
  }

  function isTaobaoRecommendationEvidence(element) {
    return hasSelfOrAncestorClassPrefix(element, CLASS_PREFIXES.recommendationRoot) &&
      (
        hasSelfOrAncestorClassPrefix(element, CLASS_PREFIXES.recommendationCard) ||
        hasSelfOrAncestorClassPrefix(element, CLASS_PREFIXES.recommendationImage)
      );
  }

  function isTaobaoDetailEvidence(element) {
    if (String(element?.tagName || "").toLowerCase() !== "img" ||
      !hasClassToken(element, CLASS_PREFIXES.detailImage) ||
      elementHasPlatformMaterial(element)) {
      return false;
    }
    return hasAnyAncestorClass(element, [CLASS_PREFIXES.detailItem, CLASS_PREFIXES.detailContainer]) &&
      hasAnyAncestorClass(element, [CLASS_PREFIXES.detailContent, CLASS_PREFIXES.detailRoot]);
  }

  function classifyTaobaoFamilyElement(element) {
    if (isTaobaoRecommendationEvidence(element)) {
      return null;
    }
    if (isTaobaoMainEvidence(element)) {
      return core.IMAGE_CATEGORIES.MAIN;
    }
    if (isTaobaoDetailEvidence(element)) {
      return core.IMAGE_CATEGORIES.DETAIL;
    }
    return null;
  }

  const classifyTaobaoElement = classifyTaobaoFamilyElement;

  const result = structured.createStructuredAdapter({
    adapterId: "TAOBAO_IMAGE_ADAPTER",
    supportedPlatform: "TAOBAO",
    hostname: "item.taobao.com",
    warningLabel: "淘宝",
    mainSelectors: [],
    detailSelectors: [],
    evidenceResolver: classifyTaobaoFamilyElement
  });

  return {
    ...result,
    ADAPTER_ID: result.adapter.adapterId,
    adapter: result.adapter,
    CLASS_PREFIXES,
    classifyTaobaoFamilyElement,
    classifyTaobaoElement,
    DETAIL_SELECTORS: result.detailSelectors,
    MAIN_SELECTORS: result.mainSelectors,
    isTaobaoDetailEvidence,
    isTaobaoMainEvidence,
    isTaobaoRecommendationEvidence,
    isTaobaoPlatformMaterialUrl
  };
});
