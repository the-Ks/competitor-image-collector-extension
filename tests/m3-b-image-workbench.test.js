"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const core = require("../extension/core.js");
const adapters = require("../extension/adapters.js");
const platform = require("../extension/platform.js");
const popup = require("../extension/popup.js");
const sidebar = require("../extension/sidebar.js");
const sidePanel = require("../extension/side-panel.js");
const taobao = require("../extension/taobao-adapter.js");
const serviceWorker = require("../extension/service-worker.js");
const scanBridge = require("../extension/scan-bridge.js");

function makeDownloadSource(overrides = {}) {
  return {
    tabId: 42,
    pageUrl: "https://detail.tmall.com/item.htm?id=download-source",
    platform: "TMALL",
    scanGeneration: 1,
    ...overrides
  };
}

function svgUrl(fill, width, height) {
  return "data:image/svg+xml,%3Csvg xmlns='http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg' width='" + width + "' height='" + height + "'%3E%3Crect width='" + width + "' height='" + height + "' fill='%23" + fill + "'/%3E%3C/svg%3E";
}

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName;
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || null;
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this._rect = dimensions.rect || { width: dimensions.naturalWidth || 0, height: dimensions.naturalHeight || 0 };
    this.children = dimensions.children || [];
    this.shadowRoot = null;
    this.parentElement = dimensions.parentElement || null;
    this.parentNode = this.parentElement;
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
      return this.children;
    }
    return [];
  }
}

function connect(parent, child) {
  child.parentElement = parent;
  child.parentNode = parent;
  parent.children = parent.children || [];
  parent.children.push(child);
  return child;
}

function createTaobaoMainImage(url, classSuffix = "fixture") {
  const carousel = new FakeElement("div", { class: "thumbnails--" + classSuffix });
  const item = connect(carousel, new FakeElement("div", { class: "thumbnailItem--" + classSuffix }));
  return connect(item, new FakeElement("img", {
    class: "thumbnailPic--" + classSuffix,
    src: url
  }, { naturalWidth: 800, naturalHeight: 800, rect: { width: 68, height: 68 } }));
}

