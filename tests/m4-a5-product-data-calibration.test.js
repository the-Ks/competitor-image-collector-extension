"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const productContract = require("../extension/product-data-contract.js");
const productCalibration = require("../extension/product-data-calibration.js");
const serviceWorker = require("../extension/service-worker.js");
const sidePanel = require("../extension/side-panel.js");
const sidebar = require("../extension/sidebar.js");

class FakeElement {
  constructor(tagName, attributes = {}, options = {}) {
    this.tagName = tagName.toUpperCase();
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.parentElement = options.parentElement || null;
    this.parentNode = this.parentElement;
    this.ownerDocument = options.ownerDocument || null;
    this.isConnected = options.isConnected ?? true;
    this.children = [];
    this.style = options.style || {};
    this.textContent = options.textContent || "";
    this.innerText = options.innerText || this.textContent;
    this._rect = options.rect || {
      width: options.width ?? 120,
      height: options.height ?? 32,
      top: 0,
      left: 0
    };
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  hasAttribute(name) {
    return this._attributes.has(name);
  }

  getBoundingClientRect() {
    return {
      ...this._rect,
      right: this._rect.right ?? (this._rect.left || 0) + this._rect.width,
      bottom: this._rect.bottom ?? (this._rect.top || 0) + this._rect.height
    };
  }

  querySelectorAll(selector) {
    const result = [];
    function visit(node) {
      node.children.forEach((child) => {
        if (selector === "img, source" && ["IMG", "SOURCE"].includes(child.tagName)) {
          result.push(child);
        }
        visit(child);
      });
    }
    visit(this);
    return result;
  }
}

class FakeDocument {
  constructor(elements, baseURI = "https://item.taobao.com/item.htm?id=1000123&fixture=1#frag") {
    this._elements = elements;
    this.baseURI = baseURI;
    this.title = "匿名商品标题不应完整导出";
    this.defaultView = { innerWidth: 1024, innerHeight: 768 };
    this.documentElement = {
      contains: (element) => this._elements.includes(element)
    };
    this._elements.forEach((element) => {
      element.ownerDocument = this;
    });
  }

