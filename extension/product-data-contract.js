(function attachProject012ProductDataContract(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012ProductDataContract = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const PRODUCT_DATA_SCHEMA_VERSION = "product-data.v1";
  const PRODUCT_DATA_REPORT_TYPE = "PROJECT_012_PRODUCT_DATA_EXPORT";
  const PRODUCT_DATA_EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_PRODUCT_DATA_REPORT";
  const TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION = "taobao-visible-product.v1";
  const TAOBAO_VISIBLE_PRODUCT_SOURCE = "VISIBLE_PAGE";
  const TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION = "taobao-snapshot-context.v1";
  const ADAPTER_VERSION = "product-data-unfrozen-v1";
  const EVIDENCE_PROFILE_VERSION = "product-data-calibration-evidence.v3";
  const TAOBAO_SELECTOR_CONTRACT_VERSION = "taobao-selector-contract.v1";
  const PRODUCT_DATA_FROZEN_RETEST_PENDING_REASON = "FROZEN_SELECTOR_REAL_RETEST_PENDING";
  const MAX_TEXT_LENGTH = 240;
  const MAX_PROMOTION_TEXTS = 12;
  const MAX_VISIBLE_REVIEWS = 5;
  const MAX_VISIBLE_PRODUCT_URL_LENGTH = 65536;

  const SECTION_STATUS = Object.freeze({
    NOT_CALIBRATED: "NOT_CALIBRATED",
    NOT_PRESENT: "NOT_PRESENT",
    PARTIAL: "PARTIAL",
    READY: "READY",
    AMBIGUOUS: "AMBIGUOUS",
    BLOCKED: "BLOCKED",
    NOT_VISIBLE: "NOT_VISIBLE",
    NOT_AVAILABLE: "NOT_AVAILABLE"
  });

  const PRODUCT_INFO_FIELDS = Object.freeze([
    "title",
    "currentPrice",
    "originalPrice",
    "currency",
    "promotionTexts",
    "salesText",
    "stockStatus",
    "storeName",
    "storeUrl",
    "selectedSkuText"
  ]);

  const FORBIDDEN_PRIVACY_PATTERN = /cookie|localStorage|sessionStorage|indexedDB|authorization|password|passwd|secret|bearer|access[_-]?token|auth[_-]?token|innerHTML|outerHTML|fullHtml|pageText/i;
  const FORBIDDEN_STRING_PATTERN = /<html|<body|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=/i;
  const VISIBLE_PRODUCT_FORBIDDEN_KEY_PATTERN = /(?:^|_)(?:cookie|token|storage|headers?|profile|dom|html|xpath|csspath|css_path|class|classname|class_name|evidence|evidenceid|evidence_id|score|fingerprint|candidate|candidatecount|candidate_count)(?:_|$)/i;
  const VISIBLE_PRODUCT_FORBIDDEN_STRING_PATTERN = /<html|<body|<script|<\/[a-z][^>]*>|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=/i;
  const REVIEW_STATES = Object.freeze(["PRESENT_WITH_ITEMS", "PRESENT_EMPTY", "NOT_FOUND", "AMBIGUOUS"]);

  function clampText(value, limit = MAX_TEXT_LENGTH) {
    if (value === 0) {
      return "0";
    }
    if (value === null || value === undefined) {
      return "";
    }
    const text = String(value).replace(/\s+/g, " ").trim();
    return text.length > limit ? text.slice(0, limit) : text;
  }

  function sanitizeUrl(value, baseUrl = "") {
    const raw = clampText(value, 2048);
    if (!raw) {
      return "";
    }
    try {
      const parsed = new URL(raw, baseUrl || undefined);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        return "";
      }
      parsed.username = "";
      parsed.password = "";
      parsed.search = "";
      parsed.hash = "";
      return parsed.href;
    } catch (_error) {
      return "";
    }
  }

  function getCanonicalUrl(value) {
    return sanitizeUrl(value);
  }

  function buildCanonicalTaobaoProductUrl(productId) {
    const id = clampText(productId, 80);
    return /^\d{5,}$/.test(id) ? "https://item.taobao.com/item.htm?id=" + id : "";
  }

  function isValidTaobaoVisibleProductUrl(value, productId) {
    if (typeof value !== "string" || !value || value.length > MAX_VISIBLE_PRODUCT_URL_LENGTH || value !== value.trim()) {
      return false;
    }
    try {
      const parsed = new URL(value);
      const ids = parsed.searchParams.getAll("id");
      return parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "item.taobao.com" &&
        parsed.port === "" &&
        !parsed.username &&
        !parsed.password &&
        parsed.pathname === "/item.htm" &&
        ids.length === 1 &&
        ids[0] === productId;
    } catch (_error) {
      return false;
    }
  }

  function extractProductId(platform, pageUrl) {
    const platformId = clampText(platform, 32).toUpperCase();
    try {
      const parsed = new URL(String(pageUrl || ""));
      if (platformId === "JD") {
        const match = parsed.pathname.match(/\/(\d{5,})\.html$/);
        return match ? match[1] : "";
      }
      if (platformId === "TAOBAO" || platformId === "TMALL") {
        return parsed.searchParams.get("id") ||
          parsed.searchParams.get("itemId") ||
          parsed.searchParams.get("item_id") ||
          "";
      }
      return "";
    } catch (_error) {
      return "";
    }
  }

  function hashString(value) {
    const text = String(value || "");
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function normalizeStatus(value, fallback = SECTION_STATUS.NOT_CALIBRATED) {
    return Object.prototype.hasOwnProperty.call(SECTION_STATUS, String(value || ""))
      ? String(value)
      : fallback;
  }

  function createSection(status = SECTION_STATUS.NOT_CALIBRATED, reasonCode = "PRODUCT_DATA_SELECTOR_NOT_FROZEN", overrides = {}) {
    return {
      status: normalizeStatus(status),
      reasonCode: clampText(reasonCode, 80) || "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
      missingFields: [],
      ambiguousFields: [],
      evidenceProfileVersion: EVIDENCE_PROFILE_VERSION,
      ...overrides
    };
  }

  function createEmptySections(reasonCode = "PRODUCT_DATA_SELECTOR_NOT_FROZEN") {
    return {
      productInfo: createSection(SECTION_STATUS.NOT_CALIBRATED, reasonCode, {
        fields: PRODUCT_INFO_FIELDS.reduce((accumulator, field) => {
          accumulator[field] = "";
          return accumulator;
        }, {}),
        promotionTexts: []
      }),
      params: createSection(SECTION_STATUS.NOT_CALIBRATED, reasonCode, {
        params: []
      }),
      reviews: createSection(SECTION_STATUS.NOT_CALIBRATED, reasonCode, {
        summary: {
          totalCount: "",
          rating: "",
          positiveRate: "",
          tags: []
        },
        visibleItems: []
      })
    };
  }

  function normalizeParam(item) {
    return {
      group: clampText(item?.group, 80),
      name: clampText(item?.name ?? item?.label, 120),
      value: clampText(item?.value, MAX_TEXT_LENGTH),
      rawText: clampText(item?.rawText, MAX_TEXT_LENGTH),
      status: normalizeStatus(item?.status, SECTION_STATUS.READY)
    };
  }

  function normalizeReview(item) {
    return {
      content: clampText(item?.content ?? item?.text, MAX_TEXT_LENGTH),
      dateText: clampText(item?.dateText ?? item?.reviewedAt, 80),
      skuText: clampText(item?.skuText ?? item?.sku, 120),
      mediaCount: Number.isFinite(Number(item?.mediaCount)) ? Math.max(0, Math.round(Number(item.mediaCount))) : 0
    };
  }

  function normalizeProductDataSnapshot(input = {}, options = {}) {
    const now = options.now instanceof Date ? options.now : new Date();
    const pageUrl = clampText(input.pageUrl || input.sourcePageUrl || "");
    const platform = clampText(input.platform || "UNKNOWN", 32) || "UNKNOWN";
    const sectionReason = clampText(input.statusReason || "PRODUCT_DATA_SELECTOR_NOT_FROZEN", 80);
    const baseSections = createEmptySections(sectionReason);
    const sections = {
      productInfo: {
        ...baseSections.productInfo,
        ...(input.sections?.productInfo || {})
      },
      params: {
        ...baseSections.params,
        ...(input.sections?.params || {})
      },
      reviews: {
        ...baseSections.reviews,
        ...(input.sections?.reviews || {})
      }
    };

    const summary = { ...(input.summary || {}) };
    const productFields = sections.productInfo.fields || {};
    PRODUCT_INFO_FIELDS.forEach((field) => {
      if (summary[field] === undefined && productFields[field] !== undefined) {
        summary[field] = productFields[field];
      }
    });
    if (summary.shopName === undefined && productFields.storeName !== undefined) {
      summary.shopName = productFields.storeName;
    }
    if (summary.currentSku === undefined && productFields.selectedSkuText !== undefined) {
      summary.currentSku = productFields.selectedSkuText;
    }
    if (summary.soldCount === undefined && productFields.salesText !== undefined) {
      summary.soldCount = productFields.salesText;
    }
    if (summary.promotion === undefined && Array.isArray(productFields.promotionTexts) && productFields.promotionTexts.length > 0) {
      summary.promotion = productFields.promotionTexts.join("; ");
    }

    const attributes = Array.isArray(input.attributes)
      ? input.attributes
      : Array.isArray(sections.params.params)
        ? sections.params.params.map((item) => ({ label: item.name, value: item.value }))
        : [];

    const reviews = Array.isArray(input.reviews)
      ? input.reviews
      : Array.isArray(sections.reviews.visibleItems)
        ? sections.reviews.visibleItems.map((item) => ({
          text: item.content,
          sku: item.skuText,
          reviewedAt: item.dateText
        }))
        : [];

    return {
      schemaVersion: PRODUCT_DATA_SCHEMA_VERSION,
      scanId: clampText(input.scanId || "", 80),
      scannedAt: clampText(input.scannedAt || now.toISOString(), 40),
      platform,
      adapterVersion: clampText(input.adapterVersion || ADAPTER_VERSION, 80),
      pageUrl,
      canonicalUrl: getCanonicalUrl(input.canonicalUrl || pageUrl),
      productId: clampText(input.productId || extractProductId(platform, pageUrl), 120),
      pageTitle: clampText(input.pageTitle, MAX_TEXT_LENGTH),
      pageIdentity: clampText(input.pageIdentity, 120),
      generation: Number.isInteger(input.generation) ? input.generation : 0,
      summary,
      attributes,
      reviews,
      sections,
      availability: normalizeStatus(input.availability, SECTION_STATUS.NOT_CALIBRATED),
      evidenceProfileVersion: clampText(input.evidenceProfileVersion || EVIDENCE_PROFILE_VERSION, 120),
      statusReason: sectionReason,
      raw_visible_fields: input.raw_visible_fields && typeof input.raw_visible_fields === "object"
        ? input.raw_visible_fields
        : {}
    };
  }

  function createEmptyProductDataSnapshot(overrides = {}) {
    return normalizeProductDataSnapshot({
      availability: SECTION_STATUS.NOT_CALIBRATED,
      statusReason: "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
      ...overrides
    });
  }

  function sanitizePromotionTexts(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .map((item) => clampText(item, 120))
      .filter(Boolean)
      .slice(0, MAX_PROMOTION_TEXTS);
  }

  function sanitizeProductInfoFields(fields = {}) {
    return {
      title: clampText(fields.title),
      currentPrice: clampText(fields.currentPrice, 80),
      originalPrice: clampText(fields.originalPrice, 80),
      currency: clampText(fields.currency, 16),
      promotionTexts: sanitizePromotionTexts(fields.promotionTexts),
      salesText: clampText(fields.salesText, 120),
      stockStatus: clampText(fields.stockStatus, 120),
      storeName: clampText(fields.storeName, 120),
      storeUrl: sanitizeUrl(fields.storeUrl),
      selectedSkuText: clampText(fields.selectedSkuText, 160)
    };
  }

  function sanitizeSnapshotForExport(snapshot) {
    const normalized = normalizeProductDataSnapshot(snapshot);
    const productInfo = normalized.sections.productInfo || createSection();
    const params = normalized.sections.params || createSection();
    const reviews = normalized.sections.reviews || createSection();
    const infoFields = sanitizeProductInfoFields(productInfo.fields || normalized.summary || {});
    const orderedParams = Array.isArray(params.params)
      ? params.params.map(normalizeParam).filter((item) => item.name || item.value || item.rawText)
      : [];
    const visibleReviews = Array.isArray(reviews.visibleItems)
      ? reviews.visibleItems.map(normalizeReview).filter((item) => item.content || item.dateText || item.skuText || item.mediaCount)
      : Array.isArray(normalized.reviews)
        ? normalized.reviews.map(normalizeReview).filter((item) => item.content || item.dateText || item.skuText || item.mediaCount)
        : [];

    const summary = {};
    Object.entries(normalized.summary || {}).forEach(([key, value]) => {
      if (key === "thumbnailUrl" || key === "storeUrl") {
        return;
      }
      const text = clampText(value);
      if (text) {
        summary[key] = text;
      }
    });

    const attributes = Array.isArray(normalized.attributes)
      ? normalized.attributes.map((item) => ({
        label: clampText(item?.label ?? item?.name, 120),
        value: clampText(item?.value, MAX_TEXT_LENGTH)
      })).filter((item) => item.label && item.value)
      : [];

    const legacyReviews = visibleReviews.slice(0, MAX_VISIBLE_REVIEWS).map((item) => ({
      rating: "",
      text: item.content,
      sku: item.skuText,
      reviewedAt: item.dateText
    }));

    return {
      schemaVersion: PRODUCT_DATA_SCHEMA_VERSION,
      scanId: normalized.scanId,
      scannedAt: normalized.scannedAt,
      platform: normalized.platform,
      adapterVersion: normalized.adapterVersion,
      pageUrl: getCanonicalUrl(normalized.pageUrl),
      canonicalUrl: normalized.canonicalUrl,
      productId: normalized.productId,
      pageTitle: normalized.pageTitle,
      generation: Number.isInteger(normalized.generation) ? normalized.generation : 0,
      availability: normalized.availability,
      evidenceProfileVersion: normalized.evidenceProfileVersion,
      sections: {
        productInfo: {
          status: normalizeStatus(productInfo.status),
          reasonCode: clampText(productInfo.reasonCode, 80),
          fields: infoFields,
          missingFields: Array.isArray(productInfo.missingFields) ? productInfo.missingFields.map((item) => clampText(item, 80)).filter(Boolean) : [],
          ambiguousFields: Array.isArray(productInfo.ambiguousFields) ? productInfo.ambiguousFields.map((item) => clampText(item, 80)).filter(Boolean) : []
        },
        params: {
          status: normalizeStatus(params.status),
          reasonCode: clampText(params.reasonCode, 80),
          params: orderedParams,
          missingFields: Array.isArray(params.missingFields) ? params.missingFields.map((item) => clampText(item, 80)).filter(Boolean) : [],
          ambiguousFields: Array.isArray(params.ambiguousFields) ? params.ambiguousFields.map((item) => clampText(item, 80)).filter(Boolean) : []
        },
        reviews: {
          status: normalizeStatus(reviews.status),
          reasonCode: clampText(reviews.reasonCode, 80),
          summary: {
            totalCount: clampText(reviews.summary?.totalCount, 80),
            rating: clampText(reviews.summary?.rating, 80),
            positiveRate: clampText(reviews.summary?.positiveRate, 80),
            tags: Array.isArray(reviews.summary?.tags) ? reviews.summary.tags.map((item) => clampText(item, 80)).filter(Boolean).slice(0, 20) : []
          },
          visibleItems: visibleReviews.slice(0, MAX_VISIBLE_REVIEWS)
        }
      },
      summary,
      attributes,
      reviews: legacyReviews
    };
  }

  function hasTrustedIdentity(snapshot) {
    const normalized = normalizeProductDataSnapshot(snapshot);
    return Boolean(normalized.productId || normalized.canonicalUrl);
  }

  function hasExportableSection(snapshot) {
    const normalized = normalizeProductDataSnapshot(snapshot);
    return Object.values(normalized.sections || {}).some((section) => (
      section &&
      [SECTION_STATUS.READY, SECTION_STATUS.PARTIAL].includes(section.status)
    ));
  }

  function isTrustedProductDataExportable(snapshot) {
    const normalized = normalizeProductDataSnapshot(snapshot);
    return normalized.availability === SECTION_STATUS.READY &&
      hasTrustedIdentity(normalized) &&
      hasExportableSection(normalized);
  }

  function buildProductDataExport(snapshot, options = {}) {
    const normalized = normalizeProductDataSnapshot(snapshot, options);
    if (!isTrustedProductDataExportable(normalized)) {
      return {
        ok: false,
        code: "NO_TRUSTED_PRODUCT_DATA",
        message: "暂无可导出的商品数据"
      };
    }
    const exportedAt = options.now instanceof Date ? options.now : new Date();
    const report = {
      reportType: PRODUCT_DATA_REPORT_TYPE,
      schemaVersion: PRODUCT_DATA_SCHEMA_VERSION,
      schema_version: 1,
      exportedAt: exportedAt.toISOString(),
      ...sanitizeSnapshotForExport(normalized)
    };
    const privacy = validateExportPrivacy(report);
    if (!privacy.ok) {
      return {
        ok: false,
        code: "PRODUCT_DATA_PRIVACY_VIOLATION",
        message: "商品数据导出隐私校验未通过",
        violations: privacy.violations
      };
    }
    return { ok: true, report };
  }

  function validateTaobaoVisibleProductPrivacy(value) {
    const violations = [];
    function visit(node, path) {
      if (node === null || node === undefined) {
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item, index) => visit(item, path + "[" + index + "]"));
        return;
      }
      if (typeof node === "object") {
        Object.entries(node).forEach(([key, child]) => {
          const nextPath = path ? path + "." + key : key;
          if (VISIBLE_PRODUCT_FORBIDDEN_KEY_PATTERN.test(key)) {
            violations.push("forbidden_key:" + nextPath);
          }
          visit(child, nextPath);
        });
        return;
      }
      if (typeof node === "string" && VISIBLE_PRODUCT_FORBIDDEN_STRING_PATTERN.test(node)) {
        violations.push("forbidden_string:" + path);
      }
    }
    visit(value, "");
    return {
      ok: violations.length === 0,
      violations: Array.from(new Set(violations))
    };
  }

  function isPlainObject(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value));
  }

  function hasOnlyStringPairs(items) {
    return Array.isArray(items) && items.every((item) =>
      isPlainObject(item) &&
      typeof item.name === "string" &&
      typeof item.value === "string" &&
      Boolean(clampText(item.name, 120)) &&
      Boolean(clampText(item.value, MAX_TEXT_LENGTH))
    );
  }

  function hasOnlyContextStringPairs(items) {
    return Array.isArray(items) &&
      items.length <= 32 &&
      items.every((item) =>
        isPlainObject(item) &&
        Object.keys(item).length === 2 &&
        Object.prototype.hasOwnProperty.call(item, "name") &&
        Object.prototype.hasOwnProperty.call(item, "value") &&
        typeof item.name === "string" &&
        typeof item.value === "string" &&
        Boolean(clampText(item.name, 120)) &&
        Boolean(clampText(item.value, MAX_TEXT_LENGTH))
      );
  }

  function isTaobaoSnapshotCaptureContext(value) {
    if (value === undefined) {
      return true;
    }
    if (!isPlainObject(value) || value.schema_version !== TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION) {
      return false;
    }
    if (value.status === "UNKNOWN") {
      return Array.isArray(value.selected_options) && value.selected_options.length === 0;
    }
    if (value.status === "KNOWN") {
      return hasOnlyContextStringPairs(value.selected_options) && value.selected_options.length > 0;
    }
    return false;
  }

  function isTaobaoVisibleProductExport(report) {
    if (!isPlainObject(report)) {
      return false;
    }
    const product = report.product;
    const reviews = report.reviews;
    const productId = clampText(report.product_id, 80);
    return report.reportType === PRODUCT_DATA_REPORT_TYPE &&
      report.schema_version === TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION &&
      report.platform === "TAOBAO" &&
      report.source === TAOBAO_VISIBLE_PRODUCT_SOURCE &&
      report.selector_contract_version === TAOBAO_SELECTOR_CONTRACT_VERSION &&
      isTaobaoSnapshotCaptureContext(report.capture_context) &&
      /^\d{5,}$/.test(productId) &&
      isValidTaobaoVisibleProductUrl(report.product_url, productId) &&
      typeof report.captured_at === "string" &&
      isPlainObject(product) &&
      Boolean(clampText(product.title, MAX_TEXT_LENGTH)) &&
      Boolean(clampText(product.current_price_display, 120)) &&
      (product.original_price_display === null || typeof product.original_price_display === "string") &&
      Array.isArray(product.promotion_texts) &&
      hasOnlyStringPairs(report.parameters || []) &&
      isPlainObject(reviews) &&
      REVIEW_STATES.includes(reviews.state) &&
      (reviews.summary_display === null || typeof reviews.summary_display === "string") &&
      Array.isArray(reviews.visible_contents) &&
      reviews.visible_contents.every((item) => typeof item === "string");
  }

  function validateTaobaoVisibleProductExport(report) {
    const violations = [];
    if (!isTaobaoVisibleProductExport(report)) {
      violations.push("invalid_visible_product_schema");
    }
    const privacy = validateTaobaoVisibleProductPrivacy(report);
    violations.push(...privacy.violations);
    return {
      ok: violations.length === 0,
      violations: Array.from(new Set(violations))
    };
  }

  function validateExportPrivacy(value) {
    const violations = [];
    function visit(node, path) {
      if (node === null || node === undefined) {
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item, index) => visit(item, path + "[" + index + "]"));
        return;
      }
      if (typeof node === "object") {
        Object.entries(node).forEach(([key, child]) => {
          const nextPath = path ? path + "." + key : key;
          if (FORBIDDEN_PRIVACY_PATTERN.test(key)) {
            violations.push("forbidden_key:" + nextPath);
          }
          visit(child, nextPath);
        });
        return;
      }
      if (typeof node === "string" && FORBIDDEN_STRING_PATTERN.test(node)) {
        violations.push("forbidden_string:" + path);
      }
    }
    visit(value, "");
    return {
      ok: violations.length === 0,
      violations: Array.from(new Set(violations))
    };
  }

  function buildProductDataExportFilename(now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return "competitor-images/" + year + "-" + month + "-" + day + "/product-data-" + timestamp + ".json";
  }

  function buildTaobaoVisibleProductExportFilename(reportOrProductId, now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const rawProductId = typeof reportOrProductId === "object"
      ? reportOrProductId?.product_id
      : reportOrProductId;
    const productId = /^\d{5,}$/.test(clampText(rawProductId, 80))
      ? clampText(rawProductId, 80)
      : "unknown";
    return "competitor-images/" + year + "-" + month + "-" + day + "/taobao-product-" + productId + "-" + timestamp + ".json";
  }

  return {
    ADAPTER_VERSION,
    EVIDENCE_PROFILE_VERSION,
    MAX_VISIBLE_REVIEWS,
    MAX_VISIBLE_PRODUCT_URL_LENGTH,
    PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
    PRODUCT_DATA_REPORT_TYPE,
    PRODUCT_DATA_SCHEMA_VERSION,
    PRODUCT_DATA_FROZEN_RETEST_PENDING_REASON,
    SECTION_STATUS,
    TAOBAO_SELECTOR_CONTRACT_VERSION,
    TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
    TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION,
    TAOBAO_VISIBLE_PRODUCT_SOURCE,
    buildCanonicalTaobaoProductUrl,
    buildProductDataExport,
    buildProductDataExportFilename,
    buildTaobaoVisibleProductExportFilename,
    clampText,
    createEmptyProductDataSnapshot,
    createEmptySections,
    createSection,
    extractProductId,
    getCanonicalUrl,
    hashString,
    hasExportableSection,
    hasTrustedIdentity,
    isTrustedProductDataExportable,
    isTaobaoVisibleProductExport,
    isValidTaobaoVisibleProductUrl,
    normalizeParam,
    normalizeProductDataSnapshot,
    normalizeReview,
    sanitizeSnapshotForExport,
    sanitizeUrl,
    validateExportPrivacy,
    validateTaobaoVisibleProductExport,
    validateTaobaoVisibleProductPrivacy
  };
});
