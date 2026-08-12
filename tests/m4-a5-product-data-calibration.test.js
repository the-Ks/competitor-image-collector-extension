"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const productContract = require("../extension/product-data-contract.js");
const productCalibration = require("../extension/product-data-calibration.js");
const serviceWorker = require("../extension/service-worker.js");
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
  constructor(elements, baseURI = "https://item.taobao.com/item.htm?id=1000123&token=hidden#frag") {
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

function makeProductDataFixture(url = "https://item.taobao.com/item.htm?id=1000123&token=hidden#frag") {
  const root = new FakeElement("div", { class: "itemInfo product-summary stable-shell" }, { width: 640, height: 320 });
  const title = connect(root, new FakeElement("h1", { class: "product-title sku-name" }, { textContent: "真实标题不应写入校准证据", width: 420, height: 44 }));
  const price = connect(root, new FakeElement("div", { class: "summary-price price" }, { textContent: "¥199", width: 180, height: 32 }));
  const params = connect(root, new FakeElement("ul", { class: "attributes-list product-params" }, { width: 520, height: 160 }));
  connect(params, new FakeElement("li", { class: "property-row" }, { textContent: "材质 棉", width: 220, height: 24 }));
  const reviews = connect(root, new FakeElement("section", { class: "review-list comments" }, { textContent: "很好用", width: 520, height: 180 }));
  return { documentRef: new FakeDocument([root, title, price, params, ...params.children, reviews], url), root };
}

function createDownloadChromeForProductCalibration({ url = "https://item.taobao.com/item.htm?id=1000123", report = null, firstPingMissing = true } = {}) {
  const runtime = { lastError: null };
  const calls = [];
  let pingCount = 0;
  let downloadId = 0;
  const tab = { id: 15, windowId: 2, title: "匿名商品", url };
  return {
    calls,
    chromeApi: {
      runtime,
      permissions: {
        contains(options, callback) {
          calls.push({ contains: options });
          callback(true);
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
            if (firstPingMissing && pingCount === 1) {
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

test("M4-A.5 calibration reports Taobao, Tmall and JD separately without freezing selectors", () => {
  const samples = [
    ["TAOBAO", "https://item.taobao.com/item.htm?id=1000123&x=redacted#frag", "1000123"],
    ["TMALL", "https://detail.tmall.com/item.htm?id=2000456&x=redacted#frag", "2000456"],
    ["JD", "https://item.jd.com/123456789012.html?x=redacted#frag", "123456789012"]
  ];
  samples.forEach(([platform, url, productId]) => {
    const { documentRef } = makeProductDataFixture(url);
    const report = productCalibration.buildCalibrationReport(documentRef, { href: url }, { now: new Date("2026-08-12T00:00:00Z") });
    assert.equal(report.reportType, productCalibration.REPORT_TYPE);
    assert.equal(report.schema_version, 2);
    assert.equal(report.evidence_schema_version, productContract.EVIDENCE_PROFILE_VERSION);
    assert.equal(report.platform, platform);
    assert.equal(report.page.product_id, productId);
    assert.equal(report.page.canonical_url.includes("?"), false);
    assert.equal(report.calibration.real_selector_frozen, false);
    assert.equal(report.sections.productInfo.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
    assert.equal(report.sections.params.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
    assert.equal(report.sections.reviews.status, productContract.SECTION_STATUS.NOT_CALIBRATED);
  });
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
  assert.ok(report.sections.reviews.excludedByReason.COMMENT_IDENTITY >= 1);
  assert.equal(JSON.stringify(report.sections.reviews.evidence).includes("comment-avatar"), false);
  assert.equal(report.privacy.validation.ok, true);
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

test("M4-A.5 Side Panel exposes calibration evidence while product data export remains fail-closed", async () => {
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
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    productDataCalibrationProvider: async () => ({ report: { reportType: productCalibration.REPORT_TYPE } }),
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
  const text = JSON.stringify(rootElement, (key, value) => key === "parentNode" ? undefined : value);
  assert.match(text, /导出校准证据/);
  assert.equal(sidebar.hasTrustedProductData(instance.state.productData), false);
  await instance.exportProductDataCalibrationEvidence();
  assert.deepEqual(calls, [productCalibration.REPORT_TYPE]);
});

test("M4-A.5 Manifest permissions remain unchanged for product data calibration", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel"]);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "host_permissions"), false);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*"]);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "cookies"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "storage"), false);
});