  querySelectorAll(selector) {
    if (selector === "*") {
      return this._elements;
    }
    if (selector === "img, source") {
      return this._elements.filter((element) => ["IMG", "SOURCE"].includes(element.tagName));
    }
    return [];
  }
}

function connect(parent, child) {
  child.parentElement = parent;
  child.parentNode = parent;
  child.ownerDocument = parent.ownerDocument || child.ownerDocument;
  parent.children.push(child);
  return child;
}

function makeProductDataFixture(url = "https://item.taobao.com/item.htm?id=1000123&fixture=1#frag") {
  const root = new FakeElement("div", { class: "itemInfo product-summary stable-shell" }, { width: 640, height: 320 });
  const title = connect(root, new FakeElement("h1", { class: "product-title sku-name" }, { textContent: "真实标题不应写入校准证据", width: 420, height: 44 }));
  const price = connect(root, new FakeElement("div", { class: "summary-price price" }, { textContent: "¥199", width: 180, height: 32 }));
  const params = connect(root, new FakeElement("ul", { class: "attributes-list product-params" }, { width: 520, height: 160 }));
  connect(params, new FakeElement("li", { class: "property-row" }, { textContent: "材质 棉", width: 220, height: 24 }));
  const reviews = connect(root, new FakeElement("section", { class: "review-list comments" }, { textContent: "很好用", width: 520, height: 180 }));
  return { documentRef: new FakeDocument([root, title, price, params, ...params.children, reviews], url), root };
}


function flattenElements(root) {
  const result = [];
  function visit(node) {
    result.push(node);
    node.children.forEach(visit);
  }
  visit(root);
  return result;
}

function makeTaobaoCandidatePlanFixture({
  titleClass = "ItemTitle--AaBbCc12",
  includeParams = true,
  includeReviews = true,
  emptyReviews = false,
  ambiguousRoot = false,
  missingProductEvidence = false,
  nestedRoot = false,
  nestedParamsRoot = false,
  inheritedStoreMarker = false,
  nestedTitleCluster = false,
  nestedPriceCluster = false,
  independentTitleCandidate = false,
  sameFingerprintSiblingTitle = false,
  originalPriceSibling = false,
  secondSkuPrice = false,
  promotionalPriceStructure = false,
  activityBannerPriceStructure = false,
  genericActivityBannerClasses = false,
  originalLabelOnly = false,
  originalAtomOnly = false,
  multipleOriginalAtomsNearLabel = false,
  crossContainerOriginalPair = false,
  compoundOriginalDirectText = false,
  compoundOriginalMixedText = false,
  compoundOriginalSplitFragments = false,
  compoundOriginalDiscountConflict = false,
  crossGroupOriginalPair = false,
  unknownPriceStructure = false,
  ambiguousCurrentPrices = false,
  priceRange = false,
  depositBalancePrice = false,
  memberCouponConflict = false,
  freightPrice = false,
  paramCount = 1,
  paramPairs = null,
  paramNameInSubtitle = false,
  salesInLargeAncestor = false,
  currentPriceDisplay = "",
  originalPriceDisplay = "",
  salesDisplay = "",
  promotionBoundaryFixture = false,
  promotionShellIncludesControlText = true,
  promotionTexts = [],
  duplicateReviewContent = false,
  multipleReviewContents = null,
  includeReviewIdentityText = false,
  recommendationProductText = ""
} = {}) {
  const page = new FakeElement("main", { class: "tb-page" }, { width: 980, height: 1800 });
  const nav = connect(page, new FakeElement("nav", { class: "site-nav title" }, { textContent: "nav label", width: 800, height: 40 }));
  const rootClass = missingProductEvidence
    ? "plain-shell"
    : nestedRoot
      ? "rightWrap--OuterRoot99" + (inheritedStoreMarker ? " storeMarker--AncestorMarker" : "")
      : "itemWrap--RootAbc12 rightWrap--RootXy99" + (inheritedStoreMarker ? " storeMarker--AncestorMarker" : "");
  const root = connect(page, new FakeElement("section", { class: rootClass }, { width: 640, height: 360 }));
  const productBody = nestedRoot
    ? connect(root, new FakeElement("div", { class: "block1--InnerRoot88" }, { width: 600, height: 320 }))
    : root;
  let title;
  if (nestedTitleCluster) {
    const titleOuter = connect(productBody, new FakeElement("section", { class: "ItemTitle--OuterAa11" }, { textContent: "ANON_TITLE_ALPHA ANON_TITLE_SUBINFO", width: 440, height: 58 }));
    const titleMiddle = connect(titleOuter, new FakeElement("div", { class: "MainTitle--MiddleBb22" }, { textContent: "ANON_TITLE_ALPHA", width: 430, height: 48 }));
    title = connect(titleMiddle, new FakeElement("h1", { class: "mainTitle--InnerCc33" }, { textContent: "ANON_TITLE_ALPHA", width: 420, height: 44 }));
  } else {
    title = connect(productBody, new FakeElement("h1", { class: titleClass }, { textContent: "ANON_TITLE_ALPHA", width: 420, height: 44 }));
  }
  if (independentTitleCandidate) {
    connect(productBody, new FakeElement("h1", { class: "MainTitle--SiblingDd44" }, { textContent: "ANON_TITLE_BETA", width: 420, height: 44 }));
  }
  if (sameFingerprintSiblingTitle) {
    connect(productBody, new FakeElement("h1", { class: "MainTitle--SiblingEe55" }, { textContent: "ANON_TITLE_ALPHA", width: 420, height: 44 }));
  }
  let price;
  if (activityBannerPriceStructure) {
    const priceOuter = connect(productBody, new FakeElement("div", {
      class: genericActivityBannerClasses
        ? "offerPriceArea--Anon11 purchaseRoleGroup--Anon22 price"
        : "beltPrice--AnonBanner11 beltStyleType2--AnonBanner22 price"
    }, { textContent: "current $101 original $202", width: 392, height: 58 }));
    const leftWrap = connect(priceOuter, new FakeElement("div", {
      class: genericActivityBannerClasses ? "primaryPricePane--Anon33 price" : "leftWrap--Anon33"
    }, { textContent: "current $101 original $202", width: 360, height: 52 }));
    const currentWrap = connect(leftWrap, new FakeElement("div", {
      class: genericActivityBannerClasses ? "currentPriceRole--Anon44 price" : "priceWrap--Anon44 price"
    }, { textContent: "current $101", width: 180, height: 36 }));
    price = connect(currentWrap, new FakeElement("strong", {
      class: genericActivityBannerClasses ? "amountNode--Anon55 currentPriceRole--Anon56 price" : "highlightPrice--Anon55 price"
    }, { textContent: "$101", width: 128, height: 30, style: { fontWeight: "700", fontSize: "28px" } }));
    const summaryWrap = connect(leftWrap, new FakeElement("div", {
      class: genericActivityBannerClasses ? "comparisonPane--Anon66 price" : "summaryWrap--Anon66"
    }, { textContent: originalLabelOnly ? "original" : originalAtomOnly ? "$202" : "original $202", width: 180, height: 30 }));
    const originalBox = connect(summaryWrap, new FakeElement("div", {
      class: genericActivityBannerClasses ? "comparisonRow--Anon77 price" : "subPrice--Anon77 price"
    }, {
      textContent: originalAtomOnly
        ? "$202"
        : compoundOriginalDirectText || compoundOriginalMixedText
          ? "original $202"
          : compoundOriginalDiscountConflict
            ? "original $202 save $20"
            : "",
      width: 180,
      height: 24
    }));
    if (!originalAtomOnly && !compoundOriginalMixedText) {
      connect(originalBox, new FakeElement("span", {
        class: genericActivityBannerClasses ? "labelNode--Anon88" : "title--Anon88"
      }, { textContent: "original", width: 64, height: 20 }));
    }
    if (compoundOriginalSplitFragments) {
      const fragment = connect(originalBox, new FakeElement("span", {
        class: genericActivityBannerClasses ? "splitAmount--Anon91" : "splitAmount--Anon91"
      }, { textContent: "$202.00", width: 96, height: 20 }));
      connect(fragment, new FakeElement("i", { class: "currencyPart--Anon92" }, { textContent: "$", width: 12, height: 18 }));
      connect(fragment, new FakeElement("b", { class: "integerPart--Anon93" }, { textContent: "202", width: 52, height: 18 }));
      connect(fragment, new FakeElement("em", { class: "decimalPart--Anon94" }, { textContent: ".00", width: 28, height: 18 }));
    } else if (!originalLabelOnly && !crossContainerOriginalPair && !compoundOriginalDirectText && !compoundOriginalMixedText && !compoundOriginalDiscountConflict && !crossGroupOriginalPair) {
      connect(originalBox, new FakeElement("span", {
        class: genericActivityBannerClasses ? "amountNode--Anon99 price" : "amountNode--Anon99 price"
      }, { textContent: "$202", width: 96, height: 20 }));
    }
    if (multipleOriginalAtomsNearLabel) {
      connect(originalBox, new FakeElement("span", { class: "amountNode--AnonMulti price" }, { textContent: "$303", width: 96, height: 20 }));
    }
    if (crossContainerOriginalPair) {
      connect(summaryWrap, new FakeElement("span", { class: "unrelatedAmount--Anon90 price" }, { textContent: "$202", width: 96, height: 20 }));
    }
    if (crossGroupOriginalPair) {
      connect(productBody, new FakeElement("span", { class: "standaloneOriginalValue--Anon90 price" }, { textContent: "$202", width: 96, height: 20 }));
    }
  } else if (unknownPriceStructure) {
    const priceOuter = connect(productBody, new FakeElement("div", {
      class: "unknownBundle--Anon11 product-offer"
    }, { textContent: "$101 $202", width: 220, height: 44 }));
    price = connect(priceOuter, new FakeElement("span", { class: "amountNode--UnknownA price" }, { textContent: "$101", width: 96, height: 26 }));
    connect(priceOuter, new FakeElement("span", { class: "amountNode--UnknownB price" }, { textContent: "$202", width: 96, height: 26 }));
  } else if (promotionalPriceStructure) {
    const currentDisplay = currentPriceDisplay || "$123";
    const originalDisplay = originalPriceDisplay || "$456";
    const promoText = promotionTexts[0] || "店铺优惠";
    const priceOuter = connect(productBody, new FakeElement("div", { class: "normalPrice--PromoGroup11 price" }, { textContent: currentDisplay + " " + originalDisplay + " " + promoText, width: 392, height: 44 }));
    const priceWrap = connect(priceOuter, new FakeElement("div", { class: "priceWrap--PromoWrap22 price" }, { textContent: currentDisplay + " " + originalDisplay + " " + promoText, width: 253, height: 38 }));
    price = connect(priceWrap, new FakeElement("strong", { class: "highlightPrice--Current33 price" }, { textContent: currentDisplay, width: 158, height: 30 }));
    promotionTexts.forEach((text, index) => {
      connect(priceWrap, new FakeElement("span", { class: "couponTag--Promo" + String(index + 1) + " shopPromotion--Promo" }, { textContent: text, width: 120, height: 18 }));
    });
    if (promotionTexts.length === 0) {
      connect(price, new FakeElement("span", { class: "title--PromoLabel44" }, { textContent: promoText, width: 80, height: 18 }));
    }
    connect(priceWrap, new FakeElement("span", { class: "originalPrice--Was55 old-price price" }, { textContent: originalDisplay, width: 120, height: 22, style: { textDecorationLine: "line-through" } }));
  } else if (ambiguousCurrentPrices) {
    const priceOuter = connect(productBody, new FakeElement("div", { class: "normalPrice--AmbiguousGroup11 price" }, { textContent: "$123 $456", width: 240, height: 44 }));
    connect(priceOuter, new FakeElement("span", { class: "highlightPrice--CurrentA22 price" }, { textContent: "$123", width: 100, height: 28 }));
    price = connect(priceOuter, new FakeElement("span", { class: "highlightPrice--CurrentB33 price" }, { textContent: "$456", width: 100, height: 28 }));
  } else if (priceRange) {
    price = connect(productBody, new FakeElement("div", { class: "normalPrice--Range11 price" }, { textContent: "$123-$456", width: 180, height: 32 }));
  } else if (depositBalancePrice) {
    price = connect(productBody, new FakeElement("div", { class: "normalPrice--Deposit11 price" }, { textContent: "定金 $12 尾款 $34", width: 220, height: 32 }));
  } else if (memberCouponConflict) {
    price = connect(productBody, new FakeElement("div", { class: "normalPrice--MemberCoupon11 price" }, { textContent: "会员价 $123 券后 $99", width: 220, height: 32 }));
  } else if (nestedPriceCluster) {
    const priceOuter = connect(productBody, new FakeElement("div", { class: "priceWrap--PriceOuter11 price" }, { textContent: "$123", width: 180, height: 38 }));
    price = connect(priceOuter, new FakeElement("span", { class: "normalPrice--PriceInner22 price" }, { textContent: "$123", width: 120, height: 28 }));
  } else {
    price = connect(productBody, new FakeElement("div", { class: "normalPrice--PriceAa12 priceWrap--PriceBb22 price" }, { textContent: "$123", width: 160, height: 32 }));
  }
  if (originalPriceSibling) {
    connect(productBody, new FakeElement("span", { class: "priceText--OriginalPrice33 old-price price" }, { textContent: "$456", width: 120, height: 24 }));
  }
  if (secondSkuPrice) {
    connect(productBody, new FakeElement("span", { class: "normalPrice--SkuPrice44 price" }, { textContent: "$789", width: 120, height: 24 }));
  }
  if (freightPrice) {
    connect(productBody, new FakeElement("span", { class: "freightPrice--Ship11 price" }, { textContent: "运费 $10", width: 120, height: 24 }));
  }
  if (salesDisplay) {
    if (salesInLargeAncestor) {
      const salesShell = connect(productBody, new FakeElement("div", { class: "soldCount--SalesShell11 productSales--SalesShell12" }, { textContent: "ANON_TITLE_ALPHA $123 ANON_PROMO_ALPHA Add to cart Freight " + salesDisplay, width: 500, height: 90 }));
      connect(salesShell, new FakeElement("span", { class: "soldCount--SalesLeaf21 productSales--SalesLeaf22" }, { textContent: salesDisplay, width: 160, height: 22 }));
    } else {
      connect(productBody, new FakeElement("span", { class: "soldCount--Sales11 productSales--Sales12" }, { textContent: salesDisplay, width: 160, height: 22 }));
    }
  }
  if (promotionBoundaryFixture) {
    const promoShellText = [
      "ANON_TITLE_ALPHA",
      "$123",
      ...(promotionShellIncludesControlText ? [salesDisplay || "Sold 321", "Add to cart", "Favorite", "Freight pending"] : []),
      ...promotionTexts
    ].join(" ");
    const promoShell = connect(productBody, new FakeElement("div", { class: "promotionPanel--PromoShell11 couponArea--PromoShell12" }, { textContent: promoShellText, width: 500, height: 120 }));
    promotionTexts.forEach((text, index) => {
      const row = connect(promoShell, new FakeElement("div", { class: "shopPromotion--PromoRow" + String(index + 1) + " couponTag--PromoRow" + String(index + 1) }, { textContent: text, width: 300, height: 24 }));
      const parts = text.split(" ");
      connect(row, new FakeElement("span", { class: "couponFragment--PromoPartA" + String(index + 1) }, { textContent: parts[0] || text, width: 90, height: 18 }));
      connect(row, new FakeElement("span", { class: "couponFragment--PromoPartB" + String(index + 1) }, { textContent: parts.slice(1).join(" ") || text, width: 150, height: 18 }));
    });
    connect(promoShell, new FakeElement("button", { class: "buyButton--PromoButton11" }, { textContent: "Add to cart", width: 120, height: 32 }));
  }
  const shop = connect(page, new FakeElement("div", { class: "shopHeader--Safe01 shopName--Safe02" }, { textContent: "ANON_STORE_NAME", width: 260, height: 52 }));
  const rec = connect(page, new FakeElement("div", { class: "recommend-card title" }, { textContent: recommendationProductText || "ANON_RECOMMENDED_ITEM", width: 220, height: 120 }));
  if (ambiguousRoot) {
    const secondRoot = connect(page, new FakeElement("section", { class: "itemWrap--RootBb22 rightWrap--RootCc33" }, { width: 640, height: 360 }));
    connect(secondRoot, new FakeElement("h1", { class: "ItemTitle--DdEeFf44" }, { textContent: "ANON_TITLE_BETA", width: 420, height: 44 }));
    connect(secondRoot, new FakeElement("div", { class: "priceText--PriceBb22 price" }, { textContent: "$456", width: 160, height: 32 }));
  }
  let paramsRoot = null;
  if (includeParams) {
    paramsRoot = connect(page, new FakeElement("section", { class: nestedParamsRoot ? "paramsWrap--OuterParams1" : "tabDetailItem--P1 paramsInfoArea paramsWrap--P2" }, { width: 535, height: 260 }));
    const paramsBody = nestedParamsRoot
      ? connect(paramsRoot, new FakeElement("div", { class: "paramsInfoArea paramsWrap--InnerParams2" }, { width: 500, height: 220 }))
      : paramsRoot;
    connect(paramsBody, new FakeElement("p", { class: "tabDetailItemTitle--ParamT" }, { textContent: "ANON_PARAMS_HEADING", width: 535, height: 28 }));
    const pairs = Array.isArray(paramPairs) && paramPairs.length > 0
      ? paramPairs.slice(0, 24)
      : Array.from({ length: Math.max(1, Math.min(24, Number(paramCount) || 1)) }, () => ({ name: "ANON_PARAM_NAME", value: "ANON_PARAM_VALUE" }));
    for (let index = 1; index <= pairs.length; index += 1) {
      const pair = pairs[index - 1];
      const layout = pair.layout || (paramNameInSubtitle ? "general-name-in-subtitle" : "general-name-in-title");
      const family = layout.startsWith("emphasis") ? "emphasis" : "general";
      const itemPrefix = family === "emphasis" ? "emphasisParamsInfoItem--Row" : "generalParamsInfoItem--Row";
      const titlePrefix = family === "emphasis" ? "emphasisParamsInfoItemTitle--Key" : "generalParamsInfoItemTitle--Key";
      const subtitlePrefix = family === "emphasis" ? "emphasisParamsInfoItemSubTitle--Value" : "generalParamsInfoItemSubTitle--Value";
      const nameInSubtitle = layout.endsWith("name-in-subtitle");
      const item = connect(paramsBody, new FakeElement("div", { class: itemPrefix + String(index) }, { width: 535, height: 28 }));
      if (!pair.omitTitle) {
        connect(item, new FakeElement("div", { class: titlePrefix + String(index) }, { textContent: nameInSubtitle ? pair.value : pair.name, width: 84, height: 22 }));
      }
      if (!pair.omitSubtitle) {
        connect(item, new FakeElement("div", { class: subtitlePrefix + String(index) }, { textContent: nameInSubtitle ? pair.name : pair.value, width: 360, height: 22 }));
      }
    }
  }
  let reviewsRoot = null;
  if (includeReviews) {
    reviewsRoot = connect(page, new FakeElement("section", { class: "Comments--R1 clearfix" }, { width: 535, height: emptyReviews ? 96 : 520 }));
    connect(reviewsRoot, new FakeElement("div", { class: "titleWrapper--R2" }, { textContent: "ANON_REVIEWS_HEADING", width: 535, height: 28 }));
    if (emptyReviews) {
      const empty = connect(reviewsRoot, new FakeElement("div", { class: "empty--R3" }, { textContent: "ANON_EMPTY_STATE", width: 535, height: 54 }));
      connect(empty, new FakeElement("span", { class: "emptyTip--R4" }, { textContent: "ANON_EMPTY_TIP", width: 160, height: 16 }));
    } else {
      const list = connect(reviewsRoot, new FakeElement("div", { class: "comments--R5" }, { width: 535, height: 420 }));
      const reviewTexts = Array.isArray(multipleReviewContents) && multipleReviewContents.length > 0 ? multipleReviewContents : ["ANON_REVIEW_BODY"];
      reviewTexts.forEach((reviewText, index) => {
        const item = connect(list, new FakeElement("article", { class: "Comment--R6 changeCommentStyle--R7" + String(index + 1) }, { width: 535, height: 180 }));
        const contentWrapper = connect(item, new FakeElement("div", { class: "contentWrapper--R8" + String(index + 1) }, { textContent: duplicateReviewContent ? reviewText : "", width: 535, height: 90 }));
        connect(contentWrapper, new FakeElement("p", { class: "content--R9" + String(index + 1) }, { textContent: reviewText, width: 500, height: 44 }));
        if (includeReviewIdentityText) {
          connect(item, new FakeElement("span", { class: "nickname user-name" }, { textContent: "ANON_REVIEW_USER", width: 120, height: 20 }));
        }
        connect(item, new FakeElement("img", { class: "comment-avatar user-profile" }, { width: 32, height: 32 }));
      });
    }
  }
  const elements = flattenElements(page);
  const documentRef = new FakeDocument(elements, "https://item.taobao.com/item.htm?id=1000123&fixture=1#frag");
  documentRef.title = "ANON_PAGE_TITLE";
  return { documentRef, page, root, title, price, shop, rec, nav, paramsRoot, reviewsRoot };
}

function createDownloadChromeForProductCalibration({ url = "https://item.taobao.com/item.htm?id=1000123", report = null, visibleReport = null, firstPingMissing = true, missingPingCount = null, permissionContains = true, permissionRequest = true } = {}) {
  const runtime = { lastError: null };
  const calls = [];
  let pingCount = 0;
  let downloadId = 0;
  let tab = { id: 15, windowId: 2, title: "匿名商品", url };
  return {
    calls,
    setTabUrl(nextUrl) {
      tab = { ...tab, url: nextUrl };
    },
    chromeApi: {
      runtime,
      permissions: {
        contains(options, callback) {
          calls.push({ contains: options });
          const origins = Array.isArray(options?.origins) ? options.origins : [];
          callback(origins.includes("https://*.alicdn.com/*") ? permissionContains : true);
        },
        request(options, callback) {
          calls.push({ requestPermission: options });
          callback(permissionRequest);
        }
      },
      tabs: {
        query(options, callback) {
          calls.push({ query: options });
          callback([tab]);
        },
        get(tabId, callback) {
          calls.push({ get: tabId });
          callback({ ...tab });
        },
        sendMessage(tabId, message, callback) {
          calls.push({ sendMessage: { tabId, type: message.type } });
          if (message.type === productCalibration.PING_MESSAGE_TYPE) {
            pingCount += 1;
            const configuredMissingPingCount = Number.isInteger(missingPingCount)
              ? missingPingCount
              : firstPingMissing ? 1 : 0;
            if (pingCount <= configuredMissingPingCount) {
              runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
              callback();
              runtime.lastError = null;
              return;
            }
            callback({ ok: true, bridge: productCalibration.BRIDGE_NAME, version: productCalibration.BRIDGE_VERSION });
            return;
          }
          if (message.type === productCalibration.COLLECT_MESSAGE_TYPE) {
            callback({ ok: true, report });
            return;
          }
          if (message.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE) {
            callback({ ok: true, report: visibleReport || report });
            return;
          }
          callback({ ok: false, code: "UNEXPECTED_MESSAGE", error: "unexpected" });
        }
      },
      scripting: {
        executeScript(options, callback) {
          calls.push({ executeScript: options });
          callback([{ result: true }]);
        }
      },
      downloads: {
        download(options, callback) {
          calls.push({ download: options });
          downloadId += 1;
          callback(downloadId);
        }
      }
    }
  };
}

test("M4-A.5 unified product data contract starts fail-closed with independent sections", () => {
  const snapshot = productContract.createEmptyProductDataSnapshot({
    platform: "TAOBAO",
    pageUrl: "https://item.taobao.com/item.htm?id=1000123&spm=private#frag"
  });
  assert.equal(snapshot.schemaVersion, productContract.PRODUCT_DATA_SCHEMA_VERSION);
  assert.equal(snapshot.productId, "1000123");
  assert.equal(snapshot.canonicalUrl, "https://item.taobao.com/item.htm");
  assert.equal(snapshot.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  assert.equal(snapshot.sections.params.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  assert.equal(snapshot.sections.reviews.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  assert.equal(productContract.isTrustedProductDataExportable(snapshot), false);
  assert.equal(productContract.buildProductDataExport(snapshot).ok, false);
});

test("M4-A.5 product data export preserves ordered params, duplicate names, visible reviews and safe URLs", () => {
  const snapshot = productContract.normalizeProductDataSnapshot({
    platform: "JD",
    pageUrl: "https://item.jd.com/123456789012.html?token=hidden#frag",
    availability: productContract.SECTION_STATUS.READY,
    sections: {
      productInfo: {
        status: productContract.SECTION_STATUS.READY,
        reasonCode: "FIXTURE_READY",
        fields: {
          title: "匿名商品",
          currentPrice: "99.00",
          originalPrice: "129.00",
          currency: "CNY",
          promotionTexts: ["券后价"],
          salesText: "已售 100+",
          stockStatus: "",
          storeName: "匿名店铺",
          storeUrl: "https://mall.jd.com/index-123.html?token=hidden#frag",
          selectedSkuText: "黑色"
        }
      },
      params: {
        status: productContract.SECTION_STATUS.PARTIAL,
        reasonCode: "FIXTURE_PARTIAL",
        params: [
          { group: "基础", name: "材质", value: "棉", rawText: "材质 棉", status: productContract.SECTION_STATUS.READY },
          { group: "扩展", name: "材质", value: "涤纶", rawText: "材质 涤纶", status: productContract.SECTION_STATUS.READY }
        ]
      },
      reviews: {
        status: productContract.SECTION_STATUS.PARTIAL,
        reasonCode: "VISIBLE_REVIEWS_ONLY",
        summary: { totalCount: "12", rating: "4.9", positiveRate: "98%", tags: ["尺码合适"] },
        visibleItems: [
          { content: "当前可见评论", dateText: "2026-08-12", skuText: "黑色", mediaCount: 2, nickname: "不应导出" }
        ]
      }
    }
  });
  const built = productContract.buildProductDataExport(snapshot, { now: new Date("2026-08-12T00:00:00Z") });
  assert.equal(built.ok, true);
  assert.equal(built.report.reportType, productContract.PRODUCT_DATA_REPORT_TYPE);
  assert.equal(built.report.pageUrl, "https://item.jd.com/123456789012.html");
  assert.equal(built.report.sections.productInfo.fields.storeUrl, "https://mall.jd.com/index-123.html");
  assert.deepEqual(built.report.sections.params.params.map((item) => item.name), ["材质", "材质"]);
  assert.equal(built.report.sections.reviews.visibleItems[0].content, "当前可见评论");
  const json = JSON.stringify(built.report);
  assert.equal(json.includes("token=hidden"), false);
  assert.equal(json.includes("nickname"), false);
  assert.equal(productContract.validateExportPrivacy(built.report).ok, true);
});

test("M4-A.5/M4-A.6 calibration reports Taobao, Tmall and JD separately with Taobao-only freeze", () => {
  const samples = [
    ["TAOBAO", "https://item.taobao.com/item.htm?id=1000123&x=redacted#frag", "1000123", true],
    ["TMALL", "https://detail.tmall.com/item.htm?id=2000456&x=redacted#frag", "2000456", false],
    ["JD", "https://item.jd.com/123456789012.html?x=redacted#frag", "123456789012", false]
  ];
  samples.forEach(([platform, url, productId, frozen]) => {
    const { documentRef } = makeProductDataFixture(url);
    const report = productCalibration.buildCalibrationReport(documentRef, { href: url }, { now: new Date("2026-08-12T00:00:00Z") });
    assert.equal(report.reportType, productCalibration.REPORT_TYPE);
    assert.equal(report.schema_version, 3);
    assert.equal(report.evidence_schema_version, productContract.EVIDENCE_PROFILE_VERSION);
    assert.equal(report.platform, platform);
    assert.equal(report.page.product_id, productId);
    assert.equal(report.page.canonical_url.includes("?"), false);
    assert.equal(report.calibration.real_selector_frozen, frozen);
    assert.equal(Boolean(report.selectorContract), frozen);
    assert.equal(report.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
    assert.equal(report.sections.params.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
    assert.equal(report.sections.reviews.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  });
});

test("M4-A.6 Taobao selector contract is versioned, immutable and scoped to item pages", () => {
  const frozenContract = productCalibration.getTaobaoSelectorContract();
  assert.equal(frozenContract.platform, "TAOBAO");
  assert.equal(frozenContract.version, productCalibration.TAOBAO_SELECTOR_CONTRACT_VERSION);
  assert.equal(frozenContract.status, "FROZEN");
  assert.equal(frozenContract.sourceAudit, "M4-A.5R5");
  assert.equal(frozenContract.postFreezeRealRetest, "PASS");
  assert.equal(Object.isFrozen(frozenContract), true);
  assert.equal(Object.isFrozen(frozenContract.domains.product.roles.PRODUCT_PRICE.classTokenPrefixAnyOf), true);
  assert.throws(() => { frozenContract.version = "taobao-selector-contract.v999"; }, TypeError);
  assert.throws(() => { frozenContract.domains.product.roles.PRODUCT_PRICE.classTokenPrefixAnyOf.push("unsafe--"); }, TypeError);

  const applicable = productCalibration.getSelectorContractForPage("TAOBAO", "https://item.taobao.com/item.htm?id=1000123&token=redacted#frag");
  assert.equal(applicable.version, productCalibration.TAOBAO_SELECTOR_CONTRACT_VERSION);
  assert.notEqual(applicable, frozenContract);
  assert.equal(productCalibration.isTaobaoSelectorContractApplicable("TAOBAO", "https://item.taobao.com/item.htm?id=1000123"), true);
  assert.equal(productCalibration.getSelectorContractForPage("TAOBAO", "https://item.taobao.com/search?q=fixture"), null);
  assert.equal(productCalibration.getSelectorContractForPage("TAOBAO", "https://item.taobao.com/item.htm?spm=fixture"), null);
  assert.equal(productCalibration.getSelectorContractForPage("TMALL", "https://detail.tmall.com/item.htm?id=1000123"), null);
  assert.equal(productCalibration.getSelectorContractForPage("JD", "https://item.jd.com/1000123.html"), null);
});

test("M4-A.6 Taobao frozen report separates candidate validation, retest and trusted export gate", () => {
  const { documentRef } = makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true });
  const report = productCalibration.buildCalibrationReport(documentRef, { href: "https://item.taobao.com/item.htm?id=1000123&token=redacted#frag" });
  assert.equal(report.selectorContract.platform, "TAOBAO");
  assert.equal(report.selectorContract.version, productCalibration.TAOBAO_SELECTOR_CONTRACT_VERSION);
  assert.equal(report.selectorContract.status, "FROZEN");
  assert.equal(report.selectorContract.trustedProductDataExport, "READY_LOCAL_VISIBLE_JSON_EXPORT");
  assert.equal(report.page.selector_frozen, true);
  assert.equal(report.calibration.product_selector_frozen, true);
  assert.equal(report.calibration.params_selector_frozen, true);
  assert.equal(report.calibration.reviews_selector_frozen, true);
  assert.equal(report.calibration.real_selector_frozen, true);
  assert.equal(report.candidatePlan.candidate_plan_real_validation, "PASS");
  assert.equal(report.candidateResolution.candidate_plan_real_validation, "PASS");
  assert.equal(report.calibration.frozen_contract_real_retest, "PASS");
  assert.equal(report.candidateResolution.frozen_contract_real_retest, "PASS");
  assert.equal(report.calibration.status, "LOCAL_VISIBLE_PRODUCT_EXPORT_READY");
  assert.equal(productCalibration.isFrozenTaobaoSelectorReport(report), true);
  assert.equal(report.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  assert.equal(productContract.buildProductDataExport({
    platform: "TAOBAO",
    pageUrl: "https://item.taobao.com/item.htm?id=1000123",
    productId: "1000123",
    availability: productContract.SECTION_STATUS.NOT_CALIBRATED,
    statusReason: productContract.PRODUCT_DATA_FROZEN_RETEST_PENDING_REASON
  }).ok, false);
});

test("M4-A.6 frozen contract does not force support or fall back to loose candidates", () => {
  const insufficient = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ missingProductEvidence: true, includeParams: false, includeReviews: false }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(insufficient.page.selector_frozen, true);
  assert.equal(insufficient.calibration.real_selector_frozen, true);
  assert.equal(insufficient.candidateResolution.productRoot.status, "INSUFFICIENT_EVIDENCE");
  assert.equal(insufficient.candidateResolution.productTitle.status, "INSUFFICIENT_EVIDENCE");

  const sku = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedPriceCluster: true, secondSkuPrice: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(sku.calibration.real_selector_frozen, true);
  assert.equal(sku.candidateResolution.productPrice.status, "AMBIGUOUS");
  assert.equal(sku.candidateResolution.priceStructureType, "MULTI_PRICE_ROLE_AMBIGUOUS");
});

test("M4-A.6 old reports and unknown selector contract versions are not trusted as frozen", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture().documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const oldReport = {
    reportType: productCalibration.REPORT_TYPE,
    page: { selector_frozen: false },
    calibration: {
      real_selector_frozen: false,
      product_selector_frozen: false,
      params_selector_frozen: false,
      reviews_selector_frozen: false
    }
  };
  const unknownVersion = JSON.parse(JSON.stringify(report));
  unknownVersion.selectorContract.version = "taobao-selector-contract.v999";
  assert.equal(productCalibration.isFrozenTaobaoSelectorReport(oldReport), false);
  assert.equal(productCalibration.isKnownFrozenSelectorContract(oldReport.selectorContract), false);
  assert.equal(productCalibration.isKnownFrozenSelectorContract(unknownVersion.selectorContract), false);
  assert.equal(productCalibration.isFrozenTaobaoSelectorReport(unknownVersion), false);
});

test("M4-A.5 calibration exporter separates cssRendered from viewport visibility", () => {
  const belowViewport = new FakeElement("h1", { class: "product-title sku-name" }, {
    textContent: "完整商品标题不应出现在报告中",
    rect: { width: 360, height: 40, top: 1200, left: 20 }
  });
  const documentRef = new FakeDocument([belowViewport]);
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  const evidence = report.sections.productInfo.evidence[0];
  assert.equal(report.element_counts.renderedCount, 1);
  assert.equal(report.element_counts.inViewportCount, 0);
  assert.equal(report.element_counts.hiddenCount, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(report.element_counts, "visible"), false);
  assert.equal(evidence.visibility.cssRendered, true);
  assert.equal(evidence.visibility.inViewport, false);
  assert.equal(evidence.visibleMeaning, "cssRendered");
  assert.equal(JSON.stringify(report).includes("完整商品标题不应出现在报告中"), false);
});

test("M4-A.5 calibration exporter records finite hidden reasons without treating all offscreen nodes as hidden", () => {
  const ariaParent = new FakeElement("div", { "aria-hidden": "true" }, { width: 300, height: 40 });
  const ariaChild = connect(ariaParent, new FakeElement("div", { class: "product-title" }, { textContent: "隐藏标题", width: 200, height: 30 }));
  const hiddenCases = [
    new FakeElement("div", { class: "product-title" }, { style: { display: "none" }, textContent: "display none", width: 200, height: 30 }),
    new FakeElement("div", { class: "product-title" }, { style: { visibility: "hidden" }, textContent: "visibility hidden", width: 200, height: 30 }),
    new FakeElement("div", { class: "product-title", hidden: "" }, { textContent: "hidden attr", width: 200, height: 30 }),
    ariaChild,
    new FakeElement("div", { class: "product-title" }, { isConnected: false, textContent: "detached", width: 200, height: 30 }),
    new FakeElement("div", { class: "product-title" }, { textContent: "no layout", width: 0, height: 0 })
  ];
  const report = productCalibration.buildCalibrationReport(new FakeDocument([ariaParent, ...hiddenCases]), { href: "https://item.taobao.com/item.htm?id=1000123" });
  const excluded = report.sections.productInfo.excludedByReason;
  assert.ok(excluded.DISPLAY_NONE >= 1);
  assert.ok(excluded.VISIBILITY_HIDDEN >= 1);
  assert.ok(excluded.HIDDEN_ATTRIBUTE >= 1);
  assert.ok(excluded.ARIA_HIDDEN_ANCESTOR >= 1);
  assert.ok(excluded.DETACHED >= 1);
  assert.ok(excluded.NO_LAYOUT_BOX >= 1);
  assert.equal(report.sections.productInfo.exportedCount, 0);
});

test("M4-A.5 calibration exporter scores after traversal so front-loaded navigation cannot exhaust evidence", () => {
  const elements = [];
  for (let index = 0; index < 620; index += 1) {
    elements.push(new FakeElement("li", { class: "site-nav price J_SiteNavOpenShop", role: index === 0 ? "navigation" : "" }, {
      textContent: "导航",
      rect: { width: 60, height: 32, top: index % 12, left: index % 30 }
    }));
  }
  elements.push(new FakeElement("h1", { class: "product-title sku-name" }, {
    textContent: "匿名商品标题用于生成指纹",
    rect: { width: 420, height: 44, top: 840, left: 16 }
  }));
  elements.push(new FakeElement("div", { class: "summary-price price" }, {
    textContent: "￥199",
    rect: { width: 160, height: 36, top: 900, left: 16 }
  }));
  elements.push(new FakeElement("section", { class: "attributes-list product-params paramsWrap--KRlYTj1h" }, {
    textContent: "材质 棉",
    rect: { width: 480, height: 120, top: 1400, left: 16 }
  }));
  elements.push(new FakeElement("section", { class: "review-list comments" }, {
    textContent: "评论区域",
    rect: { width: 480, height: 120, top: 1800, left: 16 }
  }));
  const report = productCalibration.buildCalibrationReport(new FakeDocument(elements), { href: "https://item.taobao.com/item.htm?id=939060516605" });
  assert.ok(report.element_counts.examinedCount > 500);
  assert.equal(report.element_counts.traversalBudget, 5000);
  assert.ok(report.sections.productInfo.excludedByReason.GLOBAL_NAVIGATION >= 600);
  assert.ok(report.sections.productInfo.evidence.some((item) => item.semanticHints.includes("PRODUCT_TITLE_CANDIDATE")));
  assert.equal(report.sections.productInfo.evidence.some((item) => item.contextType === "GLOBAL_NAVIGATION"), false);
  assert.ok(report.sections.params.exportedCount > 0);
  assert.ok(report.sections.reviews.exportedCount > 0);
});

test("M4-A.5 calibration exporter distinguishes traversal truncation from evidence truncation", () => {
  const elements = [];
  for (let index = 0; index < 5010; index += 1) {
    elements.push(new FakeElement("div", { class: index % 2 ? "product-title" : "product-params" }, {
      textContent: "匿名结构",
      width: 120,
      height: 24
    }));
  }
  const report = productCalibration.buildCalibrationReport(new FakeDocument(elements), { href: "https://item.taobao.com/item.htm?id=1000123" });
  assert.equal(report.element_counts.traversalBudget, 5000);
  assert.equal(report.element_counts.traversalTruncated, true);
  assert.equal(report.sections.productInfo.traversalTruncated, true);
  assert.equal(report.sections.productInfo.traversalRisk, "SECTION_MAY_BE_INCOMPLETE");
  assert.equal(report.sections.productInfo.truncated, true);
  assert.equal(report.sections.params.traversalTruncated, true);
});

test("M4-A.5 calibration exporter gives product info, params and reviews independent budgets", () => {
  const elements = [];
  for (let index = 0; index < 80; index += 1) {
    elements.push(new FakeElement("div", { class: "product-title price" }, { textContent: "商品信息", width: 220, height: 32 }));
  }
  for (let index = 0; index < 40; index += 1) {
    elements.push(new FakeElement("li", { class: "product-params property-row" }, { textContent: "参数", width: 220, height: 24 }));
  }
  for (let index = 0; index < 40; index += 1) {
    elements.push(new FakeElement("article", { class: "review-list comment-item" }, { textContent: "评论", width: 220, height: 60 }));
  }
  const report = productCalibration.buildCalibrationReport(new FakeDocument(elements), { href: "https://item.taobao.com/item.htm?id=1000123" });
  assert.equal(report.sections.productInfo.exportedCount, 24);
  assert.equal(report.sections.productInfo.truncated, true);
  assert.equal(report.sections.params.exportedCount, 24);
  assert.equal(report.sections.params.truncated, true);
  assert.equal(report.sections.reviews.exportedCount, 24);
  assert.equal(report.sections.reviews.truncated, true);
});

test("M4-A.5 calibration evidence is privacy-safe and exports no full DOM or full text", () => {
  const { documentRef } = makeProductDataFixture();
  const hidden = new FakeElement("div", { class: "review-list hidden-token" }, {
    style: { display: "none" },
    textContent: "<article>完整评论 DOM 不应导出</article>",
    width: 0,
    height: 0
  });
  documentRef._elements.push(hidden);
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  const json = JSON.stringify(report);
  assert.equal(report.privacy.validation.ok, true);
  assert.equal(json.includes("真实标题不应写入校准证据"), false);
  assert.equal(json.includes("完整评论 DOM 不应导出"), false);
  assert.equal(json.includes("<article>"), false);
  assert.equal(json.includes("token=hidden"), false);
  assert.match(json, /opaqueTextFingerprint/);
  assert.match(json, /textShape/);
  assert.match(json, /semanticHints/);
  assert.ok(report.sections.productInfo.visibleCandidateElementCount > 0);
  assert.equal(report.sections.reviews.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
});

test("M4-A.5 calibration exporter excludes review identity and marks dynamic class candidates", () => {
  const params = new FakeElement("section", { class: "product-params paramsWrap--KRlYTj1h" }, {
    textContent: "材质 棉",
    width: 360,
    height: 80
  });
  const reviewList = new FakeElement("section", { class: "review-list comments" }, {
    textContent: "评论结构",
    width: 360,
    height: 120
  });
  const avatar = connect(reviewList, new FakeElement("img", { class: "comment-avatar user-profile review" }, {
    textContent: "",
    width: 32,
    height: 32
  }));
  const report = productCalibration.buildCalibrationReport(new FakeDocument([params, reviewList, avatar]), { href: "https://item.taobao.com/item.htm?id=1000123" });
  const dynamicToken = report.sections.params.evidence
    .flatMap((item) => item.classTokens)
    .find((item) => item.token === "paramsWrap--KRlYTj1h");
  assert.equal(dynamicToken?.suspectedDynamic, true);
  assert.equal(dynamicToken?.stablePrefix, "paramsWrap--");
  assert.ok(report.sections.reviews.excludedByReason.REVIEW_IDENTITY_AVATAR >= 1);
  assert.equal(JSON.stringify(report.sections.reviews.evidence).includes("comment-avatar"), false);
  assert.equal(report.privacy.validation.ok, true);
});


test("M4-A.6 Taobao candidate plan exports v3 diagnostics with frozen selector contract", () => {
  const { documentRef } = makeTaobaoCandidatePlanFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  assert.equal(report.schema_version, 3);
  assert.equal(report.evidence_schema_version, "product-data-calibration-evidence.v3");
  assert.equal(report.candidatePlan.version, productCalibration.CANDIDATE_PLAN_VERSION);
  assert.equal(report.candidatePlan.candidate_plan_ready, true);
  assert.equal(report.candidatePlan.candidate_plan_real_validation, "PASS");
  assert.equal(report.candidateResolution.candidate_plan_ready, true);
  assert.equal(report.candidateResolution.productRoot.status, "SUPPORTED");
  assert.equal(report.candidateResolution.productTitle.status, "SUPPORTED");
  assert.equal(report.candidateResolution.productTitle.matchedClassPrefixFamilies.includes("ItemTitle--"), true);
  assert.equal(report.selectorContract.version, productCalibration.TAOBAO_SELECTOR_CONTRACT_VERSION);
  assert.equal(report.calibration.real_selector_frozen, true);
  assert.equal(report.calibration.product_selector_frozen, true);
  assert.equal(report.calibration.params_selector_frozen, true);
  assert.equal(report.calibration.reviews_selector_frozen, true);
  assert.equal(report.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  const json = JSON.stringify(report);
  assert.equal(json.includes("ANON_TITLE_ALPHA"), false);
  assert.equal(json.includes("ANON_PARAM_NAME"), false);
  assert.equal(json.includes("ANON_REVIEW_BODY"), false);
  assert.equal(report.privacy.validation.ok, true);
});

test("M4-A.5 Taobao productInfo excludes params, reviews and recommendation pollution", () => {
  const { documentRef } = makeTaobaoCandidatePlanFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
  const productTypes = report.sections.productInfo.evidence.map((item) => item.candidateType);
  assert.equal(productTypes.includes("PARAMS_ROOT"), false);
  assert.equal(productTypes.includes("PARAM_ITEM"), false);
  assert.equal(productTypes.includes("PARAM_NAME"), false);
  assert.equal(productTypes.includes("REVIEWS_ROOT"), false);
  assert.equal(productTypes.includes("REVIEW_ITEM"), false);
  assert.ok(report.sections.productInfo.excludedByReason.SECTION_CONTEXT_PARAMS >= 1);
  assert.ok(report.sections.productInfo.excludedByReason.SECTION_CONTEXT_REVIEWS >= 1);
  assert.ok(report.sections.productInfo.excludedByReason.RECOMMENDATION >= 1);
  assert.equal(report.candidateResolution.storeField.candidateType, "STORE_FIELD");
});

test("M4-A.5 Taobao title family variants are candidates and dynamic suffixes stay diagnostic only", () => {
  const plan = productCalibration.buildCandidatePlan("TAOBAO");
  const titleRule = plan.roles.find((role) => role.candidateType === "PRODUCT_TITLE");
  assert.deepEqual(titleRule.classTokenPrefixAnyOf, ["ItemTitle--", "MainTitle--", "mainTitle--"]);
  for (const [titleClass, prefix] of [["ItemTitle--AaBbCc12", "ItemTitle--"], ["MainTitle--XyZ98765", "MainTitle--"], ["mainTitle--LongHash99", "mainTitle--"]]) {
    const { documentRef } = makeTaobaoCandidatePlanFixture({ titleClass });
    const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
    assert.equal(report.candidateResolution.productTitle.status, "SUPPORTED");
    assert.deepEqual(report.candidateResolution.productTitle.matchedClassPrefixFamilies, [prefix]);
    const dynamicToken = report.sections.productInfo.evidence.flatMap((item) => item.classTokens).find((token) => token.token === titleClass);
    assert.equal(dynamicToken?.suspectedDynamic, true);
    assert.equal(dynamicToken?.stablePrefix, prefix);
  }
});

test("M4-A.5 Taobao product root resolution fails closed for ambiguous or insufficient evidence", () => {
  const ambiguous = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ ambiguousRoot: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(ambiguous.candidateResolution.productRoot.status, "AMBIGUOUS");
  assert.equal(ambiguous.candidateResolution.productRoot.ambiguityReason, "LOW_SCORE_MARGIN");

  const insufficient = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ missingProductEvidence: true, includeParams: false, includeReviews: false }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(insufficient.candidateResolution.productRoot.status, "INSUFFICIENT_EVIDENCE");
  assert.equal(insufficient.candidateResolution.productTitle.status, "INSUFFICIENT_EVIDENCE");
});

test("M4-A.5 Taobao params require params root and expose name/value relation", () => {
  const fixture = makeTaobaoCandidatePlanFixture({ includeReviews: false });
  let report = productCalibration.buildCalibrationReport(fixture.documentRef, { href: fixture.documentRef.baseURI });
  assert.equal(report.candidateResolution.paramsRoot.status, "SUPPORTED");
  assert.equal(report.candidateResolution.paramItems.status, "SUPPORTED");
  assert.equal(report.candidateResolution.paramName.status, "SUPPORTED");
  assert.equal(report.candidateResolution.paramValue.status, "SUPPORTED");
  assert.equal(report.candidateResolution.paramItems.ancestorRoleEvidence.includes("PARAMS_ROOT"), true);

  const orphan = new FakeElement("div", { class: "generalParamsInfoItem--Orphan" }, { width: 200, height: 24 });
  connect(orphan, new FakeElement("span", { class: "generalParamsInfoItemTitle--OrphanName" }, { textContent: "ANON_PARAM_NAME", width: 80, height: 20 }));
  connect(orphan, new FakeElement("span", { class: "generalParamsInfoItemSubTitle--OrphanValue" }, { textContent: "ANON_PARAM_VALUE", width: 120, height: 20 }));
  const documentRef = new FakeDocument(flattenElements(orphan), "https://item.taobao.com/item.htm?id=1000123");
  report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
  assert.equal(report.candidateResolution.paramsRoot.status, "INSUFFICIENT_EVIDENCE");
  assert.equal(report.candidateResolution.paramItems.status, "INSUFFICIENT_EVIDENCE");
});

test("M4-A.5 Taobao reviews bind root, item and content while empty reviews do not support review items", () => {
  const withItems = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture().documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(withItems.candidateResolution.reviewsRoot.status, "SUPPORTED");
  assert.equal(withItems.candidateResolution.reviewItems.status, "SUPPORTED");
  assert.equal(withItems.candidateResolution.reviewContent.status, "SUPPORTED");
  assert.equal(withItems.candidateResolution.reviewContent.ancestorRoleEvidence.includes("REVIEW_ITEM"), true);
  assert.equal(withItems.candidateResolution.reviewsState, "PRESENT_WITH_ITEMS");

  const empty = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ emptyReviews: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(empty.candidateResolution.reviewsRoot.status, "SUPPORTED");
  assert.equal(empty.candidateResolution.reviewsEmptyState.status, "SUPPORTED");
  assert.equal(empty.candidateResolution.reviewItems.selectedCount, 0);
  assert.equal(empty.candidateResolution.reviewContent.selectedCount, 0);
  assert.equal(empty.candidateResolution.reviewsState, "PRESENT_EMPTY");
});

test("M4-A.6 Taobao frozen params support 16 and 17 paired groups without cross-section pollution", () => {
  [16, 17].forEach((paramCount) => {
    const report = productCalibration.buildCalibrationReport(
      makeTaobaoCandidatePlanFixture({ paramCount }).documentRef,
      { href: "https://item.taobao.com/item.htm?id=1000123" }
    );
    assert.equal(report.calibration.params_selector_frozen, true);
    assert.equal(report.candidateResolution.paramsRoot.status, "SUPPORTED");
    assert.equal(report.candidateResolution.paramItems.status, "SUPPORTED");
    assert.equal(report.candidateResolution.paramItems.selectedCount, paramCount);
    assert.equal(report.candidateResolution.paramName.status, "SUPPORTED");
    assert.equal(report.candidateResolution.paramName.selectedCount, paramCount);
    assert.equal(report.candidateResolution.paramValue.status, "SUPPORTED");
    assert.equal(report.candidateResolution.paramValue.selectedCount, paramCount);
    assert.equal(report.sections.productInfo.evidence.some((item) => item.candidateType === "PARAM_ITEM"), false);
    assert.equal(report.sections.reviews.evidence.some((item) => item.candidateType === "PARAM_ITEM"), false);
  });
});

test("M4-A.6 Taobao frozen reviews keep non-empty and empty states mutually exclusive", () => {
  const withItems = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ paramCount: 16 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(withItems.calibration.reviews_selector_frozen, true);
  assert.equal(withItems.candidateResolution.reviewsState, "PRESENT_WITH_ITEMS");
  assert.equal(withItems.candidateResolution.reviewItems.status, "SUPPORTED");
  assert.equal(withItems.candidateResolution.reviewsEmptyState.status, "REJECTED");
  assert.equal(JSON.stringify(withItems.candidateResolution).includes("ANON_REVIEW_BODY"), false);

  const empty = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ paramCount: 17, emptyReviews: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(empty.calibration.reviews_selector_frozen, true);
  assert.equal(empty.candidateResolution.reviewsState, "PRESENT_EMPTY");
  assert.equal(empty.candidateResolution.reviewsEmptyState.status, "SUPPORTED");
  assert.equal(empty.candidateResolution.reviewItems.selectedCount, 0);
  assert.equal(empty.candidateResolution.reviewContent.selectedCount, 0);
});

test("M4-A.5 Taobao review identity is filtered before scoring and fingerprint export", () => {
  const { documentRef } = makeTaobaoCandidatePlanFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
  const json = JSON.stringify(report);
  assert.ok(report.sections.reviews.excludedByReason.REVIEW_IDENTITY_AVATAR >= 1);
  assert.equal(json.includes("comment-avatar"), false);
  assert.equal(json.includes("user-profile"), false);
  assert.equal(json.includes("ANON_REVIEW_BODY"), false);
  assert.equal(report.candidateResolution.reviewItems.negativeRuleHits.includes("REVIEW_IDENTITY_AVATAR"), false);
  assert.equal(report.privacy.validation.ok, true);
});

test("M4-A.5 Taobao consolidation counts distinct samples, dedupes repeat nodes and sorts deterministically", () => {
  const evidence = {
    section: "productInfo",
    candidateType: "PRODUCT_TITLE",
    classTokens: [{ token: "ItemTitle--AaBbCc12", stablePrefix: "ItemTitle--", suspectedDynamic: true }],
    semanticHints: ["PRODUCT_TITLE_CANDIDATE"],
    ancestors: [{ tokens: ["itemWrap--RootAa11"] }],
    contextType: "PAGE_CONTENT"
  };
  const reports = [
    { platform: "TAOBAO", sampleId: "sample-a", page: { product_id: "product-a" }, sections: { productInfo: { evidence: [evidence, evidence] } } },
    { platform: "TAOBAO", sampleId: "sample-a-repeat", page: { product_id: "product-a" }, sections: { productInfo: { evidence: [evidence] } } },
    { platform: "TAOBAO", sampleId: "sample-b", page: { product_id: "product-b" }, sections: { productInfo: { evidence: [evidence] } } },
    { platform: "TAOBAO", sampleId: "sample-c", page: { product_id: "product-c" }, sections: { reviews: { evidence: [{
      section: "reviews",
      candidateType: "REVIEW_CONTENT",
      classTokens: [{ token: "content--CcDdEe88", stablePrefix: "content--", suspectedDynamic: true }],
      semanticHints: [],
      ancestors: [{ tokens: ["Comment--Safe11"] }],
      contextType: "PAGE_CONTENT"
    }] } } }
  ];
  const first = productCalibration.consolidateCandidateEvidence(reports);
  const second = productCalibration.consolidateCandidateEvidence(reports);
  assert.deepEqual(first, second);
  const title = first.find((item) => item.candidateType === "PRODUCT_TITLE");
  assert.equal(title.sampleSupportCount, 2);
  assert.deepEqual(title.supportingSampleIds, ["product-a", "product-b"]);
  assert.equal(title.status, "SUPPORTED");
  assert.deepEqual(title.stableClassPrefixes, ["ItemTitle--"]);
  assert.deepEqual(title.suspectedDynamicTokens, ["ItemTitle--"]);
  const content = first.find((item) => item.candidateType === "REVIEW_CONTENT");
  assert.equal(content.sampleSupportCount, 1);
  assert.equal(content.status, "PARTIALLY_SUPPORTED");
});

test("M4-A.5 candidate diagnostics use finite rule enums and keep trusted export fail-closed", () => {
  const { documentRef } = makeTaobaoCandidatePlanFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
  const ruleHits = [
    ...report.candidateResolution.productRoot.positiveRuleHits,
    ...report.candidateResolution.productTitle.positiveRuleHits,
    ...report.candidateResolution.productTitle.negativeRuleHits,
    ...report.candidateResolution.reviewContent.positiveRuleHits
  ];
  assert.ok(ruleHits.every((hit) => /^[A-Z0-9_]+$/.test(hit)));
  assert.equal(report.candidateResolution.productTitle.selectedCount, 1);
  assert.equal(report.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  const trustedAttempt = productContract.buildProductDataExport({
    platform: "TAOBAO",
    pageUrl: documentRef.baseURI,
    productId: "1000123",
    availability: productContract.SECTION_STATUS.NOT_CALIBRATED,
    statusReason: "PRODUCT_DATA_SELECTOR_NOT_FROZEN"
  });
  assert.equal(trustedAttempt.ok, false);
  assert.equal(trustedAttempt.code, "NO_TRUSTED_PRODUCT_DATA");
});


test("M4-A.5R Taobao nested product root resolves by structural proximity only", () => {
  const nested = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(nested.candidateResolution.productRoot.status, "SUPPORTED");
  assert.equal(nested.candidateResolution.productRoot.positiveRuleHits.includes("NESTED_ROOT_PROXIMITY_TIE_BREAK"), true);
  assert.equal(nested.candidateResolution.productTitle.status, "SUPPORTED");
  assert.equal(nested.candidateResolution.productPrice.status, "SUPPORTED");

  const unrelated = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ ambiguousRoot: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(unrelated.candidateResolution.productRoot.status, "AMBIGUOUS");
});

test("M4-A.5R Taobao title and price survive inherited store marker pollution", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, inheritedStoreMarker: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(report.candidateResolution.productTitle.status, "SUPPORTED");
  assert.equal(report.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(report.sections.productInfo.evidence.some((item) => item.candidateType === "PRODUCT_PRICE"), true);
});

test("M4-A.5R Taobao params cascade blocks children and requires paired item relation", () => {
  const nested = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedParamsRoot: true, includeReviews: false }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(nested.candidateResolution.paramsRoot.status, "SUPPORTED");
  assert.equal(nested.candidateResolution.paramsRoot.positiveRuleHits.includes("NESTED_ROOT_PROXIMITY_TIE_BREAK"), true);
  assert.equal(nested.candidateResolution.paramItems.status, "SUPPORTED");
  assert.equal(nested.candidateResolution.paramName.status, "SUPPORTED");
  assert.equal(nested.candidateResolution.paramValue.status, "SUPPORTED");

  const orphan = new FakeElement("section", { class: "paramsWrap--OrphanRoot" }, { width: 360, height: 120 });
  connect(orphan, new FakeElement("div", { class: "generalParamsInfoItemTitle--OrphanName" }, { textContent: "ANON_PARAM_NAME", width: 80, height: 20 }));
  connect(orphan, new FakeElement("div", { class: "generalParamsInfoItemSubTitle--OrphanValue" }, { textContent: "ANON_PARAM_VALUE", width: 120, height: 20 }));
  const documentRef = new FakeDocument(flattenElements(orphan), "https://item.taobao.com/item.htm?id=1000123");
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI });
  assert.notEqual(report.candidateResolution.paramItems.status, "SUPPORTED");
  assert.notEqual(report.candidateResolution.paramName.status, "SUPPORTED");
  assert.notEqual(report.candidateResolution.paramValue.status, "SUPPORTED");
});

test("M4-A.5R Taobao reviews reject empty state when review items exist", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture().documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(report.candidateResolution.reviewItems.status, "SUPPORTED");
  assert.equal(report.candidateResolution.reviewsEmptyState.status, "REJECTED");
  assert.equal(report.candidateResolution.reviewsEmptyState.ambiguityReason, "REVIEW_ITEMS_PRESENT");
  assert.equal(report.candidateResolution.reviewsState, "PRESENT_WITH_ITEMS");
});

test("M4-A.5R privacy validator rejects exported PRIVACY_EXCLUDED candidates", () => {
  const polluted = {
    reportType: productCalibration.REPORT_TYPE,
    sections: {
      productInfo: {
        evidence: [{ candidateType: "PRIVACY_EXCLUDED", opaqueTextFingerprint: "opaque" }]
      }
    }
  };
  const validation = productCalibration.validateReportPrivacy(polluted);
  assert.equal(validation.ok, false);
  assert.equal(validation.violations.includes("privacy_excluded_exported:sections.productInfo.evidence[0]"), true);
  assert.equal(validation.violations.includes("privacy_excluded_fingerprint:sections.productInfo.evidence[0]"), true);
});

test("M4-A.5R2 Taobao nested title chain collapses into one logical title candidate", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const title = report.candidateResolution.productTitle;
  assert.equal(report.candidateResolution.productRoot.status, "SUPPORTED");
  assert.equal(title.status, "SUPPORTED");
  assert.equal(title.eligibleCount, 3);
  assert.equal(title.logicalCandidateCount, 1);
  assert.equal(title.collapsedCandidateCount, 2);
  assert.equal(title.selectedCount, 1);
  assert.equal(title.clusterResolutionReason, "NESTED_SAME_FIELD_CLUSTER_COLLAPSED");
  assert.deepEqual(title.matchedClassPrefixFamilies, ["mainTitle--"]);
});

test("M4-A.5R2 Taobao independent or fingerprint-only title candidates remain ambiguous", () => {
  const independent = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, independentTitleCandidate: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(independent.candidateResolution.productTitle.status, "AMBIGUOUS");
  assert.equal(independent.candidateResolution.productTitle.clusterResolutionReason, "DISTINCT_FIELD_CLUSTERS_REMAIN");

  const sameFingerprint = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, sameFingerprintSiblingTitle: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(sameFingerprint.candidateResolution.productTitle.status, "AMBIGUOUS");
  assert.equal(sameFingerprint.candidateResolution.productTitle.logicalCandidateCount, 2);
});

test("M4-A.5R2 Taobao nested current price collapses without mixing original or SKU prices", () => {
  const nested = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const price = nested.candidateResolution.productPrice;
  assert.equal(price.status, "SUPPORTED");
  assert.equal(price.eligibleCount, 2);
  assert.equal(price.logicalCandidateCount, 1);
  assert.equal(price.collapsedCandidateCount, 1);
  assert.equal(price.clusterResolutionReason, "NESTED_SAME_FIELD_CLUSTER_COLLAPSED");
  assert.deepEqual(price.matchedClassPrefixFamilies, ["normalPrice--"]);

  const original = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedPriceCluster: true, originalPriceSibling: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(original.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(original.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");

  const sku = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedPriceCluster: true, secondSkuPrice: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(sku.candidateResolution.productPrice.status, "AMBIGUOUS");
});

test("M4-A.5R3 Taobao promotional price separates current price, original price and wrappers", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      nestedTitleCluster: true,
      promotionalPriceStructure: true
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const resolution = report.candidateResolution;
  assert.equal(resolution.productRoot.status, "SUPPORTED");
  assert.equal(resolution.productTitle.status, "SUPPORTED");
  assert.deepEqual(resolution.productTitle.matchedClassPrefixFamilies, ["mainTitle--"]);
  assert.equal(resolution.productPrice.status, "SUPPORTED");
  assert.deepEqual(resolution.productPrice.matchedClassPrefixFamilies, ["highlightPrice--"]);
  assert.equal(resolution.productPrice.selectedCount, 1);
  assert.equal(resolution.productPrice.priceGroupCandidateCount > 0, true);
  assert.equal(resolution.productPrice.wrapperDowngradedCount >= 2, true);
  assert.equal(resolution.productPrice.positiveRuleHits.includes("PROMOTIONAL_CURRENT_PRICE_DESCENDANT"), true);
  assert.equal(resolution.productPrice.positiveRuleHits.includes("CURRENT_AND_ORIGINAL_PRICE_SEPARATED"), true);
  assert.equal(resolution.productOriginalPrice.status, "SUPPORTED");
  assert.equal(resolution.productOriginalPrice.matchedClassPrefixFamilies.includes("originalPrice--"), true);
  assert.equal(resolution.productOriginalPrice.selectedCount, 1);
  assert.equal(resolution.productOriginalPrice.positiveRuleHits.includes("ORIGINAL_PRICE_SIBLING"), true);
  assert.notEqual(resolution.productPrice.selectedEvidenceId, resolution.productOriginalPrice.selectedEvidenceId);
  assert.equal(JSON.stringify(report).includes("$123"), false);
  assert.equal(JSON.stringify(report).includes("$456"), false);
});

test("M4-A.5R3 Taobao ambiguous promotional price structures remain fail-closed", () => {
  const ambiguous = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, ambiguousCurrentPrices: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(ambiguous.candidateResolution.productPrice.status, "AMBIGUOUS");
  assert.equal(ambiguous.candidateResolution.productPrice.ambiguityReason, "PRICE_ROLE_CONFLICT");

  const range = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, priceRange: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(range.candidateResolution.productPrice.status, "AMBIGUOUS");

  const deposit = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, depositBalancePrice: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.notEqual(deposit.candidateResolution.productPrice.status, "SUPPORTED");

  const memberCoupon = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, memberCouponConflict: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.notEqual(memberCoupon.candidateResolution.productPrice.status, "SUPPORTED");
});

test("M4-A.5R3 Taobao store promotion and title tokens inside price group stay isolated", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      nestedTitleCluster: true,
      promotionalPriceStructure: true,
      freightPrice: true
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(report.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(report.candidateResolution.productPrice.negativeRuleHits.includes("FORBIDDEN_STORE_CONTEXT"), false);
  const promoLabelEvidence = report.sections.productInfo.evidence.find((item) =>
    (item.classTokens || []).some((token) => token.stablePrefix === "title--" || token.token === "title--")
  );
  assert.ok(promoLabelEvidence);
  assert.notEqual(promoLabelEvidence.candidateType, "PRODUCT_TITLE");
  assert.notEqual(promoLabelEvidence.candidateType, "STORE_FIELD");
});

test("M4-A.5R4 Taobao activity banner pairs original-price label with the price atom", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      nestedTitleCluster: true,
      activityBannerPriceStructure: true,
      emptyReviews: true
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const resolution = report.candidateResolution;
  assert.equal(resolution.productPrice.status, "SUPPORTED");
  assert.equal(resolution.productOriginalPrice.status, "SUPPORTED");
  assert.notEqual(resolution.productPrice.selectedEvidenceId, resolution.productOriginalPrice.selectedEvidenceId);
  assert.equal(resolution.productOriginalPrice.positiveRuleHits.includes("ORIGINAL_PRICE_LABEL_PAIRED"), true);
  assert.equal(resolution.productOriginalPrice.positiveRuleHits.includes("CURRENT_ORIGINAL_DISTINCT_NODES"), true);
  assert.equal(resolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
  assert.equal(resolution.reviewsEmptyState.status, "SUPPORTED");
  const json = JSON.stringify(report);
  assert.doesNotMatch(json, /\$101|\$202|ANON_TITLE_ALPHA/);
});

test("M4-A.5R4 Taobao price role model works without observed activity class prefixes", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      activityBannerPriceStructure: true,
      genericActivityBannerClasses: true
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const resolution = report.candidateResolution;
  assert.equal(resolution.productPrice.status, "SUPPORTED");
  assert.equal(resolution.productOriginalPrice.status, "SUPPORTED");
  assert.equal(resolution.productPrice.positiveRuleHits.includes("PRICE_ATOM_DISCOVERED"), true);
  assert.equal(resolution.productOriginalPrice.positiveRuleHits.includes("ORIGINAL_PRICE_LABEL_PAIRED"), true);
  assert.equal(resolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
  assert.doesNotMatch(JSON.stringify(report), /beltPrice--AnonBanner|beltStyleType2--AnonBanner/);
});

test("M4-A.5R4 Taobao original price pairing fails closed without a safe label/value pair", () => {
  const labelOnly = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, originalLabelOnly: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(labelOnly.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(labelOnly.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");
  assert.equal(labelOnly.candidateResolution.productOriginalPrice.ambiguityReason, "PRICE_LABEL_WITHOUT_ATOM");

  const atomOnly = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, originalAtomOnly: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(atomOnly.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(atomOnly.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");

  const multiple = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, multipleOriginalAtomsNearLabel: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(multiple.candidateResolution.productOriginalPrice.status, "AMBIGUOUS");
  assert.equal(multiple.candidateResolution.productOriginalPrice.ambiguityReason, "MULTIPLE_ATOMS_NEAR_LABEL");

  const crossContainer = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, crossContainerOriginalPair: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(crossContainer.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");
});

test("M4-A.5R4 Taobao unknown multi-price variants remain fail-closed", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, unknownPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.notEqual(report.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(report.candidateResolution.priceStructureType, "MULTI_PRICE_ROLE_AMBIGUOUS");
});

test("M4-A.5R4.1 Taobao compound original price text forms one safe paired atom", () => {
  const directText = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, compoundOriginalDirectText: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(directText.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(directText.candidateResolution.productOriginalPrice.status, "SUPPORTED");
  assert.equal(directText.candidateResolution.productOriginalPrice.positiveRuleHits.includes("ORIGINAL_PRICE_LABEL_PAIRED"), true);
  assert.equal(directText.candidateResolution.productOriginalPrice.positiveRuleHits.includes("PRICE_ATOM_DISCOVERED"), true);
  assert.notEqual(directText.candidateResolution.productPrice.selectedEvidenceId, directText.candidateResolution.productOriginalPrice.selectedEvidenceId);
  assert.equal(directText.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
  assert.doesNotMatch(JSON.stringify(directText), /\$202|original \$202|ANON_TITLE_ALPHA/);

  const mixedText = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, compoundOriginalMixedText: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(mixedText.candidateResolution.productOriginalPrice.status, "SUPPORTED");
  assert.equal(mixedText.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");

  const renamedClasses = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, compoundOriginalDirectText: true, genericActivityBannerClasses: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(renamedClasses.candidateResolution.productOriginalPrice.status, "SUPPORTED");
  assert.equal(renamedClasses.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
});

test("M4-A.5R4.1 Taobao split original price fragments collapse into one logical atom", () => {
  const report = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, compoundOriginalSplitFragments: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const original = report.candidateResolution.productOriginalPrice;
  assert.equal(original.status, "SUPPORTED");
  assert.equal(original.selectedCount, 1);
  assert.equal(original.positiveRuleHits.includes("ORIGINAL_PRICE_LABEL_PAIRED"), true);
  assert.equal(report.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
  assert.doesNotMatch(JSON.stringify(original), /\$202|202\.00|currencyPart--Anon92|integerPart--Anon93|decimalPart--Anon94/);
});

test("M4-A.5R4.1 Taobao unresolved original-price evidence is not single current price", () => {
  const labelOnly = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, originalLabelOnly: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(labelOnly.candidateResolution.productPrice.status, "SUPPORTED");
  assert.equal(labelOnly.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");
  assert.equal(labelOnly.candidateResolution.productOriginalPrice.ambiguityReason, "PRICE_LABEL_WITHOUT_ATOM");
  assert.notEqual(labelOnly.candidateResolution.priceStructureType, "SINGLE_CURRENT_PRICE");

  const multiple = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, multipleOriginalAtomsNearLabel: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(multiple.candidateResolution.productOriginalPrice.status, "AMBIGUOUS");
  assert.equal(multiple.candidateResolution.priceStructureType, "MULTI_PRICE_ROLE_AMBIGUOUS");
});

test("M4-A.5R4.1 Taobao compound original price pairing remains fail-closed for unsafe structures", () => {
  const discountConflict = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, compoundOriginalDiscountConflict: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(discountConflict.candidateResolution.productOriginalPrice.status, "AMBIGUOUS");
  assert.equal(discountConflict.candidateResolution.priceStructureType, "MULTI_PRICE_ROLE_AMBIGUOUS");

  const crossContainer = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, crossContainerOriginalPair: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(crossContainer.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");
  assert.notEqual(crossContainer.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");

  const crossGroup = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, activityBannerPriceStructure: true, crossGroupOriginalPair: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(crossGroup.candidateResolution.productOriginalPrice.status, "INSUFFICIENT_EVIDENCE");
  assert.notEqual(crossGroup.candidateResolution.priceStructureType, "CURRENT_AND_ORIGINAL_PRICE");
});

test("M4-B visible Taobao product export preserves displayed starting price and null original price", () => {
  const fixture = makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true, paramCount: 5 });
  fixture.price.textContent = "¥88起";
  fixture.price.innerText = "¥88起";
  fixture.price.parentElement.textContent = "¥88起";
  fixture.price.parentElement.innerText = "¥88起";
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag" },
    { now: new Date("2026-08-13T01:02:03Z") }
  );

  assert.equal(report.reportType, productContract.PRODUCT_DATA_REPORT_TYPE);
  assert.equal(report.schema_version, productContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION);
  assert.equal(report.platform, "TAOBAO");
  assert.equal(report.source, "VISIBLE_PAGE");
  assert.equal(report.product_id, "1000123");
  assert.equal(report.product_url, "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag");
  assert.equal(report.selector_contract_version, productContract.TAOBAO_SELECTOR_CONTRACT_VERSION);
  assert.deepEqual(report.capture_context, {
    schema_version: productContract.TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
    status: "UNKNOWN",
    selected_options: []
  });
  assert.equal(report.product.title, "ANON_TITLE_ALPHA");
  assert.equal(report.product.current_price_display, "¥88起");
  assert.equal(report.product.original_price_display, null);
  assert.equal(report.parameters.length, 5);
  assert.equal(productContract.validateTaobaoVisibleProductExport(report).ok, true);

  const knownContext = {
    ...report,
    capture_context: {
      schema_version: productContract.TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
      status: "KNOWN",
      selected_options: [{ name: "ANON_OPTION_COLOR", value: "ANON_OPTION_BLACK" }]
    }
  };
  assert.equal(productContract.validateTaobaoVisibleProductExport(knownContext).ok, true);
  assert.equal(productContract.validateTaobaoVisibleProductExport({
    ...report,
    capture_context: {
      schema_version: productContract.TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
      status: "UNKNOWN",
      selected_options: [{ name: "ANON_OPTION_COLOR", value: "ANON_OPTION_BLACK" }]
    }
  }).ok, false);
  assert.equal(productContract.validateTaobaoVisibleProductExport({
    ...report,
    capture_context: {
      schema_version: productContract.TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
      status: "KNOWN",
      selected_options: [{ name: "ANON_OPTION_COLOR", value: "ANON_OPTION_BLACK", role: "ignored" }]
    }
  }).ok, false);
});

test("M6-A.R2 visible Taobao export fails closed for simplified pages without complete parameters and reviews", async () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    includeParams: false,
    includeReviews: false
  });

  await assertRejectsWithCode(
    Promise.resolve().then(() => productCalibration.buildVisibleProductExportReport(
      fixture.documentRef,
      { href: "https://item.taobao.com/item.htm?id=1000123" }
    )),
    "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE",
    /当前淘宝页面信息不完整，请从系统打开上次成功采集链接/
  );
});

test("M4-B visible Taobao product export separates current and original price displays", () => {
  const fixture = makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 16 });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.product.current_price_display, "$123");
  assert.equal(report.product.original_price_display, "$456");
  assert.equal(report.parameters.length, 16);
  assert.equal(report.reviews.state, "PRESENT_WITH_ITEMS");
  assert.deepEqual(report.reviews.visible_contents, ["ANON_REVIEW_BODY"]);
  const serialized = JSON.stringify(report);
  assert.doesNotMatch(serialized, /comment-avatar|user-profile|avatar|userId|nickname|evidenceId|opaqueTextFingerprint|score|classTokens|xpath|innerHTML|outerHTML|document\.cookie|localStorage|sessionStorage/i);
});

test("M4-B visible Taobao product export supports empty reviews and 17 parameter pairs", () => {
  const fixture = makeTaobaoCandidatePlanFixture({ nestedRoot: true, emptyReviews: true, paramCount: 17 });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.parameters.length, 17);
  assert.equal(report.reviews.state, "PRESENT_EMPTY");
  assert.deepEqual(report.reviews.visible_contents, []);
});

test("M4-BR1 visible export maps parameter names and values by item without crossing rows", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    paramPairs: [
      { name: "ANON_PARAM_NAME_ALPHA", value: "ANON_PARAM_VALUE_ALPHA" },
      { name: "ANON_PARAM_NAME_BETA", value: "ANON_PARAM_VALUE_BETA" },
      { name: "ANON_PARAM_NAME_GAMMA", value: "ANON_PARAM_VALUE_GAMMA" }
    ]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.parameters, [
    { name: "ANON_PARAM_NAME_ALPHA", value: "ANON_PARAM_VALUE_ALPHA" },
    { name: "ANON_PARAM_NAME_BETA", value: "ANON_PARAM_VALUE_BETA" },
    { name: "ANON_PARAM_NAME_GAMMA", value: "ANON_PARAM_VALUE_GAMMA" }
  ]);
});

test("M4-BR1 visible export deduplicates nested review body nodes and keeps review order", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    duplicateReviewContent: true,
    includeReviewIdentityText: true,
    multipleReviewContents: ["ANON_REVIEW_BODY_ALPHA", "ANON_REVIEW_BODY_BETA", "ANON_REVIEW_BODY_ALPHA"]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.reviews.visible_contents, ["ANON_REVIEW_BODY_ALPHA", "ANON_REVIEW_BODY_BETA"]);
  assert.doesNotMatch(JSON.stringify(report), /ANON_REVIEW_USER|comment-avatar|user-profile|nickname|user-name|userId/i);
});

test("M4-BR1 visible export preserves current and original price display text independently", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    currentPriceDisplay: "当前价 ¥88起",
    originalPriceDisplay: "原价 ¥199",
    promotionTexts: ["店铺优惠 满200减20"]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.product.current_price_display, "当前价 ¥88起");
  assert.equal(report.product.original_price_display, "原价 ¥199");
  assert.equal(report.product.current_price_display.includes("原价"), false);
  assert.equal(report.product.original_price_display.includes("当前价"), false);

