"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const core = require("../extension/core.js");
const platform = require("../extension/platform.js");
const sidebar = require("../extension/sidebar.js");
const taobao = require("../extension/taobao-adapter.js");
const tmall = require("../extension/tmall-adapter.js");

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName;
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || null;
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this._rect = dimensions.rect || {
      width: dimensions.naturalWidth || 0,
      height: dimensions.naturalHeight || 0
    };
    this._backgroundImage = dimensions.backgroundImage || "none";
    this.parentElement = dimensions.parentElement || null;
    this.parentNode = this.parentElement;
    this.children = [];
    this.shadowRoot = null;
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  getAttributeNS(namespace, name) {
    return namespace === "http://www.w3.org/1999/xlink"
      ? this.getAttribute("xlink:" + name)
      : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }

  querySelectorAll() {
    return [];
  }
}

class FakeDocument {
  constructor(elements, baseURI = "https://detail.tmall.com/item.htm?id=fixture") {
    this.baseURI = baseURI;
    this.title = "Anonymous Tmall classification fixture";
    this._elements = elements;
  }

  querySelectorAll(selector) {
    return selector === "*" ? this._elements : [];
  }
}

function connect(parent, child) {
  child.parentElement = parent;
  child.parentNode = parent;
  parent.children.push(child);
  return child;
}

function makeImage(url, className, parent, dimensions = {}) {
  return connect(parent, new FakeElement("img", {
    class: className,
    src: url
  }, dimensions));
}

function makeMain(url, suffix) {
  const carousel = new FakeElement("div", { class: "thumbnails--" + suffix });
  const item = connect(carousel, new FakeElement("div", { class: "thumbnailItem--" + suffix }));
  const thumbnail = connect(item, new FakeElement("div", { class: "thumbnail--" + suffix }));
  return makeImage(url, "thumbnailPic--" + suffix, thumbnail, {
    naturalWidth: 800,
    naturalHeight: 800,
    rect: { width: 68, height: 68 }
  });
}

