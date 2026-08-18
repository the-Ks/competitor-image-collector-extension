"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const core = require("../extension/core.js");
const jdAdapter = require("../extension/jd-adapter.js");
const jdProfile = require("../extension/jd-selector-profile.js");
const scanBridge = require("../extension/scan-bridge.js");
const serviceWorker = require("../extension/service-worker.js");

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName.toUpperCase();
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || "";
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this.parentElement = dimensions.parentElement || null;
    this.parentNode = this.parentElement;
    this.children = [];
    this.shadowRoot = null;
    this._rect = dimensions.rect || {
      width: dimensions.renderedWidth || dimensions.naturalWidth || 0,
      height: dimensions.renderedHeight || dimensions.naturalHeight || 0,
      top: 0,
      left: 0
    };
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  getAttributeNS(namespace, name) {
    return namespace === "http://www.w3.org/1999/xlink" ? this.getAttribute("xlink:" + name) : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }

  querySelectorAll(selector) {
    if (selector === "img, source") {
      return this.children.filter((child) => ["IMG", "SOURCE"].includes(child.tagName));
    }
    return [];
  }
}

class FakeDocument {
  constructor(elements, baseURI = "https://item.jd.com/123456789012.html?x=redacted#frag") {
    this.baseURI = baseURI;
    this.title = "JD anonymous product fixture";
    this._elements = elements;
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
  parent.children.push(child);
  return child;
}

function node(tagName, className = "", attrs = {}, dimensions = {}) {
  return new FakeElement(tagName, { ...(className ? { class: className } : {}), ...attrs }, dimensions);
}

function flatten(root) {
  const result = [];
  function visit(element) {
    result.push(element);
    element.children.forEach(visit);
  }
  visit(root);
  return result;
}

function makeMainZoom(url = "https://img10.360buyimg.com/n1/jfs/main-zoom.webp") {
  const stage = node("div", "stage random-stage-token");
  const imageArea = connect(stage, node("div", "image-area random-area-token"));
  const zoomContainer = connect(imageArea, node("div", "image-zoom-container random-zoom-token"));
  const mainImg = connect(zoomContainer, node("div", "main-img random-main-token"));
  const img = connect(mainImg, node("img", "zoom-img randomized-suffix-a", { src: url }, { naturalWidth: 800, naturalHeight: 800, renderedWidth: 520, renderedHeight: 520 }));
  return { root: stage, img, elements: flatten(stage) };
}

function makeThumbnail(url = "https://img11.360buyimg.com/n1/jfs/thumb.webp") {
  const vertical = node("div", "vertical rand-v");
  const thumbnails = connect(vertical, node("div", "thumbnails rand-t"));
  const carousel = connect(thumbnails, node("div", "image-carousel rand-c"));
  const item = connect(carousel, node("div", "item current rand-i"));
  const img = connect(item, node("img", "image random-thumb-token", { src: url }, { naturalWidth: 228, naturalHeight: 228, renderedWidth: 80, renderedHeight: 80 }));
  return { root: vertical, img, elements: flatten(vertical) };
}

function makeDetail(url = "https://img12.360buyimg.com/imgzone/jfs/detail.webp") {
  const detailRoot = node("div", "detail-main anonymous-detail-root");
  const module = connect(detailRoot, node("div", "detail-content-module"));
  const img = connect(module, node("img", "detail-image-token", { src: url }, { naturalWidth: 750, naturalHeight: 1500, renderedWidth: 750, renderedHeight: 1500 }));
  return { root: detailRoot, img, elements: flatten(detailRoot) };
}

function makeCrossRecommendation(url = "https://img13.360buyimg.com/n1/jfs/cross-product.webp") {
  const scroll = node("div", "continuous-scroll-view continuous-scroll-content");
  const card = connect(scroll, node("div", "continuous-product-card"));
  const img = connect(card, node("img", "continuous-product--image image", { src: url }, { naturalWidth: 350, naturalHeight: 350, renderedWidth: 120, renderedHeight: 120 }));
  return { root: scroll, img, elements: flatten(scroll) };
}

function makeSku(url = "https://img14.360buyimg.com/n1/jfs/sku.webp") {
  const sku = node("div", "specification-item-sku");
  const img = connect(sku, node("img", "specification-item-sku-image image", { src: url }, { naturalWidth: 350, naturalHeight: 350, renderedWidth: 42, renderedHeight: 42 }));
  return { root: sku, img, elements: flatten(sku) };
}

function makePlainImage(url = "https://img15.360buyimg.com/n1/jfs/plain-square.webp") {
  const wrapper = node("div", "ordinary-wrapper");
  const img = connect(wrapper, node("img", "image", { src: url }, { naturalWidth: 800, naturalHeight: 800, renderedWidth: 800, renderedHeight: 800 }));
  return { root: wrapper, img, elements: flatten(wrapper) };
}

function withPage(documentRef, callback) {
  const previous = { document: global.document, location: global.location, window: global.window };
  global.document = documentRef;
  global.location = { href: documentRef.baseURI, host: new URL(documentRef.baseURI).host };
  global.window = { getComputedStyle: () => ({ backgroundImage: "none" }) };
  try {
    return callback();
  } finally {
    if (previous.document === undefined) delete global.document; else global.document = previous.document;
    if (previous.location === undefined) delete global.location; else global.location = previous.location;
    if (previous.window === undefined) delete global.window; else global.window = previous.window;
  }
}

function discoverWith(elements) {
  const documentRef = new FakeDocument(elements);
  return withPage(documentRef, () => jdAdapter.discover({
    document: documentRef,
    hostname: "item.jd.com",
    pageUrl: "https://item.jd.com/123456789012.html",
    platform: { platform: "JD", hostname: "item.jd.com" }
  }));
}

function createDownloadChrome(activeTab) {
  return {
    runtime: { lastError: null },
    tabs: {
      query(_options, callback) {
        callback([activeTab]);
      }
    }
  };
}

test("JD selector profile is frozen from four anonymous reviewed evidence reports", () => {
  const summary = jdProfile.getProfileSummary();
  assert.equal(summary.profileVersion, "jd-selector-profile-v1");
  assert.equal(summary.selectorProfileState, "FROZEN");
  assert.equal(summary.reviewedEvidenceSampleCount, 4);
  assert.equal(summary.requiredEvidenceSampleCount, 3);
  assert.equal(summary.productCategoryCoverage, "UNKNOWN");
  const decision = JSON.stringify(jdProfile.PROFILE_DECISION);
  assert.doesNotMatch(decision, /123456789012|item\.jd\.com\/\d+|xpath|nth-child|productTitle|skuName/i);
});

test("JD MAIN requires zoom image or thumbnail carousel structural evidence", () => {
  const main = makeMainZoom();
  const thumb = makeThumbnail();
  const plain = makePlainImage();
  assert.equal(jdProfile.classifyJdElement(main.img).category, "MAIN");
  assert.equal(jdProfile.classifyJdElement(main.img).reasonCode, "JD_MAIN_ZOOM_IMAGE");
  assert.equal(jdProfile.classifyJdElement(thumb.img).category, "MAIN");
  assert.equal(jdProfile.classifyJdElement(plain.img), null);
});

test("JD selector rules survive random class suffix changes", () => {
  const main = makeMainZoom("https://img10.360buyimg.com/n1/jfs/main-random.webp");
  main.img._attributes.set("class", "zoom-img random-20260810-hash-like-token");
  main.img.attributes = Array.from(main.img._attributes, ([name, value]) => ({ name, value }));
  assert.equal(jdProfile.classifyJdElement(main.img).category, "MAIN");
});

test("JD DETAIL requires detail-main structure and excludes cross-product recommendation", () => {
  const detail = makeDetail();
  const cross = makeCrossRecommendation();
  const sku = makeSku();
  assert.equal(jdProfile.classifyJdElement(detail.img).category, "DETAIL");
  assert.equal(jdProfile.classifyJdElement(cross.img).category, "OTHER");
  assert.equal(jdProfile.classifyJdElement(cross.img).reasonCode, "JD_CROSS_PRODUCT_RECOMMENDATION");
  assert.equal(jdProfile.classifyJdElement(sku.img).category, "OTHER");
  assert.equal(jdProfile.classifyJdElement(sku.img).reasonCode, "JD_SKU_IMAGE");
});

test("JD adapter classifies MAIN DETAIL OTHER without using product URL or title", () => {
  const main = makeMainZoom("https://img10.360buyimg.com/n1/jfs/main.webp");
  const thumb = makeThumbnail("https://img11.360buyimg.com/n1/jfs/thumb.webp");
  const detail = makeDetail("https://img12.360buyimg.com/imgzone/jfs/detail.webp");
  const cross = makeCrossRecommendation("https://img13.360buyimg.com/n1/jfs/reco.webp");
  const sku = makeSku("https://img14.360buyimg.com/n1/jfs/sku.webp");
  const report = discoverWith([...main.elements, ...thumb.elements, ...detail.elements, ...cross.elements, ...sku.elements]);
  const byUrl = new Map(report.candidates.map((candidate) => [candidate.absoluteUrl, candidate]));
  assert.equal(byUrl.get("https://img10.360buyimg.com/n1/jfs/main.webp").category, "MAIN");
  assert.equal(byUrl.get("https://img11.360buyimg.com/n1/jfs/thumb.webp").category, "MAIN");
  assert.equal(byUrl.get("https://img12.360buyimg.com/imgzone/jfs/detail.webp").category, "DETAIL");
  assert.equal(byUrl.get("https://img13.360buyimg.com/n1/jfs/reco.webp").category, "OTHER");
  assert.equal(byUrl.get("https://img14.360buyimg.com/n1/jfs/sku.webp").category, "OTHER");
  assert.equal(report.selectorProfile.selectorProfileState, "FROZEN");
  assert.equal(report.adapterId, "JD_IMAGE_ADAPTER");
});

test("JD adapter warns when detail area has not been loaded yet", () => {
  const main = makeMainZoom();
  const report = discoverWith(main.elements);
  assert.equal(report.candidates.filter((candidate) => candidate.category === core.IMAGE_CATEGORIES.MAIN).length, 1);
  assert.equal(report.candidates.filter((candidate) => candidate.category === core.IMAGE_CATEGORIES.DETAIL).length, 0);
  assert.ok(report.warnings.includes(jdAdapter.DETAIL_LAZY_LOAD_WARNING));
});

test("JD content bridge injection order loads selector profile and adapter before bridge", () => {
  assert.deepEqual(scanBridge.CONTENT_BRIDGE_FILES, [
    "core.js",
    "platform.js",
    "structured-adapter.js",
    "adapters.js",
    "taobao-adapter.js",
    "tmall-adapter.js",
    "jd-selector-profile.js",
    "jd-adapter.js",
    "content-bridge.js"
  ]);
});

test("JD formal download source accepts only current item.jd.com product page", async () => {
  const source = {
    tabId: 91,
    windowId: 7,
    pageUrl: "https://item.jd.com/123456789012.html?sku=redacted#frag",
    platform: "JD",
    scanGeneration: 3
  };
  const ok = await serviceWorker.validateDownloadSource(source, createDownloadChrome({ id: 91, windowId: 7, url: source.pageUrl }));
  assert.equal(ok.ok, true);
  const queryChanged = await serviceWorker.validateDownloadSource(source, createDownloadChrome({ id: 91, windowId: 7, url: "https://item.jd.com/123456789012.html?other=1#x" }));
  assert.equal(queryChanged.ok, false);
  assert.equal(queryChanged.code, "STALE_DOWNLOAD_SOURCE");
  const mismatch = await serviceWorker.validateDownloadSource(source, createDownloadChrome({ id: 92, windowId: 7, url: source.pageUrl }));
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.code, "DOWNLOAD_SOURCE_TAB_MISMATCH");
  const stale = await serviceWorker.validateDownloadSource(source, createDownloadChrome({ id: 91, windowId: 7, url: "https://item.jd.com/999999999999.html" }));
  assert.equal(stale.ok, false);
  assert.equal(stale.code, "STALE_DOWNLOAD_SOURCE");
  const badPage = await serviceWorker.validateDownloadSource({ ...source, pageUrl: "https://search.jd.com/Search?keyword=x" }, createDownloadChrome({ id: 91, windowId: 7, url: "https://search.jd.com/Search?keyword=x" }));
  assert.equal(badPage.ok, false);
  assert.equal(badPage.code, "DOWNLOAD_SOURCE_PLATFORM_MISMATCH");
});

test("Manifest keeps permissions narrow for JD formal classification", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.equal(manifest.host_permissions.includes("http://localhost/*"), false);
  assert.equal(manifest.host_permissions.includes("http://0.0.0.0/*"), false);
  assert.equal(manifest.host_permissions.includes("http://*/*"), false);
  assert.equal(manifest.host_permissions.includes("https://*/*"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest, "optional_permissions"), false);
});