  const noOriginal = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(noOriginal.product.original_price_display, null);
});

test("M4-BR1 visible export includes current product sales and deduped promotions only", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    salesDisplay: "已售 123",
    promotionTexts: ["店铺优惠 满200减20", "店铺优惠 满200减20", "跨店满减 可叠加"],
    recommendationProductText: "推荐商品 已售 999 店铺优惠 推荐券"
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.product.sales_display, "已售 123");
  assert.deepEqual(report.product.promotion_texts, ["店铺优惠 满200减20", "跨店满减 可叠加"]);
  assert.doesNotMatch(JSON.stringify(report.product), /已售 999|推荐券/);
});

test("M4-BR2 visible export pairs mixed parameter structures item-locally", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    paramPairs: [
      { name: "ANON_PARAM_LABEL_ALPHA", value: "ANON_PARAM_VALUE_ALPHA", layout: "general-name-in-title" },
      { name: "ANON_PARAM_LABEL_BETA", value: "ANON_PARAM_VALUE_BETA", layout: "emphasis-name-in-subtitle" },
      { name: "ANON_PARAM_LABEL_GAMMA", value: "ANON_PARAM_VALUE_GAMMA", layout: "general-name-in-title" },
      { name: "ANON_PARAM_LABEL_SKIP", value: "ANON_PARAM_VALUE_SKIP", layout: "emphasis-name-in-subtitle", omitSubtitle: true }
    ]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.parameters, [
    { name: "ANON_PARAM_LABEL_ALPHA", value: "ANON_PARAM_VALUE_ALPHA" },
    { name: "ANON_PARAM_LABEL_BETA", value: "ANON_PARAM_VALUE_BETA" },
    { name: "ANON_PARAM_LABEL_GAMMA", value: "ANON_PARAM_VALUE_GAMMA" }
  ]);
  assert.doesNotMatch(JSON.stringify(report.parameters), /ANON_PARAM_LABEL_SKIP|ANON_PARAM_VALUE_SKIP/);
});