function makeDetail(url, suffix, options = {}) {
  const root = new FakeElement("div", { class: "desc-root" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connect(content, new FakeElement("div", { class: "descV8-container" }));
  const item = connect(container, new FakeElement("div", { class: "descV8-singleImage" }));
  return makeImage(url, options.className || "descV8-singleImage-image", item, {
    naturalWidth: options.naturalWidth || 790,
    naturalHeight: options.naturalHeight || 1208,
    rect: options.rect || { width: 541, height: 827 }
  });
}

function makeRecommendation(url, suffix, options = {}) {
  const root = new FakeElement("div", { class: "desc-root" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connect(content, new FakeElement("div", { class: "descV8-container" }));
  const recommend = connect(container, new FakeElement("section", { class: "recommend--" + suffix }));
  const card = connect(recommend, new FakeElement("a", { class: "card--" + suffix }));
  return makeImage(url, options.className || "cardPic--" + suffix + " descV8-singleImage-image", card, {
    naturalWidth: options.naturalWidth || 760,
    naturalHeight: options.naturalHeight || 760,
    rect: options.rect || { width: 263, height: 263 }
  });
}

function collect(adapter, elements, baseURI = "https://detail.tmall.com/item.htm?id=fixture") {
  const documentRef = new FakeDocument(elements, baseURI);
  const previous = {
    document: global.document,
    location: global.location,
    window: global.window
  };
  global.document = documentRef;
  global.location = { href: documentRef.baseURI, host: new URL(documentRef.baseURI).host };
  global.window = {
    getComputedStyle(element, pseudo) {
      return { backgroundImage: pseudo ? "none" : (element?._backgroundImage || "none") };
    }
  };
  try {
    return adapter.discover({ document: documentRef });
  } finally {
    if (previous.document === undefined) delete global.document; else global.document = previous.document;
    if (previous.location === undefined) delete global.location; else global.location = previous.location;
    if (previous.window === undefined) delete global.window; else global.window = previous.window;
  }
}

test("Tmall keeps TMALL identity while reusing Taobao-family thumbnail evidence for MAIN", () => {
  const images = Array.from({ length: 5 }, (_, offset) =>
    makeMain("https://img.example.test/tmall-main-" + (offset + 10) + ".webp", "dynamic-" + offset)
  );
  const report = collect(tmall, images);
  assert.equal(tmall.adapter.adapterId, "TMALL_IMAGE_ADAPTER");
  assert.equal(tmall.adapter.supportedPlatform, "TMALL");
  assert.equal(tmall.adapter.canHandle({
    hostname: "detail.tmall.com",
    platform: platform.identifyPlatform("https://detail.tmall.com/item.htm?id=1")
  }), true);
  assert.equal(report.candidates.length, 5);
  assert.equal(report.candidates.every((item) => item.category === "MAIN"), true);
  assert.equal(report.candidates.every((item) => item.adapterId === "TMALL_IMAGE_ADAPTER"), true);
  assert.equal(report.candidates.every((item) => item.classificationSource === "adapter-dom-evidence"), true);
});

test("Tmall reuses Taobao-family detail evidence for DETAIL without fixed item, shop, URL, or candidate ids", () => {
  const images = Array.from({ length: 16 }, (_, offset) =>
    makeDetail("https://img.example.test/tmall-detail-" + (offset + 23) + ".jpg", "detail-" + offset)
  );
  const report = collect(tmall, images);
  const detailCandidates = report.candidates.filter((item) => /\/tmall-detail-\d+\.jpg$/.test(item.absoluteUrl));
  assert.equal(detailCandidates.length, 16);
  assert.equal(detailCandidates.every((item) => item.category === "DETAIL"), true);
  assert.equal(detailCandidates.every((item) => item.adapterId === "TMALL_IMAGE_ADAPTER"), true);
});

test("Tmall recommendation module evidence stays OTHER and overrides detail-positive classes", () => {
  const detail = makeDetail("https://img.example.test/real-detail.jpg", "detail-positive");
  const recommended = makeRecommendation("https://img.example.test/recommend-other-product.jpg", "module-a");
  const report = collect(tmall, [detail, recommended]);
  const byName = (name) => report.candidates.find((item) => item.absoluteUrl.endsWith(name));
  assert.equal(byName("/real-detail.jpg").category, "DETAIL");
  assert.equal(byName("/recommend-other-product.jpg").category, "OTHER");
  assert.equal(taobao.isTaobaoRecommendationEvidence(recommended), true);

  const classified = core.classifyReport(report);
  const state = sidebar.createSidebarState();
  state.candidates = classified.candidates;
  state.showSuspicious = false;
  assert.equal(classified.candidates.find((item) => item.absoluteUrl.endsWith("/recommend-other-product.jpg")).suspicious, true);
  assert.deepEqual(sidebar.getVisibleCandidates(state).map((item) => item.absoluteUrl), [
    "https://img.example.test/real-detail.jpg"
  ]);
  state.annotationMode = true;
  assert.equal(state.candidates.length, 2);
});

test("Tmall platform material or recommendation-like samples stay OTHER without excluding all CDN images", () => {
  const productDetail = makeDetail("https://gw.example.test/item/real-detail.jpg", "legal-gw-detail");
  const platformMaterial = makeDetail(
    "https://gw.example.test/imgextra/i2/O1CN01sample_!!6000000001402-2-tps-109-26.png",
    "platform-material"
  );
  const recommended = makeRecommendation("https://img.example.test/another-recommendation.webp", "module-b", {
    className: "cardPic--module-b"
  });
  const report = collect(tmall, [productDetail, platformMaterial, recommended]);
  const byUrl = (part) => report.candidates.find((item) => item.absoluteUrl.includes(part));
  assert.equal(byUrl("real-detail.jpg").category, "DETAIL");
  assert.equal(byUrl("O1CN01sample").category, "OTHER");
  assert.equal(byUrl("another-recommendation.webp").category, "OTHER");
});

test("Taobao classification and manifest permission boundaries do not regress", () => {
  const taobaoReport = collect(
    taobao,
    [
      makeMain("https://img.example.test/taobao-main.webp", "taobao-main"),
      makeDetail("https://img.example.test/taobao-detail.jpg", "taobao-detail")
    ],
    "https://item.taobao.com/item.htm?id=fixture"
  );
  assert.equal(taobaoReport.candidates.find((item) => item.absoluteUrl.endsWith("/taobao-main.webp")).category, "MAIN");
  assert.equal(taobaoReport.candidates.find((item) => item.absoluteUrl.endsWith("/taobao-detail.jpg")).category, "DETAIL");

  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.equal(manifest.host_permissions.includes("http://localhost/*"), false);
  assert.equal(manifest.host_permissions.includes("http://0.0.0.0/*"), false);
  assert.equal(manifest.host_permissions.includes("http://*/*"), false);
  assert.equal(manifest.host_permissions.includes("https://*/*"), false);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
});
