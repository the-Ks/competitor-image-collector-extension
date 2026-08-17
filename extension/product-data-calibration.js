(function attachProject012ProductDataCalibration(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012ProductDataCalibration = api;
    if (root.document && root.chrome?.runtime?.onMessage) {
      api.registerContentBridge(root.chrome);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const contract = typeof module !== "undefined" && module.exports
    ? require("./product-data-contract.js")
    : root.Project012ProductDataContract;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : root.Project012Platform;

  const BRIDGE_NAME = "PROJECT_012_PRODUCT_DATA_CALIBRATION_BRIDGE";
  const BRIDGE_VERSION = "2026-08-13.1";
  const BRIDGE_KEY = "__project012ProductDataCalibrationBridge";
  const PING_MESSAGE_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_PING";
  const COLLECT_MESSAGE_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_COLLECT";
  const VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE = "PROJECT_012_TAOBAO_VISIBLE_PRODUCT_COLLECT";
  const DEFAULT_BRIDGE_RETRY_DELAYS_MS = Object.freeze([0, 250, 500, 1000]);
  const DEFAULT_VISIBLE_PRODUCT_READ_RETRY_DELAYS_MS = Object.freeze([0, 250, 500, 1000]);
  const REQUEST_MESSAGE_TYPE = "PROJECT_012_REQUEST_PRODUCT_DATA_CALIBRATION";
  const VISIBLE_PRODUCT_REQUEST_MESSAGE_TYPE = "PROJECT_012_REQUEST_TAOBAO_VISIBLE_PRODUCT_EXPORT";
  const EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_PRODUCT_DATA_CALIBRATION_REPORT";
  const REPORT_TYPE = "PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT";
  const STAGE = "M4-A.5_PRODUCT_DATA_CALIBRATION";
  const CONTENT_BRIDGE_FILES = Object.freeze([
    "platform.js",
    "product-data-contract.js",
    "product-data-calibration.js"
  ]);
  const MAX_EXPORT_EVIDENCE = 500;
  const MAX_TRAVERSAL_ELEMENTS = 5000;
  const MAX_SECTION_EVIDENCE = 24;
  const MAX_TOKENS = 8;
  const MAX_ANCESTORS = 3;
  const MAX_ATTR_NAMES = 12;
  const TOKEN_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]{1,48}$/;
  const HASH_LIKE_PATTERN = /^[a-f0-9]{12,}$/i;
  const FORBIDDEN_PRIVACY_PATTERN = /cookie|localStorage|sessionStorage|indexedDB|authorization|password|passwd|secret|bearer|access[_-]?token|auth[_-]?token|innerHTML|outerHTML|fullHtml|pageText|profile|avatar|nickname|userId|user_id/i;
  const FORBIDDEN_STRING_PATTERN = /<html|<body|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=|<script|<\/[a-z][^>]*>/i;
  const NON_RENDERED_TAGS = Object.freeze(["head", "title", "meta", "link", "script", "style", "template", "noscript"]);
  const GLOBAL_NAV_PATTERN = /(^|[-_])(site-nav|navigation|navbar|header|footer|login|cart|search|menu|topbar|toolbar|shortcut|breadcrumb)([-_]|$)|j_sitenav|sitenav/i;
  const RECOMMENDATION_PATTERN = /recommend|related|guess|similar|also|hot-sale|hotsale|may-like|interest|shop-rec|recmd|feed/i;
  const REVIEW_IDENTITY_PATTERN = /avatar|head|portrait|nick|nickname|user-name|username|user-info|userprofile|profile|member|buyer|user-id|userid/i;
  const TEXT_SHAPES = Object.freeze(["EMPTY", "SHORT_LABEL", "PRICE_LIKE", "PERCENT_LIKE", "COUNT_LIKE", "DATE_LIKE", "LONG_TEXT", "MULTILINE_TEXT"]);
  const CANDIDATE_PLAN_VERSION = "taobao-selector-candidate-plan.v1";
  const TAOBAO_SELECTOR_CONTRACT_VERSION = contract.TAOBAO_SELECTOR_CONTRACT_VERSION || "taobao-selector-contract.v1";
  const FROZEN_SELECTOR_REAL_RETEST_PENDING_REASON = contract.PRODUCT_DATA_FROZEN_RETEST_PENDING_REASON || "FROZEN_SELECTOR_REAL_RETEST_PENDING";
  const FROZEN_CONTRACT_REAL_RETEST = "PASS";
  const TRUSTED_PRODUCT_DATA_EXPORT_GATE = "READY_LOCAL_VISIBLE_JSON_EXPORT";
  const CANDIDATE_STATUSES = Object.freeze([
    "SUPPORTED",
    "PARTIALLY_SUPPORTED",
    "AMBIGUOUS",
    "REJECTED",
    "INSUFFICIENT_EVIDENCE"
  ]);
  const REVIEWS_STATE = Object.freeze({
    PRESENT_WITH_ITEMS: "PRESENT_WITH_ITEMS",
    PRESENT_EMPTY: "PRESENT_EMPTY",
    NOT_FOUND: "NOT_FOUND",
    AMBIGUOUS: "AMBIGUOUS"
  });
  const PRIVACY_SAFE_REASON_KEYS = Object.freeze([
    "REVIEW_IDENTITY_NAME",
    "REVIEW_IDENTITY_AVATAR",
    "REVIEW_IDENTITY_PROFILE_LINK",
    "REVIEW_IDENTITY_LABEL"
  ]);
  const CLASS_PREFIX_FAMILIES = Object.freeze({
    PRODUCT_TITLE: Object.freeze(["ItemTitle--", "MainTitle--", "mainTitle--"]),
    PRODUCT_ROOT: Object.freeze(["itemInfo--", "itemWrap--", "rightWrap--", "block1--"]),
    PRODUCT_PRICE: Object.freeze(["normalPrice--", "priceWrap--", "priceText--", "highlightPrice--"]),
    PRICE_GROUP: Object.freeze(["normalPrice--", "priceWrap--", "beltPrice--", "leftWrap--"]),
    PRODUCT_ORIGINAL_PRICE: Object.freeze(["originalPrice--", "originPrice--", "oldPrice--", "marketPrice--", "listPrice--", "strikePrice--", "deletePrice--", "old-price"]),
    PARAMS_ROOT: Object.freeze(["paramsWrap--", "paramsInfoArea"]),
    PARAM_ITEM: Object.freeze(["generalParamsInfoItem--", "emphasisParamsInfoItem--"]),
    PARAM_NAME: Object.freeze(["generalParamsInfoItemTitle--", "emphasisParamsInfoItemTitle--"]),
    PARAM_VALUE: Object.freeze(["generalParamsInfoItemSubTitle--", "emphasisParamsInfoItemSubTitle--"]),
    REVIEWS_ROOT: Object.freeze(["Comments--", "comments--"]),
    REVIEWS_SUMMARY: Object.freeze(["rateTextTitle--", "tabDetailItemTitle--", "titleWrapper--"]),
    REVIEW_ITEM: Object.freeze(["Comment--"]),
    REVIEW_CONTENT: Object.freeze(["contentWrapper--", "content--"]),
    REVIEWS_EMPTY_STATE: Object.freeze(["empty--", "emptyTip--"]),
    STORE: Object.freeze(["shopName--", "shopNameWrap--", "shopNameLevelWrapper--", "shopHeader--", "StoreComprehensiveRating--"])
  });
  const CANDIDATE_ROLE_ORDER = Object.freeze([
    "PRODUCT_ROOT",
    "PRODUCT_TITLE",
    "PRODUCT_PRICE",
    "PRODUCT_ORIGINAL_PRICE",
    "PRODUCT_SALES",
    "PRODUCT_STOCK",
    "STORE_FIELD",
    "PARAMS_ROOT",
    "PARAM_ITEM",
    "PARAM_NAME",
    "PARAM_VALUE",
    "REVIEWS_ROOT",
    "REVIEWS_SUMMARY",
    "REVIEW_ITEM",
    "REVIEW_CONTENT",
    "REVIEWS_EMPTY_STATE"
  ]);
  const CANDIDATE_PLAN_ROLE_RULES = Object.freeze({
    PRODUCT_ROOT: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PRODUCT_ROOT,
      requiredSemanticHints: [],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: [],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT"],
      requiredSiblingOrChildRelations: ["CONTAINS_PRODUCT_TITLE", "CONTAINS_PRICE_OR_PRODUCT_CONTEXT"],
      repeatExpectation: "SINGLE",
      minimumScore: 64,
      minimumMargin: 8,
      maximumSelections: 1
    },
    PRODUCT_TITLE: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PRODUCT_TITLE,
      requiredSemanticHints: ["PRODUCT_TITLE_CANDIDATE"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING", "STORE_MARKER"],
      requiredAncestorRoles: ["PRODUCT_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "STORE_FIELD", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE_OR_TITLE_WITH_SUBTITLE_AMBIGUOUS",
      minimumScore: 70,
      minimumMargin: 8,
      maximumSelections: 1
    },
    PRODUCT_PRICE: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PRODUCT_PRICE,
      requiredSemanticHints: ["PRICE_MARKER"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: ["PRODUCT_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE",
      minimumScore: 64,
      minimumMargin: 6,
      maximumSelections: 1
    },
    PRODUCT_ORIGINAL_PRICE: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE,
      requiredSemanticHints: ["ORIGINAL_PRICE_MARKER"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: ["PRODUCT_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE",
      minimumScore: 60,
      minimumMargin: 6,
      maximumSelections: 1
    },
    PRODUCT_SALES: {
      classTokenPrefixAnyOf: [],
      requiredSemanticHints: ["SALES_MARKER"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: ["PRODUCT_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE_OR_SMALL_SET",
      minimumScore: 56,
      minimumMargin: 4,
      maximumSelections: 3
    },
    PRODUCT_STOCK: {
      classTokenPrefixAnyOf: [],
      requiredSemanticHints: ["STOCK_MARKER"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: ["PRODUCT_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE_OR_SMALL_SET",
      minimumScore: 56,
      minimumMargin: 4,
      maximumSelections: 3
    },
    STORE_FIELD: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.STORE,
      requiredSemanticHints: ["STORE_MARKER"],
      forbiddenSemanticHints: ["PARAMS_HEADING", "REVIEWS_HEADING"],
      requiredAncestorRoles: [],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SMALL_SET",
      minimumScore: 52,
      minimumMargin: 4,
      maximumSelections: 4
    },
    PARAMS_ROOT: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PARAMS_ROOT,
      requiredSemanticHints: ["PARAMS_HEADING"],
      forbiddenSemanticHints: ["REVIEWS_HEADING"],
      requiredAncestorRoles: [],
      forbiddenAncestorRoles: ["REVIEWS_ROOT", "PRODUCT_ROOT"],
      requiredSiblingOrChildRelations: ["CONTAINS_PARAM_ITEM_OR_KEY_VALUE_PATTERN"],
      repeatExpectation: "SINGLE",
      minimumScore: 70,
      minimumMargin: 8,
      maximumSelections: 1
    },
    PARAM_ITEM: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PARAM_ITEM,
      requiredSemanticHints: [],
      forbiddenSemanticHints: ["REVIEWS_HEADING"],
      requiredAncestorRoles: ["PARAMS_ROOT"],
      forbiddenAncestorRoles: ["REVIEWS_ROOT", "RECOMMENDATION"],
      requiredSiblingOrChildRelations: ["HAS_PARAM_NAME_OR_VALUE_CHILD"],
      repeatExpectation: "REPEATING_LIST",
      minimumScore: 48,
      minimumMargin: 0,
      maximumSelections: 24
    },
    PARAM_NAME: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PARAM_NAME,
      requiredSemanticHints: [],
      forbiddenSemanticHints: ["REVIEWS_HEADING"],
      requiredAncestorRoles: ["PARAM_ITEM"],
      forbiddenAncestorRoles: ["REVIEWS_ROOT"],
      requiredSiblingOrChildRelations: ["PAIRED_WITH_PARAM_VALUE"],
      repeatExpectation: "REPEATING_LIST",
      minimumScore: 44,
      minimumMargin: 0,
      maximumSelections: 24
    },
    PARAM_VALUE: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PARAM_VALUE,
      requiredSemanticHints: [],
      forbiddenSemanticHints: ["REVIEWS_HEADING"],
      requiredAncestorRoles: ["PARAM_ITEM"],
      forbiddenAncestorRoles: ["REVIEWS_ROOT"],
      requiredSiblingOrChildRelations: ["PAIRED_WITH_PARAM_NAME"],
      repeatExpectation: "REPEATING_LIST",
      minimumScore: 44,
      minimumMargin: 0,
      maximumSelections: 24
    },
    REVIEWS_ROOT: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.REVIEWS_ROOT,
      requiredSemanticHints: ["REVIEWS_HEADING"],
      forbiddenSemanticHints: ["PARAMS_HEADING"],
      requiredAncestorRoles: [],
      forbiddenAncestorRoles: ["PARAMS_ROOT", "PRODUCT_ROOT"],
      requiredSiblingOrChildRelations: ["CONTAINS_REVIEW_ITEM_OR_EMPTY_STATE"],
      repeatExpectation: "SINGLE",
      minimumScore: 70,
      minimumMargin: 8,
      maximumSelections: 1
    },
    REVIEWS_SUMMARY: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.REVIEWS_SUMMARY,
      requiredSemanticHints: ["REVIEWS_HEADING"],
      forbiddenSemanticHints: ["PARAMS_HEADING"],
      requiredAncestorRoles: ["REVIEWS_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "SINGLE_OR_SMALL_SET",
      minimumScore: 54,
      minimumMargin: 4,
      maximumSelections: 3
    },
    REVIEW_ITEM: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.REVIEW_ITEM,
      requiredSemanticHints: ["REVIEW_ITEM_CANDIDATE"],
      forbiddenSemanticHints: ["PARAMS_HEADING"],
      requiredAncestorRoles: ["REVIEWS_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT"],
      requiredSiblingOrChildRelations: ["CONTAINS_REVIEW_CONTENT"],
      repeatExpectation: "REPEATING_LIST",
      minimumScore: 50,
      minimumMargin: 0,
      maximumSelections: 24
    },
    REVIEW_CONTENT: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.REVIEW_CONTENT,
      requiredSemanticHints: [],
      forbiddenSemanticHints: ["PARAMS_HEADING"],
      requiredAncestorRoles: ["REVIEW_ITEM"],
      forbiddenAncestorRoles: ["PARAMS_ROOT"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "REPEATING_LIST",
      minimumScore: 44,
      minimumMargin: 0,
      maximumSelections: 24
    },
    REVIEWS_EMPTY_STATE: {
      classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE,
      requiredSemanticHints: ["REVIEWS_HEADING"],
      forbiddenSemanticHints: ["PARAMS_HEADING"],
      requiredAncestorRoles: ["REVIEWS_ROOT"],
      forbiddenAncestorRoles: ["PARAMS_ROOT"],
      requiredSiblingOrChildRelations: [],
      repeatExpectation: "OPTIONAL_SINGLE",
      minimumScore: 44,
      minimumMargin: 0,
      maximumSelections: 1
    }
  });
  const TAOBAO_SELECTOR_CONTRACT = deepFreeze({
    platform: "TAOBAO",
    version: TAOBAO_SELECTOR_CONTRACT_VERSION,
    status: "FROZEN",
    sourceAudit: "M4-A.5R5",
    postFreezeRealRetest: FROZEN_CONTRACT_REAL_RETEST,
    trustedProductDataExport: TRUSTED_PRODUCT_DATA_EXPORT_GATE,
    scope: {
      host: "item.taobao.com",
      pathname: "/item.htm",
      productId: "REQUIRED_NUMERIC"
    },
    domains: {
      product: {
        status: "FROZEN",
        requiredUnique: ["PRODUCT_ROOT", "PRODUCT_TITLE", "PRODUCT_PRICE"],
        roles: {
          PRODUCT_ROOT: selectorContractRole("PRODUCT_ROOT", "REQUIRED"),
          PRODUCT_TITLE: selectorContractRole("PRODUCT_TITLE", "REQUIRED"),
          PRODUCT_PRICE: selectorContractRole("PRODUCT_PRICE", "REQUIRED"),
          PRODUCT_ORIGINAL_PRICE: selectorContractRole("PRODUCT_ORIGINAL_PRICE", "CONDITIONAL"),
          PRODUCT_SALES: selectorContractRole("PRODUCT_SALES", "OPTIONAL"),
          PRODUCT_STOCK: selectorContractRole("PRODUCT_STOCK", "OPTIONAL"),
          STORE_FIELD: selectorContractRole("STORE_FIELD", "DIAGNOSTIC_ONLY"),
          PRICE_GROUP: {
            requirement: "REQUIRED",
            classTokenPrefixAnyOf: CLASS_PREFIX_FAMILIES.PRICE_GROUP.slice(),
            relations: ["WRAPS_PRICE_ATOM", "GROUPS_CURRENT_AND_ORIGINAL_WHEN_PRESENT"]
          },
          PRICE_ATOM: {
            requirement: "REQUIRED",
            evidence: "PRICE_LIKE_TEXT_SHAPE_WITH_SAFE_ROLE_CONTEXT"
          },
          PRICE_ROLE: {
            requirement: "REQUIRED",
            rules: ["CURRENT_ORIGINAL_DISTINCT_NODES", "ORIGINAL_PRICE_LABEL_PAIRED", "UNKNOWN_ROLE_FAILS_CLOSED"]
          },
          PRICE_STRUCTURE_TYPE: {
            requirement: "REQUIRED",
            allowed: ["SINGLE_CURRENT_PRICE", "CURRENT_AND_ORIGINAL_PRICE", "MULTI_PRICE_ROLE_AMBIGUOUS", "PRICE_STRUCTURE_UNKNOWN", "NO_PRICE_EVIDENCE"]
          }
        },
        boundaries: [
          "CURRENT_PRICE_MUST_BE_UNIQUE",
          "ORIGINAL_PRICE_IS_CONDITIONAL_AND_NOT_SYNTHESIZED",
          "CURRENT_AND_ORIGINAL_SHARE_PRICE_GROUP_WHEN_ORIGINAL_PRESENT",
          "PRICE_LABEL_WITHOUT_ATOM_IS_NOT_SINGLE_CURRENT",
          "MULTI_SKU_RANGE_OR_UNKNOWN_ROLE_FAILS_CLOSED"
        ]
      },
      params: {
        status: "FROZEN",
        requiredUnique: ["PARAMS_ROOT"],
        roles: {
          PARAMS_ROOT: selectorContractRole("PARAMS_ROOT", "REQUIRED"),
          PARAM_ITEM: selectorContractRole("PARAM_ITEM", "REQUIRED_REPEATING"),
          PARAM_NAME: selectorContractRole("PARAM_NAME", "REQUIRED_REPEATING"),
          PARAM_VALUE: selectorContractRole("PARAM_VALUE", "REQUIRED_REPEATING")
        },
        boundaries: [
          "PARAM_NAME_VALUE_PAIR_WITHIN_ITEM",
          "NO_CROSS_ITEM_PAIRING",
          "PARAM_CONTENT_NOT_A_SELECTOR_CONDITION",
          "COUNT_MISMATCH_FAILS_CLOSED"
        ]
      },
      reviews: {
        status: "FROZEN",
        requiredUnique: ["REVIEWS_ROOT"],
        roles: {
          REVIEWS_ROOT: selectorContractRole("REVIEWS_ROOT", "REQUIRED"),
          REVIEWS_SUMMARY: selectorContractRole("REVIEWS_SUMMARY", "OPTIONAL"),
          REVIEW_ITEM: selectorContractRole("REVIEW_ITEM", "CONDITIONAL_REPEATING"),
          REVIEW_CONTENT: selectorContractRole("REVIEW_CONTENT", "CONDITIONAL_REPEATING"),
          REVIEWS_EMPTY_STATE: selectorContractRole("REVIEWS_EMPTY_STATE", "CONDITIONAL")
        },
        states: ["PRESENT_WITH_ITEMS", "PRESENT_EMPTY", "AMBIGUOUS", "NOT_FOUND"],
        boundaries: [
          "EMPTY_STATE_AND_REVIEW_ITEMS_ARE_MUTEX",
          "EMPTY_STATE_ALLOWS_REVIEW_ITEM_ABSENCE",
          "NO_REVIEW_IDENTITY_OR_BODY_EXPORT",
          "UNKNOWN_REVIEW_STRUCTURE_FAILS_CLOSED"
        ]
      }
    },
    failClosedReasons: [
      "AMBIGUOUS",
      "INSUFFICIENT_EVIDENCE",
      "UNKNOWN_CONTRACT_VERSION",
      "PRIVACY_VALIDATION_FAILED",
      "TRAVERSAL_TRUNCATED"
    ]
  });
  const SEMANTIC_HINTS = Object.freeze([
    "PRODUCT_TITLE_CANDIDATE",
    "PRICE_MARKER",
    "ORIGINAL_PRICE_MARKER",
    "CURRENT_PRICE_MARKER",
    "PRICE_GROUP_WRAPPER",
    "STORE_PROMOTION_MARKER",
    "FREIGHT_MARKER",
    "PRICE_ROLE_CONFLICT",
    "SALES_MARKER",
    "STORE_MARKER",
    "STOCK_MARKER",
    "PARAMS_HEADING",
    "PARAM_NAME_CANDIDATE",
    "PARAM_VALUE_CANDIDATE",
    "REVIEWS_HEADING",
    "REVIEWS_SUMMARY",
    "RATING_MARKER",
    "REVIEW_ITEM_CANDIDATE"
  ]);

  const SECTION_DEFINITIONS = Object.freeze({
    productInfo: {
      label: "商品相关",
      patterns: [
        /title|sku-name|product-title|item-title|iteminfo|summary|price|promotion|promo|coupon|sale|sold|stock|store|shop|seller|freight|delivery/i
      ]
    },
    params: {
      label: "商品参数",
      patterns: [
        /param|parameter|attribute|attributes|props|property|properties|spec|specification|detail-attr|item-detail|goods-attr/i
      ]
    },
    reviews: {
      label: "评论",
      patterns: [
        /review|reviews|comment|comments|rate|rates|evaluate|evaluation|feedback|impression/i
      ]
    }
  });

  function getErrorMessage(error) {
    if (!error) {
      return "";
    }
    if (typeof error === "string") {
      return error;
    }
    return typeof error.message === "string" ? error.message : String(error);
  }

  function createProductDataCalibrationError(code, userMessage, diagnostic) {
    const error = new Error(userMessage);
    error.code = code;
    error.userMessage = userMessage;
    error.diagnosticMessage = getErrorMessage(diagnostic).trim();
    return error;
  }

  function toErrorResponse(error) {
    return {
      ok: false,
      code: error?.code || "PRODUCT_DATA_CALIBRATION_FAILED",
      error: error?.userMessage || "商品数据只读校准失败。",
      diagnostic: error?.diagnosticMessage || getErrorMessage(error)
    };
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

  function isNoReceivingEndError(error) {
    return /Receiving end does not exist|Could not establish connection|message port closed before a response/i.test(getErrorMessage(error));
  }

  function isPermissionError(error) {
    return /Cannot access contents of url|Extension manifest must request permission|activeTab|host permission|permissions/i.test(getErrorMessage(error));
  }

  function getLocationHref(locationRef) {
    if (typeof locationRef === "string") {
      return locationRef;
    }
    return locationRef?.href || "";
  }

  function getPlatform(locationRef) {
    const href = getLocationHref(locationRef);
    if (platformApi?.identifyPlatform) {
      return platformApi.identifyPlatform(href);
    }
    try {
      const host = new URL(href).hostname.toLowerCase();
      if (host.endsWith("taobao.com")) return { platform: "TAOBAO", hostname: host };
      if (host.endsWith("tmall.com")) return { platform: "TMALL", hostname: host };
      if (host === "item.jd.com") return { platform: "JD", hostname: host };
    } catch (_error) {
      // Unknown platform is handled by caller.
    }
    return { platform: "UNKNOWN", hostname: "" };
  }

  function isSupportedProductPage(platform, href) {
    const platformId = platform?.platform || "UNKNOWN";
    if (platformId === "JD") {
      return typeof platformApi?.isJdProductUrl === "function"
        ? platformApi.isJdProductUrl(href)
        : /https:\/\/item\.jd\.com\/\d+\.html/i.test(href);
    }
    if (platformId === "TAOBAO" || platformId === "TMALL") {
      return typeof platformApi?.isSupportedAutoscanProductUrl === "function"
        ? platformApi.isSupportedAutoscanProductUrl(href)
        : /item\.taobao\.com|detail\.tmall\.com/i.test(href);
    }
    return false;
  }

  function readAttribute(element, name) {
    return element && typeof element.getAttribute === "function" ? element.getAttribute(name) : null;
  }

  function hasAttribute(element, name) {
    if (!element) {
      return false;
    }
    if (typeof element.hasAttribute === "function") {
      return element.hasAttribute(name);
    }
    return readAttribute(element, name) !== null;
  }

  function toFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
  }

  function getElementDocument(element, fallbackDocument) {
    return element?.ownerDocument || fallbackDocument || root.document || null;
  }

  function getComputedStyleSafe(element, documentRef) {
    const ownerDocument = getElementDocument(element, documentRef);
    const view = ownerDocument?.defaultView || root;
    if (view && typeof view.getComputedStyle === "function") {
      try {
        return view.getComputedStyle(element);
      } catch (_error) {
        // Fall through to inline style for test fixtures and restricted nodes.
      }
    }
    return element?.style || {};
  }

  function getRect(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      return null;
    }
    try {
      return element.getBoundingClientRect();
    } catch (_error) {
      return null;
    }
  }

  function getViewport(documentRef) {
    const view = documentRef?.defaultView || root;
    const width = Number(view?.innerWidth);
    const height = Number(view?.innerHeight);
    return {
      width: Number.isFinite(width) && width > 0 ? width : 1024,
      height: Number.isFinite(height) && height > 0 ? height : 768
    };
  }

  function rectIntersectsViewport(rect, viewport) {
    if (!rect) {
      return false;
    }
    const width = Number(rect.width);
    const height = Number(rect.height);
    const left = Number(rect.left || 0);
    const top = Number(rect.top || 0);
    const right = Number.isFinite(Number(rect.right)) ? Number(rect.right) : left + width;
    const bottom = Number.isFinite(Number(rect.bottom)) ? Number(rect.bottom) : top + height;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      return false;
    }
    return right > 0 && bottom > 0 && left < viewport.width && top < viewport.height;
  }

  function elementIsInDocument(element, documentRef) {
    if (!element) {
      return false;
    }
    if (typeof element.isConnected === "boolean") {
      return element.isConnected;
    }
    const ownerDocument = getElementDocument(element, documentRef);
    if (ownerDocument?.documentElement && typeof ownerDocument.documentElement.contains === "function") {
      try {
        return ownerDocument.documentElement.contains(element);
      } catch (_error) {
        return true;
      }
    }
    return true;
  }

  function hasAriaHiddenAncestor(element) {
    let current = element;
    for (let depth = 0; current && depth < 12; depth += 1) {
      if (String(readAttribute(current, "aria-hidden") || "").toLowerCase() === "true") {
        return true;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return false;
  }

  function inspectVisibility(element, documentRef) {
    const tagName = String(element?.tagName || "node").toLowerCase();
    const rect = getRect(element);
    const width = Number(rect?.width);
    const height = Number(rect?.height);
    const hiddenReasons = [];
    const inDocument = elementIsInDocument(element, documentRef);
    if (!inDocument) {
      hiddenReasons.push("DETACHED");
    }
    if (NON_RENDERED_TAGS.includes(tagName)) {
      hiddenReasons.push("NON_RENDERED_TAG");
    }
    if (hasAttribute(element, "hidden")) {
      hiddenReasons.push("HIDDEN_ATTRIBUTE");
    }
    if (hasAriaHiddenAncestor(element)) {
      hiddenReasons.push("ARIA_HIDDEN_ANCESTOR");
    }
    const style = getComputedStyleSafe(element, documentRef);
    const display = String(style?.display || "").toLowerCase();
    if (display === "none") {
      hiddenReasons.push("DISPLAY_NONE");
    }
    const visibility = String(style?.visibility || "").toLowerCase();
    if (visibility === "hidden" || visibility === "collapse") {
      hiddenReasons.push("VISIBILITY_HIDDEN");
    }
    const opacity = String(style?.opacity ?? "").trim();
    if (opacity && Number(opacity) === 0) {
      hiddenReasons.push("OPACITY_ZERO");
    }
    const hasLayoutBox = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
    if (!hasLayoutBox) {
      hiddenReasons.push("NO_LAYOUT_BOX");
    }
    const cssRendered = hiddenReasons.length === 0;
    return {
      inDocument,
      cssRendered,
      inViewport: cssRendered && rectIntersectsViewport(rect, getViewport(documentRef)),
      hiddenReasons: cssRendered ? [] : Array.from(new Set(hiddenReasons))
    };
  }

  function sanitizeToken(value) {
    const token = contract.clampText(value, 64);
    if (!token || !TOKEN_PATTERN.test(token)) {
      return "";
    }
    if (HASH_LIKE_PATTERN.test(token) || /\d{8,}/.test(token)) {
      return "";
    }
    if (FORBIDDEN_PRIVACY_PATTERN.test(token) || /^https?$/i.test(token)) {
      return "";
    }
    return token;
  }

  function isSuspectedDynamicClassToken(value) {
    const token = String(value || "");
    return HASH_LIKE_PATTERN.test(token) ||
      /\d{8,}/.test(token) ||
      /--[A-Za-z0-9_-]{6,}$/.test(token) ||
      /__[A-Za-z0-9_-]{6,}$/.test(token);
  }

  function stablePrefixForToken(value) {
    const token = String(value || "");
    const match = token.match(/^([A-Za-z][A-Za-z0-9_-]*?(?:--|__))[A-Za-z0-9_-]{6,}$/);
    return match ? sanitizeToken(match[1]) : "";
  }

  function classTokens(element) {
    return String(readAttribute(element, "class") || "")
      .split(/\s+/)
      .map(sanitizeToken)
      .filter(Boolean)
      .slice(0, MAX_TOKENS);
  }

  function classTokenEvidence(element) {
    return String(readAttribute(element, "class") || "")
      .split(/\s+/)
      .map((rawToken) => {
        const token = sanitizeToken(rawToken);
        if (!token) {
          return null;
        }
        const suspectedDynamic = isSuspectedDynamicClassToken(token);
        return {
          token,
          suspectedDynamic,
          stablePrefix: suspectedDynamic ? stablePrefixForToken(token) : ""
        };
      })
      .filter(Boolean)
      .slice(0, MAX_TOKENS);
  }

  function elementTokens(element) {
    const tokens = [];
    const id = sanitizeToken(readAttribute(element, "id"));
    if (id) {
      tokens.push(id);
    }
    tokens.push(...classTokens(element));
    return Array.from(new Set(tokens)).slice(0, MAX_TOKENS);
  }

  function attributeNames(element) {
    const attrs = Array.from(element?.attributes || []);
    return attrs
      .map((attribute) => sanitizeToken(attribute.name))
      .filter((name) => name && !/^(src|href|alt|title|value|style)$/i.test(name))
      .slice(0, MAX_ATTR_NAMES);
  }

  function readElementText(element) {
    const text = typeof element?.innerText === "string"
      ? element.innerText
      : typeof element?.textContent === "string"
        ? element.textContent
        : "";
    return contract.clampText(text, 5000);
  }

  function textLength(element) {
    const text = readElementText(element);
    return contract.clampText(text, 5000).length;
  }

  function normalizeTextForEvidence(text) {
    return contract.clampText(text, 5000).replace(/\s+/g, " ").trim();
  }

  function opaqueTextFingerprint(text) {
    const normalized = normalizeTextForEvidence(text);
    if (!normalized) {
      return "";
    }
    const forward = contract.hashString("project012-calibration-v2:" + normalized);
    const reverse = contract.hashString("project012-calibration-v2:" + normalized.split("").reverse().join("") + ":" + normalized.length);
    return forward + reverse;
  }

  function textShape(text) {
    const raw = String(text || "");
    const normalized = normalizeTextForEvidence(raw);
    if (!normalized) {
      return "EMPTY";
    }
    if (/\n|\r/.test(raw) && raw.split(/\r?\n/).filter((line) => line.trim()).length > 1) {
      return "MULTILINE_TEXT";
    }
    if (/^[¥￥$€]?\s*\d+(?:[.,]\d+)?(?:\s*[-~]\s*[¥￥$€]?\s*\d+(?:[.,]\d+)?)?$/.test(normalized)) {
      return "PRICE_LIKE";
    }
    if (/^\d+(?:\.\d+)?%$/.test(normalized)) {
      return "PERCENT_LIKE";
    }
    if (/(?:\d+\s*(?:万\+?|k\+?|条|件|人|次|\+)|已售|销量|评价|评论)/i.test(normalized)) {
      return "COUNT_LIKE";
    }
    if (/^\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(normalized)) {
      return "DATE_LIKE";
    }
    if (normalized.length > 80) {
      return "LONG_TEXT";
    }
    return normalized.length <= 16 ? "SHORT_LABEL" : "LONG_TEXT";
  }

  function semanticHintsFor(element, fieldSignals) {
    const text = normalizeTextForEvidence(readElementText(element));
    const combined = [
      text,
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
    const hints = [];
    const tagName = String(element?.tagName || "").toLowerCase();
    if (fieldSignals.includes("productInfo")) {
      const priceContext = /[¥￥$€]|\bprice\b|价格|券后|到手|normalPrice--|priceWrap--|highlightPrice--|originalPrice--|marketPrice--|listPrice--|old-price/i.test(combined);
      const storePromotionContext = /店铺优惠|店铺券|店铺促销|商家优惠|store\s*(?:promotion|coupon)|shop\s*(?:promotion|coupon)|seller\s*(?:promotion|coupon)/i.test(combined);
      const freightContext = /运费|配送费|邮费|freight|shipping|delivery/i.test(combined);
      const titleContext = /^(h1|h2)$/.test(tagName) || /title|sku-name|subject|name/i.test(combined);
      if (titleContext && !(priceContext && !/^(h1|h2)$/.test(tagName))) hints.push("PRODUCT_TITLE_CANDIDATE");
      if (priceContext) hints.push("PRICE_MARKER");
      if (priceContext && /current|currentPriceRole|当前价|到手价|活动价|促销价|sale\s*price/i.test(combined)) hints.push("CURRENT_PRICE_MARKER");
      if (/original|old-price|strike|line-through|marketPrice|listPrice|deletePrice|划线|原价|优惠前|活动前|市场价/i.test(combined)) hints.push("ORIGINAL_PRICE_MARKER");
      if (storePromotionContext) hints.push("STORE_PROMOTION_MARKER");
      if (freightContext) hints.push("FREIGHT_MARKER");
      if (/sold|sale|sales|已售|销量/i.test(combined)) hints.push("SALES_MARKER");
      if (!storePromotionContext && /store|shop|seller|店铺|商家/i.test(combined)) hints.push("STORE_MARKER");
      if (/stock|库存|有货|无货/i.test(combined)) hints.push("STOCK_MARKER");
    }
    if (fieldSignals.includes("params")) {
      if (/param|parameter|attribute|props|property|spec|参数|属性|规格/i.test(combined)) hints.push("PARAMS_HEADING");
      if (/name|label|key|参数|属性|材质|品牌|型号/i.test(combined)) hints.push("PARAM_NAME_CANDIDATE");
      if (/value|content|desc|值|棉|涤|尺寸|颜色/i.test(combined)) hints.push("PARAM_VALUE_CANDIDATE");
    }
    if (fieldSignals.includes("reviews")) {
      if (/review|comment|rate|evaluate|评价|评论/i.test(combined)) hints.push("REVIEWS_HEADING");
      if (/summary|positive|好评|评分|星|rating/i.test(combined)) hints.push("REVIEWS_SUMMARY");
      if (/rating|star|score|评分|星/i.test(combined)) hints.push("RATING_MARKER");
      if (/review|comment|rate|评价|评论|sku|media|晒图/i.test(combined)) hints.push("REVIEW_ITEM_CANDIDATE");
    }
    return SEMANTIC_HINTS.filter((hint) => hints.includes(hint));
  }

  function childImageCount(element) {
    if (!element || typeof element.querySelectorAll !== "function") {
      return 0;
    }
    try {
      return Array.from(element.querySelectorAll("img, source")).length;
    } catch (_error) {
      return 0;
    }
  }

  function ancestorSummary(element) {
    const ancestors = [];
    let current = element?.parentElement || element?.parentNode || null;
    for (let depth = 0; current && depth < MAX_ANCESTORS; depth += 1) {
      const tagName = String(current.tagName || "node").toLowerCase();
      const tokens = elementTokens(current);
      ancestors.push({
        depth: depth + 1,
        tagName,
        tokens
      });
      current = current.parentElement || current.parentNode || null;
    }
    return ancestors;
  }

  function fieldSignalsFor(element) {
    const combined = [
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
    return Object.entries(SECTION_DEFINITIONS)
      .filter(([_section, definition]) => definition.patterns.some((pattern) => pattern.test(combined)))
      .map(([section]) => section);
  }

  function contextTextForElement(element) {
    return [
      String(element?.tagName || ""),
      elementTokens(element).join(" "),
      ancestorSummary(element).map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      attributeNames(element).join(" ")
    ].join(" ");
  }

  function rawDiagnosticContextForElement(element) {
    const rawClass = contract.clampText(readAttribute(element, "class"), 500);
    const rawId = contract.clampText(readAttribute(element, "id"), 120);
    const rawRole = contract.clampText(readAttribute(element, "role"), 80);
    const ancestorClasses = [];
    let current = element?.parentElement || element?.parentNode || null;
    for (let depth = 0; current && depth < MAX_ANCESTORS; depth += 1) {
      ancestorClasses.push(contract.clampText(readAttribute(current, "class"), 240));
      current = current.parentElement || current.parentNode || null;
    }
    return [rawClass, rawId, rawRole, ...ancestorClasses].join(" ");
  }

  function contextTypeFor(element) {
    const tagName = String(element?.tagName || "").toLowerCase();
    const context = contextTextForElement(element);
    if (NON_RENDERED_TAGS.includes(tagName)) return "NON_RENDERED";
    if (/^(header|nav|footer)$/.test(tagName) || GLOBAL_NAV_PATTERN.test(context) || String(readAttribute(element, "role") || "").toLowerCase() === "navigation") {
      return "GLOBAL_NAVIGATION";
    }
    if (RECOMMENDATION_PATTERN.test(context)) return "RECOMMENDATION";
    return "PAGE_CONTENT";
  }

  function uniqueSorted(values) {
    return Array.from(new Set((values || []).filter(Boolean))).sort((left, right) => String(left).localeCompare(String(right)));
  }

  function tokenEvidenceValuesFromString(value) {
    const token = sanitizeToken(value);
    if (!token) return [];
    const stablePrefix = stablePrefixForToken(token);
    return stablePrefix ? [token, stablePrefix] : [token];
  }

  function ownTokenValues(item) {
    const classValues = (item.classTokens || [])
      .flatMap((entry) => [entry?.token, entry?.stablePrefix])
      .filter(Boolean);
    const tokenValues = (item.tokens || []).flatMap(tokenEvidenceValuesFromString);
    return uniqueSorted([...classValues, ...tokenValues]);
  }

  function contextTokenValues(item) {
    const ancestorValues = (item.ancestors || [])
      .flatMap((ancestor) => ancestor.tokens || [])
      .flatMap(tokenEvidenceValuesFromString);
    return uniqueSorted([...ownTokenValues(item), ...ancestorValues]);
  }

  function matchedPrefixFamilies(item, prefixes, options = {}) {
    const values = options.ownOnly ? ownTokenValues(item) : contextTokenValues(item);
    return uniqueSorted((prefixes || []).filter((prefix) => values.some((value) => String(value || "").startsWith(prefix))));
  }

  function hasAnyPrefixFamily(item, prefixes, options = {}) {
    return matchedPrefixFamilies(item, prefixes, options).length > 0;
  }

  function tokenContextForItem(item) {
    return contextTokenValues(item).join(" ");
  }

  function hasParamsContext(item) {
    return hasAnyPrefixFamily(item, [
      ...CLASS_PREFIX_FAMILIES.PARAMS_ROOT,
      ...CLASS_PREFIX_FAMILIES.PARAM_ITEM,
      ...CLASS_PREFIX_FAMILIES.PARAM_NAME,
      ...CLASS_PREFIX_FAMILIES.PARAM_VALUE
    ]);
  }

  function hasReviewsContext(item) {
    return hasAnyPrefixFamily(item, [
      ...CLASS_PREFIX_FAMILIES.REVIEWS_ROOT,
      ...CLASS_PREFIX_FAMILIES.REVIEW_ITEM,
      ...CLASS_PREFIX_FAMILIES.REVIEW_CONTENT,
      ...CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE
    ]);
  }

  function hasStoreContext(item) {
    return hasOwnStoreEvidence(item);
  }

  function ownDiagnosticContextForItem(item) {
    return [
      item?.tagName || "",
      ownTokenValues(item).join(" "),
      (item?.attributeNames || []).join(" ")
    ].join(" ");
  }

  function hasOwnStoreEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.STORE, { ownOnly: true }) ||
      /shop|store|seller|店铺|商家/i.test(ownDiagnosticContextForItem(item));
  }

  function hasOwnProductTitleEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_TITLE, { ownOnly: true });
  }

  function hasOwnProductPriceEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_PRICE, { ownOnly: true }) ||
      (item.semanticHints.includes("PRICE_MARKER") && !hasOwnStoreEvidence(item));
  }

  function hasReviewItemAncestor(item) {
    return (item.ancestors || []).some((ancestor) => {
      const values = (ancestor.tokens || []).flatMap(tokenEvidenceValuesFromString);
      return CLASS_PREFIX_FAMILIES.REVIEW_ITEM.some((prefix) => values.some((value) => String(value || "").startsWith(prefix)));
    });
  }

  function hasParamItemAncestor(item) {
    return (item.ancestors || []).some((ancestor) => {
      const values = (ancestor.tokens || []).flatMap(tokenEvidenceValuesFromString);
      return CLASS_PREFIX_FAMILIES.PARAM_ITEM.some((prefix) => values.some((value) => String(value || "").startsWith(prefix)));
    });
  }

  function hasReviewIdentityContext(item) {
    const safeContext = tokenContextForItem(item);
    if (REVIEW_IDENTITY_PATTERN.test(safeContext)) return true;
    if (!item.elementRef) return false;
    return REVIEW_IDENTITY_PATTERN.test(rawDiagnosticContextForElement(item.elementRef));
  }

  function reviewIdentityReason(item) {
    const context = item.elementRef ? rawDiagnosticContextForElement(item.elementRef) : tokenContextForItem(item);
    if (/avatar|head|portrait/i.test(context)) return "REVIEW_IDENTITY_AVATAR";
    if (/profile|userprofile|user-id|userid/i.test(context)) return "REVIEW_IDENTITY_PROFILE_LINK";
    if (/member|buyer|label|tag/i.test(context)) return "REVIEW_IDENTITY_LABEL";
    return "REVIEW_IDENTITY_NAME";
  }

  function isDescendantOrSame(ancestor, node) {
    if (!ancestor || !node) return false;
    let current = node;
    while (current) {
      if (current === ancestor) return true;
      current = current.parentElement || current.parentNode || null;
    }
    return false;
  }

  function deepFreeze(value, seen = new Set()) {
    if (!value || typeof value !== "object" || seen.has(value)) {
      return value;
    }
    seen.add(value);
    Object.getOwnPropertyNames(value).forEach((key) => {
      deepFreeze(value[key], seen);
    });
    return Object.freeze(value);
  }

  function selectorContractRole(role, requirement) {
    const rule = CANDIDATE_PLAN_ROLE_RULES[role] || {};
    return {
      requirement,
      classTokenPrefixAnyOf: Array.from(rule.classTokenPrefixAnyOf || []),
      requiredSemanticHints: Array.from(rule.requiredSemanticHints || []),
      forbiddenSemanticHints: Array.from(rule.forbiddenSemanticHints || []),
      requiredAncestorRoles: Array.from(rule.requiredAncestorRoles || []),
      forbiddenAncestorRoles: Array.from(rule.forbiddenAncestorRoles || []),
      requiredSiblingOrChildRelations: Array.from(rule.requiredSiblingOrChildRelations || []),
      repeatExpectation: contract.clampText(rule.repeatExpectation || "", 80),
      maximumSelections: Number.isFinite(Number(rule.maximumSelections)) ? Number(rule.maximumSelections) : 0
    };
  }

  function safeJsonClone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function getTaobaoSelectorContract() {
    return TAOBAO_SELECTOR_CONTRACT;
  }

  function isKnownFrozenSelectorContract(selectorContract) {
    return Boolean(
      selectorContract &&
      selectorContract.platform === "TAOBAO" &&
      selectorContract.version === TAOBAO_SELECTOR_CONTRACT_VERSION &&
      selectorContract.status === "FROZEN" &&
      selectorContract.sourceAudit === "M4-A.5R5"
    );
  }

  function isTaobaoSelectorContractApplicable(platformId, href) {
    if (contract.clampText(platformId, 32).toUpperCase() !== "TAOBAO") {
      return false;
    }
    try {
      const parsed = new URL(String(href || ""));
      const productId = contract.extractProductId("TAOBAO", parsed.href);
      return parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "item.taobao.com" &&
        parsed.pathname === "/item.htm" &&
        /^\d{5,}$/.test(productId);
    } catch (_error) {
      return false;
    }
  }

  function getSelectorContractForPage(platformId, href) {
    return isTaobaoSelectorContractApplicable(platformId, href)
      ? safeJsonClone(TAOBAO_SELECTOR_CONTRACT)
      : null;
  }

  function candidatePlanRealValidationFor(selectorContract) {
    return isKnownFrozenSelectorContract(selectorContract) ? "PASS" : "NOT_RUN";
  }

  function isFrozenTaobaoSelectorReport(report) {
    const calibration = report?.calibration || {};
    return Boolean(
      report &&
      isKnownFrozenSelectorContract(report.selectorContract) &&
      report.page?.selector_frozen === true &&
      calibration.real_selector_frozen === true &&
      calibration.product_selector_frozen === true &&
      calibration.params_selector_frozen === true &&
      calibration.reviews_selector_frozen === true
    );
  }

  function roleToReportKey(role) {
    return String(role || "").toLowerCase().replace(/_([a-z])/g, (_match, letter) => letter.toUpperCase());
  }

  function buildCandidatePlan(platformId, options = {}) {
    const realValidation = candidatePlanRealValidationFor(options.selectorContract);
    return {
      version: CANDIDATE_PLAN_VERSION,
      platform: contract.clampText(platformId || "UNKNOWN", 32),
      status: "READY_FOR_REAL_VALIDATION",
      candidate_plan_ready: true,
      candidate_plan_real_validation: realValidation,
      roles: CANDIDATE_ROLE_ORDER.map((role) => ({
        candidateType: role,
        ...CANDIDATE_PLAN_ROLE_RULES[role]
      }))
    };
  }

  function candidateTypeForItem(item, section) {
    if (hasReviewIdentityContext(item)) return "PRIVACY_EXCLUDED";
    if (section === "productInfo") {
      if (hasParamsContext(item)) return "PARAMS_CONTEXT_EXCLUDED";
      if (hasReviewsContext(item)) return "REVIEWS_CONTEXT_EXCLUDED";
      if (hasOwnProductTitleEvidence(item)) return "PRODUCT_TITLE";
      if (hasOwnOriginalPriceEvidence(item)) return "PRODUCT_ORIGINAL_PRICE";
      if (hasOwnProductPriceEvidence(item)) return "PRODUCT_PRICE";
      if (item.semanticHints.includes("SALES_MARKER")) return "PRODUCT_SALES";
      if (item.semanticHints.includes("STOCK_MARKER")) return "PRODUCT_STOCK";
      if (hasStoreContext(item)) return "STORE_FIELD";
    }
    if (section === "params") {
      if (hasReviewsContext(item)) return "REVIEWS_CONTEXT_EXCLUDED";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PARAMS_ROOT, { ownOnly: true })) return "PARAMS_ROOT";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PARAM_ITEM, { ownOnly: true })) return "PARAM_ITEM";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PARAM_NAME, { ownOnly: true })) return "PARAM_NAME";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PARAM_VALUE, { ownOnly: true })) return "PARAM_VALUE";
      if (item.semanticHints.includes("PARAMS_HEADING")) return "PARAMS_ROOT";
    }
    if (section === "reviews") {
      if (hasParamsContext(item)) return "PARAMS_CONTEXT_EXCLUDED";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE, { ownOnly: true })) return "REVIEWS_EMPTY_STATE";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.REVIEW_CONTENT, { ownOnly: true }) && hasReviewItemAncestor(item)) return "REVIEW_CONTENT";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.REVIEW_ITEM, { ownOnly: true })) return "REVIEW_ITEM";
      if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.REVIEWS_ROOT, { ownOnly: true })) return "REVIEWS_ROOT";
      if (item.semanticHints.includes("REVIEWS_SUMMARY")) return "REVIEWS_SUMMARY";
      if (item.semanticHints.includes("REVIEWS_HEADING")) return "REVIEWS_ROOT";
    }
    return evidenceCandidateTypeFromHints(item, section);
  }

  function inspectElement(element, index, options = {}) {
    const rect = getRect(element);
    const tagName = String(element?.tagName || "node").toLowerCase();
    const fieldSignals = fieldSignalsFor(element);
    const semanticHints = semanticHintsFor(element, fieldSignals);
    const visibility = inspectVisibility(element, options.documentRef);
    const text = readElementText(element);
    return {
      evidenceId: "E" + String(index).padStart(3, "0"),
      originalIndex: index,
      tagName,
      role: contract.clampText(readAttribute(element, "role"), 40),
      tokens: elementTokens(element),
      classTokens: classTokenEvidence(element),
      attributeNames: attributeNames(element),
      visible: visibility.cssRendered,
      visibleMeaning: "cssRendered",
      visibility,
      rect: {
        width: rect ? toFiniteNumber(rect.width) : null,
        height: rect ? toFiniteNumber(rect.height) : null,
        top: rect ? toFiniteNumber(rect.top) : null,
        left: rect ? toFiniteNumber(rect.left) : null
      },
      textLength: text.length,
      textShape: textShape(text),
      childImageCount: childImageCount(element),
      fieldSignals,
      semanticHints,
      contextType: contextTypeFor(element),
      ancestors: ancestorSummary(element)
    };
  }

  function collectElements(documentRef) {
    if (!documentRef || typeof documentRef.querySelectorAll !== "function") {
      return {
        elements: [],
        totalCount: 0,
        examinedCount: 0,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: false
      };
    }
    if (typeof documentRef.createTreeWalker === "function" && (documentRef.documentElement || documentRef.body)) {
      try {
        const elements = [];
        const rootNode = documentRef.documentElement || documentRef.body;
        const showElement = root.NodeFilter?.SHOW_ELEMENT || 1;
        const walker = documentRef.createTreeWalker(rootNode, showElement);
        let current = rootNode;
        let totalCount = 0;
        while (current) {
          totalCount += 1;
          if (elements.length < MAX_TRAVERSAL_ELEMENTS) {
            elements.push(current);
          }
          if (elements.length >= MAX_TRAVERSAL_ELEMENTS) {
            const hasMore = Boolean(walker.nextNode());
            return {
              elements,
              totalCount: totalCount + (hasMore ? 1 : 0),
              examinedCount: elements.length,
              traversalBudget: MAX_TRAVERSAL_ELEMENTS,
              traversalTruncated: hasMore
            };
          }
          current = walker.nextNode();
        }
        return {
          elements,
          totalCount,
          examinedCount: elements.length,
          traversalBudget: MAX_TRAVERSAL_ELEMENTS,
          traversalTruncated: false
        };
      } catch (_error) {
        // Fall back to querySelectorAll for fixture documents or restricted DOMs.
      }
    }
    try {
      const allElements = Array.from(documentRef.querySelectorAll("*")).filter(Boolean);
      const elements = allElements.slice(0, MAX_TRAVERSAL_ELEMENTS);
      return {
        elements,
        totalCount: allElements.length,
        examinedCount: elements.length,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: allElements.length > MAX_TRAVERSAL_ELEMENTS
      };
    } catch (_error) {
      return {
        elements: [],
        totalCount: 0,
        examinedCount: 0,
        traversalBudget: MAX_TRAVERSAL_ELEMENTS,
        traversalTruncated: false
      };
    }
  }

  function incrementCounter(map, reason) {
    const key = contract.clampText(reason, 80) || "UNKNOWN";
    map[key] = (map[key] || 0) + 1;
  }

  function sectionExcludedReasons(item, section) {
    const reasons = [];
    if (hasReviewIdentityContext(item)) {
      reasons.push(reviewIdentityReason(item));
    }
    if (!item.visibility.cssRendered) {
      reasons.push(...item.visibility.hiddenReasons);
    }
    if (item.contextType === "NON_RENDERED") {
      reasons.push("NON_RENDERED_TAG");
    }
    if (item.contextType === "GLOBAL_NAVIGATION") {
      reasons.push("GLOBAL_NAVIGATION");
    }
    if (item.contextType === "RECOMMENDATION") {
      reasons.push("RECOMMENDATION");
    }
    const context = [
      item.tokens.join(" "),
      item.classTokens.map((entry) => entry.token).join(" "),
      item.ancestors.map((ancestor) => ancestor.tokens.join(" ")).join(" "),
      item.attributeNames.join(" "),
      rawDiagnosticContextForElement(item.elementRef)
    ].join(" ");
    if (section === "productInfo" && hasParamsContext(item)) {
      reasons.push("SECTION_CONTEXT_PARAMS");
    }
    if (section === "productInfo" && hasReviewsContext(item)) {
      reasons.push("SECTION_CONTEXT_REVIEWS");
    }
    if (section === "params" && hasReviewsContext(item)) {
      reasons.push("SECTION_CONTEXT_REVIEWS");
    }
    if (section === "reviews" && hasParamsContext(item)) {
      reasons.push("SECTION_CONTEXT_PARAMS");
    }
    if (section === "reviews" && REVIEW_IDENTITY_PATTERN.test(context)) {
      reasons.push(reviewIdentityReason(item));
    }
    return Array.from(new Set(reasons));
  }

  function sectionScore(item, section) {
    let score = 0;
    if (item.visibility.cssRendered) score += 30;
    if (item.visibility.inViewport) score += 8;
    if (item.textLength > 0) score += Math.min(12, Math.ceil(item.textLength / 20));
    if (item.childImageCount > 0) score += Math.min(6, item.childImageCount);
    if (item.semanticHints.length > 0) score += item.semanticHints.length * 6;
    if (item.contextType === "PAGE_CONTENT") score += 12;
    if (section === "productInfo" && item.semanticHints.includes("PRODUCT_TITLE_CANDIDATE")) score += 18;
    if (section === "productInfo" && item.semanticHints.includes("PRICE_MARKER")) score += 16;
    if (section === "params" && item.semanticHints.includes("PARAMS_HEADING")) score += 18;
    if (section === "reviews" && item.semanticHints.includes("REVIEWS_HEADING")) score += 18;
    return score;
  }

  function evidenceCandidateTypeFromHints(item, section) {
    const mapping = {
      productInfo: [
        ["PRODUCT_TITLE_CANDIDATE", "PRODUCT_TITLE"],
        ["PRICE_MARKER", "CURRENT_PRICE_OR_PRICE_AREA"],
        ["ORIGINAL_PRICE_MARKER", "ORIGINAL_PRICE_AREA"],
        ["SALES_MARKER", "SALES_AREA"],
        ["STORE_MARKER", "STORE_AREA"],
        ["STOCK_MARKER", "STOCK_AREA"]
      ],
      params: [
        ["PARAMS_HEADING", "PARAMS_AREA"],
        ["PARAM_NAME_CANDIDATE", "PARAM_NAME"],
        ["PARAM_VALUE_CANDIDATE", "PARAM_VALUE"]
      ],
      reviews: [
        ["REVIEWS_HEADING", "REVIEWS_AREA"],
        ["REVIEWS_SUMMARY", "REVIEWS_SUMMARY"],
        ["RATING_MARKER", "RATING_AREA"],
        ["REVIEW_ITEM_CANDIDATE", "REVIEW_ITEM_BOUNDARY"]
      ]
    };
    const pair = (mapping[section] || []).find(([hint]) => item.semanticHints.includes(hint));
    return pair ? pair[1] : "STRUCTURAL_CANDIDATE";
  }

  function toEvidence(item, section, rank) {
    const text = readElementText(item.elementRef);
    return {
      evidenceId: section + "-" + String(rank).padStart(3, "0"),
      sourceIndex: item.originalIndex,
      section,
      candidateType: candidateTypeForItem(item, section),
      tagName: item.tagName,
      role: item.role,
      tokens: item.tokens,
      classTokens: item.classTokens,
      attributeNames: item.attributeNames,
      visibility: item.visibility,
      visible: item.visibility.cssRendered,
      visibleMeaning: "cssRendered",
      rect: item.rect,
      textLength: item.textLength,
      opaqueTextFingerprint: opaqueTextFingerprint(text),
      textShape: item.textShape,
      semanticHints: item.semanticHints,
      childImageCount: item.childImageCount,
      score: item.score,
      inclusionReasons: [
        item.visibility.cssRendered ? "CSS_RENDERED" : "",
        item.visibility.inViewport ? "IN_VIEWPORT" : "OUT_OF_VIEWPORT",
        item.semanticHints.length > 0 ? "SEMANTIC_HINTS" : "STRUCTURAL_SIGNAL"
      ].filter(Boolean),
      fieldSignals: item.fieldSignals,
      contextType: item.contextType,
      ancestors: item.ancestors
    };
  }

  function buildSectionEvidence(collection, documentRef) {
    const inspected = collection.elements.map((element, index) => ({
      ...inspectElement(element, index + 1, { documentRef }),
      elementRef: element
    }));
    const sections = {};
    Object.keys(SECTION_DEFINITIONS).forEach((section) => {
      const matches = inspected.filter((item) => item.fieldSignals.includes(section));
      const excludedByReason = {};
      const included = [];
      matches.forEach((item) => {
        const excludedReasons = sectionExcludedReasons(item, section);
        if (excludedReasons.length > 0) {
          excludedReasons.forEach((reason) => incrementCounter(excludedByReason, reason));
          return;
        }
        included.push({
          ...item,
          score: sectionScore(item, section)
        });
      });
      const sorted = included
        .sort((left, right) => {
          if (right.score !== left.score) return right.score - left.score;
          if (Number(right.visibility.cssRendered) !== Number(left.visibility.cssRendered)) return Number(right.visibility.cssRendered) - Number(left.visibility.cssRendered);
          if (Number(right.visibility.inViewport) !== Number(left.visibility.inViewport)) return Number(right.visibility.inViewport) - Number(left.visibility.inViewport);
          return left.originalIndex - right.originalIndex;
        });
      const evidence = sorted
        .slice(0, MAX_SECTION_EVIDENCE)
        .map((item, index) => toEvidence(item, section, index + 1));
      sections[section] = {
        status: contract.SECTION_STATUS.NOT_CALIBRATED,
        reasonCode: "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
        examinedCount: inspected.length,
        candidateCount: matches.length,
        candidateElementCount: matches.length,
        renderedCount: matches.filter((item) => item.visibility.cssRendered).length,
        inViewportCount: matches.filter((item) => item.visibility.inViewport).length,
        hiddenCount: matches.filter((item) => !item.visibility.cssRendered).length,
        exportedCount: evidence.length,
        truncated: sorted.length > MAX_SECTION_EVIDENCE,
        traversalTruncated: collection.traversalTruncated,
        traversalRisk: collection.traversalTruncated ? "SECTION_MAY_BE_INCOMPLETE" : "",
        excludedCount: matches.length - included.length,
        excludedByReason,
        visibleCandidateElementCount: matches.filter((item) => item.visibility.cssRendered).length,
        visibleCandidateElementMeaning: "cssRendered",
        evidence
      };
    });
    return { sections, inspected };
  }

  function itemHasDescendant(item, predicate) {
    const rootNode = item?.elementRef;
    if (!rootNode) return false;
    const stack = Array.from(rootNode.children || []);
    while (stack.length > 0) {
      const node = stack.shift();
      const inspected = {
        ...inspectElement(node, -1, { documentRef: getElementDocument(node, root.document) }),
        elementRef: node
      };
      if (predicate(inspected)) return true;
      stack.push(...Array.from(node.children || []));
    }
    return false;
  }

  function descendantDistance(item, predicate) {
    const rootNode = item?.elementRef;
    if (!rootNode) return Infinity;
    const queue = Array.from(rootNode.children || []).map((node) => ({ node, depth: 1 }));
    while (queue.length > 0) {
      const current = queue.shift();
      const inspected = {
        ...inspectElement(current.node, -1, { documentRef: getElementDocument(current.node, root.document) }),
        elementRef: current.node
      };
      if (predicate(inspected)) {
        return current.depth;
      }
      queue.push(...Array.from(current.node.children || []).map((node) => ({ node, depth: current.depth + 1 })));
    }
    return Infinity;
  }

  function nearestAncestorWithPrefix(item, prefixes) {
    let current = item?.elementRef?.parentElement || item?.elementRef?.parentNode || null;
    while (current) {
      const inspected = {
        ...inspectElement(current, -1, { documentRef: getElementDocument(current, root.document) }),
        elementRef: current
      };
      if (hasAnyPrefixFamily(inspected, prefixes, { ownOnly: true })) {
        return current;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return null;
  }

  function elementHasDescendantWithPrefix(element, prefixes, excludedElement = null) {
    if (!element) return false;
    const stack = Array.from(element.children || []);
    while (stack.length > 0) {
      const node = stack.shift();
      if (node !== excludedElement) {
        const inspected = {
          ...inspectElement(node, -1, { documentRef: getElementDocument(node, root.document) }),
          elementRef: node
        };
        if (hasAnyPrefixFamily(inspected, prefixes, { ownOnly: true })) {
          return true;
        }
      }
      stack.push(...Array.from(node.children || []));
    }
    return false;
  }

  function selectedItemsFromResult(result) {
    return Array.isArray(result?._selectedItems) ? result._selectedItems : [];
  }

  function isWithinAnySelected(selectedItems, item) {
    return selectedItems.some((selectedItem) =>
      Boolean(selectedItem?.elementRef && item?.elementRef && isDescendantOrSame(selectedItem.elementRef, item.elementRef))
    );
  }

  function baseCandidateItems(inspected) {
    return inspected.filter((item) =>
      item.visibility.cssRendered &&
      item.contextType === "PAGE_CONTENT" &&
      !hasReviewIdentityContext(item)
    );
  }

  function isWithinSelected(selectedItem, item) {
    return Boolean(selectedItem?.elementRef && item?.elementRef && isDescendantOrSame(selectedItem.elementRef, item.elementRef));
  }

  function selectedItemFromResult(result) {
    return result?._selectedItems?.[0] || null;
  }

  function roleCandidateScore(role, item, context = {}) {
    const rule = CANDIDATE_PLAN_ROLE_RULES[role] || {};
    const positiveRuleHits = [];
    const negativeRuleHits = [];
    const ancestorRoleEvidence = [];
    let score = 0;
    const matchedClassPrefixFamilies = matchedPrefixFamilies(item, rule.classTokenPrefixAnyOf || [], {
      ownOnly: true
    });
    if (matchedClassPrefixFamilies.length > 0) {
      score += 24 + (matchedClassPrefixFamilies.length * 3);
      positiveRuleHits.push("CLASS_PREFIX_FAMILY_MATCH");
    }
    const requiredHints = rule.requiredSemanticHints || [];
    const missingRequiredHints = requiredHints.filter((hint) => !item.semanticHints.includes(hint));
    if (requiredHints.length > 0 && missingRequiredHints.length === 0) {
      score += 18;
      positiveRuleHits.push("REQUIRED_SEMANTIC_HINTS");
    }
    const forbiddenHintHits = (rule.forbiddenSemanticHints || []).filter((hint) => item.semanticHints.includes(hint) && (hint !== "STORE_MARKER" || hasOwnStoreEvidence(item)));
    if (forbiddenHintHits.length > 0) {
      score -= 60;
      negativeRuleHits.push("FORBIDDEN_SEMANTIC_HINTS");
    }
    if (item.visibility.inViewport) {
      score += 5;
      positiveRuleHits.push("IN_VIEWPORT");
    }
    if (item.textShape && item.textShape !== "EMPTY") {
      score += 4;
      positiveRuleHits.push("TEXT_SHAPE_PRESENT");
    }
    if (item.childImageCount > 0 && ["PRODUCT_ROOT", "REVIEWS_ROOT", "REVIEW_ITEM", "REVIEWS_EMPTY_STATE"].includes(role)) {
      score += Math.min(8, item.childImageCount);
      positiveRuleHits.push("RELATED_IMAGE_CHILDREN");
    }
    const productRoot = selectedItemFromResult(context.productRoot);
    const paramsRoot = selectedItemFromResult(context.paramsRoot);
    const paramItems = selectedItemsFromResult(context.paramItems);
    const reviewsRoot = selectedItemFromResult(context.reviewsRoot);
    if (rule.requiredAncestorRoles?.includes("PRODUCT_ROOT")) {
      if (isWithinSelected(productRoot, item)) {
        score += 20;
        positiveRuleHits.push("REQUIRED_ANCESTOR_ROLE");
        ancestorRoleEvidence.push("PRODUCT_ROOT");
      } else {
        score -= 70;
        negativeRuleHits.push("MISSING_REQUIRED_ANCESTOR_ROLE");
      }
    }
    if (rule.requiredAncestorRoles?.includes("PARAMS_ROOT")) {
      if (isWithinSelected(paramsRoot, item)) {
        score += 20;
        positiveRuleHits.push("REQUIRED_ANCESTOR_ROLE");
        ancestorRoleEvidence.push("PARAMS_ROOT");
      } else {
        score -= 70;
        negativeRuleHits.push("MISSING_REQUIRED_ANCESTOR_ROLE");
      }
    }
    if (rule.requiredAncestorRoles?.includes("PARAM_ITEM")) {
      const withinSupportedParamItem = paramItems.length > 0
        ? isWithinAnySelected(paramItems, item)
        : hasParamItemAncestor(item);
      if (withinSupportedParamItem) {
        score += 18;
        positiveRuleHits.push("REQUIRED_ANCESTOR_ROLE");
        ancestorRoleEvidence.push("PARAM_ITEM");
      } else {
        score -= 70;
        negativeRuleHits.push("MISSING_REQUIRED_ANCESTOR_ROLE");
      }
    }
    if (rule.requiredAncestorRoles?.includes("REVIEWS_ROOT")) {
      if (isWithinSelected(reviewsRoot, item)) {
        score += 20;
        positiveRuleHits.push("REQUIRED_ANCESTOR_ROLE");
        ancestorRoleEvidence.push("REVIEWS_ROOT");
      } else {
        score -= 70;
        negativeRuleHits.push("MISSING_REQUIRED_ANCESTOR_ROLE");
      }
    }
    if (rule.requiredAncestorRoles?.includes("REVIEW_ITEM")) {
      if (hasReviewItemAncestor(item)) {
        score += 18;
        positiveRuleHits.push("REQUIRED_ANCESTOR_ROLE");
        ancestorRoleEvidence.push("REVIEW_ITEM");
      } else {
        score -= 70;
        negativeRuleHits.push("MISSING_REQUIRED_ANCESTOR_ROLE");
      }
    }
    if (rule.forbiddenAncestorRoles?.includes("PARAMS_ROOT") && (hasParamsContext(item) || isWithinSelected(paramsRoot, item))) {
      score -= 80;
      negativeRuleHits.push("FORBIDDEN_ANCESTOR_ROLE");
    }
    if (rule.forbiddenAncestorRoles?.includes("REVIEWS_ROOT") && (hasReviewsContext(item) || isWithinSelected(reviewsRoot, item))) {
      score -= 80;
      negativeRuleHits.push("FORBIDDEN_ANCESTOR_ROLE");
    }
    if (rule.forbiddenAncestorRoles?.includes("STORE_FIELD") && hasStoreContext(item)) {
      score -= 80;
      negativeRuleHits.push("FORBIDDEN_STORE_CONTEXT");
    }
    if (rule.forbiddenAncestorRoles?.includes("RECOMMENDATION") && item.contextType === "RECOMMENDATION") {
      score -= 80;
      negativeRuleHits.push("FORBIDDEN_RECOMMENDATION_CONTEXT");
    }
    if (role === "PRODUCT_ROOT") {
      const hasTitleChild = itemHasDescendant(item, (candidate) =>
        candidate.semanticHints.includes("PRODUCT_TITLE_CANDIDATE") &&
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PRODUCT_TITLE, { ownOnly: true }) &&
        !hasParamsContext(candidate) &&
        !hasReviewsContext(candidate)
      );
      const hasPriceChild = itemHasDescendant(item, (candidate) => candidate.semanticHints.includes("PRICE_MARKER"));
      if (hasTitleChild) {
        score += 22;
        positiveRuleHits.push("CONTAINS_PRODUCT_TITLE");
      }
      if (hasPriceChild) {
        score += 14;
        positiveRuleHits.push("CONTAINS_PRICE_OR_PRODUCT_CONTEXT");
      }
      if (hasParamsContext(item) || hasReviewsContext(item)) {
        score -= 60;
        negativeRuleHits.push("SECTION_CONTEXT_CONFLICT");
      }
    }
    if (role === "PRODUCT_TITLE") {
      if (hasOwnProductTitleEvidence(item) && isWithinSelected(productRoot, item)) {
        score += 18;
        positiveRuleHits.push("TITLE_PREFIX_WITH_PRODUCT_ROOT");
      }
    }
    if (role === "PRODUCT_PRICE") {
      if (hasOwnProductPriceEvidence(item) && isWithinSelected(productRoot, item)) {
        score += 14;
        positiveRuleHits.push("PRICE_PREFIX_WITH_PRODUCT_ROOT");
      }
      if (hasAnyPrefixFamily(item, ["highlightPrice--"], { ownOnly: true }) && isWithinSelected(productRoot, item)) {
        score += 24;
        positiveRuleHits.push("PROMOTIONAL_CURRENT_PRICE_DESCENDANT");
      }
      if (item.semanticHints.includes("CURRENT_PRICE_MARKER") && isWithinSelected(productRoot, item)) {
        score += 18;
        positiveRuleHits.push("CURRENT_PRICE_SEMANTIC_LABEL");
      }
      if (hasVisualPriceEmphasis(item) && priceAtomCountForItem(item) === 1 && isWithinSelected(productRoot, item)) {
        score += 8;
        positiveRuleHits.push("CURRENT_PRICE_VISUALLY_EMPHASIZED");
      }
      if (isMultiPriceGroupWrapper(item)) {
        score -= 52;
        negativeRuleHits.push("MULTI_PRICE_GROUP_WRAPPER");
      }
      if (itemTextHasPriceConflict(item)) {
        score -= 70;
        negativeRuleHits.push("PRICE_ROLE_CONFLICT");
      }
      if (itemHasForbiddenPriceRoleContext(item)) {
        score -= 80;
        negativeRuleHits.push("FORBIDDEN_PRICE_CONTEXT");
      }
    }
    if (role === "PRODUCT_ORIGINAL_PRICE") {
      if (hasOwnOriginalPriceEvidence(item) && isWithinSelected(productRoot, item)) {
        score += 24;
        positiveRuleHits.push("ORIGINAL_PRICE_SIBLING");
      }
      if (hasLineThroughDecoration(item)) {
        score += 12;
        positiveRuleHits.push("ORIGINAL_PRICE_DECORATION");
      }
      if (itemTextHasPriceConflict(item)) {
        score -= 70;
        negativeRuleHits.push("PRICE_ROLE_CONFLICT");
      }
      if (itemHasForbiddenPriceRoleContext(item)) {
        score -= 80;
        negativeRuleHits.push("FORBIDDEN_PRICE_CONTEXT");
      }
    }
    if (role === "STORE_FIELD" && !hasOwnStoreEvidence(item)) {
      score -= 80;
      negativeRuleHits.push("MISSING_OWN_STORE_EVIDENCE");
    }
    if (role === "PARAMS_ROOT") {
      const hasParamItem = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_ITEM, { ownOnly: true }) ||
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_NAME, { ownOnly: true }) ||
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_VALUE, { ownOnly: true })
      );
      if (hasParamItem) {
        score += 24;
        positiveRuleHits.push("CONTAINS_PARAM_ITEM_OR_KEY_VALUE_PATTERN");
      }
      if (hasReviewsContext(item)) {
        score -= 60;
        negativeRuleHits.push("SECTION_CONTEXT_CONFLICT");
      }
    }
    if (role === "PARAM_ITEM") {
      const hasNameOrValue = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_NAME, { ownOnly: true }) ||
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_VALUE, { ownOnly: true })
      );
      if (hasNameOrValue) {
        score += 16;
        positiveRuleHits.push("HAS_PARAM_NAME_OR_VALUE_CHILD");
      }
    }
    if (role === "PARAM_NAME") {
      const paramItem = nearestAncestorWithPrefix(item, CLASS_PREFIX_FAMILIES.PARAM_ITEM);
      if (paramItem && elementHasDescendantWithPrefix(paramItem, CLASS_PREFIX_FAMILIES.PARAM_VALUE, item.elementRef)) {
        score += 16;
        positiveRuleHits.push("PAIRED_WITH_PARAM_VALUE");
      } else {
        score -= 50;
        negativeRuleHits.push("MISSING_PARAM_VALUE_PAIR");
      }
    }
    if (role === "PARAM_VALUE") {
      const paramItem = nearestAncestorWithPrefix(item, CLASS_PREFIX_FAMILIES.PARAM_ITEM);
      if (paramItem && elementHasDescendantWithPrefix(paramItem, CLASS_PREFIX_FAMILIES.PARAM_NAME, item.elementRef)) {
        score += 16;
        positiveRuleHits.push("PAIRED_WITH_PARAM_NAME");
      } else {
        score -= 50;
        negativeRuleHits.push("MISSING_PARAM_NAME_PAIR");
      }
    }
    if (role === "REVIEWS_ROOT") {
      const hasReviewItem = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.REVIEW_ITEM, { ownOnly: true })
      );
      const hasEmptyState = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE, { ownOnly: true })
      );
      const hasSummaryChild = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.REVIEWS_SUMMARY, { ownOnly: true })
      );
      if (hasReviewItem) {
        score += 24;
        positiveRuleHits.push("CONTAINS_REVIEW_ITEM");
      }
      if (hasEmptyState) {
        score += 16;
        positiveRuleHits.push("CONTAINS_REVIEWS_EMPTY_STATE");
      }
      if (hasSummaryChild) {
        score += 10;
        positiveRuleHits.push("CONTAINS_REVIEWS_SUMMARY");
      }
      if (!hasReviewItem && !hasEmptyState) {
        negativeRuleHits.push("MISSING_REVIEW_ITEM_OR_EMPTY_STATE");
      }
    }
    if (role === "REVIEW_ITEM") {
      const hasContent = itemHasDescendant(item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.REVIEW_CONTENT, { ownOnly: true })
      );
      if (hasContent) {
        score += 18;
        positiveRuleHits.push("CONTAINS_REVIEW_CONTENT");
      } else {
        negativeRuleHits.push("MISSING_REVIEW_CONTENT");
      }
    }
    if (role === "REVIEW_CONTENT" && !hasReviewItemAncestor(item)) {
      negativeRuleHits.push("MISSING_REVIEW_ITEM_ANCESTOR");
    }
    if (hasReviewIdentityContext(item)) {
      score -= 100;
      negativeRuleHits.push(reviewIdentityReason(item));
    }
    return {
      item,
      candidateType: role,
      score,
      matchedClassPrefixFamilies,
      semanticHints: item.semanticHints,
      positiveRuleHits: uniqueSorted(positiveRuleHits),
      negativeRuleHits: uniqueSorted(negativeRuleHits),
      ancestorRoleEvidence: uniqueSorted(ancestorRoleEvidence),
      inDocument: item.visibility.inDocument,
      cssRendered: item.visibility.cssRendered,
      inViewport: item.visibility.inViewport
    };
  }

  function summarizeRoleResult(role, scored, selected, status, ambiguityReason = "", clusterSummary = null) {
    const best = selected[0] || scored[0] || null;
    const second = scored[1] || null;
    const score = best ? Math.max(0, Math.round(best.score)) : 0;
    const scoreMargin = best && second ? Math.round(best.score - second.score) : (best ? 999 : 0);
    const result = {
      candidateType: role,
      status: CANDIDATE_STATUSES.includes(status) ? status : "INSUFFICIENT_EVIDENCE",
      candidateCount: scored.length,
      eligibleCount: scored.filter((item) => item.score >= (CANDIDATE_PLAN_ROLE_RULES[role]?.minimumScore || 0)).length,
      selectedCount: selected.length,
      selectedEvidenceId: contract.clampText(selected[0]?.item?.evidenceId || "", 32),
      score,
      scoreMargin,
      matchedClassPrefixFamilies: uniqueSorted((selected.length ? selected : scored.slice(0, 3)).flatMap((item) => item.matchedClassPrefixFamilies)),
      semanticHints: uniqueSorted((selected.length ? selected : scored.slice(0, 3)).flatMap((item) => item.semanticHints)),
      positiveRuleHits: uniqueSorted((selected.length ? selected : scored.slice(0, 3)).flatMap((item) => item.positiveRuleHits)),
      negativeRuleHits: uniqueSorted((selected.length ? selected : scored.slice(0, 3)).flatMap((item) => item.negativeRuleHits)),
      ancestorRoleEvidence: uniqueSorted((selected.length ? selected : scored.slice(0, 3)).flatMap((item) => item.ancestorRoleEvidence)),
      repeatPattern: CANDIDATE_PLAN_ROLE_RULES[role]?.repeatExpectation || "UNKNOWN",
      inDocument: Boolean(best?.inDocument),
      cssRendered: Boolean(best?.cssRendered),
      inViewport: Boolean(best?.inViewport),
      ambiguityReason: contract.clampText(ambiguityReason, 80),
      _selectedItems: selected.map((item) => item.item)
    };
    if (clusterSummary && typeof clusterSummary === "object") {
      result.logicalCandidateCount = Number.isFinite(Number(clusterSummary.logicalCandidateCount))
        ? Math.max(0, Math.round(Number(clusterSummary.logicalCandidateCount)))
        : 0;
      result.collapsedCandidateCount = Number.isFinite(Number(clusterSummary.collapsedCandidateCount))
        ? Math.max(0, Math.round(Number(clusterSummary.collapsedCandidateCount)))
        : 0;
      result.clusterResolutionReason = contract.clampText(clusterSummary.clusterResolutionReason, 80);
      ["priceGroupCandidateCount", "currentPriceCandidateCount", "originalPriceCandidateCount", "wrapperDowngradedCount"].forEach((key) => {
        if (Number.isFinite(Number(clusterSummary[key]))) {
          result[key] = Math.max(0, Math.round(Number(clusterSummary[key])));
        }
      });
      if (clusterSummary.priceSeparationStatus) {
        result.priceSeparationStatus = contract.clampText(clusterSummary.priceSeparationStatus, 80);
      }
    }
    return result;
  }

  function publicRoleResult(result) {
    const { _selectedItems, ...publicResult } = result || {};
    return publicResult;
  }

  function cloneRoleResultWithStatus(result, status, reason) {
    return {
      ...(result || {}),
      status,
      selectedCount: 0,
      ambiguityReason: contract.clampText(reason, 80),
      _selectedItems: []
    };
  }

  function rootTieBreakProfile(role, scoredItem) {
    if (role === "PRODUCT_ROOT") {
      const titleDistance = descendantDistance(scoredItem.item, (candidate) =>
        hasOwnProductTitleEvidence(candidate) &&
        !hasParamsContext(candidate) &&
        !hasReviewsContext(candidate) &&
        !hasOwnStoreEvidence(candidate)
      );
      const priceDistance = descendantDistance(scoredItem.item, (candidate) =>
        hasOwnProductPriceEvidence(candidate) &&
        !hasParamsContext(candidate) &&
        !hasReviewsContext(candidate)
      );
      return {
        complete: Number.isFinite(titleDistance) && Number.isFinite(priceDistance),
        distance: (titleDistance * 2) + priceDistance
      };
    }
    if (role === "PARAMS_ROOT") {
      const itemDistance = descendantDistance(scoredItem.item, (candidate) =>
        hasAnyPrefixFamily(candidate, CLASS_PREFIX_FAMILIES.PARAM_ITEM, { ownOnly: true }) &&
        elementHasDescendantWithPrefix(candidate.elementRef, CLASS_PREFIX_FAMILIES.PARAM_NAME) &&
        elementHasDescendantWithPrefix(candidate.elementRef, CLASS_PREFIX_FAMILIES.PARAM_VALUE)
      );
      return {
        complete: Number.isFinite(itemDistance),
        distance: itemDistance
      };
    }
    return { complete: false, distance: Infinity };
  }

  function chooseNestedStructuralTieBreak(role, eligible, minimumMargin) {
    if (!["PRODUCT_ROOT", "PARAMS_ROOT"].includes(role) || eligible.length < 2) {
      return null;
    }
    const topScore = eligible[0].score;
    const close = eligible.filter((item) => topScore - item.score < minimumMargin);
    if (close.length < 2) {
      return null;
    }
    const related = close.filter((candidate) =>
      close.some((other) =>
        other !== candidate &&
        (isDescendantOrSame(candidate.item.elementRef, other.item.elementRef) ||
          isDescendantOrSame(other.item.elementRef, candidate.item.elementRef))
      )
    );
    if (related.length < 2) {
      return null;
    }
    const ranked = related
      .map((candidate) => ({ candidate, profile: rootTieBreakProfile(role, candidate) }))
      .filter((entry) => entry.profile.complete)
      .sort((left, right) => {
        if (left.profile.distance !== right.profile.distance) return left.profile.distance - right.profile.distance;
        return left.candidate.item.originalIndex - right.candidate.item.originalIndex;
      });
    if (ranked.length < 2 || ranked[0].profile.distance >= ranked[1].profile.distance) {
      return null;
    }
    return {
      ...ranked[0].candidate,
      positiveRuleHits: uniqueSorted([...ranked[0].candidate.positiveRuleHits, "NESTED_ROOT_PROXIMITY_TIE_BREAK"])
    };
  }

  function normalizedItemText(item) {
    return normalizeTextForEvidence(readElementText(item?.elementRef));
  }

  function itemTextFingerprint(item) {
    return opaqueTextFingerprint(normalizedItemText(item));
  }

  function itemHasForbiddenFieldClusterContext(role, item) {
    if (!item || item.contextType === "RECOMMENDATION") return true;
    if (hasParamsContext(item) || hasReviewsContext(item) || hasOwnStoreEvidence(item)) return true;
    if (role === "PRODUCT_PRICE" && item.semanticHints.includes("ORIGINAL_PRICE_MARKER")) {
      return false;
    }
    return false;
  }

  function hasOwnFieldEvidence(role, item) {
    if (role === "PRODUCT_TITLE") {
      return hasOwnProductTitleEvidence(item) && item.semanticHints.includes("PRODUCT_TITLE_CANDIDATE");
    }
    if (role === "PRODUCT_PRICE") {
      return hasOwnProductPriceEvidence(item) && item.semanticHints.includes("PRICE_MARKER");
    }
    if (role === "PRODUCT_ORIGINAL_PRICE") {
      return hasOwnOriginalPriceEvidence(item);
    }
    return false;
  }

  function fieldRolePrefixes(role) {
    if (role === "PRODUCT_TITLE") return CLASS_PREFIX_FAMILIES.PRODUCT_TITLE;
    if (role === "PRODUCT_PRICE") return CLASS_PREFIX_FAMILIES.PRODUCT_PRICE;
    if (role === "PRODUCT_ORIGINAL_PRICE") return CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE;
    return [];
  }

  function isEligibleLogicalFieldItem(role, item, productRoot) {
    const hasRolePrefix = hasAnyPrefixFamily(item, fieldRolePrefixes(role), { ownOnly: true });
    const hasGenericCurrentPriceEvidence = role === "PRODUCT_PRICE" && item?.semanticHints?.includes("CURRENT_PRICE_MARKER");
    return Boolean(
      item &&
      item.visibility?.cssRendered === true &&
      item.contextType === "PAGE_CONTENT" &&
      isWithinSelected(productRoot, item) &&
      hasOwnFieldEvidence(role, item) &&
      (hasRolePrefix || hasGenericCurrentPriceEvidence) &&
      !itemHasForbiddenFieldClusterContext(role, item)
    );
  }

  function relatedByAncestorChain(left, right) {
    return Boolean(
      left?.elementRef &&
      right?.elementRef &&
      left.elementRef !== right.elementRef &&
      (
        isDescendantOrSame(left.elementRef, right.elementRef) ||
        isDescendantOrSame(right.elementRef, left.elementRef)
      )
    );
  }

  function titleTextsShareContentChain(left, right) {
    const leftText = normalizedItemText(left);
    const rightText = normalizedItemText(right);
    if (!leftText || !rightText) return false;
    const leftFingerprint = itemTextFingerprint(left);
    const rightFingerprint = itemTextFingerprint(right);
    if (leftFingerprint && leftFingerprint === rightFingerprint) return true;
    const shorter = leftText.length <= rightText.length ? leftText : rightText;
    const longer = leftText.length > rightText.length ? leftText : rightText;
    return shorter.length >= 4 && longer.includes(shorter);
  }

  function priceTokenCount(text) {
    const normalized = normalizeTextForEvidence(text);
    if (!normalized) return 0;
    const matches = normalized.match(/[¥￥$€]\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g);
    return matches ? matches.length : 0;
  }

  function stripOriginalPriceLabels(text) {
    return normalizeTextForEvidence(text)
      .replace(/original|old\s*price|pre[-\s]?discount|before\s*(?:sale|discount)|market\s*price|list\s*price/ig, " ")
      .replace(/原价|优惠前|活动前|市场价|建议价|划线价/ig, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function hasOriginalPriceLabelText(item) {
    const text = normalizeTextForEvidence(readElementText(item?.elementRef));
    return /original|old\s*price|pre[-\s]?discount|before\s*(?:sale|discount)|market\s*price|list\s*price|原价|优惠前|活动前|市场价|建议价|划线价/i.test(text);
  }

  function compoundOriginalPriceTextConflictReason(text) {
    const normalized = normalizeTextForEvidence(text);
    if (!normalized) return "PRICE_LABEL_WITHOUT_ATOM";
    if (/\d+(?:[.,]\d+)?\s*%/.test(normalized)) return "PRICE_ROLE_CONFLICT";
    if (/\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(normalized)) return "PRICE_ROLE_CONFLICT";
    if (/[$\u00a5\uffe5\u20ac]?\s*\d+(?:[.,]\d+)?\s*[-~\u81f3]\s*[$\u00a5\uffe5\u20ac]?\s*\d+(?:[.,]\d+)?/.test(normalized)) return "PRICE_ROLE_CONFLICT";
    if (/freight|shipping|delivery|postage|运费|配送费|邮费|服务费|已售|销量|评分|库存|stock|rating|sold/i.test(normalized)) return "PRICE_ROLE_CONFLICT";
    if (/coupon|discount|save|off|优惠券|满减|立减|减\s*[¥￥$€]?\s*\d|省\s*[¥￥$€]?\s*\d|折扣/.test(normalized)) return "PRICE_ROLE_CONFLICT";
    return "";
  }

  function priceExpressionsInText(text) {
    const stripped = stripOriginalPriceLabels(text);
    const conflictReason = compoundOriginalPriceTextConflictReason(stripped);
    if (conflictReason) {
      return { expressions: [], conflictReason };
    }
    const compact = stripped.replace(/\s+/g, "");
    if (!compact) return { expressions: [], conflictReason: "PRICE_LABEL_WITHOUT_ATOM" };
    const matches = compact.match(/[¥￥$€]?\d+(?:[.,]\d+)?/g) || [];
    return { expressions: matches, conflictReason: matches.length === 0 ? "PRICE_LABEL_WITHOUT_ATOM" : "" };
  }

  function priceAtomCountForItem(item) {
    return priceTokenCount(normalizedItemText(item));
  }

  function hasPriceGroupEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRICE_GROUP, { ownOnly: true });
  }

  function hasLineThroughDecoration(item) {
    const style = getComputedStyleSafe(item?.elementRef, getElementDocument(item?.elementRef, root.document));
    return /line-through/i.test(String(style?.textDecorationLine || style?.textDecoration || ""));
  }

  function hasVisualPriceEmphasis(item) {
    const style = getComputedStyleSafe(item?.elementRef, getElementDocument(item?.elementRef, root.document));
    const fontSize = Number.parseFloat(String(style?.fontSize || ""));
    const fontWeight = Number.parseFloat(String(style?.fontWeight || ""));
    return (Number.isFinite(fontSize) && fontSize >= 20) || (Number.isFinite(fontWeight) && fontWeight >= 600) || /\bbold\b/i.test(String(style?.fontWeight || ""));
  }

  function hasOwnOriginalPriceEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE, { ownOnly: true }) ||
      item.semanticHints.includes("ORIGINAL_PRICE_MARKER") ||
      hasLineThroughDecoration(item);
  }

  function hasOwnScalarOriginalPriceEvidence(item) {
    return hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE, { ownOnly: true }) ||
      hasLineThroughDecoration(item);
  }

  function itemTextHasPriceConflict(item) {
    const text = normalizedItemText(item);
    if (!text) return false;
    const atomCount = priceTokenCount(text);
    if (/\u5b9a\u91d1|\u5c3e\u6b3e|\u9884\u552e|deposit|balance|pre[-\s]?sale/i.test(text) && atomCount >= 2) return true;
    if (/\u4f1a\u5458\u4ef7|\u5238\u540e\u4ef7|\u76f4\u64ad\u4ef7|member|coupon|live/i.test(text) && atomCount >= 2) return true;
    if (/[$\u00a5\uffe5\u20ac]?\s*\d+(?:[.,]\d+)?\s*[-~\u81f3]\s*[$\u00a5\uffe5\u20ac]?\s*\d+(?:[.,]\d+)?/.test(text)) return true;
    return atomCount > 1 && !item.semanticHints.includes("ORIGINAL_PRICE_MARKER");
  }

  function hasFreightPriceContext(item) {
    return item.semanticHints.includes("FREIGHT_MARKER") || /freight|shipping|delivery|\u8fd0\u8d39|\u90ae\u8d39|\u914d\u9001\u8d39/i.test(tokenContextForItem(item));
  }

  function hasStorePromotionContext(item) {
    return item.semanticHints.includes("STORE_PROMOTION_MARKER");
  }

  function itemHasForbiddenPriceRoleContext(item) {
    if (!item || item.contextType === "RECOMMENDATION") return true;
    if (hasParamsContext(item) || hasReviewsContext(item) || hasFreightPriceContext(item)) return true;
    if (hasOwnStoreEvidence(item) && !hasStorePromotionContext(item)) return true;
    return false;
  }

  function itemHasDescendantWhere(item, predicate) {
    return itemHasDescendant(item, predicate);
  }

  function hasPriceAtomDescendant(item) {
    return itemHasDescendantWhere(item, (candidate) =>
      candidate.visibility?.cssRendered === true &&
      candidate.contextType === "PAGE_CONTENT" &&
      candidate.semanticHints.includes("PRICE_MARKER") &&
      priceAtomCountForItem(candidate) === 1 &&
      !itemTextHasPriceConflict(candidate)
    );
  }

  function isMinimalPriceAtomItem(item, productRoot) {
    return Boolean(
      item &&
      productRoot &&
      item.visibility?.cssRendered === true &&
      item.contextType === "PAGE_CONTENT" &&
      isWithinSelected(productRoot, item) &&
      item.semanticHints.includes("PRICE_MARKER") &&
      priceAtomCountForItem(item) === 1 &&
      !itemTextHasPriceConflict(item) &&
      !itemHasForbiddenPriceRoleContext(item) &&
      !hasPriceAtomDescendant(item)
    );
  }

  function isMultiPriceGroupWrapper(item) {
    if (!hasPriceGroupEvidence(item)) return false;
    const atomCount = priceAtomCountForItem(item);
    const hasOriginal = item.semanticHints.includes("ORIGINAL_PRICE_MARKER") || itemHasDescendantWhere(item, (candidate) => hasOwnOriginalPriceEvidence(candidate));
    const hasPromotion = hasStorePromotionContext(item) || itemHasDescendantWhere(item, (candidate) => hasStorePromotionContext(candidate));
    const hasSpecificCurrent = itemHasDescendantWhere(item, (candidate) => hasAnyPrefixFamily(candidate, ["highlightPrice--"], { ownOnly: true }));
    return atomCount >= 2 || hasOriginal || (hasPromotion && hasSpecificCurrent);
  }

  function isPriceGroupContextItem(item, productRoot) {
    if (!item || !productRoot || !isWithinSelected(productRoot, item)) return false;
    if (itemHasForbiddenPriceRoleContext(item)) return false;
    if (hasPriceGroupEvidence(item)) return true;
    if (priceAtomCountForItem(item) >= 2) return true;
    return itemHasDescendantWhere(item, (candidate) => isMinimalPriceAtomItem(candidate, productRoot)) &&
      itemHasDescendantWhere(item, (candidate) => candidate.semanticHints.includes("ORIGINAL_PRICE_MARKER") || candidate.semanticHints.includes("CURRENT_PRICE_MARKER"));
  }

  function nearestPriceGroupItem(item) {
    let current = item?.elementRef?.parentElement || item?.elementRef?.parentNode || null;
    while (current) {
      const inspected = {
        ...inspectElement(current, -1, { documentRef: getElementDocument(current, root.document) }),
        elementRef: current
      };
      if (hasPriceGroupEvidence(inspected)) {
        return inspected;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return null;
  }

  function nearestPriceGroupContextItem(item, productRoot) {
    let current = item?.elementRef?.parentElement || item?.elementRef?.parentNode || null;
    while (current) {
      const inspected = {
        ...inspectElement(current, -1, { documentRef: getElementDocument(current, root.document) }),
        elementRef: current
      };
      if (isPriceGroupContextItem(inspected, productRoot)) {
        return inspected;
      }
      if (productRoot?.elementRef && current === productRoot.elementRef) {
        break;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return null;
  }

  function isPromotionalCurrentPriceCandidate(item, productRoot) {
    if (!hasAnyPrefixFamily(item, ["highlightPrice--"], { ownOnly: true })) return false;
    const group = nearestPriceGroupItem(item);
    if (!group || !isWithinSelected(productRoot, group)) return false;
    const groupHasPromotion = hasStorePromotionContext(group) || itemHasDescendantWhere(group, (candidate) => hasStorePromotionContext(candidate));
    const groupHasOriginal = group.semanticHints.includes("ORIGINAL_PRICE_MARKER") || itemHasDescendantWhere(group, (candidate) => hasOwnOriginalPriceEvidence(candidate));
    return groupHasPromotion || groupHasOriginal || isMultiPriceGroupWrapper(group);
  }

  function isScalarCurrentPriceCandidate(item, productRoot) {
    if (!isEligibleLogicalFieldItem("PRODUCT_PRICE", item, productRoot)) return false;
    if (itemHasForbiddenPriceRoleContext(item)) return false;
    if (item.semanticHints.includes("ORIGINAL_PRICE_MARKER") || hasOwnOriginalPriceEvidence(item)) return false;
    if (priceAtomCountForItem(item) !== 1) return false;
    if (itemTextHasPriceConflict(item)) return false;
    if (isMultiPriceGroupWrapper(item)) return false;
    if (hasAnyPrefixFamily(item, ["highlightPrice--"], { ownOnly: true })) {
      return isPromotionalCurrentPriceCandidate(item, productRoot);
    }
    if (item.semanticHints.includes("CURRENT_PRICE_MARKER")) return true;
    return true;
  }

  function isScalarOriginalPriceCandidate(item, productRoot, currentPrice) {
    if (!item || !productRoot || !isWithinSelected(productRoot, item)) return false;
    if (itemHasForbiddenPriceRoleContext(item)) return false;
    if (!hasOwnScalarOriginalPriceEvidence(item)) return false;
    if (!isMinimalPriceAtomItem(item, productRoot)) return false;
    if (priceAtomCountForItem(item) !== 1) return false;
    if (itemTextHasPriceConflict(item)) return false;
    if (currentPrice?.elementRef && currentPrice.elementRef === item.elementRef) return false;
    const group = nearestPriceGroupItem(item);
    return Boolean(group && isWithinSelected(productRoot, group));
  }

  function isOriginalPriceLabelItem(item, productRoot, currentPrice) {
    const atomCount = priceAtomCountForItem(item);
    const hasNestedOriginalLabel = itemHasDescendantWhere(item, (candidate) =>
      candidate.semanticHints.includes("ORIGINAL_PRICE_MARKER") &&
      hasOriginalPriceLabelText(candidate)
    );
    if (hasNestedOriginalLabel) {
      return false;
    }
    if (!hasOriginalPriceLabelText(item)) {
      return false;
    }
    return Boolean(
      item &&
      productRoot &&
      item.visibility?.cssRendered === true &&
      item.contextType === "PAGE_CONTENT" &&
      isWithinSelected(productRoot, item) &&
      item.semanticHints.includes("ORIGINAL_PRICE_MARKER") &&
      (atomCount === 0 || (atomCount === 1 && normalizeTextForEvidence(readElementText(item.elementRef)).length <= 80)) &&
      !itemHasForbiddenPriceRoleContext(item) &&
      (!currentPrice?.elementRef || currentPrice.elementRef !== item.elementRef)
    );
  }

  function originalPricePairContainerForLabel(labelItem) {
    if (priceTokenCount(normalizedItemText(labelItem)) === 1) {
      return labelItem?.elementRef || null;
    }
    return labelItem?.elementRef?.parentElement || labelItem?.elementRef?.parentNode || null;
  }

  function compoundOriginalPriceTextForContainer(containerElement, labelItem) {
    let text = normalizeTextForEvidence(readElementText(containerElement));
    const labelText = labelItem?.elementRef && labelItem.elementRef !== containerElement
      ? normalizeTextForEvidence(readElementText(labelItem.elementRef))
      : "";
    if (labelText) {
      text = text.replace(labelText, " ");
    }
    const stripped = stripOriginalPriceLabels(text);
    if (stripped) {
      return stripped;
    }
    const fragments = [];
    const collect = (element) => {
      Array.from(element?.children || []).forEach((child) => {
        if (labelItem?.elementRef && child === labelItem.elementRef) {
          return;
        }
        const childText = stripOriginalPriceLabels(readElementText(child));
        if (childText) {
          fragments.push(childText);
          return;
        }
        collect(child);
      });
    };
    collect(containerElement);
    return fragments.join(" ").replace(/\s+/g, " ").trim();
  }

  function logicalOriginalPriceAtomEntries(containerElement, labelEntry, productRoot, currentPrice) {
    if (!containerElement || !labelEntry?.item || !productRoot || !currentPrice) {
      return { atoms: [], ambiguityReason: "PRICE_LABEL_WITHOUT_ATOM" };
    }
    const containerItem = {
      ...inspectElement(containerElement, -1, { documentRef: getElementDocument(containerElement, root.document) }),
      elementRef: containerElement
    };
    if (
      !containerItem.visibility?.cssRendered ||
      containerItem.contextType !== "PAGE_CONTENT" ||
      !isWithinSelected(productRoot, containerItem) ||
      itemHasForbiddenPriceRoleContext(containerItem)
    ) {
      return { atoms: [], ambiguityReason: "PRICE_LABEL_WITHOUT_ATOM" };
    }
    const residualText = compoundOriginalPriceTextForContainer(containerElement, labelEntry.item);
    const { expressions, conflictReason } = priceExpressionsInText(residualText);
    if (conflictReason && conflictReason !== "PRICE_LABEL_WITHOUT_ATOM") {
      return {
        atoms: [
          buildLogicalOriginalPriceAtomEntry(containerItem, labelEntry, 0),
          buildLogicalOriginalPriceAtomEntry(containerItem, labelEntry, 1)
        ],
        ambiguityReason: "MULTIPLE_ATOMS_NEAR_LABEL"
      };
    }
    if (expressions.length === 0) {
      return { atoms: [], ambiguityReason: "PRICE_LABEL_WITHOUT_ATOM" };
    }
    if (expressions.length > 1) {
      return {
        atoms: expressions.slice(0, 2).map((_expression, index) => buildLogicalOriginalPriceAtomEntry(containerItem, labelEntry, index)),
        ambiguityReason: "MULTIPLE_ATOMS_NEAR_LABEL"
      };
    }
    return { atoms: [buildLogicalOriginalPriceAtomEntry(containerItem, labelEntry, 0)], ambiguityReason: "" };
  }

  function buildLogicalOriginalPriceAtomEntry(containerItem, labelEntry, index) {
    const logicalId = contract.clampText(String(labelEntry.item.evidenceId || "E000") + "-OP" + String(index + 1), 32);
    const item = {
      ...containerItem,
      evidenceId: logicalId,
      originalIndex: Number(labelEntry.item.originalIndex || 0) + ((index + 1) / 100),
      textLength: 0,
      textShape: "PRICE_LIKE",
      semanticHints: uniqueSorted([...(containerItem.semanticHints || []), "PRICE_MARKER"]),
      tokens: [],
      classTokens: [],
      attributeNames: []
    };
    return {
      item,
      candidateType: "PRODUCT_ORIGINAL_PRICE",
      score: Math.max(72, Number(labelEntry.score) || 0),
      matchedClassPrefixFamilies: [],
      semanticHints: item.semanticHints,
      positiveRuleHits: ["PRICE_ATOM_DISCOVERED", "COMPOUND_PRICE_TEXT_SPLIT"],
      negativeRuleHits: [],
      ancestorRoleEvidence: ["PRODUCT_ROOT"],
      inDocument: Boolean(containerItem.visibility?.inDocument),
      cssRendered: Boolean(containerItem.visibility?.cssRendered),
      inViewport: Boolean(containerItem.visibility?.inViewport)
    };
  }

  function directPriceAtomsInContainer(containerElement, scored, productRoot, currentPrice, labelEntry = null) {
    if (!containerElement) return [];
    const directAtoms = (Array.isArray(scored) ? scored : [])
      .map((entry) => entry?.item ? entry : null)
      .filter(Boolean)
      .filter((entry) =>
        entry.item?.elementRef &&
        entry.item.elementRef.parentElement === containerElement &&
        (!labelEntry?.item?.elementRef || labelEntry.item.elementRef !== entry.item.elementRef) &&
        (!currentPrice?.elementRef || currentPrice.elementRef !== entry.item.elementRef) &&
        isMinimalPriceAtomItem(entry.item, productRoot)
      )
      .sort((left, right) => left.item.originalIndex - right.item.originalIndex);
    if (directAtoms.length > 0 || !labelEntry) {
      return directAtoms;
    }
    return logicalOriginalPriceAtomEntries(containerElement, labelEntry, productRoot, currentPrice).atoms;
  }

  function nearestSharedPriceGroupContextItem(labelItem, currentPrice, productRoot) {
    let current = labelItem?.elementRef?.parentElement || labelItem?.elementRef?.parentNode || null;
    while (current) {
      const inspected = {
        ...inspectElement(current, -1, { documentRef: getElementDocument(current, root.document) }),
        elementRef: current
      };
      if (isPriceGroupContextItem(inspected, productRoot) && isWithinSelected(inspected, currentPrice)) {
        return inspected;
      }
      if (productRoot?.elementRef && current === productRoot.elementRef) {
        break;
      }
      current = current.parentElement || current.parentNode || null;
    }
    return null;
  }

  function findOriginalPriceLabelAtomPairs(scored, productRoot, currentPrice) {
    if (!productRoot || !currentPrice) {
      return { pairs: [], labelCount: 0, ambiguityReason: "NO_ELIGIBLE_CANDIDATE" };
    }
    const labels = (Array.isArray(scored) ? scored : [])
      .filter((entry) => isOriginalPriceLabelItem(entry.item, productRoot, currentPrice))
      .sort((left, right) => left.item.originalIndex - right.item.originalIndex);
    let labelWithoutAtom = false;
    let multipleAtomsNearLabel = false;
    const pairs = [];
    for (const label of labels) {
      const container = originalPricePairContainerForLabel(label.item);
      const group = nearestSharedPriceGroupContextItem(label.item, currentPrice, productRoot);
      if (!container || !group || !isWithinSelected(productRoot, group) || !isWithinSelected(group, currentPrice)) {
        labelWithoutAtom = true;
        continue;
      }
      const atoms = directPriceAtomsInContainer(container, scored, productRoot, currentPrice, label);
      if (atoms.length === 0) {
        labelWithoutAtom = true;
        continue;
      }
      if (atoms.length > 1) {
        multipleAtomsNearLabel = true;
        continue;
      }
      pairs.push({ label, atom: atoms[0], group });
    }
    if (multipleAtomsNearLabel) {
      return { pairs: [], labelCount: labels.length, ambiguityReason: "MULTIPLE_ATOMS_NEAR_LABEL" };
    }
    if (pairs.length > 1) {
      return { pairs: [], labelCount: labels.length, ambiguityReason: "PRICE_ROLE_CONFLICT" };
    }
    if (pairs.length === 0 && labelWithoutAtom) {
      return { pairs: [], labelCount: labels.length, ambiguityReason: "PRICE_LABEL_WITHOUT_ATOM" };
    }
    return { pairs, labelCount: labels.length, ambiguityReason: pairs.length === 0 ? "NO_ELIGIBLE_CANDIDATE" : "" };
  }

  function priceTextsShareCurrentPriceChain(left, right) {
    if (left.semanticHints.includes("ORIGINAL_PRICE_MARKER") || right.semanticHints.includes("ORIGINAL_PRICE_MARKER")) {
      return false;
    }
    const leftText = normalizedItemText(left);
    const rightText = normalizedItemText(right);
    if (!leftText || !rightText) return false;
    if (priceTokenCount(leftText) !== 1 || priceTokenCount(rightText) !== 1) return false;
    const leftFingerprint = itemTextFingerprint(left);
    const rightFingerprint = itemTextFingerprint(right);
    if (leftFingerprint && leftFingerprint === rightFingerprint) return true;
    const shorter = leftText.length <= rightText.length ? leftText : rightText;
    const longer = leftText.length > rightText.length ? leftText : rightText;
    return shorter.length >= 1 && longer.includes(shorter);
  }

  function canClusterLogicalFieldPair(role, left, right, productRoot) {
    if (!isEligibleLogicalFieldItem(role, left, productRoot) || !isEligibleLogicalFieldItem(role, right, productRoot)) {
      return false;
    }
    if (!relatedByAncestorChain(left, right)) {
      return false;
    }
    if (role === "PRODUCT_TITLE") {
      return titleTextsShareContentChain(left, right);
    }
    if (role === "PRODUCT_PRICE") {
      return priceTextsShareCurrentPriceChain(left, right);
    }
    return false;
  }

  function fieldPrefixSpecificity(role, item) {
    const prefixes = matchedPrefixFamilies(item, fieldRolePrefixes(role), { ownOnly: true });
    const titleWeight = {
      "mainTitle--": 40,
      "MainTitle--": 30,
      "ItemTitle--": 12
    };
    const priceWeight = {
      "normalPrice--": 40,
      "highlightPrice--": 52,
      "priceText--": 34,
      "priceWrap--": 12
    };
    const originalPriceWeight = {
      "originalPrice--": 46,
      "originPrice--": 42,
      "oldPrice--": 42,
      "marketPrice--": 38,
      "listPrice--": 38,
      "strikePrice--": 38,
      "deletePrice--": 38,
      "old-price": 34
    };
    const weights = role === "PRODUCT_PRICE" ? priceWeight : (role === "PRODUCT_ORIGINAL_PRICE" ? originalPriceWeight : titleWeight);
    return prefixes.reduce((best, prefix) => Math.max(best, weights[prefix] || 16), 0);
  }

  function hasMoreSpecificFieldDescendant(role, item) {
    const ownSpecificity = fieldPrefixSpecificity(role, item);
    return itemHasDescendant(item, (candidate) =>
      hasOwnFieldEvidence(role, candidate) &&
      hasAnyPrefixFamily(candidate, fieldRolePrefixes(role), { ownOnly: true }) &&
      fieldPrefixSpecificity(role, candidate) > ownSpecificity &&
      !itemHasForbiddenFieldClusterContext(role, candidate)
    );
  }

  function canonicalFieldQuality(role, scoredItem) {
    const item = scoredItem.item;
    let quality = Number(scoredItem.score) || 0;
    const text = normalizedItemText(item);
    if (text) quality += 18;
    quality += fieldPrefixSpecificity(role, item);
    if (hasMoreSpecificFieldDescendant(role, item)) {
      quality -= role === "PRODUCT_PRICE" ? 42 : 36;
    }
    if (role === "PRODUCT_TITLE") {
      if (item.textShape === "LONG_TEXT" || item.textShape === "SHORT_LABEL") quality += 8;
      quality -= Math.min(18, Math.max(0, text.length - 80) / 8);
    }
    if (role === "PRODUCT_PRICE") {
      if (item.textShape === "PRICE_LIKE") quality += 28;
      if (priceTokenCount(text) !== 1) quality -= 50;
      if (item.semanticHints.includes("ORIGINAL_PRICE_MARKER")) quality -= 80;
    }
    return quality;
  }

  function chooseCanonicalLogicalFieldCandidate(role, group) {
    return group.slice().sort((left, right) => {
      const leftQuality = canonicalFieldQuality(role, left);
      const rightQuality = canonicalFieldQuality(role, right);
      if (rightQuality !== leftQuality) return rightQuality - leftQuality;
      if (right.score !== left.score) return right.score - left.score;
      return left.item.originalIndex - right.item.originalIndex;
    })[0];
  }

  function buildLogicalFieldClusters(role, eligible, context = {}) {
    if (!["PRODUCT_TITLE", "PRODUCT_PRICE"].includes(role) || eligible.length < 2) {
      return null;
    }
    const productRoot = selectedItemFromResult(context.productRoot);
    if (!productRoot) {
      return null;
    }
    const parents = eligible.map((_, index) => index);
    const find = (index) => {
      let current = index;
      while (parents[current] !== current) {
        parents[current] = parents[parents[current]];
        current = parents[current];
      }
      return current;
    };
    const union = (left, right) => {
      const leftRoot = find(left);
      const rightRoot = find(right);
      if (leftRoot !== rightRoot) parents[rightRoot] = leftRoot;
    };
    for (let left = 0; left < eligible.length; left += 1) {
      for (let right = left + 1; right < eligible.length; right += 1) {
        if (canClusterLogicalFieldPair(role, eligible[left].item, eligible[right].item, productRoot)) {
          union(left, right);
        }
      }
    }
    const byRoot = new Map();
    eligible.forEach((candidate, index) => {
      const key = find(index);
      if (!byRoot.has(key)) byRoot.set(key, []);
      byRoot.get(key).push(candidate);
    });
    const clusters = Array.from(byRoot.values());
    const logicalCandidates = clusters
      .map((group) => {
        const canonical = chooseCanonicalLogicalFieldCandidate(role, group);
        const collapsed = Math.max(0, group.length - 1);
        return {
          ...canonical,
          positiveRuleHits: uniqueSorted([
            ...canonical.positiveRuleHits,
            ...(collapsed > 0 ? ["NESTED_SAME_FIELD_CLUSTER_COLLAPSED"] : []),
            role === "PRODUCT_TITLE" ? "CANONICAL_TEXT_BEARING_DESCENDANT" : "CANONICAL_PRICE_TEXT_DESCENDANT"
          ])
        };
      })
      .sort((left, right) => {
        if (right.score !== left.score) return right.score - left.score;
        return left.item.originalIndex - right.item.originalIndex;
      });
    const collapsedCandidateCount = Math.max(0, eligible.length - logicalCandidates.length);
    return {
      logicalCandidates,
      summary: {
        logicalCandidateCount: logicalCandidates.length,
        collapsedCandidateCount,
        clusterResolutionReason: collapsedCandidateCount > 0
          ? "NESTED_SAME_FIELD_CLUSTER_COLLAPSED"
          : "DISTINCT_FIELD_CLUSTERS_REMAIN"
      }
    };
  }


  function priceStructureSummary(scored, overrides = {}) {
    const items = (Array.isArray(scored) ? scored : []).map((entry) => entry.item).filter(Boolean);
    return {
      priceGroupCandidateCount: items.filter(hasPriceGroupEvidence).length,
      wrapperDowngradedCount: items.filter(isMultiPriceGroupWrapper).length,
      ...overrides
    };
  }

  function withPositiveHits(scoredItem, hits) {
    return {
      ...scoredItem,
      positiveRuleHits: uniqueSorted([...(scoredItem.positiveRuleHits || []), ...(hits || [])])
    };
  }

  function selectProductPriceRole(scored, eligible, context = {}, options = {}) {
    const productRoot = selectedItemFromResult(context.productRoot);
    const scalarEligible = eligible
      .filter((entry) => isScalarCurrentPriceCandidate(entry.item, productRoot))
      .map((entry) => withPositiveHits(entry, [
        "PRICE_ATOM_DISCOVERED",
        ...(entry.item.semanticHints.includes("CURRENT_PRICE_MARKER") ? ["CURRENT_PRICE_SEMANTIC_LABEL"] : []),
        ...(hasVisualPriceEmphasis(entry.item) ? ["CURRENT_PRICE_VISUALLY_EMPHASIZED"] : []),
        ...(hasAnyPrefixFamily(entry.item, ["highlightPrice--"], { ownOnly: true }) ? ["PROMOTIONAL_CURRENT_PRICE_DESCENDANT"] : []),
        ...(nearestPriceGroupContextItem(entry.item, productRoot) ? ["PRICE_GROUP_IDENTIFIED", "PRICE_GROUP_WITH_DISTINCT_PRICE_ATOMS"] : [])
      ]));
    const baseSummary = priceStructureSummary(scored, {
      currentPriceCandidateCount: scalarEligible.length,
      originalPriceCandidateCount: scored.filter((entry) => hasOwnOriginalPriceEvidence(entry.item)).length
    });
    if (!productRoot || scalarEligible.length === 0) {
      const hasConflict = scored.some((entry) => itemTextHasPriceConflict(entry.item) || isMultiPriceGroupWrapper(entry.item));
      return summarizeRoleResult(
        "PRODUCT_PRICE",
        scored,
        [],
        hasConflict ? "AMBIGUOUS" : (options.emptyStatus || "INSUFFICIENT_EVIDENCE"),
        hasConflict ? "PRICE_ROLE_CONFLICT" : "NO_ELIGIBLE_CANDIDATE",
        { ...baseSummary, logicalCandidateCount: 0, collapsedCandidateCount: 0, clusterResolutionReason: hasConflict ? "PRICE_ROLE_CONFLICT" : "NO_ELIGIBLE_CANDIDATE" }
      );
    }
    const logicalClusters = buildLogicalFieldClusters("PRODUCT_PRICE", scalarEligible, context);
    if (logicalClusters) {
      if (logicalClusters.logicalCandidates.length === 1) {
        const selected = withPositiveHits(logicalClusters.logicalCandidates[0], [
          ...(baseSummary.originalPriceCandidateCount > 0 ? ["CURRENT_AND_ORIGINAL_PRICE_SEPARATED"] : [])
        ]);
        return summarizeRoleResult("PRODUCT_PRICE", scored, [selected], "SUPPORTED", "", {
          ...baseSummary,
          ...logicalClusters.summary,
          priceSeparationStatus: baseSummary.originalPriceCandidateCount > 0 ? "CURRENT_AND_ORIGINAL_PRICE_SEPARATED" : "CURRENT_PRICE_ONLY"
        });
      }
      return summarizeRoleResult("PRODUCT_PRICE", scored, [], "AMBIGUOUS", "PRICE_ROLE_CONFLICT", {
        ...baseSummary,
        ...logicalClusters.summary,
        clusterResolutionReason: "PRICE_ROLE_CONFLICT"
      });
    }
    if (scalarEligible.length === 1) {
      const selected = withPositiveHits(scalarEligible[0], [
        ...(baseSummary.originalPriceCandidateCount > 0 ? ["CURRENT_AND_ORIGINAL_PRICE_SEPARATED"] : [])
      ]);
      return summarizeRoleResult("PRODUCT_PRICE", scored, [selected], "SUPPORTED", "", {
        ...baseSummary,
        logicalCandidateCount: 1,
        collapsedCandidateCount: 0,
        clusterResolutionReason: baseSummary.wrapperDowngradedCount > 0 ? "PRICE_GROUP_WITH_DISTINCT_PRICE_ATOMS" : "CURRENT_PRICE_ONLY",
        priceSeparationStatus: baseSummary.originalPriceCandidateCount > 0 ? "CURRENT_AND_ORIGINAL_PRICE_SEPARATED" : "CURRENT_PRICE_ONLY"
      });
    }
    return summarizeRoleResult("PRODUCT_PRICE", scored, [], "AMBIGUOUS", "PRICE_ROLE_CONFLICT", {
      ...baseSummary,
      logicalCandidateCount: scalarEligible.length,
      collapsedCandidateCount: 0,
      clusterResolutionReason: "PRICE_ROLE_CONFLICT"
    });
  }

  function selectProductOriginalPriceRole(scored, eligible, context = {}, options = {}) {
    const productRoot = selectedItemFromResult(context.productRoot);
    const currentPrice = selectedItemFromResult(context.productPrice);
    const scalarEligible = eligible
      .filter((entry) => isScalarOriginalPriceCandidate(entry.item, productRoot, currentPrice))
      .map((entry) => withPositiveHits(entry, [
        "PRICE_ATOM_DISCOVERED",
        "ORIGINAL_PRICE_SIBLING",
        ...(currentPrice ? ["CURRENT_ORIGINAL_DISTINCT_NODES", "CURRENT_AND_ORIGINAL_PRICE_SEPARATED"] : [])
      ]));
    const paired = findOriginalPriceLabelAtomPairs(scored, productRoot, currentPrice);
    const pairedEligible = paired.pairs.map((pair) => withPositiveHits({
      ...pair.atom,
      score: Math.max(Number(pair.atom.score) || 0, 72),
      ancestorRoleEvidence: uniqueSorted([...(pair.atom.ancestorRoleEvidence || []), "PRODUCT_ROOT"])
    }, [
      "PRICE_ATOM_DISCOVERED",
      "PRICE_GROUP_IDENTIFIED",
      "ORIGINAL_PRICE_LABEL_PAIRED",
      "CURRENT_ORIGINAL_DISTINCT_NODES",
      "CURRENT_AND_ORIGINAL_PRICE_SEPARATED"
    ]));
    const roleEligible = [...scalarEligible, ...pairedEligible]
      .sort((left, right) => {
        if (right.score !== left.score) return right.score - left.score;
        return left.item.originalIndex - right.item.originalIndex;
      });
    const baseSummary = priceStructureSummary(scored, {
      originalPriceCandidateCount: roleEligible.length,
      currentPriceCandidateCount: currentPrice ? 1 : 0
    });
    if (paired.ambiguityReason === "MULTIPLE_ATOMS_NEAR_LABEL" || paired.ambiguityReason === "PRICE_ROLE_CONFLICT" || roleEligible.length > 1) {
      const reason = paired.ambiguityReason === "MULTIPLE_ATOMS_NEAR_LABEL" ? "MULTIPLE_ATOMS_NEAR_LABEL" : "PRICE_ROLE_CONFLICT";
      return summarizeRoleResult("PRODUCT_ORIGINAL_PRICE", scored, [], "AMBIGUOUS", reason, {
        ...baseSummary,
        logicalCandidateCount: roleEligible.length,
        collapsedCandidateCount: 0,
        clusterResolutionReason: reason
      });
    }
    if (!productRoot || !currentPrice || roleEligible.length === 0) {
      return summarizeRoleResult("PRODUCT_ORIGINAL_PRICE", scored, [], options.emptyStatus || "INSUFFICIENT_EVIDENCE", paired.ambiguityReason || "NO_ELIGIBLE_CANDIDATE", {
        ...baseSummary,
        logicalCandidateCount: 0,
        collapsedCandidateCount: 0,
        clusterResolutionReason: paired.ambiguityReason || "NO_ELIGIBLE_CANDIDATE"
      });
    }
    const selected = roleEligible[0];
    return summarizeRoleResult("PRODUCT_ORIGINAL_PRICE", scored, [selected], "SUPPORTED", "", {
      ...baseSummary,
      logicalCandidateCount: 1,
      collapsedCandidateCount: 0,
      clusterResolutionReason: selected.positiveRuleHits.includes("ORIGINAL_PRICE_LABEL_PAIRED") ? "ORIGINAL_PRICE_LABEL_PAIRED" : "ORIGINAL_PRICE_SIBLING",
      priceSeparationStatus: "CURRENT_AND_ORIGINAL_PRICE_SEPARATED"
    });
  }

  function selectRole(role, candidateItems, context = {}, options = {}) {
    const rule = CANDIDATE_PLAN_ROLE_RULES[role] || {};
    const minimumScore = Number(rule.minimumScore) || 0;
    const minimumMargin = Number(rule.minimumMargin) || 0;
    const maximumSelections = Number(rule.maximumSelections) || 1;
    const scoredAll = candidateItems
      .map((item) => roleCandidateScore(role, item, context))
      .sort((left, right) => {
        if (right.score !== left.score) return right.score - left.score;
        return left.item.originalIndex - right.item.originalIndex;
      });
    const scored = scoredAll.filter((item) => item.negativeRuleHits.length === 0 || item.score >= minimumScore);
    const eligible = scoredAll.filter((item) => item.score >= minimumScore && item.negativeRuleHits.length === 0);
    if (role === "PRODUCT_PRICE") {
      return selectProductPriceRole(scoredAll, eligible, context, options);
    }
    if (role === "PRODUCT_ORIGINAL_PRICE") {
      return selectProductOriginalPriceRole(scoredAll, eligible, context, options);
    }
    if (eligible.length === 0) {
      return summarizeRoleResult(role, scored, [], options.emptyStatus || "INSUFFICIENT_EVIDENCE", "NO_ELIGIBLE_CANDIDATE");
    }
    const logicalClusters = buildLogicalFieldClusters(role, eligible, context);
    if (logicalClusters) {
      const logicalCandidates = logicalClusters.logicalCandidates;
      if (logicalCandidates.length === 1) {
        return summarizeRoleResult(role, scored, [logicalCandidates[0]], "SUPPORTED", "", logicalClusters.summary);
      }
      return summarizeRoleResult(role, scored, [], "AMBIGUOUS", "DISTINCT_FIELD_CLUSTERS_REMAIN", {
        ...logicalClusters.summary,
        clusterResolutionReason: "DISTINCT_FIELD_CLUSTERS_REMAIN"
      });
    }
    if (maximumSelections === 1) {
      const top = eligible[0];
      const second = eligible[1];
      if (second && top.score - second.score < minimumMargin) {
        const tieBreak = chooseNestedStructuralTieBreak(role, eligible, minimumMargin);
        if (tieBreak) {
          return summarizeRoleResult(role, scored, [tieBreak], "SUPPORTED");
        }
        return summarizeRoleResult(role, scored, [], "AMBIGUOUS", "LOW_SCORE_MARGIN");
      }
      return summarizeRoleResult(role, scored, [top], "SUPPORTED");
    }
    return summarizeRoleResult(role, scored, eligible.slice(0, maximumSelections), "SUPPORTED");
  }

  function determinePriceStructureType(productPrice, productOriginalPrice) {
    if (productPrice?.status === "AMBIGUOUS" || productOriginalPrice?.status === "AMBIGUOUS") {
      return "MULTI_PRICE_ROLE_AMBIGUOUS";
    }
    if (productPrice?.status === "SUPPORTED" && productOriginalPrice?.status === "SUPPORTED") {
      const currentId = contract.clampText(productPrice.selectedEvidenceId, 32);
      const originalId = contract.clampText(productOriginalPrice.selectedEvidenceId, 32);
      return currentId && originalId && currentId !== originalId && productOriginalPrice.priceSeparationStatus === "CURRENT_AND_ORIGINAL_PRICE_SEPARATED"
        ? "CURRENT_AND_ORIGINAL_PRICE"
        : "PRICE_STRUCTURE_UNKNOWN";
    }
    if (productPrice?.status === "SUPPORTED") {
      const unresolvedOriginalEvidence = productOriginalPrice?.semanticHints?.includes("ORIGINAL_PRICE_MARKER") &&
        !["", "NO_ELIGIBLE_CANDIDATE"].includes(contract.clampText(productOriginalPrice.ambiguityReason, 80));
      const unresolvedSecondPrice = Number(productOriginalPrice?.originalPriceCandidateCount || 0) > 0 ||
        Number(productOriginalPrice?.wrapperDowngradedCount || 0) > 0;
      return unresolvedOriginalEvidence || unresolvedSecondPrice
        ? "PRICE_STRUCTURE_UNKNOWN"
        : "SINGLE_CURRENT_PRICE";
    }
    if (productPrice?.candidateCount > 0 || productOriginalPrice?.candidateCount > 0) {
      return "PRICE_STRUCTURE_UNKNOWN";
    }
    return "NO_PRICE_EVIDENCE";
  }

  function resolveCandidateRoles(inspected, platformId, options = {}) {
    if (platformId !== "TAOBAO") {
      return {
        resolution: {
          status: "NOT_APPLICABLE_FOR_PLATFORM",
          candidate_plan_ready: false,
          candidate_plan_real_validation: "NOT_RUN"
        },
        roles: {}
      };
    }
    const realValidation = candidatePlanRealValidationFor(options.selectorContract);
    const candidates = baseCandidateItems(inspected);
    const context = {};
    context.productRoot = selectRole("PRODUCT_ROOT", candidates, context);
    context.paramsRoot = selectRole("PARAMS_ROOT", candidates, context);
    context.reviewsRoot = selectRole("REVIEWS_ROOT", candidates, context);
    const productTitle = selectRole("PRODUCT_TITLE", candidates, context);
    const productPrice = selectRole("PRODUCT_PRICE", candidates, context, { emptyStatus: "INSUFFICIENT_EVIDENCE" });
    context.productPrice = productPrice;
    const productOriginalPrice = selectRole("PRODUCT_ORIGINAL_PRICE", candidates, context);
    const priceStructureType = determinePriceStructureType(productPrice, productOriginalPrice);
    let paramsItems = context.paramsRoot.status === "SUPPORTED"
      ? selectRole("PARAM_ITEM", candidates, context)
      : cloneRoleResultWithStatus(selectRole("PARAM_ITEM", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_PARAMS_ROOT_NOT_SUPPORTED");
    context.paramItems = paramsItems;
    let paramNames = paramsItems.status === "SUPPORTED"
      ? selectRole("PARAM_NAME", candidates, context)
      : cloneRoleResultWithStatus(selectRole("PARAM_NAME", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_PARAM_ITEM_NOT_SUPPORTED");
    let paramValues = paramsItems.status === "SUPPORTED"
      ? selectRole("PARAM_VALUE", candidates, context)
      : cloneRoleResultWithStatus(selectRole("PARAM_VALUE", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_PARAM_ITEM_NOT_SUPPORTED");
    const reviewsSummary = selectRole("REVIEWS_SUMMARY", candidates, context);
    let reviewItems = context.reviewsRoot.status === "SUPPORTED"
      ? selectRole("REVIEW_ITEM", candidates, context)
      : cloneRoleResultWithStatus(selectRole("REVIEW_ITEM", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_REVIEWS_ROOT_NOT_SUPPORTED");
    context.reviewItems = reviewItems;
    let reviewContent = reviewItems.status === "SUPPORTED"
      ? selectRole("REVIEW_CONTENT", candidates, context)
      : cloneRoleResultWithStatus(selectRole("REVIEW_CONTENT", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_REVIEW_ITEM_NOT_SUPPORTED");
    let reviewsEmptyState = context.reviewsRoot.status === "SUPPORTED"
      ? selectRole("REVIEWS_EMPTY_STATE", candidates, context)
      : cloneRoleResultWithStatus(selectRole("REVIEWS_EMPTY_STATE", candidates, context), "INSUFFICIENT_EVIDENCE", "PARENT_REVIEWS_ROOT_NOT_SUPPORTED");
    if (reviewItems.selectedCount > 0) {
      reviewsEmptyState = cloneRoleResultWithStatus(reviewsEmptyState, "REJECTED", "REVIEW_ITEMS_PRESENT");
    } else if (reviewsEmptyState.selectedCount > 0) {
      reviewItems = cloneRoleResultWithStatus(reviewItems, "INSUFFICIENT_EVIDENCE", "REVIEWS_EMPTY_STATE_SUPPORTED");
      reviewContent = cloneRoleResultWithStatus(reviewContent, "INSUFFICIENT_EVIDENCE", "REVIEWS_EMPTY_STATE_SUPPORTED");
    }
    let reviewsState = REVIEWS_STATE.NOT_FOUND;
    if (context.reviewsRoot.status === "AMBIGUOUS") {
      reviewsState = REVIEWS_STATE.AMBIGUOUS;
    } else if (context.reviewsRoot.status === "SUPPORTED" && reviewItems.selectedCount > 0) {
      reviewsState = REVIEWS_STATE.PRESENT_WITH_ITEMS;
    } else if (context.reviewsRoot.status === "SUPPORTED" && reviewsEmptyState.selectedCount > 0) {
      reviewsState = REVIEWS_STATE.PRESENT_EMPTY;
    } else if (context.reviewsRoot.status === "SUPPORTED") {
      reviewsState = REVIEWS_STATE.AMBIGUOUS;
    }
    const paramPairAmbiguous = paramsItems.status === "SUPPORTED" && (
      paramNames.selectedCount === 0 || paramValues.selectedCount === 0 ||
      (paramNames.matchedClassPrefixFamilies.join("|") === paramValues.matchedClassPrefixFamilies.join("|") && paramNames.matchedClassPrefixFamilies.length > 0)
    );
    const normalizedParamNames = paramPairAmbiguous
      ? { ...publicRoleResult(paramNames), status: "AMBIGUOUS", ambiguityReason: "PARAM_NAME_VALUE_NOT_DISTINGUISHABLE" }
      : publicRoleResult(paramNames);
    const normalizedParamValues = paramPairAmbiguous
      ? { ...publicRoleResult(paramValues), status: "AMBIGUOUS", ambiguityReason: "PARAM_NAME_VALUE_NOT_DISTINGUISHABLE" }
      : publicRoleResult(paramValues);
    const productSales = selectRole("PRODUCT_SALES", candidates, context);
    const productStock = selectRole("PRODUCT_STOCK", candidates, context);
    const storeField = selectRole("STORE_FIELD", candidates, context);
    const resolution = {
      status: "READY_FOR_REAL_VALIDATION",
      candidate_plan_ready: true,
      candidate_plan_real_validation: realValidation,
      frozen_contract_real_retest: isKnownFrozenSelectorContract(options.selectorContract) ? FROZEN_CONTRACT_REAL_RETEST : "NOT_APPLICABLE",
      selectorContractVersion: isKnownFrozenSelectorContract(options.selectorContract) ? TAOBAO_SELECTOR_CONTRACT_VERSION : "",
      productRoot: publicRoleResult(context.productRoot),
      productTitle: publicRoleResult(productTitle),
      productPrice: publicRoleResult(productPrice),
      productOriginalPrice: publicRoleResult(productOriginalPrice),
      priceStructureType,
      productSales: publicRoleResult(productSales),
      productStock: publicRoleResult(productStock),
      storeField: publicRoleResult(storeField),
      paramsRoot: publicRoleResult(context.paramsRoot),
      paramItems: publicRoleResult(paramsItems),
      paramName: normalizedParamNames,
      paramValue: normalizedParamValues,
      reviewsRoot: publicRoleResult(context.reviewsRoot),
      reviewsSummary: publicRoleResult(reviewsSummary),
      reviewItems: publicRoleResult(reviewItems),
      reviewContent: publicRoleResult(reviewContent),
      reviewsEmptyState: publicRoleResult(reviewsEmptyState),
      reviewsState
    };
    return {
      resolution,
      roles: {
        productRoot: context.productRoot,
        productTitle,
        productPrice,
        productOriginalPrice,
        productSales,
        productStock,
        storeField,
        paramsRoot: context.paramsRoot,
        paramItems: paramsItems,
        paramName: paramNames,
        paramValue: paramValues,
        reviewsRoot: context.reviewsRoot,
        reviewsSummary,
        reviewItems,
        reviewContent,
        reviewsEmptyState
      }
    };
  }

  function buildCandidateResolution(inspected, platformId, options = {}) {
    return resolveCandidateRoles(inspected, platformId, options).resolution;
  }

  function evidenceStablePrefixes(evidence) {
    return uniqueSorted((evidence?.classTokens || []).map((entry) => entry?.stablePrefix || entry?.token).filter(Boolean));
  }

  function evidenceMatchesAnyPrefix(evidence, prefixes) {
    const values = evidenceStablePrefixes(evidence);
    return (prefixes || []).some((prefix) => values.some((value) => String(value || "").startsWith(prefix)));
  }

  function consolidatedCandidateTypeForEvidence(evidence, section) {
    if (section === "productInfo") {
      if (evidenceMatchesAnyPrefix(evidence, [...CLASS_PREFIX_FAMILIES.PARAMS_ROOT, ...CLASS_PREFIX_FAMILIES.PARAM_ITEM, ...CLASS_PREFIX_FAMILIES.PARAM_NAME, ...CLASS_PREFIX_FAMILIES.PARAM_VALUE])) return "PARAMS_CONTEXT_EXCLUDED";
      if (evidenceMatchesAnyPrefix(evidence, [...CLASS_PREFIX_FAMILIES.REVIEWS_ROOT, ...CLASS_PREFIX_FAMILIES.REVIEWS_SUMMARY, ...CLASS_PREFIX_FAMILIES.REVIEW_ITEM, ...CLASS_PREFIX_FAMILIES.REVIEW_CONTENT, ...CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE])) return "REVIEWS_CONTEXT_EXCLUDED";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.STORE)) return "STORE_FIELD";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PRODUCT_TITLE)) return "PRODUCT_TITLE";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE)) return "PRODUCT_ORIGINAL_PRICE";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PRODUCT_PRICE)) return "PRODUCT_PRICE";
    }
    if (section === "params") {
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PARAMS_ROOT)) return "PARAMS_ROOT";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PARAM_ITEM)) return "PARAM_ITEM";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PARAM_NAME)) return "PARAM_NAME";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.PARAM_VALUE)) return "PARAM_VALUE";
    }
    if (section === "reviews") {
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.REVIEWS_EMPTY_STATE)) return "REVIEWS_EMPTY_STATE";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.REVIEW_CONTENT)) return "REVIEW_CONTENT";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.REVIEW_ITEM)) return "REVIEW_ITEM";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.REVIEWS_ROOT)) return "REVIEWS_ROOT";
      if (evidenceMatchesAnyPrefix(evidence, CLASS_PREFIX_FAMILIES.REVIEWS_SUMMARY)) return "REVIEWS_SUMMARY";
    }
    return contract.clampText(evidence?.candidateType || "STRUCTURAL_CANDIDATE", 64);
  }

  function structuralSignatureForEvidence(evidence) {
    const prefixes = evidenceStablePrefixes(evidence).join("|") || "NO_CLASS_PREFIX";
    const hints = uniqueSorted(evidence?.semanticHints || []).join("|") || "NO_HINT";
    const ancestors = uniqueSorted((evidence?.ancestors || []).flatMap((ancestor) => ancestor.tokens || []).flatMap(tokenEvidenceValuesFromString)).join("|") || "NO_ANCESTOR";
    return [evidence?.section || "unknown", evidence?.candidateType || "STRUCTURAL_CANDIDATE", prefixes, hints, ancestors].join("::");
  }

  function normalizeConsolidationSampleId(report, fallbackIndex) {
    return contract.clampText(
      report?.page?.product_id ||
      report?.productId ||
      report?.sampleId ||
      report?.sample_id ||
      ("sample-" + String(fallbackIndex + 1)),
      80
    );
  }

  function consolidateCandidateEvidence(reports = []) {
    const bySignature = new Map();
    (Array.isArray(reports) ? reports : []).forEach((report, reportIndex) => {
      const sampleId = normalizeConsolidationSampleId(report, reportIndex);
      const platform = contract.clampText(report?.platform || report?.page?.platform || "UNKNOWN", 32);
      Object.entries(report?.sections || {}).forEach(([section, sectionValue]) => {
        (sectionValue?.evidence || []).forEach((evidence) => {
          const signature = structuralSignatureForEvidence({ ...evidence, section: evidence.section || section });
          const key = platform + "::" + signature;
          if (!bySignature.has(key)) {
            bySignature.set(key, {
              platform,
              section,
              candidateType: consolidatedCandidateTypeForEvidence(evidence, section),
              structuralSignature: contract.hashString(signature),
              stableClassPrefixes: new Set(),
              suspectedDynamicTokens: new Set(),
              semanticHints: new Set(),
              ancestorRelations: new Set(),
              siblingRelations: new Set(),
              repeatPattern: "OBSERVED_STRUCTURE",
              supportingSampleIds: new Set(),
              negativeEvidence: new Set(),
              occurrenceCount: 0
            });
          }
          const entry = bySignature.get(key);
          evidenceStablePrefixes(evidence).forEach((prefix) => entry.stableClassPrefixes.add(prefix));
          (evidence.classTokens || [])
            .filter((token) => token?.suspectedDynamic)
            .forEach((token) => entry.suspectedDynamicTokens.add(token.stablePrefix || "DYNAMIC_CLASS_TOKEN"));
          (evidence.semanticHints || []).forEach((hint) => entry.semanticHints.add(hint));
          (evidence.ancestors || []).forEach((ancestor) => {
            const tokens = uniqueSorted((ancestor.tokens || []).flatMap(tokenEvidenceValuesFromString)).slice(0, 4);
            if (tokens.length > 0) entry.ancestorRelations.add("ancestor:" + tokens.join("+"));
          });
          if (String(evidence.contextType || "") !== "PAGE_CONTENT") {
            entry.negativeEvidence.add("NON_PAGE_CONTENT_CONTEXT");
          }
          if (/CONTEXT_EXCLUDED$/.test(entry.candidateType)) {
            entry.negativeEvidence.add(entry.candidateType.replace("_CONTEXT_EXCLUDED", "_CONTEXT"));
          }
          entry.supportingSampleIds.add(sampleId);
          entry.occurrenceCount += 1;
        });
      });
    });
    return Array.from(bySignature.values())
      .map((entry) => {
        const sampleSupportCount = entry.supportingSampleIds.size;
        let status = "INSUFFICIENT_EVIDENCE";
        if (entry.negativeEvidence.size > 0) {
          status = "REJECTED";
        } else if (sampleSupportCount >= 2) {
          status = "SUPPORTED";
        } else if (sampleSupportCount === 1) {
          status = "PARTIALLY_SUPPORTED";
        }
        return {
          platform: entry.platform,
          section: entry.section,
          candidateType: entry.candidateType,
          structuralSignature: entry.structuralSignature,
          stableClassPrefixes: uniqueSorted(Array.from(entry.stableClassPrefixes)),
          suspectedDynamicTokens: uniqueSorted(Array.from(entry.suspectedDynamicTokens)),
          semanticHints: uniqueSorted(Array.from(entry.semanticHints)),
          ancestorRelations: uniqueSorted(Array.from(entry.ancestorRelations)).slice(0, 8),
          siblingRelations: uniqueSorted(Array.from(entry.siblingRelations)),
          repeatPattern: entry.repeatPattern,
          sampleSupportCount,
          supportingSampleIds: uniqueSorted(Array.from(entry.supportingSampleIds)),
          negativeEvidence: uniqueSorted(Array.from(entry.negativeEvidence)),
          confidence: sampleSupportCount >= 2 && entry.negativeEvidence.size === 0 ? "MEDIUM_CANDIDATE" : "LOW_OR_NEEDS_REVIEW",
          status
        };
      })
      .sort((left, right) => {
        if (right.sampleSupportCount !== left.sampleSupportCount) return right.sampleSupportCount - left.sampleSupportCount;
        if (left.platform !== right.platform) return left.platform.localeCompare(right.platform);
        if (left.section !== right.section) return left.section.localeCompare(right.section);
        if (left.candidateType !== right.candidateType) return left.candidateType.localeCompare(right.candidateType);
        return left.structuralSignature.localeCompare(right.structuralSignature);
      });
  }

  function getPathnamePattern(locationRef) {
    const href = getLocationHref(locationRef);
    try {
      const url = new URL(href);
      return url.pathname.replace(/\d{4,}/g, ":number");
    } catch (_error) {
      return "";
    }
  }

  function readVisibleExportTextFromItem(item, limit = 240) {
    return contract.clampText(readElementText(item?.elementRef), limit);
  }

  function readSelectedVisibleText(result, limit = 240) {
    return readVisibleExportTextFromItem(selectedItemFromResult(result), limit);
  }

  function readOriginalPriceDisplay(result) {
    if (result?.status !== "SUPPORTED" || result?.selectedCount !== 1) {
      return null;
    }
    const text = readSelectedVisibleText(result, 120);
    if (!text) {
      return null;
    }
    return text;
  }

  function sortedSelectedItems(result) {
    return selectedItemsFromResult(result).slice().sort((left, right) =>
      (Number(left?.originalIndex) || 0) - (Number(right?.originalIndex) || 0)
    );
  }

  function findChildSelection(parentItem, childItems) {
    const parentElement = parentItem?.elementRef;
    return childItems.find((child) => parentElement && child?.elementRef && isDescendantOrSame(parentElement, child.elementRef)) || null;
  }

  function inspectExportDescendant(element) {
    if (!element) return null;
    return {
      ...inspectElement(element, -1, { documentRef: getElementDocument(element, root.document) }),
      elementRef: element
    };
  }

  function descendantExportItems(parentItem) {
    const parentElement = parentItem?.elementRef;
    if (!parentElement) return [];
    const items = [];
    const stack = Array.from(parentElement.children || []);
    while (stack.length > 0) {
      const node = stack.shift();
      const inspected = inspectExportDescendant(node);
      if (inspected) {
        items.push(inspected);
      }
      stack.push(...Array.from(node.children || []));
    }
    return items;
  }

  function firstDescendantItemByPrefix(parentItem, prefixes) {
    return descendantExportItems(parentItem).find((item) =>
      item.visibility?.cssRendered === true &&
      hasAnyPrefixFamily(item, prefixes, { ownOnly: true })
    ) || null;
  }

  function stableUniqueExportTexts(texts, limit = 240, maximum = Infinity) {
    const seen = new Set();
    const result = [];
    for (const value of texts || []) {
      const text = contract.clampText(value, limit);
      if (!text || seen.has(text)) {
        continue;
      }
      seen.add(text);
      result.push(text);
      if (result.length >= maximum) {
        break;
      }
    }
    return result;
  }

  function descendantDepthWithin(ancestorElement, node) {
    let depth = 0;
    let current = node;
    while (current && current !== ancestorElement) {
      depth += 1;
      current = current.parentElement || current.parentNode || null;
    }
    return current === ancestorElement ? depth : 0;
  }

  function selectReviewContentText(reviewItem, contentItems) {
    const reviewElement = reviewItem?.elementRef;
    const scoped = contentItems
      .filter((item) =>
        reviewElement &&
        item?.elementRef &&
        isDescendantOrSame(reviewElement, item.elementRef) &&
        !hasReviewIdentityContext(item)
      )
      .map((item) => ({
        item,
        text: readVisibleExportTextFromItem(item, 240),
        depth: descendantDepthWithin(reviewElement, item.elementRef)
      }))
      .filter((entry) => Boolean(entry.text));
    if (scoped.length === 0) {
      return "";
    }
    scoped.sort((left, right) => {
      if (right.depth !== left.depth) return right.depth - left.depth;
      return (Number(left.item?.originalIndex) || 0) - (Number(right.item?.originalIndex) || 0);
    });
    return scoped[0].text;
  }

  function productRootSelectedItem(roles) {
    return selectedItemFromResult(roles?.productRoot) || null;
  }

  function isCurrentProductExportItem(productRoot, item) {
    return Boolean(
      productRoot &&
      item &&
      item.visibility?.cssRendered === true &&
      item.contextType === "PAGE_CONTENT" &&
      isWithinSelected(productRoot, item) &&
      !hasParamsContext(item) &&
      !hasReviewsContext(item) &&
      !hasReviewIdentityContext(item)
    );
  }

  function hasOwnPromotionClassSignal(item) {
    const context = ownTokenValues(item).join(" ");
    return /shopPromotion|couponTag|storePromotion|promotionText|promotionItem|promotionDesc|promoText|discountText/i.test(context);
  }

  function hasOwnPromotionExportSignal(item) {
    const text = normalizeTextForEvidence(readElementText(item?.elementRef));
    return Boolean(
      hasOwnPromotionClassSignal(item) ||
      /\u4f18\u60e0|\u4fc3\u9500|\u6ee1\u51cf|\u8de8\u5e97|\u5238|\u6d25\u8d34|\u6298\u6263|\u7acb\u51cf|\u7ea2\u5305/.test(text)
    );
  }

  function isPriceRoleOnlyPromotionText(text) {
    return /^(?:\u5e97\u94fa\u4f18\u60e0\u540e|\u4f18\u60e0\u524d)\s*[:：]?$/.test(normalizeTextForEvidence(text || ""));
  }

  function hasOwnSalesExportSignal(item) {
    const text = normalizeTextForEvidence(readElementText(item?.elementRef));
    const context = ownTokenValues(item).join(" ");
    return Boolean(
      /sold|sales?|soldCount|saleCount|volume/i.test(context) ||
      /\u5df2\u552e|\u9500\u91cf|\u6708\u9500|\u4ef6\u5df2\u552e/.test(text)
    );
  }

  function hasPurchaseOrShippingText(item) {
    const text = normalizeTextForEvidence(readElementText(item?.elementRef));
    const context = ownTokenValues(item).join(" ");
    return /add\s*to\s*cart|buy\s*now|purchase|favorite|collect|cart|shipping|freight|delivery|coupon\s*buy|\u52a0\u5165\u8d2d\u7269\u8f66|\u7acb\u5373\u8d2d\u4e70|\u9886\u5238\u8d2d\u4e70|\u6536\u85cf|\u53d1\u8d27|\u8fd0\u8d39|\u914d\u9001/i.test(text + " " + context);
  }

  function hasExportFieldConflict(item, options = {}) {
    if (!item || item.contextType === "RECOMMENDATION") return true;
    if (hasParamsContext(item) || hasReviewsContext(item) || hasReviewIdentityContext(item)) return true;
    if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_TITLE, { ownOnly: true })) return true;
    if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_PRICE, { ownOnly: true })) return true;
    if (hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE, { ownOnly: true })) return true;
    if (item.semanticHints?.includes("PRODUCT_TITLE_CANDIDATE")) return true;
    if (options.rejectPriceSemantic && item.semanticHints?.includes("PRICE_MARKER")) return true;
    if (!options.allowSales && hasOwnSalesExportSignal(item)) return true;
    if (!options.allowPromotion && hasOwnPromotionExportSignal(item)) return true;
    if (hasPurchaseOrShippingText(item)) return true;
    return false;
  }

  function hasDescendantExportSignal(item, predicate) {
    return descendantExportItems(item).some((descendant) =>
      descendant.visibility?.cssRendered === true &&
      descendant.contextType === "PAGE_CONTENT" &&
      predicate(descendant)
    );
  }

  function hasMoreSpecificSalesDescendant(item) {
    const text = readVisibleExportTextFromItem(item, 120);
    return hasDescendantExportSignal(item, (descendant) => {
      const descendantText = readVisibleExportTextFromItem(descendant, 120);
      return hasOwnSalesExportSignal(descendant) &&
        Boolean(descendantText) &&
        (!text || descendantText.length < text.length);
    });
  }

  function extractSalesDisplayPhrase(text) {
    const normalized = normalizeTextForEvidence(text || "");
    const patterns = [
      /(?:\u5df2\u552e|\u6708\u9500|\u9500\u91cf)\s*[:：]?\s*\d+(?:[.,]\d+)?\s*(?:[万萬千百十])?\+?\s*(?:件|人|笔|筆|单|單|套|个|個)?/,
      /\d+(?:[.,]\d+)?\s*(?:[万萬千百十])?\+?\s*(?:件|人|笔|筆|单|單|套|个|個)?\s*\u5df2\u552e/,
      /\bSold\s+\d+(?:[.,]\d+)?\+?\b/i
    ];
    for (const pattern of patterns) {
      const match = normalized.match(pattern);
      if (match?.[0]) {
        return contract.clampText(match[0], 120);
      }
    }
    return null;
  }

  function salesPhraseFromItem(productRoot, item) {
    if (
      !productRoot ||
      !item ||
      item.visibility?.cssRendered !== true ||
      item.contextType !== "PAGE_CONTENT" ||
      !isWithinSelected(productRoot, item) ||
      hasParamsContext(item) ||
      hasReviewsContext(item) ||
      hasReviewIdentityContext(item)
    ) {
      return null;
    }
    return extractSalesDisplayPhrase(readElementText(item.elementRef));
  }

  function isMinimalSalesExportCandidate(productRoot, item) {
    const text = readVisibleExportTextFromItem(item, 120);
    return Boolean(
      text &&
      isCurrentProductExportItem(productRoot, item) &&
      hasOwnSalesExportSignal(item) &&
      !hasExportFieldConflict(item, { allowSales: true, rejectPriceSemantic: true }) &&
      !hasDescendantExportSignal(item, (descendant) => hasExportFieldConflict(descendant, { allowSales: true, rejectPriceSemantic: true })) &&
      !hasMoreSpecificSalesDescendant(item)
    );
  }

  function hasMoreSpecificPromotionDescendant(item) {
    const text = readVisibleExportTextFromItem(item, 120);
    return hasDescendantExportSignal(item, (descendant) => {
      const descendantText = readVisibleExportTextFromItem(descendant, 120);
      return hasOwnPromotionClassSignal(descendant) &&
        Boolean(descendantText) &&
        (!text || descendantText.length < text.length);
    });
  }

  function isPromotionExportCandidate(productRoot, item) {
    const text = readVisibleExportTextFromItem(item, 120);
    return Boolean(
      text &&
      isCurrentProductExportItem(productRoot, item) &&
      hasOwnPromotionExportSignal(item) &&
      !isPriceRoleOnlyPromotionText(text) &&
      !hasExportFieldConflict(item, { allowPromotion: true }) &&
      !hasDescendantExportSignal(item, (descendant) => hasExportFieldConflict(descendant, { allowPromotion: true })) &&
      !hasMoreSpecificPromotionDescendant(item)
    );
  }

  function collapseContainedExportTexts(texts, limit = 120, maximum = Infinity) {
    const unique = stableUniqueExportTexts(texts, limit, Infinity);
    const filtered = unique.filter((text, index) =>
      !unique.some((other, otherIndex) =>
        otherIndex !== index &&
        other.length > text.length &&
        other.includes(text)
      )
    );
    return filtered.slice(0, maximum);
  }

  function buildVisiblePromotionTexts(roles) {
    const productRoot = productRootSelectedItem(roles);
    if (!productRoot) {
      return [];
    }
    const texts = descendantExportItems(productRoot)
      .filter((item) => isPromotionExportCandidate(productRoot, item))
      .map((item) => readVisibleExportTextFromItem(item, 120));
    return collapseContainedExportTexts(texts, 120, contract.MAX_PROMOTION_TEXTS || 12);
  }

  function readVisibleSalesDisplay(roles) {
    const productRoot = productRootSelectedItem(roles);
    if (!productRoot) {
      return null;
    }
    const selectedSalesPhrase = sortedSelectedItems(roles.productSales)
      .map((item) => salesPhraseFromItem(productRoot, item))
      .find(Boolean);
    if (selectedSalesPhrase) {
      return selectedSalesPhrase;
    }
    const descendantSalesPhrase = descendantExportItems(productRoot)
      .map((item) => salesPhraseFromItem(productRoot, item))
      .find(Boolean);
    if (descendantSalesPhrase) {
      return descendantSalesPhrase;
    }
    const item = descendantExportItems(productRoot).find((candidate) =>
      isMinimalSalesExportCandidate(productRoot, candidate)
    );
    return extractSalesDisplayPhrase(readElementText(item?.elementRef)) || null;
  }

  function readVisibleOriginalPriceDisplay(roles) {
    const selected = readOriginalPriceDisplay(roles.productOriginalPrice);
    if (selected) {
      return selected;
    }
    const productRoot = productRootSelectedItem(roles);
    if (!productRoot) {
      return null;
    }
    const texts = descendantExportItems(productRoot)
      .filter((item) =>
        isCurrentProductExportItem(productRoot, item) &&
        hasAnyPrefixFamily(item, CLASS_PREFIX_FAMILIES.PRODUCT_ORIGINAL_PRICE, { ownOnly: true })
      )
      .map((item) => readVisibleExportTextFromItem(item, 120));
    const uniqueTexts = stableUniqueExportTexts(texts, 120, 2);
    return uniqueTexts.length === 1 ? uniqueTexts[0] : null;
  }

  function buildVisibleParamPairs(roles) {
    if (
      roles.paramsRoot?.status !== "SUPPORTED" ||
      roles.paramItems?.status !== "SUPPORTED" ||
      roles.paramName?.status !== "SUPPORTED" ||
      roles.paramValue?.status !== "SUPPORTED"
    ) {
      return [];
    }
    const titleItems = sortedSelectedItems(roles.paramName);
    const subtitleItems = sortedSelectedItems(roles.paramValue);
    function titleItemFor(paramItem) {
      return findChildSelection(paramItem, titleItems) ||
        firstDescendantItemByPrefix(paramItem, CLASS_PREFIX_FAMILIES.PARAM_NAME);
    }
    function subtitleItemFor(paramItem) {
      return findChildSelection(paramItem, subtitleItems) ||
        firstDescendantItemByPrefix(paramItem, CLASS_PREFIX_FAMILIES.PARAM_VALUE);
    }
    function isEmphasisParamItem(paramItem) {
      return hasAnyPrefixFamily(paramItem, ["emphasisParamsInfoItem--"], { ownOnly: true }) ||
        Boolean(firstDescendantItemByPrefix(paramItem, ["emphasisParamsInfoItemTitle--"]));
    }
    return sortedSelectedItems(roles.paramItems)
      .map((item) => {
        const titleItem = titleItemFor(item);
        const subtitleItem = subtitleItemFor(item);
        const emphasis = isEmphasisParamItem(item);
        const nameItem = emphasis ? subtitleItem : titleItem;
        const valueItem = emphasis ? titleItem : subtitleItem;
        const name = readVisibleExportTextFromItem(nameItem, 120);
        const value = readVisibleExportTextFromItem(valueItem, 240);
        return name && value ? { name, value } : null;
      })
      .filter(Boolean);
  }

  function buildVisibleReviews(roles, reviewsState) {
    if (reviewsState === REVIEWS_STATE.PRESENT_EMPTY) {
      return { state: REVIEWS_STATE.PRESENT_EMPTY, summary_display: null, visible_contents: [] };
    }
    if (reviewsState === REVIEWS_STATE.PRESENT_WITH_ITEMS && roles.reviewContent?.status === "SUPPORTED") {
      const contentItems = sortedSelectedItems(roles.reviewContent);
      const reviewItems = roles.reviewItems?.status === "SUPPORTED"
        ? sortedSelectedItems(roles.reviewItems)
        : [];
      const visibleContents = stableUniqueExportTexts(
        reviewItems.length > 0
          ? reviewItems.map((item) => selectReviewContentText(item, contentItems))
          : contentItems.map((item) => readVisibleExportTextFromItem(item, 240)),
        240,
        contract.MAX_VISIBLE_REVIEWS || 5
      );
      return {
        state: REVIEWS_STATE.PRESENT_WITH_ITEMS,
        summary_display: readSelectedVisibleText(roles.reviewsSummary, 120) || null,
        visible_contents: visibleContents
      };
    }
    return { state: reviewsState || REVIEWS_STATE.NOT_FOUND, summary_display: null, visible_contents: [] };
  }

  function assertVisibleProductRoleSupported(roleResult, code, message) {
    if (roleResult?.status !== "SUPPORTED" || roleResult?.selectedCount !== 1) {
      throw createProductDataCalibrationError(code, message, roleResult?.ambiguityReason || roleResult?.status || "unsupported_role");
    }
  }

  function assertVisibleProductExportComplete(parameters, reviews) {
    const hasCompleteParameters = Array.isArray(parameters) && parameters.length > 0;
    const hasCompleteReviews = reviews && (
      reviews.state === REVIEWS_STATE.PRESENT_EMPTY ||
      (reviews.state === REVIEWS_STATE.PRESENT_WITH_ITEMS &&
        Array.isArray(reviews.visible_contents) &&
        reviews.visible_contents.length > 0)
    );
    if (!hasCompleteParameters || !hasCompleteReviews) {
      throw createProductDataCalibrationError(
        "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE",
        "当前淘宝页面信息不完整，请从系统打开上次成功采集链接",
        !hasCompleteParameters ? "parameters_incomplete" : "reviews_incomplete"
      );
    }
  }

  function buildVisibleProductExportReport(documentRef = root.document, locationRef = root.location, options = {}) {
    const href = getLocationHref(locationRef) || documentRef?.baseURI || "";
    const platform = getPlatform(href);
    if (platform.platform !== "TAOBAO" || !isTaobaoSelectorContractApplicable(platform.platform, href)) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE", "当前页面暂不支持商品数据导出。", platform.platform || "UNKNOWN");
    }
    const selectorContract = getSelectorContractForPage(platform.platform, href);
    if (!isKnownFrozenSelectorContract(selectorContract)) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_CONTRACT_UNKNOWN", "当前页面商品数据合同未冻结，不能导出商品数据。");
    }
    const collection = collectElements(documentRef);
    if (collection.traversalTruncated) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_TRAVERSAL_TRUNCATED", "当前页面还没有读取完成，请稍后重新扫描。");
    }
    const sectionEvidence = buildSectionEvidence(collection, documentRef);
    const { resolution, roles } = resolveCandidateRoles(sectionEvidence.inspected, platform.platform, { selectorContract });
    assertVisibleProductRoleSupported(roles.productTitle, "TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE", "商品标题读取失败。");
    assertVisibleProductRoleSupported(roles.productPrice, "TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE", "商品价格读取失败。");
    const title = readSelectedVisibleText(roles.productTitle, 240);
    const currentPrice = readSelectedVisibleText(roles.productPrice, 120);
    if (!title) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE", "商品标题读取失败。");
    }
    if (!currentPrice) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE", "商品价格读取失败。");
    }
    const productId = contract.extractProductId(platform.platform, href);
    const capturedAt = (options.now instanceof Date ? options.now : new Date()).toISOString();
    const report = {
      reportType: contract.PRODUCT_DATA_REPORT_TYPE,
      schema_version: contract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION || "taobao-visible-product.v1",
      captured_at: capturedAt,
      platform: "TAOBAO",
      product_id: productId,
      product_url: href,
      selector_contract_version: TAOBAO_SELECTOR_CONTRACT_VERSION,
      source: contract.TAOBAO_VISIBLE_PRODUCT_SOURCE || "VISIBLE_PAGE",
      capture_context: {
        schema_version: contract.TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION || "taobao-snapshot-context.v1",
        status: "UNKNOWN",
        selected_options: []
      },
      product: {
        title,
        current_price_display: currentPrice,
        original_price_display: readVisibleOriginalPriceDisplay(roles),
        promotion_texts: buildVisiblePromotionTexts(roles),
        sales_display: readVisibleSalesDisplay(roles),
        stock_display: readSelectedVisibleText(roles.productStock, 120) || null,
        store_display: readSelectedVisibleText(roles.storeField, 120) || null
      },
      parameters: buildVisibleParamPairs(roles),
      reviews: buildVisibleReviews(roles, resolution.reviewsState)
    };
    assertVisibleProductExportComplete(report.parameters, report.reviews);
    const validation = contract.validateTaobaoVisibleProductExport
      ? contract.validateTaobaoVisibleProductExport(report)
      : { ok: true, violations: [] };
    if (!validation.ok) {
      throw createProductDataCalibrationError("TAOBAO_VISIBLE_EXPORT_PRIVACY_FAILED", "商品数据导出隐私校验未通过。", validation.violations.join(", "));
    }
    return report;
  }

  function buildCalibrationReport(documentRef = root.document, locationRef = root.location, options = {}) {
    const href = getLocationHref(locationRef) || documentRef?.baseURI || "";
    const platform = getPlatform(href);
    if (!isSupportedProductPage(platform, href)) {
      throw createProductDataCalibrationError("UNSUPPORTED_PRODUCT_PAGE", "当前页面不是已支持的商品页，不能生成商品数据校准证据。", platform.platform);
    }
    const collection = collectElements(documentRef);
    const sectionEvidence = buildSectionEvidence(collection, documentRef);
    const sections = sectionEvidence.sections;
    const inspected = sectionEvidence.inspected;
    const selectorContract = getSelectorContractForPage(platform.platform, href);
    const selectorContractFrozen = isKnownFrozenSelectorContract(selectorContract);
    const candidatePlan = buildCandidatePlan(platform.platform, { selectorContract });
    const candidateResolution = buildCandidateResolution(inspected, platform.platform, { selectorContract });
    const generatedAt = (options.now instanceof Date ? options.now : new Date()).toISOString();
    const report = {
      reportType: REPORT_TYPE,
      schema_version: 3,
      stage: STAGE,
      evidence_schema_version: contract.EVIDENCE_PROFILE_VERSION,
      generated_at: generatedAt,
      platform: platform.platform,
      page: {
        host: contract.clampText(platform.hostname, 120),
        canonical_url: contract.getCanonicalUrl(href),
        pathname_pattern: getPathnamePattern(href),
        product_id: contract.extractProductId(platform.platform, href),
        page_title_length: contract.clampText(documentRef?.title || "", 500).length,
        page_title_fingerprint: contract.hashString(documentRef?.title || ""),
        selector_frozen: selectorContractFrozen
      },
      calibration: {
        real_selector_frozen: selectorContractFrozen,
        product_selector_frozen: selectorContractFrozen,
        params_selector_frozen: selectorContractFrozen,
        reviews_selector_frozen: selectorContractFrozen,
        candidate_plan_real_validation: candidatePlan.candidate_plan_real_validation,
        frozen_contract_real_retest: selectorContractFrozen ? FROZEN_CONTRACT_REAL_RETEST : "NOT_APPLICABLE",
        trusted_product_data_export: selectorContractFrozen ? TRUSTED_PRODUCT_DATA_EXPORT_GATE : "NOT_CALIBRATED",
        status: selectorContractFrozen ? "LOCAL_VISIBLE_PRODUCT_EXPORT_READY" : "WAITING_FOR_MANUAL_CALIBRATION"
      },
      element_counts: {
        totalElementCount: collection.totalCount,
        examinedCount: collection.examinedCount,
        traversalBudget: collection.traversalBudget,
        traversalTruncated: collection.traversalTruncated,
        exportEvidenceBudget: MAX_EXPORT_EVIDENCE,
        renderedCount: inspected.filter((item) => item.visibility.cssRendered).length,
        inViewportCount: inspected.filter((item) => item.visibility.inViewport).length,
        hiddenCount: inspected.filter((item) => !item.visibility.cssRendered).length,
        exportedCount: Object.values(sections).reduce((sum, section) => sum + (Number(section.exportedCount) || 0), 0)
      },
      sections,
      ...(selectorContract ? { selectorContract } : {}),
      candidatePlan,
      candidateResolution,
      privacy: {
        max_traversal_elements: MAX_TRAVERSAL_ELEMENTS,
        max_export_evidence: MAX_EXPORT_EVIDENCE,
        max_section_evidence: MAX_SECTION_EVIDENCE,
        token_limit: MAX_TOKENS,
        ancestor_depth_limit: MAX_ANCESTORS,
        text_policy: "length_shape_opaque_fingerprint_and_enum_hints_no_full_text"
      }
    };
    report.privacy.validation = validateReportPrivacy(report);
    if (!report.privacy.validation.ok) {
      throw createProductDataCalibrationError("PRODUCT_DATA_PRIVACY_VALIDATION_FAILED", "商品数据校准报告隐私校验未通过。", report.privacy.validation.violations.join(", "));
    }
    return report;
  }

  function validateReportPrivacy(value) {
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
        if (node.candidateType === "PRIVACY_EXCLUDED") {
          violations.push("privacy_excluded_exported:" + path);
        }
        if (node.candidateType === "PRIVACY_EXCLUDED" && node.opaqueTextFingerprint) {
          violations.push("privacy_excluded_fingerprint:" + path);
        }
        Object.entries(node).forEach(([key, child]) => {
          const nextPath = path ? path + "." + key : key;
          if (FORBIDDEN_PRIVACY_PATTERN.test(key) && !PRIVACY_SAFE_REASON_KEYS.includes(key)) {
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
    return { ok: violations.length === 0, violations: Array.from(new Set(violations)) };
  }

  function validatePingResponse(response) {
    if (response?.ok === true && response.bridge === BRIDGE_NAME) {
      return response;
    }
    throw createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "商品数据校准桥未响应。", "PING returned no valid bridge response.");
  }

  function normalizeBridgeRetryDelays(options) {
    const source = Array.isArray(options?.bridgeRetryDelaysMs)
      ? options.bridgeRetryDelaysMs
      : Array.isArray(options?.retryDelaysMs)
        ? options.retryDelaysMs
        : DEFAULT_BRIDGE_RETRY_DELAYS_MS;
    const normalized = source
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value >= 0)
      .slice(0, 4);
    return normalized.length > 0 ? normalized : [0];
  }

  function waitForBridgeRetryDelay(delayMs, options = {}) {
    if (!delayMs) {
      return Promise.resolve();
    }
    if (typeof options.sleep === "function") {
      return options.sleep(delayMs);
    }
    const scheduler = typeof setTimeout === "function" ? setTimeout : null;
    if (!scheduler) {
      return Promise.resolve();
    }
    return new Promise((resolve) => scheduler(resolve, delayMs));
  }

  function sendTabMessage(tabId, message, chromeApi) {
    if (!chromeApi?.tabs?.sendMessage) {
      return Promise.reject(createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "当前 Chrome 不支持页面消息通信。"));
    }
    return invokeChromeMethod(chromeApi.tabs.sendMessage.bind(chromeApi.tabs), [tabId, message], chromeApi.runtime);
  }

  async function pingContentBridge(tabId, chromeApi) {
    return validatePingResponse(await sendTabMessage(tabId, { type: PING_MESSAGE_TYPE }, chromeApi));
  }

  async function injectContentBridge(tabId, chromeApi) {
    if (!chromeApi?.scripting?.executeScript) {
      throw createProductDataCalibrationError("PRODUCT_DATA_INJECTION_FAILED", "当前扩展上下文不支持商品数据只读校准。");
    }
    try {
      await invokeChromeMethod(
        chromeApi.scripting.executeScript.bind(chromeApi.scripting),
        [{ target: { tabId }, files: Array.from(CONTENT_BRIDGE_FILES) }],
        chromeApi.runtime
      );
    } catch (error) {
      if (isPermissionError(error)) {
        throw createProductDataCalibrationError("PRODUCT_DATA_PERMISSION_MISSING", "当前商品页需要先授权只读校准。", error);
      }
      throw createProductDataCalibrationError("PRODUCT_DATA_INJECTION_FAILED", "商品数据只读校准桥注入失败。", error);
    }
  }

  async function ensureContentBridge(tabId, chromeApi, options = {}) {
    try {
      return await pingContentBridge(tabId, chromeApi);
    } catch (error) {
      if (!isNoReceivingEndError(error) && error?.code !== "PRODUCT_DATA_BRIDGE_OUTDATED") {
        throw error;
      }
    }
    await injectContentBridge(tabId, chromeApi);
    const delays = normalizeBridgeRetryDelays(options);
    let lastError = null;
    for (let attempt = 0; attempt < delays.length; attempt += 1) {
      await waitForBridgeRetryDelay(delays[attempt], options);
      try {
        return await pingContentBridge(tabId, chromeApi);
      } catch (error) {
        lastError = error;
        if (!isNoReceivingEndError(error) && error?.code !== "PRODUCT_DATA_BRIDGE_OUTDATED") {
          throw error;
        }
      }
    }
    throw createProductDataCalibrationError("PRODUCT_DATA_BRIDGE_UNREACHABLE", "正在重试读取商品数据，请稍后重新扫描。", lastError || "product data bridge retry exhausted");
  }

  async function calibrateTab(chromeApi, tab, options = {}) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createProductDataCalibrationError("TAB_NOT_FOUND", "没有可校准的当前活动页面。");
    }
    await ensureContentBridge(tab.id, chromeApi, options);
    const response = await sendTabMessage(tab.id, { type: COLLECT_MESSAGE_TYPE }, chromeApi);
    if (response?.ok === true && response.report) {
      return response.report;
    }
    throw createProductDataCalibrationError(
      response?.code || "PRODUCT_DATA_CALIBRATION_FAILED",
      response?.error || "商品数据只读校准失败。",
      response?.diagnostic
    );
  }

  async function collectVisibleProductDataTab(chromeApi, tab, options = {}) {
    if (!tab || !Number.isInteger(tab.id)) {
      throw createProductDataCalibrationError("TAB_NOT_FOUND", "没有可导出的当前活动页面。");
    }
    const source = Array.isArray(options?.visibleProductReadRetryDelaysMs)
      ? options.visibleProductReadRetryDelaysMs
      : DEFAULT_VISIBLE_PRODUCT_READ_RETRY_DELAYS_MS;
    const delays = source
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value >= 0)
      .slice(0, 4);
    const retryDelays = delays.length > 0 ? delays : [0];
    let lastError = null;
    for (let attempt = 0; attempt < retryDelays.length; attempt += 1) {
      await waitForBridgeRetryDelay(retryDelays[attempt], options);
      if (attempt > 0 && typeof options.isCurrent === "function") {
        const current = await options.isCurrent();
        if (current === false) {
          throw createProductDataCalibrationError("STALE_SCAN_RESULT", "页面已切换或刷新，已忽略旧商品数据读取。", "read_identity_changed");
        }
      }
      try {
        await ensureContentBridge(tab.id, chromeApi, options);
        const response = await sendTabMessage(tab.id, { type: VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE }, chromeApi);
        if (response?.ok === true && response.report) {
          return response.report;
        }
        lastError = createProductDataCalibrationError(
          response?.code || "TAOBAO_VISIBLE_EXPORT_FAILED",
          response?.error || "商品数据导出失败。",
          response?.diagnostic
        );
      } catch (error) {
        lastError = error;
      }
      const retryable = isNoReceivingEndError(lastError) || [
        "TAOBAO_VISIBLE_EXPORT_TRAVERSAL_TRUNCATED",
        "TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE",
        "TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE",
        "PRODUCT_DATA_BRIDGE_UNREACHABLE",
        "PRODUCT_DATA_BRIDGE_OUTDATED",
        "PRODUCT_DATA_INJECTION_FAILED"
      ].includes(lastError?.code);
      if (!retryable) {
        throw lastError;
      }
    }
    throw lastError || createProductDataCalibrationError(
      "TAOBAO_VISIBLE_EXPORT_NOT_READY",
      "正在重试读取商品数据，请稍后重新扫描。",
      "visible product read retry exhausted"
    );
  }

  function registerContentBridge(chromeApi = root.chrome) {
    if (!chromeApi?.runtime?.onMessage || typeof chromeApi.runtime.onMessage.addListener !== "function") {
      return false;
    }
    if (root[BRIDGE_KEY]?.version === BRIDGE_VERSION && root[BRIDGE_KEY]?.listenerRegistered === true) {
      return true;
    }
    chromeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || (message.type !== PING_MESSAGE_TYPE && message.type !== COLLECT_MESSAGE_TYPE && message.type !== VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE)) {
        return false;
      }
      if (message.type === PING_MESSAGE_TYPE) {
        sendResponse({ ok: true, bridge: BRIDGE_NAME, version: BRIDGE_VERSION });
        return false;
      }
      try {
        const report = message.type === VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE
          ? buildVisibleProductExportReport(root.document, root.location)
          : buildCalibrationReport(root.document, root.location);
        sendResponse({ ok: true, bridge: BRIDGE_NAME, version: BRIDGE_VERSION, report });
      } catch (error) {
        sendResponse(toErrorResponse(error));
      }
      return false;
    });
    root[BRIDGE_KEY] = { version: BRIDGE_VERSION, listenerRegistered: true };
    return true;
  }

  function buildCalibrationReportFilename(now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return "competitor-images/" + year + "-" + month + "-" + day + "/product-data-calibration-" + timestamp + ".json";
  }

  return {
    BRIDGE_KEY,
    BRIDGE_NAME,
    BRIDGE_VERSION,
    COLLECT_MESSAGE_TYPE,
    CONTENT_BRIDGE_FILES,
    DEFAULT_BRIDGE_RETRY_DELAYS_MS,
    DEFAULT_VISIBLE_PRODUCT_READ_RETRY_DELAYS_MS,
    EXPORT_MESSAGE_TYPE,
    PING_MESSAGE_TYPE,
    REPORT_TYPE,
    REQUEST_MESSAGE_TYPE,
    VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE,
    VISIBLE_PRODUCT_REQUEST_MESSAGE_TYPE,
    STAGE,
    CANDIDATE_PLAN_VERSION,
    FROZEN_SELECTOR_REAL_RETEST_PENDING_REASON,
    TAOBAO_SELECTOR_CONTRACT_VERSION,
    TRUSTED_PRODUCT_DATA_EXPORT_GATE,
    buildCalibrationReport,
    buildCalibrationReportFilename,
    buildVisibleProductExportReport,
    buildCandidatePlan,
    buildCandidateResolution,
    calibrateTab,
    collectVisibleProductDataTab,
    consolidateCandidateEvidence,
    createProductDataCalibrationError,
    getSelectorContractForPage,
    getTaobaoSelectorContract,
    inspectElement,
    isFrozenTaobaoSelectorReport,
    isKnownFrozenSelectorContract,
    isTaobaoSelectorContractApplicable,
    isSupportedProductPage,
    registerContentBridge,
    toErrorResponse,
    validateReportPrivacy
  };
});