test("M4-BR3 visible export maps emphasis and general params by class family without global swapping", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    paramPairs: [
      { name: "ANON_GENERAL_LABEL_ONE", value: "ANON_GENERAL_VALUE_ONE", layout: "general-name-in-title" },
      { name: "ANON_EMPHASIS_LABEL_ONE", value: "ANON_EMPHASIS_VALUE_ONE", layout: "emphasis-name-in-subtitle" },
      { name: "ANON_GENERAL_LABEL_TWO", value: "ANON_GENERAL_VALUE_TWO", layout: "general-name-in-title" },
      { name: "ANON_EMPHASIS_LABEL_SKIP", value: "ANON_EMPHASIS_VALUE_SKIP", layout: "emphasis-name-in-subtitle", omitTitle: true }
    ]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.parameters, [
    { name: "ANON_GENERAL_LABEL_ONE", value: "ANON_GENERAL_VALUE_ONE" },
    { name: "ANON_EMPHASIS_LABEL_ONE", value: "ANON_EMPHASIS_VALUE_ONE" },
    { name: "ANON_GENERAL_LABEL_TWO", value: "ANON_GENERAL_VALUE_TWO" }
  ]);
  assert.doesNotMatch(JSON.stringify(report.parameters), /ANON_EMPHASIS_LABEL_SKIP|ANON_EMPHASIS_VALUE_SKIP/);
  for (const parameter of report.parameters) {
    assert.doesNotMatch(parameter.name, /VALUE/);
    assert.doesNotMatch(parameter.value, /LABEL/);
  }
});

