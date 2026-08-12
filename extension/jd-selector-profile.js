(function attachProject012JdSelectorProfile(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012JdSelectorProfile = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const PROFILE_VERSION = "jd-selector-profile-v1";
  const REVIEWED_EVIDENCE_SAMPLE_COUNT = 4;
  const REQUIRED_EVIDENCE_SAMPLE_COUNT = 3;
  const PRODUCT_CATEGORY_COVERAGE = "UNKNOWN";

  const MAIN_DISPLAY_TOKENS = Object.freeze([
    "main-img",
    "image-area",
    "image-zoom-container",
    "stage"
  ]);
  const THUMBNAIL_TOKENS = Object.freeze([
    "image-carousel",
    "thumbnails",
    "vertical",
    "item"
  ]);
  const DETAIL_TOKENS = Object.freeze([
    "detail-main"
  ]);
  const EXCLUSION_TOKENS = Object.freeze([
    "continuous-product--image",
    "continuous-product-card",
    "continuous-scroll-content",
    "continuous-scroll-view",
    "specification-item-sku",
    "specification-item-sku-image",
    "shop-plugin",
    "top-shop-icon",
    "top-logo",
    "headimg",
    "jdmcc_elevator",
    "bagImage",
    "bagLogo",
    "answers-root",
    "question-list"
  ]);
  const UI_ONLY_TOKENS = Object.freeze([
    "thumbnails-play-icon",
    "arrow",
    "button-icon",
    "icon"
  ]);

  const PROFILE_DECISION = Object.freeze({
    profile_version: PROFILE_VERSION,
    reviewed_sample_count: REVIEWED_EVIDENCE_SAMPLE_COUNT,
    required_sample_count: REQUIRED_EVIDENCE_SAMPLE_COUNT,
    category_coverage: PRODUCT_CATEGORY_COVERAGE,
    selector_profile_state: "FROZEN",
    main_selector_evidence: Object.freeze({
      support: "4/4 reviewed reports",
      rule: "img.zoom-img inside main-img + image-area + image-zoom-container + stage"
    }),
    thumbnail_selector_evidence: Object.freeze({
      support: "4/4 reviewed reports",
      rule: "img.image inside image-carousel + thumbnails + vertical + item"
    }),
    detail_selector_evidence: Object.freeze({
      support: "1/4 reviewed reports with detail area loaded",
      rule: "img descendants inside detail-main"
    }),
    exclusion_rules: Object.freeze(EXCLUSION_TOKENS),
    precedence_rules: "MAIN > DETAIL > OTHER; exclusion evidence remains OTHER unless the same safe URL also has stronger MAIN or DETAIL evidence",
    confidence: "MAIN_HIGH_THUMBNAIL_HIGH_DETAIL_INITIAL",
    known_limitations: Object.freeze([
      "detail images can be 0 until the user scrolls to the JD detail area",
      "product category coverage is unknown because reports intentionally omit product titles/categories",
      "pc-component recommendation-style product cards are not frozen as MAIN evidence"
    ])
  });

  function splitTokens(value) {
    return String(value || "")
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean);
  }

  function elementTokens(element) {
    if (!element || typeof element.getAttribute !== "function") {
      return [];
    }
    return Array.from(new Set([
      ...splitTokens(element.getAttribute("class")),
      ...splitTokens(element.getAttribute("id")),
      ...splitTokens(element.getAttribute("role"))
    ]));
  }

  function getAncestorElements(element) {
    const ancestors = [];
    let current = element?.parentElement || element?.parentNode || null;
    while (current) {
      ancestors.push(current);
      current = current.parentElement || current.parentNode || null;
    }
    return ancestors;
  }

  function hasToken(element, token) {
    return elementTokens(element).includes(token);
  }

  function hasSelfOrAncestorToken(element, token) {
    return hasToken(element, token) || getAncestorElements(element).some((ancestor) => hasToken(ancestor, token));
  }

  function hasAncestorToken(element, token) {
    return getAncestorElements(element).some((ancestor) => hasToken(ancestor, token));
  }

  function hasAllAncestorTokens(element, tokens) {
    return tokens.every((token) => hasAncestorToken(element, token));
  }

  function hasAnySelfOrAncestorToken(element, tokens) {
    return tokens.some((token) => hasSelfOrAncestorToken(element, token));
  }

  function isImageElement(element) {
    return String(element?.tagName || "").toLowerCase() === "img";
  }

  function isJdMainDisplayEvidence(element) {
    return isImageElement(element) &&
      hasToken(element, "zoom-img") &&
      hasAllAncestorTokens(element, MAIN_DISPLAY_TOKENS);
  }

  function isJdThumbnailMainEvidence(element) {
    if (!isImageElement(element) || !hasToken(element, "image")) {
      return false;
    }
    if (hasAnySelfOrAncestorToken(element, UI_ONLY_TOKENS)) {
      return false;
    }
    return hasAllAncestorTokens(element, THUMBNAIL_TOKENS);
  }

  function getJdExclusionReasonCode(element) {
    const matched = EXCLUSION_TOKENS.find((token) => hasSelfOrAncestorToken(element, token));
    if (!matched) {
      return "";
    }
    if (/continuous-product|scroll-view/.test(matched)) {
      return "JD_CROSS_PRODUCT_RECOMMENDATION";
    }
    if (/specification-item-sku/.test(matched)) {
      return "JD_SKU_IMAGE";
    }
    if (/shop|top-|headimg/.test(matched)) {
      return "JD_SHOP_OR_HEADER_ASSET";
    }
    if (/jdmcc|bag/.test(matched)) {
      return "JD_FLOATING_UI_ASSET";
    }
    return "JD_PAGE_UI_ASSET";
  }

  function isJdDetailEvidence(element) {
    return isImageElement(element) &&
      hasSelfOrAncestorToken(element, DETAIL_TOKENS[0]) &&
      !getJdExclusionReasonCode(element);
  }

  function classifyJdElement(element) {
    if (!isImageElement(element)) {
      return null;
    }
    if (isJdMainDisplayEvidence(element)) {
      return {
        category: "MAIN",
        confidence: "HIGH",
        reasonCode: "JD_MAIN_ZOOM_IMAGE"
      };
    }
    if (isJdThumbnailMainEvidence(element)) {
      return {
        category: "MAIN",
        confidence: "HIGH",
        reasonCode: "JD_MAIN_THUMBNAIL_GALLERY"
      };
    }
    const exclusionReasonCode = getJdExclusionReasonCode(element);
    if (exclusionReasonCode) {
      return {
        category: "OTHER",
        confidence: "HIGH",
        excluded: true,
        reasonCode: exclusionReasonCode
      };
    }
    if (isJdDetailEvidence(element)) {
      return {
        category: "DETAIL",
        confidence: "INITIAL",
        reasonCode: "JD_DETAIL_MAIN_CONTAINER"
      };
    }
    return null;
  }

  function getProfileSummary() {
    return {
      profileVersion: PROFILE_VERSION,
      reviewedEvidenceSampleCount: REVIEWED_EVIDENCE_SAMPLE_COUNT,
      requiredEvidenceSampleCount: REQUIRED_EVIDENCE_SAMPLE_COUNT,
      selectorProfileState: "FROZEN",
      productCategoryCoverage: PRODUCT_CATEGORY_COVERAGE,
      realChromeClassificationRetest: "NOT_RUN",
      detailEvidenceCoverage: "1/4"
    };
  }

  return {
    DETAIL_TOKENS,
    EXCLUSION_TOKENS,
    MAIN_DISPLAY_TOKENS,
    PRODUCT_CATEGORY_COVERAGE,
    PROFILE_DECISION,
    PROFILE_VERSION,
    REQUIRED_EVIDENCE_SAMPLE_COUNT,
    REVIEWED_EVIDENCE_SAMPLE_COUNT,
    THUMBNAIL_TOKENS,
    classifyJdElement,
    elementTokens,
    getJdExclusionReasonCode,
    getProfileSummary,
    hasAllAncestorTokens,
    hasAncestorToken,
    hasSelfOrAncestorToken,
    hasToken,
    isJdDetailEvidence,
    isJdMainDisplayEvidence,
    isJdThumbnailMainEvidence
  };
});