function createTaobaoDetailImage(url, className = "descV8-singleImage-image") {
  const root = new FakeElement("div", { class: "desc-root" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connect(content, new FakeElement("div", { class: "descV8-container" }));
  const item = connect(container, new FakeElement("div", { class: "descV8-singleImage" }));
  return connect(item, new FakeElement("img", {
    class: className,
    src: url
  }, { naturalWidth: 790, naturalHeight: 1208, rect: { width: 480, height: 734 } }));
}

class FakeDocument {
  constructor(elements, selectorMap) {
    this.baseURI = "https://item.taobao.com/item?id=fixture";
    this.title = "Taobao adapter fixture";
    this._elements = elements;
    this._selectorMap = selectorMap;
  }

  querySelectorAll(selector) {
    if (selector === "*") {
      return this._elements;
    }
    return this._selectorMap.get(selector) || [];
  }
}

function makeCandidate(overrides = {}) {
  return {
    absoluteUrl: "https://cdn.example.test/main.webp",
    naturalWidth: 800,
    naturalHeight: 800,
    renderedWidth: 800,
    renderedHeight: 800,
    suspicious: false,
    suspiciousReasons: [],
    sources: [],
    ...overrides
  };
}

test("淘宝适配器只处理 item.taobao.com 并公开最小接口", () => {
  assert.equal(taobao.adapter.adapterId, "TAOBAO_IMAGE_ADAPTER");
  assert.equal(taobao.adapter.supportedPlatform, "TAOBAO");
  assert.equal(taobao.canHandle({ platform: platform.identifyPlatform("https://item.taobao.com/item?id=1"), hostname: "item.taobao.com" }), true);
  assert.equal(taobao.canHandle({ platform: platform.identifyPlatform("https://fake-taobao.com/item"), hostname: "fake-taobao.com" }), false);
  assert.equal(typeof taobao.adapter.discover, "function");
});

test("工作台首次渲染直接识别淘宝，仿冒域名保持 UNKNOWN", () => {
  assert.equal(sidebar.getInitialPlatform("https://item.taobao.com/item?id=1").platform, "TAOBAO");
  assert.equal(sidebar.getInitialPlatform("https://taobao.com.fake.example/item").platform, "UNKNOWN");
});

test("淘宝 DOM evidence applies MAIN over DETAIL and leaves unrelated images OTHER", () => {
  const main = createTaobaoMainImage(svgUrl("167d8d", 800, 800));
  const detail = createTaobaoDetailImage(svgUrl("95c7c9", 750, 1200));
  const other = new FakeElement("img", { src: svgUrl("f3d18b", 300, 300) });
  const documentRef = new FakeDocument([main, detail, other], new Map());
  const evidence = taobao.collectEvidence(documentRef);
  assert.equal(evidence.get(new URL(main.getAttribute("src"), documentRef.baseURI).href).category, "MAIN");
  assert.equal(evidence.get(new URL(detail.getAttribute("src"), documentRef.baseURI).href).category, "DETAIL");
  assert.equal(evidence.has(new URL(other.getAttribute("src"), documentRef.baseURI).href), false);
});

test("分类冲突按 MAIN > DETAIL 的确定性优先级保留证据", () => {
  const root = new FakeElement("div", { class: "desc-root thumbnails--shared" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content descV8-container" }));
  const item = connect(content, new FakeElement("div", { class: "descV8-singleImage thumbnailItem--shared" }));
  const shared = connect(item, new FakeElement("img", {
    class: "thumbnailPic--shared descV8-singleImage-image",
    src: svgUrl("167d8d", 800, 800)
  }));
  const documentRef = new FakeDocument([shared], new Map());
  const url = new URL(shared.getAttribute("src"), documentRef.baseURI).href;
  assert.equal(taobao.collectEvidence(documentRef).get(url).category, "MAIN");
});

test("淘宝适配器 reuses generic discovery, deduplicates URLs, and classifies only proven regions", () => {
  const mainUrl = svgUrl("167d8d", 800, 800);
  const detailUrl = svgUrl("95c7c9", 750, 1200);
  const main = createTaobaoMainImage(mainUrl, "one");
  const mainDuplicate = createTaobaoMainImage(mainUrl, "two");
  const detail = createTaobaoDetailImage(detailUrl);
  const other = new FakeElement("img", { src: svgUrl("f3d18b", 300, 300) });
  const documentRef = new FakeDocument([main, mainDuplicate, detail, other], new Map());
  const previous = { document: global.document, location: global.location, window: global.window };
  try {
    global.document = documentRef;
    global.location = { href: documentRef.baseURI, host: "item.taobao.com" };
    global.window = { getComputedStyle: () => ({ backgroundImage: "none" }) };
    const report = taobao.discover({ document: documentRef });
    const mainAbsolute = new URL(mainUrl, documentRef.baseURI).href;
    const detailAbsolute = new URL(detailUrl, documentRef.baseURI).href;
    assert.equal(report.candidates.find((item) => item.absoluteUrl === mainAbsolute).category, "MAIN");
    assert.equal(report.candidates.find((item) => item.absoluteUrl === detailAbsolute).category, "DETAIL");
    assert.equal(report.candidates.find((item) => item.absoluteUrl === mainAbsolute).occurrenceCount, 2);
    assert.equal(report.candidates.find((item) => item.absoluteUrl !== mainAbsolute && item.absoluteUrl !== detailAbsolute).category, "OTHER");
    assert.equal(report.warnings.length, 0);
  } finally {
    if (previous.document === undefined) delete global.document; else global.document = previous.document;
    if (previous.location === undefined) delete global.location; else global.location = previous.location;
    if (previous.window === undefined) delete global.window; else global.window = previous.window;
  }
});

test("generic fallback normalizes every candidate to OTHER without inventing platform categories", () => {
  const normalized = sidebar.normalizeWorkbenchReport({ candidates: [makeCandidate({ category: "MAIN" })] }, {
    mode: core.GENERIC_FALLBACK,
    adapterId: null
  });
  assert.equal(normalized.candidates[0].category, "OTHER");
  assert.equal(normalized.candidates[0].classificationSource, "generic-fallback");
  assert.equal(normalized.candidates[0].adapterId, null);
});

test("workbench filters use deterministic AND logic and preserve selection", () => {
  const state = sidebar.createSidebarState();
  state.showSuspicious = false;
  state.candidates = [
    makeCandidate({ absoluteUrl: "https://cdn.example.test/main.webp", category: "MAIN", format: "WEBP", hostname: "cdn.example.test", width: 800, height: 800 }),
    makeCandidate({ absoluteUrl: "https://cdn.example.test/detail.png", category: "DETAIL", format: "PNG", hostname: "cdn.example.test", width: 750, height: 1200 }),
    makeCandidate({ absoluteUrl: "https://img.example.test/icon.png", category: "OTHER", format: "PNG", hostname: "img.example.test", width: 16, height: 16, suspicious: true })
  ];
  state.selected.add("https://cdn.example.test/detail.png");
  state.filters = { category: "DETAIL", minWidth: "700", minHeight: "1000", format: "PNG", hostname: "cdn.example.test", selection: "SELECTED" };
  assert.deepEqual(sidebar.getVisibleCandidates(state).map((item) => item.absoluteUrl), ["https://cdn.example.test/detail.png"]);
  assert.equal(state.selected.has("https://cdn.example.test/detail.png"), true);
  sidebar.resetFilters(state);
  assert.equal(state.filters.category, "ALL");
  assert.equal(state.selected.has("https://cdn.example.test/detail.png"), true);
});

test("workbench group selection only affects current visible group", () => {
  const state = sidebar.createSidebarState();
  state.candidates = [
    makeCandidate({ absoluteUrl: "https://example.test/main.png", category: "MAIN" }),
    makeCandidate({ absoluteUrl: "https://example.test/detail.png", category: "DETAIL" }),
    makeCandidate({ absoluteUrl: "https://example.test/other.png", category: "OTHER" })
  ];
  state.filters.category = "MAIN";
  sidebar.selectGroup(state, "MAIN", true);
  assert.deepEqual(Array.from(state.selected), ["https://example.test/main.png"]);
  sidebar.selectGroup(state, "DETAIL", true);
  assert.deepEqual(Array.from(state.selected), ["https://example.test/main.png"]);
});

test("Popup 打开原生 Side Panel，Service Worker 再按需注入内容桥", () => {
  assert.deepEqual(scanBridge.CONTENT_BRIDGE_FILES, ["core.js", "platform.js", "structured-adapter.js", "adapters.js", "taobao-adapter.js", "tmall-adapter.js", "jd-selector-profile.js", "jd-adapter.js", "content-bridge.js"]);
  assert.equal(popup.isRestrictedPage("chrome://extensions/"), true);
  assert.equal(popup.isRestrictedPage("https://item.taobao.com/item?id=1"), false);
  const html = fs.readFileSync(path.join(__dirname, "..", "extension", "popup.html"), "utf8");
  const actionStart = html.indexOf('<section class="action-panel"');
  const actionEnd = html.indexOf("</section>", actionStart);
  const statusIndex = html.indexOf('id="statusMessage"');
  assert.ok(statusIndex > actionStart && statusIndex < actionEnd);
  assert.doesNotMatch(html, />发现</);
  assert.doesNotMatch(html, /去重后|疑似无意义/);
});

test("Popup 打开 Side Panel 时不执行网页覆盖层注入", async () => {
  const calls = [];
  const previousChrome = global.chrome;
  global.chrome = {
    sidePanel: {
      open(options) {
        calls.push(options);
        return Promise.resolve();
      }
    },
    scripting: {
      executeScript() {
        throw new Error("Popup 不应直接注入网页工作台");
      }
    }
  };
  try {
    await popup.injectWorkbench({ id: 17 }, true);
    assert.deepEqual(calls, [{ tabId: 17 }]);
  } finally {
    if (previousChrome === undefined) delete global.chrome; else global.chrome = previousChrome;
  }
});

test("download result boundary keeps partial failures explicit", async () => {
  let nextId = 0;
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      query(_options, callback) {
        const source = makeDownloadSource();
        callback([{ id: source.tabId, windowId: 1, url: source.pageUrl }]);
      }
    },
    downloads: {
      download(_options, callback) {
        nextId += 1;
        callback(nextId);
      },
      search(query, callback) {
        callback([{ id: query.id, state: query.id === 1 ? "complete" : "interrupted", error: query.id === 2 ? "network disconnected" : undefined }]);
      }
    }
  };
  const result = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: makeDownloadSource(),
    candidates: [
      { absoluteUrl: "https://example.test/ok.png", filename: "competitor-images/2026-08-06/ok.png" },
      { absoluteUrl: "https://example.test/fail.png", filename: "competitor-images/2026-08-06/fail.png" }
    ]
  }, chromeApi, { maxAttempts: 1, delayMs: 0 });
  assert.equal(result.successCount, 1);
  assert.equal(result.failedCount, 1);
  assert.equal(result.unconfirmedCount, 0);
  assert.match(result.results[1].error, /network disconnected/);
});