test("M4-BR2 visible export chooses minimal sales text and rejects ancestor-only sales", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    currentPriceDisplay: "$123",
    originalPriceDisplay: "$456",
    salesDisplay: "Sold 123",
    salesInLargeAncestor: true,
    promotionTexts: ["ANON_PROMO_ALPHA Save10"]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.product.sales_display, "Sold 123");
  assert.doesNotMatch(report.product.sales_display, /ANON_TITLE_ALPHA|\$123|ANON_PROMO_ALPHA|Add to cart|Freight/);

  const ancestorOnly = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    salesDisplay: "Sold 456",
    salesInLargeAncestor: true
  });
  const productRoot = ancestorOnly.root.children.find((child) => String(child.getAttribute("class") || "").includes("block1--InnerRoot88")) || ancestorOnly.root;
  const salesShell = productRoot.children.find((child) => String(child.getAttribute("class") || "").includes("SalesShell"));
  if (salesShell) {
    salesShell.children = [];
  }
  const ancestorOnlyReport = productCalibration.buildVisibleProductExportReport(
    ancestorOnly.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(ancestorOnlyReport.product.sales_display, "Sold 456");
});

test("M4-BR3 visible export extracts only anchored sales phrase from oversized containers", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    currentPriceDisplay: "店铺优惠后 ¥88",
    originalPriceDisplay: "优惠前 ¥199",
    salesDisplay: "ANON_TITLE_ALPHA ¥88 店铺优惠后 已售 800+ 评论 12 加购 44 发货 快速购买",
    promotionTexts: ["已享受: 官方立减15%省35元"]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.equal(report.product.sales_display, "已售 800+");
  assert.doesNotMatch(report.product.sales_display, /ANON_TITLE_ALPHA|¥88|店铺优惠后|评论|加购|发货|购买/);

  const noReliableSales = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    salesDisplay: "评论 33 加购 300 发货 快速购买"
  });
  const noReliableReport = productCalibration.buildVisibleProductExportReport(
    noReliableSales.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  assert.equal(noReliableReport.product.sales_display, null);
});

test("M4-BR2 visible export keeps only complete promotion statements within product boundary", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    currentPriceDisplay: "$123",
    originalPriceDisplay: "$456",
    salesDisplay: "Sold 123",
    salesInLargeAncestor: true,
    promotionBoundaryFixture: true,
    promotionShellIncludesControlText: false,
    promotionTexts: ["优惠说明 ALPHA", "优惠说明 ALPHA", "优惠说明 BETA"],
    recommendationProductText: "ANON_RECOMMENDED_ITEM ANON_PROMO_RECOMMEND Sold 999"
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.product.promotion_texts, ["优惠说明 ALPHA", "优惠说明 BETA"]);
  assert.doesNotMatch(JSON.stringify(report.product.promotion_texts), /ANON_TITLE_ALPHA|\$123|Sold 123|Add to cart|Favorite|Freight|ANON_RECOMMENDED_ITEM|ANON_PROMO_RECOMMEND/);
  assert.equal(report.product.current_price_display, "$123");
  assert.equal(report.product.original_price_display, "$456");
  assert.deepEqual(report.reviews.visible_contents, ["ANON_REVIEW_BODY"]);
});

test("M4-BR3 visible export keeps real promotions but excludes price role labels", () => {
  const fixture = makeTaobaoCandidatePlanFixture({
    nestedRoot: true,
    promotionalPriceStructure: true,
    currentPriceDisplay: "店铺优惠后 ¥88",
    originalPriceDisplay: "优惠前 ¥199",
    salesDisplay: "已售 3000+",
    promotionBoundaryFixture: true,
    promotionShellIncludesControlText: false,
    promotionTexts: ["店铺优惠后", "已享受: 官方立减15%省35元", "优惠前", "店铺满减"]
  });
  const report = productCalibration.buildVisibleProductExportReport(
    fixture.documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );

  assert.deepEqual(report.product.promotion_texts, ["已享受: 官方立减15%省35元", "店铺满减"]);
  assert.equal(report.product.current_price_display, "店铺优惠后 ¥88");
  assert.equal(report.product.original_price_display, "优惠前 ¥199");
  assert.deepEqual(report.reviews.visible_contents, ["ANON_REVIEW_BODY"]);
});

test("M4-B visible Taobao product export rejects missing title, missing price, unknown platform, privacy and traversal failures", () => {
  const missingTitle = makeTaobaoCandidatePlanFixture({ missingProductEvidence: true }).documentRef;
  assert.throws(
    () => productCalibration.buildVisibleProductExportReport(missingTitle, { href: "https://item.taobao.com/item.htm?id=1000123" }),
    (error) => error.code === "TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE"
  );

  const missingPrice = makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, depositBalancePrice: true }).documentRef;
  assert.throws(
    () => productCalibration.buildVisibleProductExportReport(missingPrice, { href: "https://item.taobao.com/item.htm?id=1000123" }),
    (error) => error.code === "TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE"
  );

  assert.throws(
    () => productCalibration.buildVisibleProductExportReport(
      makeTaobaoCandidatePlanFixture({ nestedRoot: true }).documentRef,
      { href: "https://detail.tmall.com/item.htm?id=1000123" }
    ),
    (error) => error.code === "TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE"
  );

  const privacyReport = {
    reportType: productContract.PRODUCT_DATA_REPORT_TYPE,
    schema_version: productContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION,
    captured_at: "2026-08-13T01:02:03Z",
    platform: "TAOBAO",
    product_id: "1000123",
    product_url: "https://item.taobao.com/item.htm?id=1000123",
    selector_contract_version: productContract.TAOBAO_SELECTOR_CONTRACT_VERSION,
    source: "VISIBLE_PAGE",
    product: { title: "ANON", current_price_display: "¥1", original_price_display: null, promotion_texts: [], sales_display: null, stock_display: null, store_display: null },
    parameters: [],
    reviews: { state: "PRESENT_EMPTY", summary_display: null, visible_contents: [] },
    evidenceId: "E001"
  };
  assert.equal(productContract.validateTaobaoVisibleProductExport(privacyReport).ok, false);
});

function createSidebarFixtureDocument(url = "https://item.taobao.com/item.htm?id=1000123") {
  const rootElement = {
    tagName: "DIV",
    children: [],
    className: "",
    hidden: false,
    textContent: "",
    attributes: new Map(),
    append(...items) { items.forEach((item) => { item.parentNode = this; this.children.push(item); }); },
    appendChild(item) { this.append(item); return item; },
    replaceChildren(...items) { this.children = []; this.append(...items); },
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.get(name) || null; },
    removeAttribute(name) { this.attributes.delete(name); },
    querySelectorAll(selector) {
      const result = [];
      function visit(node) {
        for (const child of node.children || []) {
          if (selector === "option" && child.tagName === "OPTION") result.push(child);
          visit(child);
        }
      }
      visit(this);
      return result;
    },
    classList: { toggle() {}, add() {}, remove() {} },
    contains() { return false; }
  };
  const documentRef = {
    title: "fixture",
    baseURI: url,
    defaultView: { innerWidth: 1280 },
    body: rootElement,
    activeElement: null,
    createElement(tagName) {
      const node = Object.create(rootElement);
      node.tagName = tagName.toUpperCase();
      node.children = [];
      node.className = "";
      node.textContent = "";
      node.hidden = false;
      node.attributes = new Map();
      node.listeners = new Map();
      node.style = {};
      node.addEventListener = (type, listener) => {
        const listeners = node.listeners.get(type) || [];
        listeners.push(listener);
        node.listeners.set(type, listeners);
      };
      node.dispatch = (type) => {
        for (const listener of node.listeners.get(type) || []) listener({ type, target: node, preventDefault() {}, stopPropagation() {} });
      };
      return node;
    },
    addEventListener() {}
  };
  return { documentRef, rootElement };
}

function safeRenderedText(rootElement) {
  return JSON.stringify(rootElement, (key, value) => key === "parentNode" ? undefined : value);
}

function renderedNodeText(node) {
  if (!node) {
    return "";
  }
  const ownText = typeof node.textContent === "string" ? node.textContent : "";
  return ownText + (node.children || []).map(renderedNodeText).join("");
}

function getRenderedAttribute(node, name) {
  if (!node) {
    return null;
  }
  if (typeof node[name] === "string" && node[name]) {
    return node[name];
  }
  if (typeof node.getAttribute === "function") {
    return node.getAttribute(name);
  }
  if (node.attributes instanceof Map) {
    return node.attributes.get(name) || null;
  }
  return null;
}

function findByRenderedId(node, id) {
  if (!node) {
    return null;
  }
  if (getRenderedAttribute(node, "id") === id) {
    return node;
  }
  for (const child of node.children || []) {
    const found = findByRenderedId(child, id);
    if (found) {
      return found;
    }
  }
  return null;
}

function findAllByClass(node, className, result = []) {
  if (node?.className?.split(/\s+/).includes(className)) {
    result.push(node);
  }
  for (const child of node?.children || []) {
    findAllByClass(child, className, result);
  }
  return result;
}

function findAllByTag(node, tagName, result = []) {
  if (node?.tagName === tagName.toUpperCase()) {
    result.push(node);
  }
  for (const child of node?.children || []) {
    findAllByTag(child, tagName, result);
  }
  return result;
}

function findButtonByText(node, text) {
  return findAllByTag(node, "button").find((button) => renderedNodeText(button) === text || button.textContent === text) || null;
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function flushAsyncTurns(count = 4) {
  for (let index = 0; index < count; index += 1) {
    await Promise.resolve();
  }
}

function imageScanCollection(url = "https://item.taobao.com/item.htm?id=1000123") {
  return {
    platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
    mode: "淘宝页面适配",
    tabId: 15,
    windowId: 2,
    pageTitle: "匿名商品",
    pageUrl: url,
    warnings: [],
    report: {
      pageUrl: url,
      candidates: [{
        absoluteUrl: "https://img.example.test/product.webp",
        sourceUrl: "https://img.example.test/product.webp",
        width: 800,
        height: 800,
        naturalWidth: 800,
        naturalHeight: 800,
        category: "MAIN",
        classificationSource: "fixture"
      }]
    }
  };
}

function acceptedLocalSystemResponse(overrides = {}) {
  return {
    status: "accepted",
    product_id: 701,
    snapshot_id: 901,
    created: true,
    received_at: "2026-08-15T00:00:00+00:00",
    schema_version: productContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION,
    ...overrides
  };
}
class FakeFormData {
  constructor() {
    this.fields = [];
  }

  append(name, value, filename) {
    this.fields.push({ name, value, filename });
  }
}

class FakeBlob {
  constructor(parts, options = {}) {
    this.parts = parts;
    this.type = options.type || "";
    this.size = parts.reduce((sum, part) => sum + (part?.byteLength || part?.length || part?.size || 0), 0);
  }
}

function pngImageBytes() {
  return Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
}

function unsupportedImageBytes() {
  return Uint8Array.from([0x00, 0x11, 0x22, 0x33]);
}

function imageBinaryResponse(bytes = pngImageBytes(), headers = {}) {
  const normalizedHeaders = new Map(Object.entries({
    "content-type": "image/png",
    "content-length": String(bytes.byteLength),
    ...headers
  }).map(([key, value]) => [key.toLowerCase(), String(value)]));
  return {
    ok: true,
    status: 200,
    headers: {
      get(name) {
        return normalizedHeaders.get(String(name || "").toLowerCase()) || null;
      }
    },
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  };
}
async function assertRejectsWithCode(action, code, messagePattern = null) {
  await assert.rejects(action, (error) => {
    assert.equal(error.code, code);
    if (messagePattern) {
      assert.match(error.message, messagePattern);
    }
    return true;
  });
}

function createTaobaoProductCalibrationAndVisibleReports({
  productId = "1000123",
  title = "匿名商品数据标题",
  reviewContents = ["匿名评论"],
  href = "https://item.taobao.com/item.htm?id=1000123"
} = {}) {
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      promotionalPriceStructure: true,
      currentPriceDisplay: "当前价 ¥88 起",
      salesDisplay: "已售 800+",
      multipleReviewContents: reviewContents
    }).documentRef,
    { href }
  );
  visibleReport.product_id = productId;
  visibleReport.product_url = "https://item.taobao.com/item.htm?id=" + productId;
  visibleReport.product.title = title;
  return { calibrationReport, visibleReport };
}

test("M4-A.5R2 Side Panel syncs safe calibration diagnostics after automatic scan without export", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  let providerCalls = 0;
  let exportCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection(),
    productDataCalibrationProvider: async () => {
      providerCalls += 1;
      return { ok: true, report: calibrationReport, tabId: 15 };
    },
    productDataCalibrationExportProvider: async () => {
      exportCalls += 1;
      return { ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  instance.render();
  assert.match(safeRenderedText(rootElement), /等待自动扫描生成校准诊断/);

  await instance.scan();
  const text = safeRenderedText(rootElement);
  assert.equal(providerCalls, 1);
  assert.equal(exportCalls, 0);
  assert.match(text, /候选方案版本/);
  assert.match(text, /taobao-selector-candidate-plan\.v1/);
  assert.match(text, /当前商品编号/);
  assert.match(text, /1000123/);
  assert.match(text, /商品标题/);
  assert.match(text, /商品价格/);
  assert.match(text, /商品原价/);
  assert.match(text, /价格结构/);
  assert.match(text, /单一当前价/);
  assert.match(text, /仅为候选定位诊断，不是正式商品数据/);
  assert.doesNotMatch(text, /ANON_TITLE_ALPHA|\$123|ANON_PARAM_VALUE|ANON_REVIEW_BODY|opaqueTextFingerprint|ItemTitle--OuterAa11|SINGLE_CURRENT_PRICE|扫描当前商品页/);
  assert.equal(instance.state.productDataCalibrationReport.reportType, "PROJECT_012_PRODUCT_DATA_CALIBRATION_SUMMARY");
  assert.equal(Object.prototype.hasOwnProperty.call(instance.state.productDataCalibrationReport, "sections"), false);
  assert.equal(JSON.stringify(instance.state.productDataCalibrationReport).includes("opaqueTextFingerprint"), false);
});

test("M4-A.5R2 Side Panel shows scanning state before diagnostics resolve", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  let resolveScan;
  const scanPromise = new Promise((resolve) => {
    resolveScan = () => resolve(imageScanCollection());
  });
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => scanPromise,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataCalibrationExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  instance.render();

  const pending = instance.scan();
  assert.match(safeRenderedText(rootElement), /扫描中/);
  resolveScan();
  await pending;
  const text = safeRenderedText(rootElement);
  assert.match(text, /taobao-selector-candidate-plan\.v1/);
  assert.match(text, /1000123/);
});

test("M4-A.5R2 Side Panel rejects stale diagnostics from another tab or product", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const staleTabReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection(),
    productDataCalibrationProvider: async () => ({ ok: true, report: staleTabReport, tabId: 99 }),
    productDataCalibrationExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await instance.scan();
  let text = safeRenderedText(rootElement);
  assert.doesNotMatch(text, /taobao-selector-candidate-plan\.v1/);
  assert.equal(instance.state.productDataCalibrationReport, null);

  const staleProductReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=2000456" }
  );
  const second = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: staleProductReport, tabId: 15 }),
    productDataCalibrationExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" })
  });
  second.mount(rootElement);
  second.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  second.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  second.state.assistant.routeBusy = false;
  second.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await second.scan();
  text = safeRenderedText(rootElement);
  assert.doesNotMatch(text, /2000456/);
  assert.equal(second.state.productDataCalibrationReport, null);
});

test("M4-A.6 Side Panel rejects unknown selector contract versions as stale diagnostics", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const unknownContractReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  unknownContractReport.selectorContract.version = "taobao-selector-contract.v999";
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: unknownContractReport, tabId: 15 }),
    productDataCalibrationExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await instance.scan();
  const text = safeRenderedText(rootElement);
  assert.doesNotMatch(text, /taobao-selector-contract\.v999/);
  assert.doesNotMatch(text, /冻结状态/);
  assert.equal(instance.state.productDataCalibrationReport, null);
  assert.equal(instance.state.productData.statusReason, "PRODUCT_DATA_SELECTOR_NOT_FROZEN");
});

test("M4-A.5 service worker loads product calibration bridge and preserves tab identity", async () => {
  const { documentRef } = makeProductDataFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({ report });
  const response = await serviceWorker.calibrateCurrentProductDataTab(chromeApi);
  assert.equal(response.ok, true);
  assert.equal(response.report, report);
  const sequence = calls
    .filter((call) => call.sendMessage || call.executeScript)
    .map((call) => call.sendMessage?.type || call.executeScript.files.join(","));
  assert.deepEqual(sequence, [
    productCalibration.PING_MESSAGE_TYPE,
    "platform.js,product-data-contract.js,product-data-calibration.js",
    productCalibration.PING_MESSAGE_TYPE,
    productCalibration.COLLECT_MESSAGE_TYPE
  ]);
  assert.deepEqual(calls.find((call) => call.executeScript).executeScript, {
    target: { tabId: 15 },
    files: Array.from(productCalibration.CONTENT_BRIDGE_FILES)
  });
});

test("M4-A.5 service worker rejects stale product calibration results", async () => {
  const { documentRef } = makeProductDataFixture();
  const report = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  const { chromeApi } = createDownloadChromeForProductCalibration({ report });
  chromeApi.tabs.get = (_tabId, callback) => {
    callback({ id: 15, windowId: 2, title: "匿名商品", url: "https://item.taobao.com/item.htm?id=9999" });
  };
  await assert.rejects(
    () => serviceWorker.calibrateCurrentProductDataTab(chromeApi),
    (error) => error.code === "STALE_SCAN_RESULT"
  );
});

test("M4-A.5 product calibration and trusted data exports use downloads and privacy validation", async () => {
  const { documentRef } = makeProductDataFixture();
  const calibrationReport = productCalibration.buildCalibrationReport(documentRef, { href: documentRef.baseURI }, { now: new Date("2026-08-12T00:00:00Z") });
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({ report: calibrationReport });
  const calibrationDownload = await serviceWorker.downloadProductDataCalibrationReport({
    type: serviceWorker.PRODUCT_DATA_CALIBRATION_EXPORT_MESSAGE_TYPE,
    report: calibrationReport
  }, chromeApi);
  assert.equal(calibrationDownload.ok, true);
  assert.match(calibrationDownload.filename, /product-data-calibration-\d+\.json$/);

  const trusted = productContract.normalizeProductDataSnapshot({
    platform: "TAOBAO",
    pageUrl: documentRef.baseURI,
    availability: productContract.SECTION_STATUS.READY,
    sections: {
      productInfo: {
        status: productContract.SECTION_STATUS.READY,
        reasonCode: "FIXTURE_READY",
        fields: { title: "匿名商品", currentPrice: "88" }
      }
    }
  });
  const productReport = productContract.buildProductDataExport(trusted).report;
  const productDownload = await serviceWorker.downloadProductDataReport({
    type: serviceWorker.PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
    report: productReport
  }, chromeApi);
  assert.equal(productDownload.ok, true);
  assert.match(productDownload.filename, /product-data-\d+\.json$/);
  assert.equal(calls.filter((call) => call.download).length, 2);
  assert.equal(JSON.stringify(calls.map((call) => call.download)).includes("token=hidden"), false);
});


test("M4-B service worker collects visible Taobao product data and downloads versioned JSON", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag" },
    { now: new Date("2026-08-13T01:02:03Z") }
  );
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag",
    visibleReport,
    firstPingMissing: false
  });

  const collected = await serviceWorker.collectCurrentVisibleProductDataTab(chromeApi);
  assert.equal(collected.ok, true);
  assert.equal(collected.report.schema_version, productContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION);
  assert.equal(collected.report.product_url, "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag");
  assert.equal(collected.productId, "1000123");
  assert.equal(calls.some((call) => call.sendMessage?.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE), true);
  assert.equal(calls.some((call) => call.sendMessage?.type === productCalibration.COLLECT_MESSAGE_TYPE), false);
  assert.equal(calls.some((call) => call.executeScript), false);

  const downloaded = await serviceWorker.downloadProductDataReport({
    type: serviceWorker.PRODUCT_DATA_EXPORT_MESSAGE_TYPE,
    report: collected.report
  }, chromeApi);
  assert.equal(downloaded.ok, true);
  assert.match(downloaded.filename, /taobao-product-1000123-\d+\.json$/);
  const download = calls.find((call) => call.download)?.download;
  assert.ok(download);
  assert.equal(decodeURIComponent(download.url).includes("spm=tracking"), true);
});

test("M6-A.R2 visible collection rejects a same-product raw URL mismatch", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123&spm=new-page" }
  );
  const { chromeApi } = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123&spm=old-page",
    visibleReport,
    firstPingMissing: false
  });

  await assert.rejects(
    () => serviceWorker.collectCurrentVisibleProductDataTab(chromeApi),
    (error) => error.code === "STALE_SCAN_RESULT"
  );
});

test("M4-C.3BR2 visible product data bridge reconnects with bounded retry", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 4 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({
    visibleReport,
    missingPingCount: 2
  });
  const delays = [];

  const collected = await serviceWorker.collectCurrentVisibleProductDataTab(chromeApi, {
    bridgeRetryDelaysMs: [0, 250, 500],
    sleep: async (delay) => { delays.push(delay); }
  });

  assert.equal(collected.ok, true);
  assert.equal(collected.report.product_id, "1000123");
  assert.deepEqual(delays, [250]);
  assert.equal(calls.filter((call) => call.executeScript).length, 1);
  assert.deepEqual(
    calls.filter((call) => call.sendMessage).map((call) => call.sendMessage.type),
    [
      productCalibration.PING_MESSAGE_TYPE,
      productCalibration.PING_MESSAGE_TYPE,
      productCalibration.PING_MESSAGE_TYPE,
      productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE
    ]
  );
});

test("M4-C.2 service worker saves live visible Taobao payload to fixed loopback endpoint", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag" }
  );
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123&spm=tracking#frag",
    visibleReport,
    firstPingMissing: false
  });
  const fetchCalls = [];
  const saved = await serviceWorker.saveCurrentVisibleProductToLocalSystem(chromeApi, {
    timeoutMs: 0,
    fetchFn: async (url, request) => {
      fetchCalls.push({ url, request });
      return {
        ok: true,
        status: 200,
        json: async () => acceptedLocalSystemResponse({ created: true })
      };
    }
  });

  assert.equal(saved.ok, true);
  assert.equal(saved.created, true);
  assert.equal(saved.message, "已保存到本机系统");
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].url, serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL);
  assert.equal(fetchCalls[0].request.method, "POST");
  assert.equal(fetchCalls[0].request.credentials, "omit");
  assert.equal(fetchCalls[0].request.headers["Content-Type"], "application/json");
  assert.equal(Object.prototype.hasOwnProperty.call(fetchCalls[0].request.headers, "Authorization"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(fetchCalls[0].request.headers, "Cookie"), false);
  assert.deepEqual(JSON.parse(fetchCalls[0].request.body), visibleReport);
  assert.equal(calls.some((call) => call.sendMessage?.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE), true);
  assert.equal(calls.some((call) => call.download), false);

  let heartbeatBody = null;
  await serviceWorker.sendConnectorHeartbeat({
    fetchFn: async (_url, init) => {
      heartbeatBody = JSON.parse(init.body);
      return { ok: true, json: async () => ({ status: "accepted", connector: { status: "connected" } }) };
    }
  });
  assert.equal(heartbeatBody.taobao_status, "AVAILABLE");
});

test("M4-C.2 service worker handles idempotent, failed and stale local-system saves fail-closed", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const noChange = await serviceWorker.postTaobaoVisibleProductToLocalSystem(visibleReport, {
    timeoutMs: 0,
    fetchFn: async () => ({
      ok: true,
      status: 200,
      json: async () => acceptedLocalSystemResponse({ created: false })
    })
  });
  assert.equal(noChange.created, false);
  assert.equal(noChange.message, "数据没有变化，本机系统中已存在");

  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(visibleReport, {
      timeoutMs: 0,
      fetchFn: async () => { throw new TypeError("connect ECONNREFUSED"); }
    }),
    "LOCAL_SYSTEM_UNAVAILABLE",
    /本机工作台未启动，请先启动商海观澜/
  );
  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(visibleReport, {
      timeoutMs: 0,
      fetchFn: async () => {
        const error = new Error("aborted");
        error.name = "AbortError";
        throw error;
      }
    }),
    "LOCAL_SYSTEM_TIMEOUT",
    /响应超时/
  );
  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(visibleReport, {
      timeoutMs: 0,
      fetchFn: async () => ({ ok: false, status: 500, json: async () => ({}) })
    }),
    "LOCAL_SYSTEM_HTTP_ERROR",
    /HTTP 500/
  );
  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(visibleReport, {
      timeoutMs: 0,
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ status: "accepted", created: true }) })
    }),
    "LOCAL_SYSTEM_INVALID_RESPONSE",
    /返回格式无效/
  );

  let oversizedFetchCalls = 0;
  const oversized = JSON.parse(JSON.stringify(visibleReport));
  oversized.product.title = "ANON_OVERSIZED_".repeat(6000);
  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(oversized, {
      timeoutMs: 0,
      fetchFn: async () => {
        oversizedFetchCalls += 1;
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse() };
      }
    }),
    "LOCAL_SYSTEM_PAYLOAD_TOO_LARGE"
  );
  assert.equal(oversizedFetchCalls, 0);

  let sensitiveFetchCalls = 0;
  const sensitive = { ...visibleReport, Cookie: "SHOULD_NOT_SEND" };
  await assertRejectsWithCode(
    () => serviceWorker.postTaobaoVisibleProductToLocalSystem(sensitive, {
      timeoutMs: 0,
      fetchFn: async () => {
        sensitiveFetchCalls += 1;
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse() };
      }
    }),
    "LOCAL_SYSTEM_INVALID_PAYLOAD"
  );
  assert.equal(sensitiveFetchCalls, 0);

  const staleChrome = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123",
    visibleReport,
    firstPingMissing: false
  });
  await assertRejectsWithCode(
    () => serviceWorker.saveCurrentVisibleProductToLocalSystem(staleChrome.chromeApi, {
      timeoutMs: 0,
      fetchFn: async () => {
        staleChrome.setTabUrl("https://item.taobao.com/item.htm?id=2000456");
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse() };
      }
    }),
    "STALE_SCAN_RESULT"
  );

  const staleQueryChrome = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123&spm=old-page",
    visibleReport: productCalibration.buildVisibleProductExportReport(
      makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
      { href: "https://item.taobao.com/item.htm?id=1000123&spm=old-page" }
    ),
    firstPingMissing: false
  });
  await assertRejectsWithCode(
    () => serviceWorker.saveCurrentVisibleProductToLocalSystem(staleQueryChrome.chromeApi, {
      timeoutMs: 0,
      fetchFn: async () => {
        staleQueryChrome.setTabUrl("https://item.taobao.com/item.htm?id=1000123&spm=new-page");
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse() };
      }
    }),
    "STALE_SCAN_RESULT"
  );
});

test("M4-C.2 Side Panel sends only the local-system save message to the service worker", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const messages = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        messages.push(message);
        callback({ ok: true, report: visibleReport, created: true });
      }
    }
  };

  const response = await sidePanel.saveTaobaoProductToLocalSystem(chromeApi);

  assert.equal(response.ok, true);
  assert.deepEqual(messages, [{ type: sidePanel.LOCAL_SYSTEM_SAVE_MESSAGE_TYPE }]);
});

test("M4-B Side Panel export requests fresh visible product data and rejects stale results", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, nestedTitleCluster: true, nestedPriceCluster: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, paramCount: 5 }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const calls = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataCalibrationExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-13/product-data-calibration-20260813000000.json" }),
    productDataVisibleExportProvider: async () => {
      calls.push("visible");
      return { ok: true, report: visibleReport, tabId: 15 };
    },
    productDataExportProvider: async (report) => {
      calls.push(report.schema_version);
      return { ok: true, filename: "competitor-images/2026-08-13/taobao-product-1000123-20260813010203.json" };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await instance.scan();
  const exported = await instance.exportProductData();
  assert.equal(exported.ok, true);
  assert.deepEqual(calls, ["visible", "visible", productContract.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION]);

  const staleCalls = [];
  const staleReport = { ...visibleReport, product_id: "2000456", product_url: "https://item.taobao.com/item.htm?id=2000456" };
  const stale = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: staleReport, tabId: 15 }),
    productDataExportProvider: async () => {
      staleCalls.push("download");
      return { ok: true };
    }
  });
  stale.mount(rootElement);
  stale.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  stale.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  stale.state.assistant.routeBusy = false;
  stale.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await stale.scan();
  assert.equal(await stale.exportProductData(), null);
  assert.deepEqual(staleCalls, []);
});

test("M4-B.1 Side Panel renders current visible Taobao product data from the live export payload", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      promotionalPriceStructure: true,
      currentPriceDisplay: "当前价 ¥88 起",
      originalPriceDisplay: "优惠前 ¥120",
      salesDisplay: "已售 800+",
      promotionTexts: ["已享受: 匿名优惠", "店铺满减"],
      paramPairs: [
        { layout: "emphasis-name-in-subtitle", name: "参数名A", value: "参数值A" },
        { layout: "general-name-in-title", name: "参数名B", value: "参数值B" }
      ],
      multipleReviewContents: ["匿名评论A", "匿名评论B"]
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product.title = "匿名标题 <img src=x onerror=alert(1)>";
  visibleReport.product.store_display = "匿名店铺";

  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const productPanel = findByRenderedId(rootElement, "project012-product-data-panel");
  const panelText = renderedNodeText(productPanel);
  assert.match(panelText, /当前商品数据/);
  assert.match(panelText, /匿名标题 <img src=x onerror=alert\(1\)>/);
  assert.match(panelText, /店铺：匿名店铺/);
  assert.match(panelText, /当前价 ¥88 起/);
  assert.match(panelText, /优惠前 ¥120/);
  assert.match(panelText, /已售 800\+/);
  assert.match(panelText, /已享受: 匿名优惠/);
  assert.match(panelText, /店铺满减/);
  assert.match(panelText, /参数名A：参数值A/);
  assert.match(panelText, /参数名B：参数值B/);
  assert.match(panelText, /页面显示 2 条可见评价/);
  assert.match(panelText, /匿名评论A/);
  assert.match(panelText, /匿名评论B/);
  assert.doesNotMatch(panelText, /DOM|XPath|opaqueTextFingerprint|ItemTitle--AaBbCc12|selector_contract_version|candidateResolution/);
  assert.equal(findAllByClass(productPanel, "visible-product-title")[0].children.length, 0);
  assert.equal(findAllByClass(productPanel, "visible-product-price-current").length, 1);
  assert.equal(findAllByClass(productPanel, "visible-product-price-original").length, 1);
  assert.equal(findAllByClass(productPanel, "visible-product-status-chip").length, 2);
  assert.equal(findAllByClass(productPanel, "visible-product-promotion-list").length, 1);
  assert.equal(findAllByClass(productPanel, "visible-product-param-name").length, 2);
  assert.equal(findAllByClass(productPanel, "visible-product-param-value").length, 2);
});

test("M4-B.1R Side Panel keeps product data main surface clean and moves diagnostics to technical details", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({
      nestedRoot: true,
      promotionalPriceStructure: true,
      paramPairs: [
        { layout: "emphasis-name-in-subtitle", name: "参数名A", value: "参数值A" }
      ],
      multipleReviewContents: ["匿名评论A"]
    }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const calls = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataCalibrationExportProvider: async (report) => {
      calls.push(report.reportType);
      return { ok: true, filename: "competitor-images/2026-08-14/product-data-calibration-20260814000000.json" };
    },
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataExportProvider: async () => ({ ok: true, filename: "competitor-images/2026-08-14/taobao-product-1000123-20260814000000.json" })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const productPanel = findByRenderedId(rootElement, "project012-product-data-panel");
  const productPanelText = renderedNodeText(productPanel);
  const mainSummaries = findAllByTag(productPanel, "summary").map(renderedNodeText);
  assert.deepEqual(mainSummaries, ["当前商品数据"]);
  assert.match(productPanelText, /导出商品数据/);
  assert.match(productPanelText, /参数名A：参数值A/);
  assert.match(productPanelText, /当前可见评论/);
  assert.match(productPanelText, /匿名评论A/);
  assert.doesNotMatch(productPanelText, /商品相关|淘宝候选定位诊断|导出校准证据|候选方案版本|仅为候选定位诊断/);

  const technicalDetails = findAllByClass(rootElement, "advanced-actions")[0];
  const technicalText = renderedNodeText(technicalDetails);
  assert.match(technicalText, /技术详情/);
  assert.match(technicalText, /淘宝候选定位诊断/);
  assert.match(technicalText, /导出校准证据/);
  assert.match(technicalText, /候选方案版本/);
  assert.match(technicalText, /仅为候选定位诊断，不是正式商品数据/);
  assert.equal(findAllByClass(technicalDetails, "advanced-diagnostics-section").length, 1);

  await instance.exportProductDataCalibrationEvidence();
  assert.deepEqual(calls, [productCalibration.REPORT_TYPE]);
  const exported = await instance.exportProductData();
  assert.equal(exported.ok, true);
});

test("M4-B.1 Side Panel shows explicit null and empty review states", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, emptyReviews: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product.store_display = null;
  visibleReport.product.original_price_display = null;
  visibleReport.product.sales_display = null;
  visibleReport.product.promotion_texts = [];
  visibleReport.reviews = { state: "PRESENT_EMPTY", summary_display: null, visible_contents: [] };

  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const text = safeRenderedText(rootElement);
  assert.match(text, /店铺：页面未显示/);
  assert.match(text, /原价[\s\S]*页面未显示/);
  assert.match(text, /销量[\s\S]*页面未显示/);
  assert.match(text, /优惠信息[\s\S]*页面未显示/);
  assert.match(text, /页面暂无评价/);
});

test("M4-B.1 Side Panel display and export use the same live visible product payload path", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const firstReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, multipleReviewContents: ["首次评论"] }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  firstReport.product.title = "首次展示标题";
  const secondReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true, multipleReviewContents: ["导出评论"] }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  secondReport.product.title = "导出实时标题";
  const visibleCalls = [];
  let downloadedReport = null;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => {
      visibleCalls.push("visible");
      return { ok: true, report: visibleCalls.length === 1 ? firstReport : secondReport, tabId: 15 };
    },
    productDataExportProvider: async (report) => {
      downloadedReport = report;
      return { ok: true, filename: "competitor-images/2026-08-14/taobao-product-1000123-20260814000000.json" };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  assert.match(safeRenderedText(rootElement), /首次展示标题/);
  const exported = await instance.exportProductData();

  assert.equal(exported.ok, true);
  assert.equal(downloadedReport, secondReport);
  assert.deepEqual(visibleCalls, ["visible", "visible"]);
  assert.equal(instance.state.visibleProductReport, secondReport);
  assert.match(safeRenderedText(rootElement), /导出实时标题/);
});

test("M4-C.2 Side Panel enables manual local save only after visible product data is ready", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "本机保存商品"
  });
  let localSaveCalls = 0;
  const localSaveRequests = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataLocalSystemSaveProvider: async (request) => {
      localSaveCalls += 1;
      localSaveRequests.push(request);
      return { ok: true, report: visibleReport, tabId: 15, productId: "1000123", created: true };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  instance.render();

  let saveButton = findButtonByText(rootElement, "保存到本机系统");
  assert.ok(saveButton);
  assert.equal(saveButton.disabled, true);
  assert.equal(localSaveCalls, 0);

  await instance.scan();
  saveButton = findButtonByText(rootElement, "保存到本机系统");
  assert.equal(saveButton.disabled, false);
  assert.equal(localSaveCalls, 0);

  const saved = await instance.saveProductDataToLocalSystem();

  assert.equal(saved.ok, true);
  assert.equal(localSaveCalls, 1);
  assert.equal(localSaveRequests[0].productId, "1000123");
  assert.match(safeRenderedText(rootElement), /已保存到本机系统/);
  assert.match(safeRenderedText(rootElement), /本机保存商品/);
});

test("M4-C.2 Side Panel keeps local save disabled on unsupported pages", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument("https://example.com/plain-page");
  let localSaveCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => ({
      ...imageScanCollection("https://example.com/plain-page"),
      platform: { platform: "GENERIC", hostname: "example.com" },
      mode: "通用页面扫描"
    }),
    productDataLocalSystemSaveProvider: async () => {
      localSaveCalls += 1;
      return { ok: true };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  const saveButton = findButtonByText(rootElement, "保存到本机系统");

  assert.ok(saveButton);
  assert.equal(saveButton.disabled, true);
  assert.equal(localSaveCalls, 0);
  assert.match(safeRenderedText(rootElement), /仅支持已读取的淘宝商品页|商品数据读取完成后可保存到本机系统/);
});

test("M4-C.2 Side Panel prevents double-click saves and rejects stale local save responses", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "双击保存商品"
  });
  const saveResponse = deferred();
  let localSaveCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataLocalSystemSaveProvider: async () => {
      localSaveCalls += 1;
      return saveResponse.promise;
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  const firstSave = instance.saveProductDataToLocalSystem();
  const secondSave = await instance.saveProductDataToLocalSystem();
  await flushAsyncTurns();
  assert.equal(localSaveCalls, 1);
  assert.deepEqual(secondSave, { ok: false, code: "LOCAL_SYSTEM_SAVE_IN_FLIGHT" });
  assert.match(safeRenderedText(rootElement), /正在保存/);
  saveResponse.resolve({ ok: true, report: visibleReport, tabId: 15, productId: "1000123", created: false });
  const saved = await firstSave;
  assert.equal(saved.ok, true);
  assert.match(safeRenderedText(rootElement), /数据没有变化，本机系统中已存在/);

  const staleResponse = deferred();
  const stale = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataLocalSystemSaveProvider: async () => staleResponse.promise
  });
  stale.mount(rootElement);
  stale.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  stale.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  stale.state.assistant.routeBusy = false;
  stale.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await stale.scan();
  const staleSave = stale.saveProductDataToLocalSystem();
  await flushAsyncTurns();
  stale.clearResults();
  staleResponse.resolve({ ok: true, report: visibleReport, tabId: 15, productId: "1000123", created: true });
  assert.equal(await staleSave, null);
  assert.doesNotMatch(safeRenderedText(rootElement), /已保存到本机系统/);
});

test("M4-C.2 local save failure preserves display and export, then allows manual retry", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "失败后仍可展示商品"
  });
  let localSaveCalls = 0;
  let exportCalls = 0;
  let downloadedReport = null;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataExportProvider: async (report) => {
      exportCalls += 1;
      downloadedReport = report;
      return { ok: true, filename: "competitor-images/2026-08-15/taobao-product-1000123-20260815000000.json" };
    },
    productDataLocalSystemSaveProvider: async () => {
      localSaveCalls += 1;
      if (localSaveCalls === 1) {
        throw new Error("本机工作台未启动，请先启动商海观澜");
      }
      return { ok: true, report: visibleReport, tabId: 15, productId: "1000123", created: true };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  assert.match(safeRenderedText(rootElement), /失败后仍可展示商品/);

  assert.equal(await instance.saveProductDataToLocalSystem(), null);
  assert.equal(localSaveCalls, 1);
  assert.match(safeRenderedText(rootElement), /本机工作台未启动，请先启动商海观澜/);
  assert.match(safeRenderedText(rootElement), /失败后仍可展示商品/);

  const exported = await instance.exportProductData();
  assert.equal(exported.ok, true);
  assert.equal(exportCalls, 1);
  assert.equal(downloadedReport, visibleReport);

  const saved = await instance.saveProductDataToLocalSystem();
  assert.equal(saved.ok, true);
  assert.equal(localSaveCalls, 2);
  assert.match(safeRenderedText(rootElement), /已保存到本机系统/);
});

test("M4-B.1 Side Panel clears and rejects stale visible product reports across product changes", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product.title = "应清除标题";
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  assert.match(safeRenderedText(rootElement), /应清除标题/);
  instance.clearResults();
  assert.equal(instance.state.visibleProductReport, null);
  assert.doesNotMatch(safeRenderedText(rootElement), /应清除标题/);

  const staleReport = { ...visibleReport, product_id: "2000456", product_url: "https://item.taobao.com/item.htm?id=2000456" };
  staleReport.product = { ...visibleReport.product, title: "迟到旧商品标题" };
  const stale = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: staleReport, tabId: 15 })
  });
  stale.mount(rootElement);
  stale.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  stale.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  stale.state.assistant.routeBusy = false;
  stale.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await stale.scan();

  assert.equal(stale.state.visibleProductReport, null);
  assert.doesNotMatch(safeRenderedText(rootElement), /迟到旧商品标题/);
});

test("M4-B.1 Side Panel fails closed when visible product read is unavailable", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => {
      throw new Error("冻结合同读取失败");
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  await instance.scan();

  assert.equal(instance.state.visibleProductReport, null);
  assert.match(safeRenderedText(rootElement), /当前页面未读取到商品数据/);
  assert.doesNotMatch(safeRenderedText(rootElement), /ANON_TITLE_ALPHA/);
});

test("M6-A.R2 Side Panel distinguishes incomplete Taobao pages from unsupported pages", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => {
      throw productCalibration.createProductDataCalibrationError(
        "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE",
        "当前淘宝页面信息不完整，请从系统打开上次成功采集链接"
      );
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const text = safeRenderedText(rootElement);
  assert.match(text, /当前淘宝页面信息不完整，请从系统打开上次成功采集链接/);
  assert.doesNotMatch(text, /当前页面未读取到商品数据/);
});

test("M4-B.1R1 Side Panel renders visible product data before image scan resolves", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "优先展示商品数据"
  });
  const imageScan = deferred();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScan.promise,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  const scanPromise = instance.scan();
  await flushAsyncTurns();

  let text = safeRenderedText(rootElement);
  assert.match(text, /优先展示商品数据/);
  assert.match(text, /商品数据已读取/);
  assert.doesNotMatch(text, /商品数据未校准/);
  assert.equal(instance.state.candidates.length, 0);

  imageScan.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=1000123"));
  await scanPromise;
  text = safeRenderedText(rootElement);
  assert.match(text, /图片素材 1/);
  assert.match(text, /优先展示商品数据/);
});

test("M4-B.1R2 Side Panel sends image scan before product data reads to preserve fast path", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "图片优先路径商品"
  });
  const events = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      events.push("image-scan");
      return imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
    },
    productDataCalibrationProvider: async () => {
      events.push("product-calibration");
      return { ok: true, report: calibrationReport, tabId: 15 };
    },
    productDataVisibleExportProvider: async () => {
      events.push("visible-product");
      return { ok: true, report: visibleReport, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan({ force: true });

  assert.equal(events[0], "image-scan");
  assert.equal(events.filter((event) => event === "image-scan").length, 1);
  assert.equal(events.filter((event) => event === "product-calibration").length, 1);
  assert.equal(events.filter((event) => event === "visible-product").length, 1);
  assert.match(safeRenderedText(rootElement), /图片素材 1/);
  assert.match(safeRenderedText(rootElement), /图片优先路径商品/);
});

test("M4-B.1R3 visible product read is not blocked by calibration diagnostics", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "R3 visible product first"
  });
  const calibration = deferred();
  const imageScan = deferred();
  const events = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      events.push("image-scan");
      return imageScan.promise;
    },
    productDataCalibrationProvider: async () => {
      events.push("product-calibration");
      return calibration.promise;
    },
    productDataVisibleExportProvider: async () => {
      events.push("visible-product");
      return { ok: true, report: visibleReport, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  const scanPromise = instance.scan({ force: true });
  await flushAsyncTurns();

  assert.deepEqual(events.slice(0, 2), ["image-scan", "visible-product"]);
  if (events.includes("product-calibration")) {
    assert.ok(events.indexOf("visible-product") < events.indexOf("product-calibration"));
  }
  assert.equal(instance.state.visibleProductReport, visibleReport);
  assert.match(safeRenderedText(rootElement), /R3 visible product first/);
  assert.match(safeRenderedText(rootElement), /商品数据已读取/);

  imageScan.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=1000123"));
  await flushAsyncTurns();
  calibration.resolve({ ok: true, report: calibrationReport, tabId: 15 });
  await scanPromise;
});

test("M4-B.1R1 product data failure does not block image scan results", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport } = createTaobaoProductCalibrationAndVisibleReports();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => imageScanCollection("https://item.taobao.com/item.htm?id=1000123"),
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => {
      throw new Error("只读商品数据读取失败");
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const text = safeRenderedText(rootElement);
  assert.equal(instance.state.candidates.length, 1);
  assert.match(text, /图片素材 1/);
  assert.match(text, /当前页面未读取到商品数据/);
  assert.doesNotMatch(text, /商品数据未校准/);
});

test("M4-B.1R1 image scan failure does not block visible product data display", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "图片失败仍显示商品"
  });
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      throw new Error("图片扫描失败");
    },
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 })
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();

  const text = safeRenderedText(rootElement);
  assert.equal(instance.state.candidates.length, 0);
  assert.match(text, /图片失败仍显示商品/);
  assert.match(text, /商品数据已读取/);
  assert.match(text, /图片扫描失败/);
});

test("M4-B.1R1 duplicate automatic scans coalesce while product tab switching does not restart scan", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "合并扫描商品"
  });
  const imageScan = deferred();
  let imageCalls = 0;
  let calibrationCalls = 0;
  let visibleCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      imageCalls += 1;
      return imageScan.promise;
    },
    productDataCalibrationProvider: async () => {
      calibrationCalls += 1;
      return { ok: true, report: calibrationReport, tabId: 15 };
    },
    productDataVisibleExportProvider: async () => {
      visibleCalls += 1;
      return { ok: true, report: visibleReport, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.activeTabId = 15;

  const first = instance.requestScan().promise;
  const second = instance.requestScan().promise;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  instance.render();
  await flushAsyncTurns();

  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 1);
  assert.match(safeRenderedText(rootElement), /合并扫描商品/);

  imageScan.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=1000123"));
  await Promise.all([first, second]);
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 1);
});

test("M4-B.1R2 duplicate automatic scans coalesce even while page status is pending", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "预检合并商品"
  });
  const pageStatus = deferred();
  const imageScan = deferred();
  let pageStatusCalls = 0;
  let imageCalls = 0;
  let calibrationCalls = 0;
  let visibleCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => {
      pageStatusCalls += 1;
      return pageStatus.promise;
    },
    scanProvider: async () => {
      imageCalls += 1;
      return imageScan.promise;
    },
    productDataCalibrationProvider: async () => {
      calibrationCalls += 1;
      return { ok: true, report: calibrationReport, tabId: 15 };
    },
    productDataVisibleExportProvider: async () => {
      visibleCalls += 1;
      return { ok: true, report: visibleReport, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.activeTabId = 15;

  const first = instance.requestScan().promise;
  const second = instance.requestScan().promise;
  await flushAsyncTurns();
  assert.equal(pageStatusCalls, 1);
  assert.equal(imageCalls, 0);
  assert.equal(calibrationCalls, 0);
  assert.equal(visibleCalls, 0);

  pageStatus.resolve({ ok: true, pageType: "TAOBAO_PRODUCT", platform: "TAOBAO", calibrationState: "NOT_APPLICABLE" });
  await flushAsyncTurns();
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 1);

  imageScan.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=1000123"));
  await Promise.all([first, second]);
  assert.equal(pageStatusCalls, 1);
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 1);
  assert.match(safeRenderedText(rootElement), /预检合并商品/);
});

test("M4-B.1R2 duplicate automatic scans coalesce after image scan resolves tab identity", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({
    title: "图片先回填商品"
  });
  const visibleProduct = deferred();
  let imageCalls = 0;
  let calibrationCalls = 0;
  let visibleCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      imageCalls += 1;
      return imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
    },
    productDataCalibrationProvider: async () => {
      calibrationCalls += 1;
      return { ok: true, report: calibrationReport, tabId: 15 };
    },
    productDataVisibleExportProvider: async () => {
      visibleCalls += 1;
      const report = await visibleProduct.promise;
      return { ok: true, report, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.activeTabId = null;

  const first = instance.requestScan().promise;
  await flushAsyncTurns();
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 0);
  assert.equal(visibleCalls, 1);
  assert.equal(instance.state.activeTabId, 15);

  const second = instance.requestScan().promise;
  await flushAsyncTurns();
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 0);
  assert.equal(visibleCalls, 1);

  visibleProduct.resolve(visibleReport);
  await Promise.all([first, second]);
  assert.equal(imageCalls, 1);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 1);
  assert.match(safeRenderedText(rootElement), /图片先回填商品/);
});

test("M4-B.1R2 Side Panel scan scheduling has no unconditional long delay or full-page observer", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const start = source.indexOf("function scan(scanOptions = {})");
  const end = source.indexOf("async function requestAutoscanPermission", start);
  assert.ok(start > 0);
  assert.ok(end > start);
  const scanSchedulingSource = source.slice(start, end);

  assert.doesNotMatch(scanSchedulingSource, /setTimeout\s*\(/);
  assert.doesNotMatch(scanSchedulingSource, /setInterval\s*\(/);
  assert.doesNotMatch(scanSchedulingSource, /MutationObserver/);
  assert.doesNotMatch(scanSchedulingSource, /requestIdleCallback\s*\(/);
  assert.doesNotMatch(scanSchedulingSource, /await\s+new\s+Promise/);
});

test("M4-B.1R1 manual rescan forces refresh and rejects late old product result", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const firstReports = createTaobaoProductCalibrationAndVisibleReports({
    productId: "1000123",
    title: "迟到旧商品",
    href: "https://item.taobao.com/item.htm?id=1000123"
  });
  const secondReports = createTaobaoProductCalibrationAndVisibleReports({
    productId: "2000456",
    title: "强制重扫商品",
    href: "https://item.taobao.com/item.htm?id=2000456"
  });
  const firstImage = deferred();
  const secondImage = deferred();
  const firstVisible = deferred();
  const secondVisible = deferred();
  let imageCalls = 0;
  let calibrationCalls = 0;
  let visibleCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      imageCalls += 1;
      return imageCalls === 1 ? firstImage.promise : secondImage.promise;
    },
    productDataCalibrationProvider: async () => {
      calibrationCalls += 1;
      const reports = calibrationCalls === 1 ? firstReports : secondReports;
      return { ok: true, report: reports.calibrationReport, tabId: 15 };
    },
    productDataVisibleExportProvider: async () => {
      visibleCalls += 1;
      const report = visibleCalls === 1 ? await firstVisible.promise : await secondVisible.promise;
      return { ok: true, report, tabId: 15 };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  const oldScan = instance.scan();
  await flushAsyncTurns();
  const forcedScan = instance.scan({ force: true });
  await flushAsyncTurns();
  secondVisible.resolve(secondReports.visibleReport);
  secondImage.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=2000456"));
  await forcedScan;
  firstVisible.resolve(firstReports.visibleReport);
  firstImage.resolve(imageScanCollection("https://item.taobao.com/item.htm?id=1000123"));
  await oldScan;

  const text = safeRenderedText(rootElement);
  assert.equal(imageCalls, 2);
  assert.equal(calibrationCalls, 1);
  assert.equal(visibleCalls, 2);
  assert.match(text, /强制重扫商品/);
  assert.doesNotMatch(text, /迟到旧商品/);
  assert.equal(instance.state.visibleProductReport.product_id, "2000456");
});

test("M4-B Side Panel exposes calibration evidence and enables local visible product export", async () => {
  const rootElement = {
    tagName: "DIV",
    children: [],
    className: "",
    hidden: false,
    textContent: "",
    attributes: new Map(),
    append(...items) { items.forEach((item) => { item.parentNode = this; this.children.push(item); }); },
    appendChild(item) { this.append(item); return item; },
    replaceChildren(...items) { this.children = []; this.append(...items); },
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.get(name) || null; },
    removeAttribute(name) { this.attributes.delete(name); },
    querySelectorAll(selector) {
      const result = [];
      function visit(node) {
        for (const child of node.children || []) {
          if (selector === "option" && child.tagName === "OPTION") result.push(child);
          visit(child);
        }
      }
      visit(this);
      return result;
    },
    classList: { toggle() {}, add() {}, remove() {} },
    contains() { return false; }
  };
  const documentRef = {
    title: "fixture",
    baseURI: "https://item.taobao.com/item.htm?id=1",
    defaultView: { innerWidth: 1280 },
    body: rootElement,
    activeElement: null,
    createElement(tagName) {
      const node = Object.create(rootElement);
      node.tagName = tagName.toUpperCase();
      node.children = [];
      node.className = "";
      node.textContent = "";
      node.hidden = false;
      node.attributes = new Map();
      node.listeners = new Map();
      node.style = {};
      node.addEventListener = (type, listener) => {
        const listeners = node.listeners.get(type) || [];
        listeners.push(listener);
        node.listeners.set(type, listeners);
      };
      node.dispatch = (type) => {
        for (const listener of node.listeners.get(type) || []) listener({ type, target: node, preventDefault() {}, stopPropagation() {} });
      };
      return node;
    },
    addEventListener() {}
  };
  const calls = [];
  const calibrationReport = productCalibration.buildCalibrationReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, inheritedStoreMarker: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    productDataCalibrationProvider: async () => ({ report: calibrationReport }),
    productDataCalibrationExportProvider: async (report) => {
      calls.push(report.reportType);
      return { ok: true, filename: "competitor-images/2026-08-12/product-data-calibration-20260812000000.json" };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;
  instance.render();
  const productPanel = findByRenderedId(rootElement, "project012-product-data-panel");
  let productPanelText = renderedNodeText(productPanel);
  let technicalText = renderedNodeText(findAllByClass(rootElement, "advanced-actions")[0]);
  assert.match(productPanelText, /导出商品数据/);
  assert.doesNotMatch(productPanelText, /导出校准证据|淘宝候选定位诊断|仅为候选定位诊断/);
  assert.match(technicalText, /导出校准证据/);
  assert.match(technicalText, /淘宝候选定位诊断/);
  assert.match(technicalText, /仅为候选定位诊断，不是正式商品数据/);
  assert.doesNotMatch(technicalText, /扫描当前商品页/);
  assert.equal(sidebar.hasTrustedProductData(instance.state.productData), false);
  await instance.exportProductDataCalibrationEvidence();
  assert.deepEqual(calls, [productCalibration.REPORT_TYPE]);
  productPanelText = renderedNodeText(productPanel);
  technicalText = renderedNodeText(findAllByClass(rootElement, "advanced-actions")[0]);
  assert.doesNotMatch(productPanelText, /商品主体|商品标题|商品价格|隐私检查|候选方案版本/);
  assert.match(technicalText, /商品主体/);
  assert.match(technicalText, /商品标题/);
  assert.match(technicalText, /商品价格/);
  assert.match(technicalText, /隐私检查/);
  assert.match(technicalText, /商品数据/);
  assert.match(technicalText, /可导出/);
  assert.doesNotMatch(technicalText, /ANON_TITLE_ALPHA|ANON_PARAM_VALUE|ANON_REVIEW_BODY|opaqueTextFingerprint|ItemTitle--AaBbCc12/);
});

function taobaoImageUploadCandidates() {
  return [
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", classificationSource: "adapter" },
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-generic.png", category: "MAIN", classificationSource: "generic-fallback" },
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/detail-a.png", category: "DETAIL", classificationSource: "adapter" },
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/sku-a.png", category: "OTHER", productImageCategory: "sku", classificationSource: "adapter" },
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/other-a.png", category: "OTHER", classificationSource: "adapter" },
    { absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", classificationSource: "adapter" }
  ];
}

test("M4-C.3B explicit image import modes keep reliable scope and manual selection separate", () => {
  const selected = new Set([
    "https://img.alicdn.com/imgextra/i1/main-generic.png",
    "https://img.alicdn.com/imgextra/i1/other-a.png"
  ]);
  const state = {
    candidates: taobaoImageUploadCandidates(),
    selected,
    productImageImportMode: sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY
  };

  assert.deepEqual(sidebar.buildProductImageUploadQueue(state).map((item) => item.source_url), [
    "https://img.alicdn.com/imgextra/i1/main-a.png"
  ]);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(state, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_SKU).map((item) => item.category), ["main", "sku"]);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(state, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL).map((item) => item.category), ["main", "detail"]);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(state, sidebar.PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT).map((item) => item.category), ["main", "detail", "sku", "other"]);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(state, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MANUAL).map((item) => item.category), ["main", "other"]);
  assert.equal(selected.size, 2);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(state, sidebar.PRODUCT_IMAGE_IMPORT_MODE.NONE), []);
  assert.deepEqual(sidebar.buildProductImageUploadQueue(
    { candidates: [state.candidates[1], state.candidates[2]], selected: new Set() },
    sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY
  ), []);
});

test("M6-A.R2R image import mode defaults to main and detail only", () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  instance.mount(rootElement);

  assert.equal(instance.state.productImageImportMode, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL);
  assert.equal(sidebar.PRODUCT_IMAGE_IMPORT_MODE_LABELS[sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL], "主图 + 详情图（默认）");
  const queue = sidebar.buildProductImageUploadQueue({
    candidates: taobaoImageUploadCandidates(),
    selected: new Set(),
    productImageImportMode: instance.state.productImageImportMode
  });
  assert.deepEqual(queue.map((item) => item.category), ["main", "detail"]);
  assert.equal(queue.some((item) => item.category === "sku"), false);
  assert.equal(queue.some((item) => item.category === "other"), false);
});

test("M6-A.R2R new product scans restore the default without resetting an active manual choice", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const firstImage = deferred();
  let scanCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => {
      scanCalls += 1;
      if (scanCalls === 1) {
        return firstImage.promise;
      }
      return imageScanCollection(documentRef.baseURI);
    }
  });
  instance.mount(rootElement);

  const pendingScan = instance.scan();
  await flushAsyncTurns();
  assert.equal(instance.state.productImageImportMode, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL);
  instance.state.productImageImportMode = sidebar.PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT;
  firstImage.resolve(imageScanCollection(documentRef.baseURI));
  await pendingScan;
  assert.equal(instance.state.productImageImportMode, sidebar.PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT);

  documentRef.baseURI = "https://item.taobao.com/item.htm?id=2000456";
  await instance.scan();
  assert.equal(instance.state.productImageImportMode, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL);
});

test("M4-C.3B Side Panel sends image save requests and forwards progress to the current sidebar instance", async () => {
  const messages = [];
  const listeners = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        messages.push(message);
        callback({ ok: true, report: { product_id: "1000123" }, imageUpload: { total: 0, failedCount: 0 } });
      },
      onMessage: {
        addListener(listener) {
          listeners.push(listener);
        }
      }
    }
  };
  const progressMessages = [];
  sidePanel.state.instance = {
    applyProductImageUploadProgress(message) {
      progressMessages.push(message);
      return true;
    }
  };

  const response = await sidePanel.saveTaobaoProductAndImagesToLocalSystem({
    clientRequestId: "req-1",
    imageImportMode: sidebar.PRODUCT_IMAGE_IMPORT_MODE.MANUAL,
    candidates: [{ source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1 }]
  }, chromeApi);
  sidePanel.registerImageUploadProgressListener(chromeApi);
  listeners[0]({ type: sidePanel.LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE, clientRequestId: "req-1", completed: 1, total: 2 });

  assert.equal(response.ok, true);
  assert.deepEqual(messages, [{
    type: sidePanel.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    clientRequestId: "req-1",
    candidates: [{ source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1 }],
    imageImportMode: sidebar.PRODUCT_IMAGE_IMPORT_MODE.MANUAL
  }]);
  assert.equal(progressMessages.length, 1);
  assert.equal(progressMessages[0].completed, 1);

  await sidePanel.saveTaobaoProductAndImagesToLocalSystem({
    clientRequestId: "req-default",
    candidates: []
  }, chromeApi);
  assert.equal(messages[1].imageImportMode, sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL);
});

test("M4-C.3B product-data UI shows selected image counts, upload progress and failed-image retry", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({ title: "图片上传商品" });
  const collection = imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
  collection.report.candidates = taobaoImageUploadCandidates().slice(0, 3);
  const providerRequests = [];
  const firstSave = deferred();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => collection,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productDataLocalSystemImageSaveProvider: async (request) => {
      providerRequests.push(request);
      if (providerRequests.length === 1) {
        return firstSave.promise;
      }
      return {
        ok: true,
        report: visibleReport,
        tabId: 15,
        productId: "1000123",
        created: true,
        imageUpload: { total: 1, successCount: 1, createdCount: 1, existingCount: 0, failedCount: 0, failures: [] }
      };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  instance.state.productImageImportMode = sidebar.PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY;
  instance.render();
  assert.match(safeRenderedText(rootElement), /保存商品与图片（已选 1 张）/);
  const savePromise = instance.saveProductDataToLocalSystem();
  await flushAsyncTurns();
  assert.equal(providerRequests.length, 1);
  assert.equal(providerRequests[0].candidates.length, 1);
  assert.equal(providerRequests[0].candidates[0].category, "main");
  assert.equal(instance.applyProductImageUploadProgress({ clientRequestId: providerRequests[0].clientRequestId, completed: 1, total: 1 }), true);
  assert.match(safeRenderedText(rootElement), /正在上传图片 1\/1/);
  firstSave.resolve({
    ok: true,
    report: visibleReport,
    tabId: 15,
    productId: "1000123",
    created: true,
    imageUpload: {
      total: 1,
      successCount: 0,
      createdCount: 0,
      existingCount: 0,
      failedCount: 1,
      failures: [{ absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1, status: "failed", code: "IMAGE_FETCH_FAILED", error: "图片获取失败。" }]
    }
  });
  await savePromise;
  assert.match(safeRenderedText(rootElement), /失败 1 张/);
  assert.match(safeRenderedText(rootElement), /重试失败图片/);

  const retried = await instance.saveProductDataToLocalSystem(true);
  assert.equal(retried.ok, true);
  assert.equal(providerRequests.length, 2);
  assert.deepEqual(providerRequests[1].candidates.map((item) => item.source_url), ["https://img.alicdn.com/imgextra/i1/main-a.png"]);
});

test("M4-C.3BR save click requests image permission before runtime save message", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({ title: "图片权限商品" });
  const collection = imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
  collection.report.candidates = taobaoImageUploadCandidates().slice(0, 1);
  const events = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => collection,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productImageCdnPermissionProvider: async (request) => {
      events.push("permission:" + String(request.candidates.length));
      return { granted: true, requested: true, code: "IMAGE_PERMISSION_GRANTED" };
    },
    productDataLocalSystemImageSaveProvider: async (request) => {
      events.push("runtime-save:" + String(request.candidates.length));
      return {
        ok: true,
        report: visibleReport,
        tabId: 15,
        productId: "1000123",
        created: true,
        imageUpload: { total: request.candidates.length, successCount: request.candidates.length, createdCount: request.candidates.length, existingCount: 0, failedCount: 0, failures: [] }
      };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  const button = findAllByClass(rootElement, "product-data-local-save")[0];
  assert.ok(button);
  button.dispatch("click");
  await flushAsyncTurns(8);

  assert.deepEqual(events, ["permission:1", "runtime-save:1"]);
  assert.match(renderedNodeText(findByRenderedId(rootElement, "project012-product-data-panel")), /保存商品与图片/);
});

test("M4-C.3BR permission denial saves product text without uploading images", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({ title: "图片拒绝商品" });
  const collection = imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
  collection.report.candidates = taobaoImageUploadCandidates().slice(0, 1);
  const providerRequests = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => collection,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productImageCdnPermissionProvider: async () => ({ granted: false, requested: true, code: "IMAGE_PERMISSION_DENIED", error: "图片访问权限未授权" }),
    productDataLocalSystemImageSaveProvider: async (request) => {
      providerRequests.push(request);
      return {
        ok: true,
        report: visibleReport,
        tabId: 15,
        productId: "1000123",
        created: true,
        imageUpload: { total: 0, successCount: 0, createdCount: 0, existingCount: 0, failedCount: 0, failures: [] }
      };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  await instance.saveProductDataToLocalSystem();

  assert.equal(providerRequests.length, 1);
  assert.deepEqual(providerRequests[0].candidates, []);
  assert.match(renderedNodeText(findByRenderedId(rootElement, "project012-product-data-panel")), /商品已保存，图片访问权限未授权/);
});

test("M4-C.3BR zero image and no-image mode do not request image permission", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({ title: "无图上传商品" });
  const collection = imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
  collection.report.candidates = taobaoImageUploadCandidates().slice(0, 1);
  let permissionCalls = 0;
  let saveCalls = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => collection,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productImageCdnPermissionProvider: async () => {
      permissionCalls += 1;
      return { granted: true };
    },
    productDataLocalSystemImageSaveProvider: async (request) => {
      saveCalls += 1;
      assert.deepEqual(request.candidates, []);
      return {
        ok: true,
        report: visibleReport,
        tabId: 15,
        productId: "1000123",
        created: true,
        imageUpload: { total: 0, successCount: 0, createdCount: 0, existingCount: 0, failedCount: 0, failures: [] }
      };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  instance.state.productImageImportMode = sidebar.PRODUCT_IMAGE_IMPORT_MODE.NONE;
  await instance.saveProductDataToLocalSystem();

  assert.equal(permissionCalls, 0);
  assert.equal(saveCalls, 1);
});

test("M4-C.3BR retry failed images requests permission from the retry click path", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const { calibrationReport, visibleReport } = createTaobaoProductCalibrationAndVisibleReports({ title: "重试图片权限商品" });
  const collection = imageScanCollection("https://item.taobao.com/item.htm?id=1000123");
  collection.report.candidates = taobaoImageUploadCandidates().slice(0, 1);
  const events = [];
  let saveIndex = 0;
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => collection,
    productDataCalibrationProvider: async () => ({ ok: true, report: calibrationReport, tabId: 15 }),
    productDataVisibleExportProvider: async () => ({ ok: true, report: visibleReport, tabId: 15 }),
    productImageCdnPermissionProvider: async (request) => {
      events.push("permission:" + String(request.candidates.length));
      return { granted: true };
    },
    productDataLocalSystemImageSaveProvider: async (request) => {
      saveIndex += 1;
      events.push("runtime-save:" + String(request.candidates.length));
      return {
        ok: true,
        report: visibleReport,
        tabId: 15,
        productId: "1000123",
        created: true,
        imageUpload: saveIndex === 1
          ? { total: 1, successCount: 0, createdCount: 0, existingCount: 0, failedCount: 1, failures: [{ absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1, code: "IMAGE_FETCH_FAILED", error: "图片获取失败。" }] }
          : { total: 1, successCount: 1, createdCount: 1, existingCount: 0, failedCount: 0, failures: [] }
      };
    }
  });
  instance.mount(rootElement);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.assistant.routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.productTab = sidebar.PRODUCT_WORKBENCH_TAB.DATA;

  await instance.scan();
  await instance.saveProductDataToLocalSystem();
  const retryButton = findAllByClass(rootElement, "product-data-retry-images")[0];
  assert.ok(retryButton);
  retryButton.dispatch("click");
  await flushAsyncTurns(8);

  assert.deepEqual(events, ["permission:1", "runtime-save:1", "permission:1", "runtime-save:1"]);
});

test("M4-C.3BR Side Panel converts closed image upload message ports into stable errors", async () => {
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(_message, callback) {
        this.lastError = { message: "The message port closed before a response was received." };
        callback();
        this.lastError = null;
      }
    }
  };

  await assert.rejects(
    () => sidePanel.saveTaobaoProductAndImagesToLocalSystem({
      clientRequestId: "req-port-closed",
      candidates: [{ source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1 }]
    }, chromeApi),
    (error) => {
      assert.equal(error.code, "IMAGE_UPLOAD_MESSAGE_PORT_CLOSED");
      assert.match(error.message, /图片上传消息通道已关闭/);
      assert.doesNotMatch(error.message, /Unchecked runtime\.lastError/);
      return true;
    }
  );
});

test("M4-C.3BR image permission request lastError becomes a safe permission failure", async () => {
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      request(_options, callback) {
        chromeApi.runtime.lastError = { message: "This function must be called during a user gesture." };
        callback(false);
        chromeApi.runtime.lastError = null;
      }
    }
  };

  const result = await sidePanel.requestTaobaoImageCdnPermissionForUpload({
    candidates: [{ source_url: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "main", sort_order: 1 }]
  }, chromeApi);

  assert.equal(result.granted, false);
  assert.equal(result.code, "IMAGE_PERMISSION_REQUEST_FAILED");
  assert.doesNotMatch(result.error, /user gesture/i);
});

test("M6-R4 RC.2 manual monitoring requests page and image permissions before executing", async () => {
  const grantedOrigins = new Set();
  const permissionRequests = [];
  const runtimeMessages = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        runtimeMessages.push(message);
        callback({ ok: true, status: "SUCCEEDED", userMessage: "监控任务已完成" });
      }
    },
    permissions: {
      contains({ origins }, callback) {
        callback(origins.every((origin) => grantedOrigins.has(origin)));
      },
      request({ origins }, callback) {
        permissionRequests.push(origins.slice());
        origins.forEach((origin) => grantedOrigins.add(origin));
        callback(true);
      }
    }
  };

  const result = await sidePanel.executeManualCollectionTask(chromeApi);

  assert.equal(result.ok, true);
  assert.deepEqual(permissionRequests, [["*://*.taobao.com/*", "https://*.alicdn.com/*"]]);
  assert.deepEqual(runtimeMessages, [{ type: sidePanel.MANUAL_COLLECTION_TASK_MESSAGE_TYPE }]);
});

test("M6-R4 RC.2 denied image permission leaves the monitoring task unclaimed", async () => {
  const pageOrigin = "*://*.taobao.com/*";
  const runtimeMessages = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        runtimeMessages.push(message);
        callback({ ok: true });
      }
    },
    permissions: {
      contains({ origins }, callback) {
        callback(origins.every((origin) => origin === pageOrigin));
      },
      request({ origins }, callback) {
        assert.deepEqual(origins, [sidePanel.TAOBAO_IMAGE_CDN_PERMISSION]);
        callback(false);
      }
    }
  };

  const result = await sidePanel.executeManualCollectionTask(chromeApi);

  assert.deepEqual(result, {
    ok: false,
    code: "IMAGE_PERMISSION_DENIED",
    userMessage: "未获得淘宝图片访问权限"
  });
  assert.deepEqual(runtimeMessages, []);
});

test("M6-R4 RC.2 partial image completion is rendered as a warning instead of a task failure", async () => {
  const { documentRef, rootElement } = createSidebarFixtureDocument();
  const instance = sidebar.createSidebar(documentRef, {}, {
    manualCollectionTaskProvider: async () => ({
      ok: true,
      status: "PARTIAL_IMAGE_FAILURE",
      userMessage: "监控任务完成：已处理 1 条；图片成功 9 张，失败 1 张，可重新入队补采"
    })
  });
  instance.mount(rootElement);

  await instance.executeMonitoringTask();
  instance.render();

  const note = findAllByClass(rootElement, "product-data-task-note")[0];
  assert.match(renderedNodeText(note), /图片成功 9 张，失败 1 张/);
  assert.equal(note.className.includes("is-warning"), true);
  assert.equal(note.className.includes("is-error"), false);
});

test("M4-C.3BR image save listener keeps port open and responds once on fetch failures", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product_id = "1000123";
  const { chromeApi } = createDownloadChromeForProductCalibration({ visibleReport, firstPingMissing: false });
  const listeners = [];
  chromeApi.runtime.onMessage = {
    addListener(listener) {
      listeners.push(listener);
    }
  };
  serviceWorker.registerMessageListener(chromeApi);
  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error("offline receiver");
  };
  const responses = [];
  try {
    const keepOpen = listeners[0]({
      type: serviceWorker.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
      clientRequestId: "req-listener-fail",
      candidates: []
    }, {}, (response) => {
      responses.push(response);
    });
    await flushAsyncTurns(10);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(keepOpen, true);
    assert.equal(responses.length, 1);
    assert.equal(responses[0].ok, false);
    assert.equal(responses[0].code, "LOCAL_SYSTEM_UNAVAILABLE");
  } finally {
    global.fetch = originalFetch;
  }
});

test("M4-C.3BR image upload progress callback reads runtime.lastError", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product_id = "1000123";
  const { chromeApi } = createDownloadChromeForProductCalibration({
    visibleReport,
    firstPingMissing: false,
    permissionContains: true
  });
  let progressCallbackActive = false;
  let progressLastErrorReads = 0;
  Object.defineProperty(chromeApi.runtime, "lastError", {
    configurable: true,
    get() {
      if (progressCallbackActive) {
        progressLastErrorReads += 1;
        return { message: "The message port closed before a response was received." };
      }
      return null;
    },
    set() {}
  });
  chromeApi.runtime.sendMessage = (message, callback) => {
    assert.equal(message.type, serviceWorker.LOCAL_SYSTEM_IMAGE_UPLOAD_PROGRESS_MESSAGE_TYPE);
    progressCallbackActive = true;
    callback();
    progressCallbackActive = false;
  };

  const saved = await serviceWorker.saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, {
    type: serviceWorker.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    clientRequestId: "req-progress-last-error",
    candidates: [{ absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", sort_order: 1 }]
  }, {
    timeoutMs: 0,
    imageTimeoutMs: 0,
    BlobCtor: FakeBlob,
    FormDataCtor: FakeFormData,
    fetchFn: async (url) => {
      if (url.endsWith("/images")) {
        return { ok: true, status: 200, json: async () => ({ status: "accepted", image: { id: 1, created: true } }) };
      }
      if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL) {
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse({ created: true }) };
      }
      return imageBinaryResponse();
    }
  });

  assert.equal(saved.ok, true);
  assert.equal(saved.imageUpload.failedCount, 0);
  assert.ok(progressLastErrorReads >= 1);
});

test("M4-C.3B service worker saves product before multipart image uploads with exact local contract", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product_id = "1000123";
  visibleReport.product_url = "https://item.taobao.com/item.htm?id=1000123";
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({
    url: "https://item.taobao.com/item.htm?id=1000123",
    visibleReport,
    firstPingMissing: false,
    permissionContains: true,
    permissionRequest: true
  });
  const events = [];
  const uploads = [];
  let uploadIndex = 0;
  const saved = await serviceWorker.saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, {
    type: serviceWorker.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    clientRequestId: "req-sw-1",
    candidates: [
      { absoluteUrl: "//img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", sort_order: 1 },
      { absoluteUrl: "https://img.alicdn.com/imgextra/i1/sku-a.png", productImageCategory: "sku", sort_order: 2 },
      { absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", sort_order: 3 }
    ]
  }, {
    timeoutMs: 0,
    imageTimeoutMs: 0,
    imageUploadConcurrency: 1,
    BlobCtor: FakeBlob,
    FormDataCtor: FakeFormData,
    fetchFn: async (url, request = {}) => {
      if (url.endsWith("/images")) {
        events.push("image-upload");
        uploads.push({ url, request });
        uploadIndex += 1;
        return { ok: true, status: 200, json: async () => ({ status: "accepted", image: { id: uploadIndex, created: uploadIndex === 1 } }) };
      }
      if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL) {
        events.push("product-save");
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse({ created: true }) };
      }
      events.push("image-fetch");
      assert.equal(request.credentials, "omit");
      return imageBinaryResponse();
    }
  });

  assert.equal(saved.ok, true);
  assert.deepEqual(events, ["product-save", "image-fetch", "image-upload", "image-fetch", "image-upload"]);
  assert.equal(saved.imageUpload.total, 2);
  assert.equal(saved.imageUpload.createdCount, 1);
  assert.equal(saved.imageUpload.existingCount, 1);
  assert.equal(saved.imageUpload.failedCount, 0);
  assert.equal(calls.some((call) => call.contains?.origins?.includes(serviceWorker.TAOBAO_IMAGE_CDN_PERMISSION)), true);
  assert.equal(calls.some((call) => call.requestPermission?.origins?.includes(serviceWorker.TAOBAO_IMAGE_CDN_PERMISSION)), false);
  assert.equal(uploads[0].url, serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL + "/1000123/images");
  assert.equal(uploads[0].request.method, "POST");
  assert.equal(uploads[0].request.credentials, "omit");
  assert.equal(Object.prototype.hasOwnProperty.call(uploads[0].request, "headers"), false);
  assert.deepEqual(uploads[0].request.body.fields.map((field) => field.name), ["file", "category", "sort_order", "source_url"]);
  assert.equal(uploads[0].request.body.fields.find((field) => field.name === "category").value, "main");
  assert.equal(uploads[0].request.body.fields.find((field) => field.name === "sort_order").value, "1");
  assert.equal(uploads[0].request.body.fields.find((field) => field.name === "source_url").value, "https://img.alicdn.com/imgextra/i1/main-a.png");
  assert.equal(uploads[0].request.body.fields.find((field) => field.name === "file").value.type, "image/png");
});

test("M4-C.3B service worker records image failures without rolling back the saved product", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product_id = "1000123";
  const { chromeApi } = createDownloadChromeForProductCalibration({ visibleReport, firstPingMissing: false });
  const saved = await serviceWorker.saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, {
    type: serviceWorker.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    clientRequestId: "req-sw-fail",
    candidates: [
      { absoluteUrl: "https://img.alicdn.com/imgextra/i1/too-large.png", category: "MAIN", sort_order: 1 },
      { absoluteUrl: "https://img.alicdn.com/imgextra/i1/bad-signature.png", category: "DETAIL", sort_order: 2 },
      { absoluteUrl: "https://img.alicdn.com/imgextra/i1/upload-fails.png", category: "DETAIL", sort_order: 3 }
    ]
  }, {
    timeoutMs: 0,
    imageTimeoutMs: 0,
    imageUploadConcurrency: 1,
    BlobCtor: FakeBlob,
    FormDataCtor: FakeFormData,
    fetchFn: async (url) => {
      if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL) {
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse({ created: false }) };
      }
      if (url.endsWith("/images")) {
        return { ok: false, status: 409, json: async () => ({}) };
      }
      if (url.includes("too-large")) {
        return imageBinaryResponse(pngImageBytes(), { "content-length": String(serviceWorker.LOCAL_SYSTEM_IMAGE_MAX_BYTES + 1) });
      }
      if (url.includes("bad-signature")) {
        return imageBinaryResponse(unsupportedImageBytes(), { "content-length": "4", "content-type": "image/png" });
      }
      return imageBinaryResponse();
    }
  });

  assert.equal(saved.ok, true);
  assert.equal(saved.created, false);
  assert.equal(saved.imageUpload.total, 3);
  assert.equal(saved.imageUpload.failedCount, 3);
  assert.deepEqual(saved.imageUpload.failures.map((item) => item.code), ["IMAGE_TOO_LARGE", "IMAGE_UPLOAD_UNSUPPORTED_SIGNATURE", "IMAGE_UPLOAD_HTTP_ERROR"]);
});

test("M4-C.3B image CDN permission denial fails images closed after product save", async () => {
  const visibleReport = productCalibration.buildVisibleProductExportReport(
    makeTaobaoCandidatePlanFixture({ nestedRoot: true, promotionalPriceStructure: true }).documentRef,
    { href: "https://item.taobao.com/item.htm?id=1000123" }
  );
  visibleReport.product_id = "1000123";
  const { chromeApi, calls } = createDownloadChromeForProductCalibration({
    visibleReport,
    firstPingMissing: false,
    permissionContains: false,
    permissionRequest: false
  });
  let productSaveCalls = 0;
  let imageFetchCalls = 0;
  const saved = await serviceWorker.saveCurrentTaobaoProductAndImagesToLocalSystem(chromeApi, {
    type: serviceWorker.LOCAL_SYSTEM_SAVE_WITH_IMAGES_MESSAGE_TYPE,
    candidates: [{ absoluteUrl: "https://img.alicdn.com/imgextra/i1/main-a.png", category: "MAIN", sort_order: 1 }]
  }, {
    timeoutMs: 0,
    fetchFn: async (url) => {
      if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL) {
        productSaveCalls += 1;
        return { ok: true, status: 200, json: async () => acceptedLocalSystemResponse() };
      }
      imageFetchCalls += 1;
      return imageBinaryResponse();
    }
  });

  assert.equal(productSaveCalls, 1);
  assert.equal(imageFetchCalls, 0);
  assert.equal(saved.imageUpload.total, 1);
  assert.equal(saved.imageUpload.failedCount, 1);
  assert.equal(saved.imageUpload.failures[0].code, "IMAGE_UPLOAD_PERMISSION_DENIED");
  assert.equal(calls.some((call) => call.contains?.origins?.includes(serviceWorker.TAOBAO_IMAGE_CDN_PERMISSION)), true);
  assert.equal(calls.some((call) => call.requestPermission?.origins?.includes(serviceWorker.TAOBAO_IMAGE_CDN_PERMISSION)), false);
});
test("M4-C.2 Manifest adds only the loopback permission needed for local save", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
  assert.equal(JSON.stringify(manifest).includes("http://localhost/"), false);
  assert.equal(JSON.stringify(manifest).includes("http://0.0.0.0/"), false);
  assert.equal(JSON.stringify(manifest).includes("http://*/"), false);
  assert.equal(JSON.stringify(manifest).includes("https://*/"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "cookies"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "storage"), false);
});
