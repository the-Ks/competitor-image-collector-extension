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
const contentBridge = require("../extension/content-bridge.js");
const taobao = require("../extension/taobao-adapter.js");
const tmall = require("../extension/tmall-adapter.js");
const scanBridge = require("../extension/scan-bridge.js");
const serviceWorker = require("../extension/service-worker.js");

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName;
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || null;
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this._rect = dimensions.rect || { width: dimensions.naturalWidth || 0, height: dimensions.naturalHeight || 0 };
    this.parentElement = dimensions.parentElement || null;
    this.parentNode = this.parentElement;
    this.children = dimensions.children || [];
    this.shadowRoot = null;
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
    return selector === "img, source" ? this.children : [];
  }
}

class FakeDocument {
  constructor(elements, selectorMap, baseURI) {
    this.baseURI = baseURI;
    this.title = "Project 012 adapter fixture";
    this._elements = elements;
    this._selectorMap = selectorMap;
  }

  querySelectorAll(selector) {
    return selector === "*" ? this._elements : this._selectorMap.get(selector) || [];
  }
}

function withPage(documentRef, callback) {
  const previous = {
    document: global.document,
    location: global.location,
    window: global.window
  };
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

function candidate(overrides = {}) {
  return {
    absoluteUrl: "https://cdn.example.test/image.webp",
    naturalWidth: 800,
    naturalHeight: 800,
    renderedWidth: 800,
    renderedHeight: 800,
    category: "OTHER",
    classificationSource: "generic-discovery",
    suspicious: false,
    suspiciousReasons: [],
    sources: [],
    ...overrides
  };
}

function makeMarketplaceDownloadSource(overrides = {}) {
  return {
    tabId: 101,
    windowId: 2,
    pageUrl: "https://item.taobao.com/item.htm?id=download-source",
    platform: "TAOBAO",
    scanGeneration: 7,
    ...overrides
  };
}

function makeDownloadChromeApi(source = makeMarketplaceDownloadSource(), overrides = {}) {
  const downloads = [];
  let nextDownloadId = 0;
  const activeTab = {
    id: overrides.activeTabId ?? source.tabId,
    windowId: overrides.activeWindowId ?? source.windowId ?? 2,
    url: overrides.activeUrl || source.pageUrl
  };
  return {
    downloads,
    chromeApi: {
      runtime: { lastError: null },
      tabs: {
        query(query, callback) {
          if (typeof overrides.onQuery === "function") {
            overrides.onQuery(query);
          }
          callback([activeTab]);
        }
      },
      downloads: {
        download(options, callback) {
          downloads.push(options);
          nextDownloadId += 1;
          callback(nextDownloadId);
        },
        search(query, callback) {
          callback([{ id: query.id, state: "complete" }]);
        }
      }
    }
  };
}

class UiElement {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.parentNode = null;
    this.className = "";
    this.hidden = false;
    this.textContent = "";
    this.style = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this.value = "";
    this.checked = false;
    this.indeterminate = false;
    this.tabIndex = -1;
    this.draggable = false;
    this.type = "";
    this.src = "";
    this.focused = false;
    this.scrollHeight = 240;
  }

  append(...items) {
    items.forEach((item) => {
      if (item) {
        item.parentNode = this;
        this.children.push(item);
      }
    });
  }

  appendChild(item) {
    this.append(item);
    return item;
  }

  removeChild(item) {
    this.children = this.children.filter((child) => child !== item);
    if (item) {
      item.parentNode = null;
    }
    return item;
  }

  remove() {
    if (this.parentNode && typeof this.parentNode.removeChild === "function") {
      this.parentNode.removeChild(this);
    }
  }

  replaceChildren(...items) {
    this.children = [];
    this.append(...items);
  }

  get lastChild() {
    return this.children[this.children.length - 1] || null;
  }

  setAttribute(name, value) {
    if (
      name === "aria-hidden" &&
      String(value) === "true" &&
      this.ownerDocument?.activeElement &&
      this.contains(this.ownerDocument.activeElement)
    ) {
      this.ownerDocument.ariaHiddenFocusWarnings.push({
        element: this,
        activeElement: this.ownerDocument.activeElement
      });
    }
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === "src") this.src = "";
  }

  contains(item) {
    if (item === this) return true;
    return this.children.some((child) => typeof child.contains === "function" && child.contains(item));
  }

  addEventListener(type, listener) {
    const handlers = this.listeners.get(type) || [];
    handlers.push(listener);
    this.listeners.set(type, handlers);
  }

  dispatch(type, init = {}) {
    const event = { ...init, type, target: init.target || this, currentTarget: this, defaultPrevented: false, propagationStopped: false };
    event.preventDefault = () => { event.defaultPrevented = true; };
    event.stopPropagation = () => { event.propagationStopped = true; };
    let node = this;
    while (node) {
      event.currentTarget = node;
      for (const listener of node.listeners.get(type) || []) {
        listener(event);
      }
      if (event.propagationStopped) break;
      node = node.parentNode;
    }
    return event;
  }

  focus(options) {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
    this.focused = true;
    this.lastFocusOptions = options || null;
    this.ownerDocument?.focusHistory.push({ element: this, options: options || null });
  }

  closest(selector) {
    let node = this;
    while (node) {
      if (selector === ".thumb" && node.className.split(" ").includes("thumb")) return node;
      if (selector.includes("button") && node.tagName === "BUTTON") return node;
      if (selector.includes("input") && node.tagName === "INPUT") return node;
      if (selector.includes("select") && node.tagName === "SELECT") return node;
      if (selector.includes("a") && node.tagName === "A") return node;
      node = node.parentNode;
    }
    return null;
  }

  querySelectorAll(selector) {
    if (selector === "option") return this.children.filter((item) => item.tagName === "OPTION");
    const found = [];
    const visit = (node) => {
      node.children.forEach((child) => {
        if (selector.startsWith("." ) && child.className.split(" ").includes(selector.slice(1))) found.push(child);
        visit(child);
      });
    };
    visit(this);
    return found;
  }

  get classList() {
    return {
      add: (...names) => { this.className = Array.from(new Set((this.className + " " + names.join(" ")).trim().split(/\s+/))).join(" "); },
      remove: (...names) => { this.className = this.className.split(/\s+/).filter((name) => name && !names.includes(name)).join(" "); },
      toggle: (name, force) => {
        const has = this.className.split(/\s+/).includes(name);
        const next = force === undefined ? !has : Boolean(force);
        if (next && !has) this.className = (this.className + " " + name).trim();
        if (!next && has) this.className = this.className.split(/\s+/).filter((item) => item !== name).join(" ");
        return next;
      }
    };
  }
}

class UiDocument {
  constructor() {
    this.title = "Workbench fixture";
    this.baseURI = "https://example.test/product";
    this.defaultView = { innerWidth: 1280 };
    this.body = new UiElement("body", this);
    this.documentElement = new UiElement("html", this);
    this.listeners = new Map();
    this.activeElement = null;
    this.focusHistory = [];
    this.ariaHiddenFocusWarnings = [];
    this.scrollY = 0;
  }

  createElement(tagName) {
    return new UiElement(tagName, this);
  }

  addEventListener(type, listener) {
    const handlers = this.listeners.get(type) || [];
    handlers.push(listener);
    this.listeners.set(type, handlers);
  }

  dispatch(type, init = {}) {
    for (const listener of this.listeners.get(type) || []) listener({ ...init, type, preventDefault() {}, stopPropagation() {} });
  }
}

function findByClass(node, className) {
  if (node.className?.split(" ").includes(className)) return node;
  for (const child of node.children || []) {
    const found = findByClass(child, className);
    if (found) return found;
  }
  return null;
}

function findAllByClass(node, className, result = []) {
  if (node.className?.split(" ").includes(className)) result.push(node);
  for (const child of node.children || []) findAllByClass(child, className, result);
  return result;
}

function textTree(node) {
  return [node?.textContent || "", ...(node?.children || []).map((child) => textTree(child))].join("");
}

function setAssistantRouteSettled(instance, routeState = sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE) {
  instance.state.assistant.routeState = routeState;
  instance.state.assistant.routeBusy = false;
  instance.state.assistant.route = routeState === sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE
    ? sidebar.ASSISTANT_ROUTE.HOME
    : sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.render();
}

function withFakeTimers(run) {
  const previousSetTimeout = global.setTimeout;
  const previousClearTimeout = global.clearTimeout;
  const timers = [];
  global.setTimeout = (callback, delay) => {
    const timer = { callback, delay, cleared: false, ran: false };
    timers.push(timer);
    return timer;
  };
  global.clearTimeout = (timer) => {
    if (timer) timer.cleared = true;
  };
  const flushNext = () => {
    const timer = timers.find((item) => !item.cleared && !item.ran);
    assert.ok(timer, "expected a pending timer");
    timer.ran = true;
    timer.callback();
    return timer;
  };
  const flushDelay = (delay) => {
    const timer = timers.find((item) => !item.cleared && !item.ran && item.delay === delay);
    assert.ok(timer, "expected a pending timer with delay " + delay);
    timer.ran = true;
    timer.callback();
    return timer;
  };
  try {
    return run({ timers, flushNext, flushDelay });
  } finally {
    global.setTimeout = previousSetTimeout;
    global.clearTimeout = previousClearTimeout;
  }
}

function findButtonByText(node, text) {
  if (node.tagName === "BUTTON" && node.textContent === text) {
    return node;
  }
  for (const child of node.children || []) {
    const found = findButtonByText(child, text);
    if (found) return found;
  }
  return null;
}

function hasClass(node, className) {
  return Boolean(node?.className?.split(/\s+/).includes(className));
}

function onlyActiveGalleryCard(row) {
  const activeCards = findAllByClass(row, "gallery-card").filter((card) => hasClass(card, "is-gallery-active"));
  assert.equal(activeCards.length, 1, "每一行同时只能有一个主导卡片");
  return activeCards[0];
}

function findFilterControlByLabel(node, label) {
  const fields = findAllByClass(node, "filter-field");
  for (const field of fields) {
    const labelText = field.children.find((child) => child.tagName === "SPAN" && child.textContent === label);
    if (labelText) {
      return field.children.find((child) => child.tagName === "INPUT" || child.tagName === "SELECT") || null;
    }
  }
  return null;
}

function connectElement(parent, child) {
  child.parentElement = parent;
  child.parentNode = parent;
  parent.children.push(child);
  return child;
}

function createTmallFamilyMainImage(url, suffix = "sample") {
  const carousel = new FakeElement("div", { class: "thumbnails--" + suffix });
  const item = connectElement(carousel, new FakeElement("div", { class: "thumbnailItem--" + suffix }));
  const thumbnail = connectElement(item, new FakeElement("div", { class: "thumbnail--" + suffix }));
  return connectElement(thumbnail, new FakeElement("img", {
    class: "thumbnailPic--" + suffix,
    src: url
  }, { naturalWidth: 800, naturalHeight: 800, rect: { width: 68, height: 68 } }));
}

function createTmallFamilyDetailImage(url, suffix = "sample") {
  const rootElement = new FakeElement("div", { class: "desc-root" });
  const content = connectElement(rootElement, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connectElement(content, new FakeElement("div", { class: "descV8-container" }));
  const item = connectElement(container, new FakeElement("div", { class: "descV8-singleImage" }));
  return connectElement(item, new FakeElement("img", {
    class: "descV8-singleImage-image " + suffix,
    src: url
  }, { naturalWidth: 790, naturalHeight: 1208, rect: { width: 541, height: 827 } }));
}

function createTmallRecommendationImage(url, suffix = "sample") {
  const rootElement = new FakeElement("div", { class: "desc-root" });
  const content = connectElement(rootElement, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connectElement(content, new FakeElement("div", { class: "descV8-container" }));
  const recommend = connectElement(container, new FakeElement("div", { class: "recommend--" + suffix }));
  const card = connectElement(recommend, new FakeElement("div", { class: "card--" + suffix }));
  return connectElement(card, new FakeElement("img", {
    class: "cardPic--" + suffix + " descV8-singleImage-image",
    src: url
  }, { naturalWidth: 760, naturalHeight: 760, rect: { width: 263, height: 263 } }));
}

test("天猫适配器只处理 detail.tmall.com，仿冒和其他子域名被拒绝", () => {
  const tmallContext = {
    hostname: "detail.tmall.com",
    platform: platform.identifyPlatform("https://detail.tmall.com/item.htm?id=1")
  };
  assert.equal(tmall.adapter.adapterId, "TMALL_IMAGE_ADAPTER");
  assert.equal(tmall.adapter.supportedPlatform, "TMALL");
  assert.equal(tmall.adapter.canHandle(tmallContext), true);
  assert.equal(tmall.adapter.canHandle({ hostname: "tmall.com.fake.example", platform: platform.identifyPlatform("https://tmall.com.fake.example") }), false);
  assert.equal(tmall.adapter.canHandle({ hostname: "www.tmall.com", platform: platform.identifyPlatform("https://www.tmall.com") }), false);
});

test("淘宝和天猫适配器按明确区域证据分类，未命中区域保持 OTHER", () => {
  const main = createTmallFamilyMainImage("https://cdn.example.test/main.webp", "tmall-main");
  const detail = createTmallFamilyDetailImage("https://cdn.example.test/detail.webp", "tmall-detail");
  const other = new FakeElement("img", { src: "https://cdn.example.test/recommend.webp", class: "recommend-card" });
  const documentRef = new FakeDocument([main, detail, other], new Map(), "https://detail.tmall.com/item.htm?id=fixture");
  const report = withPage(documentRef, () => tmall.discover({ document: documentRef }));
  assert.equal(report.candidates.find((item) => item.absoluteUrl.endsWith("/main.webp")).category, "MAIN");
  assert.equal(report.candidates.find((item) => item.absoluteUrl.endsWith("/detail.webp")).category, "DETAIL");
  assert.equal(report.candidates.find((item) => item.absoluteUrl.endsWith("/recommend.webp")).category, "OTHER");
  assert.equal(report.candidates.find((item) => item.absoluteUrl.endsWith("/main.webp")).adapterId, "TMALL_IMAGE_ADAPTER");
});

test("适配器没有尺寸或位置猜测，通用回退也不伪造 MAIN/DETAIL", () => {
  const mainLike = candidate({ width: 1200, height: 1200, category: "MAIN" });
  const normalized = sidebar.normalizeWorkbenchReport({ candidates: [mainLike] }, {
    mode: core.GENERIC_FALLBACK,
    adapterId: null
  });
  assert.equal(normalized.candidates[0].category, "OTHER");
  assert.equal(normalized.candidates[0].classificationSource, "generic-fallback");
});

test("天猫没有 DOM 证据时保留 warning，不伪造分类", () => {
  const documentRef = new FakeDocument([], new Map(), "https://detail.tmall.com/item.htm?id=empty");
  const report = withPage(documentRef, () => tmall.discover({ document: documentRef }));
  assert.deepEqual(report.candidates, []);
  assert.match(report.warnings[0], /未找到可靠的主图或详情图 DOM 证据/);
});

test("适配器异常时安全回退通用发现并保留 warning", async () => {
  const registry = adapters.createAdapterRegistry([{
    adapterId: "TMALL_TEST_ADAPTER",
    supportedPlatform: "TMALL",
    canHandle: () => true,
    discover: () => { throw new Error("fixture adapter error"); }
  }]);
  const result = await adapters.collectWithFallback(
    { platform: { platform: "TMALL" }, hostname: "detail.tmall.com" },
    registry,
    async () => ({ candidates: [candidate({ category: "MAIN" })], warnings: [] }),
    { enrich: true }
  );
  assert.equal(result.mode, core.GENERIC_FALLBACK);
  assert.match(result.warnings[0], /TMALL_TEST_ADAPTER/);
  assert.equal(result.report.candidates[0].category, "OTHER");
});

test("淘宝和天猫 Fixture 使用本地内联素材，不包含外部脚本或图片地址", () => {
  for (const name of ["taobao-image-fixture.html", "tmall-image-fixture.html"]) {
    const html = fs.readFileSync(path.join(__dirname, "..", "test-fixtures", name), "utf8");
    assert.doesNotMatch(html, /https?:\/\/[^'"\s]+/i);
    assert.doesNotMatch(html, /<script\b/i);
  }
});

test("Logo、推荐和导航上下文被标记为低质量但仍保留候选", () => {
  const report = core.classifyReport({ candidates: [
    candidate({
      absoluteUrl: "https://cdn.example.test/logo.webp",
      sources: [{ sourceType: "img-src", className: "site-logo", context: "header logo" }]
    }),
    candidate({
      absoluteUrl: "https://cdn.example.test/recommend.webp",
      sources: [{ sourceType: "img-src", className: "recommend-card", context: "recommendations" }]
    })
  ] });
  assert.equal(report.candidates.length, 2);
  assert.equal(report.candidates.every((item) => item.suspicious), true);
  assert.match(report.candidates[0].suspiciousReasons.join(" "), /Logo/);
});

test("人工分类使用 MANUAL 最高优先级并保留 URL、来源和选择", () => {
  const state = sidebar.createSidebarState();
  const item = candidate({ category: "OTHER", classificationSource: "taobao-unclassified" });
  state.candidates = [item];
  state.selected.add(item.absoluteUrl);
  assert.equal(sidebar.moveCandidate(state, item.absoluteUrl, "MAIN"), true);
  assert.equal(item.category, "MAIN");
  assert.equal(item.classificationSource, "MANUAL");
  assert.equal(state.selected.has(item.absoluteUrl), true);
  assert.equal(sidebar.getClassificationPriority("MANUAL") > sidebar.getClassificationPriority("adapter-dom-evidence"), true);
});

test("右侧停靠宽度有默认值、最小值、最大值和键盘调整基础", () => {
  assert.equal(sidebar.getDefaultWorkbenchWidth(1280) >= 1280 * 0.45, true);
  assert.equal(sidebar.getDefaultWorkbenchWidth(1280) <= 1280 * 0.5, true);
  assert.equal(sidebar.clampWorkbenchWidth(100, 1280), sidebar.WORKBENCH_MIN_WIDTH);
  assert.equal(sidebar.clampWorkbenchWidth(5000, 1280), sidebar.WORKBENCH_MAX_WIDTH);
  assert.equal(sidebar.getDefaultWorkbenchWidth(500) >= 492, true);
});

test("卡片选择使用整图点击并保留拖拽移动阈值", () => {
  assert.equal(sidebar.hasExceededDragThreshold({ x: 0, y: 0 }, { x: 5, y: 0 }), false);
  assert.equal(sidebar.hasExceededDragThreshold({ x: 0, y: 0 }, { x: 6, y: 0 }), true);
  assert.equal(sidebar.DRAG_MOVE_THRESHOLD, 6);

  const previousLocation = global.location;
  global.location = { href: "https://example.test/product" };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const item = candidate({ previewSupported: true });
  instance.state.candidates = [item];
  instance.state.report = { candidates: [item] };
  instance.render();

  let card = findByClass(shadowRoot, "card");
  let thumb = findByClass(card, "thumb");
  const image = thumb.children.find((child) => child.tagName === "IMG");
  thumb.dispatch("click", { target: image });
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.match(findByClass(shadowRoot, "card").className, /is-selected/);

  card = findByClass(shadowRoot, "card");
  thumb = findByClass(card, "thumb");
  thumb.dispatch("click", { target: thumb.children.find((child) => child.tagName === "IMG") });
  assert.equal(instance.state.selected.has(item.absoluteUrl), false);

  card = findByClass(shadowRoot, "card");
  const checkbox = findByClass(card, "card-checkbox");
  checkbox.checked = true;
  checkbox.dispatch("click");
  checkbox.dispatch("change");
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);

  card = findByClass(shadowRoot, "card");
  thumb = findByClass(card, "thumb");
  card.dispatch("pointerdown", { clientX: 0, clientY: 0 });
  card.dispatch("pointermove", { clientX: 7, clientY: 0 });
  card.dispatch("pointerup", { clientX: 7, clientY: 0 });
  thumb.dispatch("click", { target: thumb.children.find((child) => child.tagName === "IMG") });
  assert.equal(instance.state.selected.has(item.absoluteUrl), true, "拖拽手势后的点击不能误切换选择");

  if (previousLocation === undefined) delete global.location; else global.location = previousLocation;
});

test("预览按钮不改变选择，失败可见，Esc 和关闭后恢复焦点", () => {
  const previousLocation = global.location;
  global.location = { href: "https://example.test/product" };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const item = candidate({ previewSupported: true });
  instance.state.candidates = [item];
  instance.state.report = { candidates: [item] };
  instance.state.selected.add(item.absoluteUrl);
  instance.render();

  const card = findByClass(shadowRoot, "card");
  const previewButton = findByClass(card, "preview-button");
  const overlay = findByClass(shadowRoot, "preview-overlay");
  const previewImage = findByClass(shadowRoot, "preview-image");
  const previewFallback = findByClass(shadowRoot, "preview-fallback");
  const previewInfo = findByClass(shadowRoot, "preview-info");
  previewButton.dispatch("click");
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(overlay.hidden, false);
  assert.match(previewInfo.textContent, /800×800/);
  assert.equal(documentRef.activeElement.className, "preview-close");
  previewImage.dispatch("error");
  assert.equal(previewFallback.hidden, false);
  documentRef.dispatch("keydown", { key: "Escape" });
  assert.equal(overlay.hidden, true);
  assert.equal(documentRef.activeElement, previewButton);

  previewButton.dispatch("click");
  overlay.dispatch("click", { target: overlay });
  assert.equal(overlay.hidden, true);
  assert.equal(documentRef.activeElement, previewButton);
  if (previousLocation === undefined) delete global.location; else global.location = previousLocation;
});

test("标注模式展示全部唯一候选并忽略普通筛选", () => {
  const previousLocation = global.location;
  global.location = { href: "https://item.taobao.com/item.htm?id=1&token=hidden#frag" };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = Array.from({ length: 44 }, (_value, index) => candidate({
    absoluteUrl: "https://img.alicdn.test/item/" + String(index + 1).padStart(3, "0") + ".webp?token=hidden#frag",
    naturalWidth: 15 + index,
    naturalHeight: 14 + index,
    category: "OTHER",
    classificationSource: "adapter-dom-evidence",
    suspicious: true,
    previewSupported: true,
    sources: [{
      sourceType: "lazy-data-attribute",
      tagName: "img",
      attributeName: "data-src",
      elementId: "item-image-" + index,
      className: "tb-item-image",
      context: "tb-gallery",
      scope: "taobao"
    }]
  }));
  instance.state.platform = { platform: "TAOBAO", hostname: "item.taobao.com" };
  instance.state.mode = "TAOBAO_ADAPTER";
  instance.state.candidates = items;
  instance.state.report = { candidates: items, pageUrl: global.location.href };
  instance.state.showSuspicious = false;
  instance.state.filters.category = "MAIN";
  instance.state.filters.minWidth = "9999";
  instance.render();
  assert.equal(findAllByClass(shadowRoot, "card").length, 0, "普通筛选可以隐藏当前结果");

  findByClass(shadowRoot, "annotation-toggle").dispatch("click");
  assert.equal(instance.state.annotationMode, true);
  const annotationCards = findAllByClass(shadowRoot, "annotation-card");
  assert.equal(annotationCards.length, 44, "标注模式必须展示全部扫描候选");
  const numbers = findAllByClass(shadowRoot, "annotation-number").map((node) => node.textContent);
  assert.equal(numbers[0], "#001");
  assert.equal(numbers[43], "#044");
  assert.equal(findByClass(shadowRoot, "annotation-summary").textContent, "全部：44　主图：0　详情图：0　噪声：0　暂不确定：44");
  assert.equal(findAllByClass(shadowRoot, "annotation-auto").every((node) => /其他 \/ 未分类/.test(node.textContent)), true);
  assert.equal(sidebar.getCandidateAnnotationIdentity(items[0], 0).candidateId, "candidate-001");
  assert.equal(sidebar.getCandidateAnnotationIdentity(items[43], 43).candidateId, "candidate-044");

  sidebar.setManualLabel(instance.state, items[0], "MAIN", 0);
  assert.equal(sidebar.getAnnotationStats(instance.state).MAIN, 1);
  instance.clearResults();
  assert.equal(instance.state.manualLabels.size, 0);
  assert.equal(instance.state.candidates.length, 0);
  if (previousLocation === undefined) delete global.location; else global.location = previousLocation;
});

test("页面切换不清除最近一次监控任务结果，任务结果与当前页面状态分层", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  instance.state.manualTaskMessage = "本次读取成功，商品数据没有变化";
  instance.state.manualTaskMessageType = "success";
  instance.render();
  assert.match(findByClass(shadowRoot, "product-data-task-note").textContent, /^最近一次监控任务：/);

  instance.clearResults();

  assert.equal(instance.state.manualTaskMessage, "本次读取成功，商品数据没有变化");
  assert.equal(instance.state.manualTaskMessageType, "success");
  assert.match(findByClass(shadowRoot, "product-data-task-note").textContent, /^最近一次监控任务：/);
});

test("低质量图片开关保留可见标签和可访问名称，且不替代标注模式入口", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  instance.state.candidates = [
    candidate({ absoluteUrl: "https://img.example.test/normal.webp", category: "OTHER" }),
    candidate({ absoluteUrl: "https://img.example.test/noise.webp", category: "OTHER", suspicious: true })
  ];
  instance.render();

  const lowQualityControl = findByClass(shadowRoot, "check-field");
  assert.ok(lowQualityControl, "普通模式必须保留低质量候选显示入口");
  const labelText = lowQualityControl.children.find((child) => child.tagName === "SPAN");
  const checkbox = lowQualityControl.children.find((child) => child.tagName === "INPUT");
  assert.equal(labelText?.textContent, "包含低质量图片");
  assert.equal(checkbox?.getAttribute("aria-label"), "包含低质量图片");
  assert.equal(lowQualityControl.children.indexOf(labelText) < lowQualityControl.children.indexOf(checkbox), true);
  assert.equal(findByClass(shadowRoot, "annotation-toggle").textContent, "全部候选 / 标注模式");
  assert.equal(findAllByClass(shadowRoot, "card").length, 1, "默认普通模式隐藏低质量候选");

  checkbox.checked = true;
  checkbox.dispatch("change");
  assert.equal(instance.state.showSuspicious, true);
  assert.equal(instance.state.annotationMode, false);
  assert.equal(findAllByClass(shadowRoot, "card").length, 2, "低质量开关只恢复普通模式候选显示");

  findByClass(shadowRoot, "annotation-toggle").dispatch("click");
  assert.equal(instance.state.annotationMode, true);
  assert.equal(findAllByClass(shadowRoot, "annotation-card").length, 2, "标注模式仍通过独立入口显示全部候选");
});

test("人工标注四选一互斥且不改变下载选择状态", () => {
  const previousLocation = global.location;
  global.location = { href: "https://item.taobao.com/item.htm?id=1" };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {});
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const item = candidate({
    absoluteUrl: "https://img.alicdn.test/main.webp",
    category: "OTHER",
    previewSupported: true
  });
  instance.state.candidates = [item];
  instance.state.report = { candidates: [item], pageUrl: global.location.href };
  instance.state.selected.add(item.absoluteUrl);
  instance.state.annotationMode = true;
  instance.render();

  findButtonByText(shadowRoot, "主图").dispatch("click");
  assert.equal(sidebar.getManualLabel(instance.state, item, 0), "MAIN");
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(findByClass(shadowRoot, "annotation-summary").textContent, "全部：1　主图：1　详情图：0　噪声：0　暂不确定：0");
  assert.equal(findAllByClass(findByClass(shadowRoot, "annotation-card"), "is-active").length, 1);

  findButtonByText(shadowRoot, "噪声/排除").dispatch("click");
  assert.equal(sidebar.getManualLabel(instance.state, item, 0), "NOISE");
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(findByClass(shadowRoot, "annotation-summary").textContent, "全部：1　主图：0　详情图：0　噪声：1　暂不确定：0");
  assert.equal(findAllByClass(findByClass(shadowRoot, "annotation-card"), "is-active").length, 1);

  findButtonByText(shadowRoot, "暂不确定").dispatch("click");
  assert.equal(sidebar.getManualLabel(instance.state, item, 0), "UNKNOWN");
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(findByClass(shadowRoot, "annotation-summary").textContent, "全部：1　主图：0　详情图：0　噪声：0　暂不确定：1");
  if (previousLocation === undefined) delete global.location; else global.location = previousLocation;
});

test("标注报告包含全部候选、准确标签和脱敏后的 URL/DOM 证据", () => {
  const state = sidebar.createSidebarState();
  state.platform = { platform: "TAOBAO", hostname: "item.taobao.com" };
  state.mode = "TAOBAO_ADAPTER";
  state.candidates = [
    candidate({
      absoluteUrl: "https://user:pass@img.alicdn.test/path/main.webp?token=secret#frag",
      naturalWidth: 800,
      naturalHeight: 800,
      category: "OTHER",
      previewSupported: true,
      sources: [{
        sourceType: "lazy-data-attribute",
        tagName: "img",
        attributeName: "data-src",
        rawValue: "https://img.alicdn.test/path/main.webp?token=secret",
        elementId: "main-gallery",
        className: "tb-gallery",
        context: "tb-gallery top-image",
        scope: "taobao"
      }]
    }),
    candidate({
      absoluteUrl: "https://img.alicdn.test/detail.webp?auth=secret",
      naturalWidth: 750,
      naturalHeight: 1200,
      category: "DETAIL",
      previewSupported: true,
      sources: [{
        sourceType: "img-src",
        tagName: "img",
        attributeName: "src",
        elementId: "detail",
        className: "detail cookie-token",
        context: "<html>完整页面文本 localStorage token secret</html>",
        scope: "taobao"
      }]
    })
  ];
  sidebar.setManualLabel(state, state.candidates[0], "MAIN", 0);
  sidebar.setManualLabel(state, state.candidates[1], "NOISE", 1);

  const report = sidebar.buildAnnotationReport(state, {
    now: new Date("2026-08-07T10:20:30Z"),
    pageUrl: "https://item.taobao.com/item.htm?id=123&token=secret#frag"
  });
  assert.equal(report.reportType, "PROJECT_012_TAOBAO_IMAGE_LABELS");
  assert.equal(report.pageUrl, "https://item.taobao.com/item.htm");
  assert.equal(report.candidates.length, 2);
  assert.deepEqual(report.stats, { total: 2, MAIN: 1, DETAIL: 0, NOISE: 1, UNKNOWN: 0 });
  assert.equal(report.candidates[0].candidateId, "candidate-001");
  assert.equal(report.candidates[0].displayIndex, 1);
  assert.equal(report.candidates[0].manualLabel, "MAIN");
  assert.equal(report.candidates[0].automaticCategory, "OTHER");
  assert.equal(report.candidates[0].safeImageUrl, "https://img.alicdn.test/path/main.webp");
  assert.equal(report.candidates[0].discoverySource, "lazy-data-attribute / img / data-src");
  assert.equal(Object.prototype.hasOwnProperty.call(report.candidates[0].domEvidence.sources[0], "rawValue"), false);
  assert.equal(report.candidates[1].domEvidence.sources[0].className, "[redacted]");
  assert.equal(report.candidates[1].domEvidence.sources[0].context, "[redacted]");
  const payload = JSON.stringify(report);
  assert.doesNotMatch(payload, /token=|secret|pass@|#frag|cookie|localStorage|sessionStorage|<html>|完整页面文本/i);
});

test("导出标注报告通过 Service Worker 下载 JSON，不复用图片下载协议", async () => {
  const previousLocation = global.location;
  global.location = { href: "https://item.taobao.com/item.htm?id=1&token=hidden#frag" };
  const sentMessages = [];
  const chromeApi = {
    runtime: {
      sendMessage(message) {
        sentMessages.push(message);
        return Promise.resolve({ ok: true, downloadId: 88, filename: message.filename });
      }
    }
  };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, chromeApi);
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.alicdn.test/main.webp?token=hidden", category: "OTHER" }),
    candidate({ absoluteUrl: "https://img.alicdn.test/detail.webp?token=hidden", category: "DETAIL" })
  ];
  instance.state.platform = { platform: "TAOBAO", hostname: "item.taobao.com" };
  instance.state.mode = "TAOBAO_ADAPTER";
  instance.state.candidates = items;
  instance.state.report = { candidates: items, pageUrl: global.location.href };
  sidebar.setManualLabel(instance.state, items[0], "MAIN", 0);
  const exported = await instance.exportAnnotationReport(new Date("2026-08-07T10:20:30Z"));

  assert.equal(instance.state.busy, false);
  assert.equal(exported.filename, "competitor-images/2026-08-07/taobao-image-labels-20260807102030.json");
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].type, core.ANNOTATION_EXPORT_MESSAGE_TYPE);
  assert.equal(sentMessages[0].report.candidates.length, 2);
  assert.equal(sentMessages[0].report.candidates[0].manualLabel, "MAIN");
  assert.equal(sentMessages[0].report.candidates[1].manualLabel, "UNKNOWN");

  const downloads = [];
  const serviceResponse = await serviceWorker.downloadAnnotationReport(sentMessages[0], {
    runtime: { lastError: null },
    downloads: {
      download(options, callback) {
        downloads.push(options);
        callback(123);
      }
    }
  });
  assert.equal(serviceResponse.ok, true);
  assert.equal(serviceResponse.candidateCount, 2);
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].filename, exported.filename);
  assert.match(downloads[0].url, /^data:application\/json;charset=utf-8,/);
  const downloadedJson = JSON.parse(decodeURIComponent(downloads[0].url.split(",", 2)[1]));
  assert.equal(downloadedJson.candidates.length, 2);
  assert.doesNotMatch(downloads[0].url, /data:image/i);
  if (previousLocation === undefined) delete global.location; else global.location = previousLocation;
});

test("三组图片支持六方向双向拖拽，同组和无效投放不重复或改动候选", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  const items = [
    candidate({ absoluteUrl: "https://cdn.example.test/main.webp", category: "MAIN", naturalWidth: 800, naturalHeight: 800, renderedWidth: 800, renderedHeight: 800, format: "webp", hostname: "cdn.example.test" }),
    candidate({ absoluteUrl: "https://cdn.example.test/detail.webp", category: "DETAIL", naturalWidth: 801, naturalHeight: 801, renderedWidth: 801, renderedHeight: 801, format: "webp", hostname: "cdn.example.test" }),
    candidate({ absoluteUrl: "https://cdn.example.test/other.webp", category: "OTHER", naturalWidth: 802, naturalHeight: 802, renderedWidth: 802, renderedHeight: 802, format: "webp", hostname: "cdn.example.test" })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.state.selected.add(items[0].absoluteUrl);
  instance.render();
  const original = { ...items[0] };
  const paths = [
    ["MAIN", "DETAIL"],
    ["DETAIL", "MAIN"],
    ["MAIN", "OTHER"],
    ["OTHER", "MAIN"],
    ["DETAIL", "OTHER"],
    ["OTHER", "DETAIL"]
  ];
  const drag = (absoluteUrl, targetCategory) => {
    const card = findAllByClass(rootElement, "card").find((item) => item.getAttribute("aria-label")?.includes(absoluteUrl === items[0].absoluteUrl ? "800×800" : absoluteUrl === items[1].absoluteUrl ? "801×801" : "802×802"));
    assert.ok(card, "应找到要拖拽的图片卡片");
    const dataTransfer = {
      effectAllowed: "",
      dropEffect: "",
      data: absoluteUrl,
      setData(_type, value) { this.data = value; },
      getData() { return this.data; }
    };
    card.dispatch("dragstart", { dataTransfer });
    const groups = findAllByClass(rootElement, "group");
    const target = groups[sidebar.CATEGORY_ORDER.indexOf(targetCategory)];
    assert.ok(target, "应找到拖拽目标分组");
    target.dispatch("dragover", { dataTransfer });
    target.dispatch("drop", { dataTransfer });
  };

  for (const [source, target] of paths) {
    const item = items.find((candidateItem) => candidateItem.category === source);
    assert.ok(item, "应找到每条拖拽方向的来源候选");
    drag(item.absoluteUrl, target);
    assert.equal(item.category, target);
    assert.equal(item.classificationSource, "MANUAL");
  }

  const countAfterDirections = items.length;
  drag(items[2].absoluteUrl, "DETAIL");
  assert.equal(items.length, countAfterDirections);
  assert.equal(items[2].category, "DETAIL");
  instance.state.draggingUrl = items[2].absoluteUrl;
  const beforeInvalid = items[2].category;
  const invalidTarget = findAllByClass(rootElement, "group")[sidebar.CATEGORY_ORDER.indexOf("MAIN")];
  invalidTarget.dispatch("drop", { dataTransfer: { getData: () => "https://cdn.example.test/missing.webp" } });
  assert.equal(items[2].category, beforeInvalid);
  assert.equal(instance.state.selected.has(items[0].absoluteUrl), true);
  assert.equal(items[0].absoluteUrl, original.absoluteUrl);
  assert.equal(items[0].format, original.format);
  assert.equal(items[0].hostname, original.hostname);
  assert.equal(items[0].naturalWidth, original.naturalWidth);
  assert.equal(items.every((item) => item.classificationSource === "MANUAL"), true);
});

test("Side Panel 扫描通信失败后 busy 状态结束，空通知完全隐藏，URL 变化清空旧结果", async () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => { throw new Error("页面通信失败"); }
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  await instance.scan();
  assert.equal(instance.state.busy, false);
  assert.equal(instance.state.status, "页面通信失败");
  assert.equal(findByClass(rootElement, "notice").hidden, false);
  sidebar.setStatus(instance.state, "");
  instance.render();
  assert.equal(findByClass(rootElement, "notice").hidden, true);

  const successDocument = new UiDocument();
  const successInstance = sidebar.createSidebar(successDocument, {}, {
    nativeSidePanel: true,
    scanProvider: async () => ({
      mode: "generic-fallback",
      warnings: [],
      report: { candidates: [candidate()] },
      pageTitle: "成功测试页"
    })
  });
  const successRoot = new UiElement("side-panel-root", successDocument);
  successInstance.mount(successRoot);
  await successInstance.scan();
  assert.equal(findByClass(successRoot, "notice").hidden, false);
  await new Promise((resolve) => setTimeout(resolve, 1900));
  assert.equal(successInstance.state.status, "");
  assert.equal(findByClass(successRoot, "notice").hidden, true);

  instance.state.activeTabId = 12;
  instance.state.candidates = [candidate()];
  instance.clearResults();
  assert.equal(instance.state.candidates.length, 0);
  instance.state.activeTabId = 12;
  instance.state.candidates = [candidate()];
  let clearCount = 0;
  const previousInstance = sidePanel.state.instance;
  sidePanel.state.instance = { state: instance.state, clearResults: () => { clearCount += 1; } };
  const listeners = {};
  sidePanel.registerTabListeners({
    tabs: {
      onActivated: { addListener(listener) { listeners.activated = listener; } },
      onUpdated: { addListener(listener) { listeners.updated = listener; } }
    }
  });
  listeners.updated(12, { url: "https://example.test/new-page" });
  assert.equal(clearCount, 1);
  sidePanel.state.instance = previousInstance;
});

test("旧标签页或旧 URL 的迟到扫描结果不会覆盖当前 Side Panel 状态", async () => {
  let resolveFirstScan;
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: () => new Promise((resolve) => {
      resolveFirstScan = resolve;
    })
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  const firstScan = instance.scan();
  assert.equal(instance.state.busy, true);
  instance.clearResults();
  assert.equal(instance.state.busy, false);
  resolveFirstScan({
    mode: "generic-fallback",
    warnings: [],
    report: { candidates: [candidate({ absoluteUrl: "https://cdn.example.test/old.webp" })] },
    tabId: 44,
    pageTitle: "旧页面"
  });
  await firstScan;
  assert.equal(instance.state.candidates.length, 0);
  assert.equal(instance.state.activeTabId, null);
  assert.equal(instance.state.downloadSource, null);
  assert.equal(instance.state.status, "");
});

test("淘宝和天猫保存消息携带当前扫描快照来源", async () => {
  for (const fixture of [
    {
      platformId: "TAOBAO",
      mode: "taobao-adapter",
      pageUrl: "https://item.taobao.com/item.htm?id=taobao-source",
      tabId: 201,
      imageUrl: "https://img.alicdn.test/taobao-main.webp"
    },
    {
      platformId: "TMALL",
      mode: "tmall-adapter",
      pageUrl: "https://detail.tmall.com/item.htm?id=tmall-source",
      tabId: 202,
      imageUrl: "https://img.alicdn.test/tmall-main.webp"
    }
  ]) {
    const sentMessages = [];
    const chromeApi = {
      runtime: {
        sendMessage(message) {
          sentMessages.push(message);
          return Promise.resolve({
            ok: true,
            successCount: message.candidates.length,
            failedCount: 0,
            unconfirmedCount: 0
          });
        }
      }
    };
    const documentRef = new UiDocument();
    const instance = sidebar.createSidebar(documentRef, chromeApi, {
      nativeSidePanel: true,
      scanProvider: async () => ({
        mode: fixture.mode,
        warnings: [],
        platform: { platform: fixture.platformId, hostname: new URL(fixture.pageUrl).hostname },
        report: {
          pageUrl: fixture.pageUrl,
          candidates: [candidate({
            absoluteUrl: fixture.imageUrl,
            category: "MAIN",
            classificationSource: "adapter-dom-evidence"
          })]
        },
        tabId: fixture.tabId,
        windowId: 9,
        pageTitle: fixture.platformId + " 商品页",
        pageUrl: fixture.pageUrl
      })
    });
    const rootElement = new UiElement("side-panel-root", documentRef);
    instance.mount(rootElement);

    await instance.scan();
    instance.state.selected.add(fixture.imageUrl);
    instance.render();
    findButtonByText(rootElement, "保存选中图片（1）").dispatch("click");
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(sentMessages.length, 1);
    assert.equal(sentMessages[0].type, core.DOWNLOAD_MESSAGE_TYPE);
    assert.deepEqual(sentMessages[0].source, {
      tabId: fixture.tabId,
      windowId: 9,
      pageUrl: fixture.pageUrl,
      platform: fixture.platformId,
      scanGeneration: 1
    });
    assert.equal(sentMessages[0].candidates.length, 1);
  }
});

test("未选择图片时不发送下载消息", async () => {
  let sentCount = 0;
  const chromeApi = {
    runtime: {
      sendMessage() {
        sentCount += 1;
        throw new Error("未选择图片时不应请求下载");
      }
    }
  };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, chromeApi, {
    nativeSidePanel: true,
    scanProvider: async () => ({
      mode: "taobao-adapter",
      warnings: [],
      platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
      report: { pageUrl: "https://item.taobao.com/item.htm?id=no-selection", candidates: [candidate()] },
      tabId: 203,
      pageUrl: "https://item.taobao.com/item.htm?id=no-selection"
    })
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  await instance.scan();
  findButtonByText(rootElement, "保存选中图片（0）").dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(sentCount, 0);
  assert.match(instance.state.status, /请先勾选/);
});

test("Service Worker 接受合法淘宝和天猫来源并按选择数量下载", async () => {
  for (const fixture of [
    makeMarketplaceDownloadSource({ tabId: 301, pageUrl: "https://item.taobao.com/item.htm?id=download-ok", platform: "TAOBAO" }),
    makeMarketplaceDownloadSource({ tabId: 302, pageUrl: "https://detail.tmall.com/item.htm?id=download-ok", platform: "TMALL" })
  ]) {
    const { chromeApi, downloads } = makeDownloadChromeApi(fixture);
    const result = await serviceWorker.downloadSelected({
      type: core.DOWNLOAD_MESSAGE_TYPE,
      source: fixture,
      candidates: [
        { absoluteUrl: "https://img.alicdn.test/one.webp", filename: "competitor-images/2026-08-10/one.webp" },
        { absoluteUrl: "https://img.alicdn.test/two.webp", filename: "competitor-images/2026-08-10/two.webp" }
      ]
    }, chromeApi, { maxAttempts: 1, delayMs: 0 });

    assert.equal(result.ok, true);
    assert.equal(result.successCount, 2);
    assert.equal(downloads.length, 2);
  }
});

test("Service Worker 下载来源缺失、平台不匹配、跨标签页和导航变化均拒绝", async () => {
  const validCandidate = { absoluteUrl: "https://img.alicdn.test/one.webp", filename: "competitor-images/2026-08-10/one.webp" };
  const missingSource = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    candidates: [validCandidate]
  }, makeDownloadChromeApi().chromeApi, { maxAttempts: 1, delayMs: 0 });
  assert.equal(missingSource.ok, false);
  assert.equal(missingSource.code, "DOWNLOAD_SOURCE_MISSING");

  const platformMismatchSource = makeMarketplaceDownloadSource({
    tabId: 401,
    pageUrl: "https://detail.tmall.com/item.htm?id=wrong-platform",
    platform: "TAOBAO"
  });
  const platformMismatchChrome = makeDownloadChromeApi(platformMismatchSource);
  const platformMismatch = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: platformMismatchSource,
    candidates: [validCandidate]
  }, platformMismatchChrome.chromeApi, { maxAttempts: 1, delayMs: 0 });
  assert.equal(platformMismatch.ok, false);
  assert.equal(platformMismatch.code, "DOWNLOAD_SOURCE_PLATFORM_MISMATCH");
  assert.equal(platformMismatchChrome.downloads.length, 0);

  const tabSource = makeMarketplaceDownloadSource({ tabId: 402, pageUrl: "https://item.taobao.com/item.htm?id=old-tab" });
  const tabMismatchChrome = makeDownloadChromeApi(tabSource, { activeTabId: 999 });
  const tabMismatch = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: tabSource,
    candidates: [validCandidate]
  }, tabMismatchChrome.chromeApi, { maxAttempts: 1, delayMs: 0 });
  assert.equal(tabMismatch.ok, false);
  assert.equal(tabMismatch.code, "DOWNLOAD_SOURCE_TAB_MISMATCH");
  assert.equal(tabMismatchChrome.downloads.length, 0);

  const staleSource = makeMarketplaceDownloadSource({ tabId: 403, pageUrl: "https://item.taobao.com/item.htm?id=before-nav" });
  const staleChrome = makeDownloadChromeApi(staleSource, { activeUrl: "https://item.taobao.com/item.htm?id=after-nav" });
  const staleResult = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: staleSource,
    candidates: [validCandidate]
  }, staleChrome.chromeApi, { maxAttempts: 1, delayMs: 0 });
  assert.equal(staleResult.ok, false);
  assert.equal(staleResult.code, "STALE_DOWNLOAD_SOURCE");
  assert.equal(staleChrome.downloads.length, 0);
});

test("迟到扫描结果不能覆盖新页面下载来源，重新扫描使用新快照", async () => {
  const resolvers = [];
  const instance = sidebar.createSidebar(new UiDocument(), {}, {
    nativeSidePanel: true,
    scanProvider: () => new Promise((resolve) => resolvers.push(resolve))
  });
  const rootElement = new UiElement("side-panel-root", new UiDocument());
  instance.mount(rootElement);

  const firstScan = instance.scan();
  const secondScan = instance.scan({ force: true });
  resolvers[1]({
    mode: "taobao-adapter",
    warnings: [],
    platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
    report: {
      pageUrl: "https://item.taobao.com/item.htm?id=new-snapshot",
      candidates: [candidate({ absoluteUrl: "https://img.alicdn.test/new.webp" })]
    },
    tabId: 502,
    windowId: 8,
    pageTitle: "新页面",
    pageUrl: "https://item.taobao.com/item.htm?id=new-snapshot"
  });
  await secondScan;
  assert.equal(instance.state.downloadSource.pageUrl, "https://item.taobao.com/item.htm?id=new-snapshot");
  assert.equal(instance.state.downloadSource.tabId, 502);

  resolvers[0]({
    mode: "taobao-adapter",
    warnings: [],
    platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
    report: {
      pageUrl: "https://item.taobao.com/item.htm?id=old-snapshot",
      candidates: [candidate({ absoluteUrl: "https://img.alicdn.test/old.webp" })]
    },
    tabId: 501,
    windowId: 7,
    pageTitle: "旧页面",
    pageUrl: "https://item.taobao.com/item.htm?id=old-snapshot"
  });
  await firstScan;
  assert.equal(instance.state.downloadSource.pageUrl, "https://item.taobao.com/item.htm?id=new-snapshot");
  assert.equal(instance.state.candidates[0].absoluteUrl, "https://img.alicdn.test/new.webp");
});

test("Service Worker 在扫描返回后发现 tab URL 已变化时丢弃旧结果", async () => {
  serviceWorker.clearAuthorizedScanContext();
  let getCount = 0;
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      contains(_options, callback) {
        callback(true);
      }
    },
    tabs: {
      query(_options, callback) {
        callback([{ id: 55, windowId: 2, title: "淘宝商品页", url: "https://item.taobao.com/item.htm?id=old" }]);
      },
      get(tabId, callback) {
        getCount += 1;
        callback({ id: tabId, windowId: 2, title: "淘宝商品页", url: "https://item.taobao.com/item.htm?id=new" });
      },
      sendMessage(_tabId, message, callback) {
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: scanBridge.BRIDGE_NAME, version: "test" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: "taobao-adapter",
            warnings: [],
            report: { candidates: [candidate({ absoluteUrl: "https://cdn.example.test/stale.webp" })] },
            pageTitle: "旧淘宝商品页",
            pageUrl: "https://item.taobao.com/item.htm?id=old"
          }
        });
      }
    },
    scripting: {
      executeScript() {
        throw new Error("已有内容桥时不应注入");
      }
    }
  };

  await assert.rejects(
    () => serviceWorker.scanAuthorizedTab(chromeApi),
    (error) => error.code === "STALE_SCAN_RESULT" && /已忽略旧扫描结果/.test(error.message)
  );
  assert.equal(getCount, 1);
});

test("原生 Side Panel 工作台保留原比例图片和单一顶部通知实现", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /native-side-panel/);
  assert.match(source, /position: static/);
  assert.match(source, /state\.nativeSidePanel[\s\S]*shell\.append\(panel\)/);
  assert.match(source, /\.notice\[hidden\], \.notice-close\[hidden\] \{ display: none; \}/);
  assert.match(source, /dragover/);
  assert.match(source, /notice/);
  assert.match(source, /aria-atomic/);
  assert.match(source, /prefers-reduced-motion/);
  assert.match(source, /--motion-fast/);
  assert.match(source, /--motion-gallery/);
  assert.match(source, /--motion-drawer: 1000ms/);
  assert.match(source, /--motion-layout: 900ms/);
  assert.match(source, /--motion-group/);
  assert.match(source, /\.workspace \{[^}]*display: flex;/);
  const filterPanelRule = source.match(/\.filter-panel \{[^}]*\}/)?.[0] || "";
  const filterOpenRule = source.match(/\.workspace\.is-filter-open \.filter-panel \{[^}]*\}/)?.[0] || "";
  const filterInnerRule = source.match(/\.filter-panel-inner \{[^}]*\}/)?.[0] || "";
  const galleryRule = source.match(/\.horizontal-gallery \{[^}]*\}/)?.[0] || "";
  const galleryRowRule = source.match(/\.gallery-row \{[^}]*\}/)?.[0] || "";
  const galleryCardRule = source.match(/\.horizontal-gallery \.card \{[^}]*\}/)?.[0] || "";
  const galleryActiveRule = source.match(/\.horizontal-gallery \.card\.is-gallery-active \{[^}]*\}/)?.[0] || "";
  const galleryThumbRule = source.match(/\.horizontal-gallery \.thumb \{[^}]*\}/)?.[0] || "";
  const galleryImageRule = source.match(/\.horizontal-gallery \.thumb img \{[^}]*\}/)?.[0] || "";
  const masonryRule = source.match(/\.masonry-grid \{[^}]*\}/)?.[0] || "";
  const masonryCardRule = source.match(/\.masonry-grid \.card \{[^}]*\}/)?.[0] || "";
  const masonryHoverRule = source.match(/\.masonry-grid \.card:hover, \.masonry-grid \.card:focus, \.masonry-grid \.card:focus-within, \.masonry-grid \.card\.is-masonry-hover \{[^}]*\}/)?.[0] || "";
  const masonryImageRule = source.match(/\.masonry-grid \.thumb img \{[^}]*\}/)?.[0] || "";
  const cardRule = source.match(/(?:^|\n)\s*\.card \{[^}]*\}/)?.[0] || "";
  const layoutShiftRule = source.match(/\.card\.is-layout-shifting \{[^}]*\}/)?.[0] || "";
  const layoutAnimateRule = source.match(/\.card\.is-layout-animating \{[^}]*\}/)?.[0] || "";
  const selectedRule = source.match(/\.card\.is-selected,[^}]*\}/)?.[0] || "";
  assert.match(filterPanelRule, /width: 0px;/);
  assert.match(filterPanelRule, /flex: 0 0 auto;/);
  assert.match(filterPanelRule, /overflow: hidden;/);
  assert.match(filterPanelRule, /transition: width var\(--motion-drawer\)/);
  assert.doesNotMatch(filterPanelRule, /max-width|flex-basis/);
  assert.match(filterOpenRule, /width: var\(--drawer-width\);/);
  assert.doesNotMatch(filterOpenRule, /max-width|flex-basis/);
  assert.match(filterInnerRule, /opacity: 0;[\s\S]*transform: translateX\(100%\);/);
  assert.match(filterInnerRule, /opacity 900ms var\(--motion-ease\), transform var\(--motion-drawer\)/);
  assert.match(source, /\.workspace\.is-filter-open \.filter-panel-inner \{[^}]*opacity: 1;[\s\S]*transform: translateX\(0\);/);
  assert.match(galleryRule, /display: grid;/);
  assert.match(galleryRule, /overflow: visible;/);
  assert.match(galleryRowRule, /display: flex;/);
  assert.match(galleryRowRule, /width: 100%;/);
  assert.match(galleryRowRule, /overflow: hidden;/);
  assert.match(galleryCardRule, /--gallery-flex-grow: 1;/);
  assert.match(galleryCardRule, /flex-grow: var\(--gallery-flex-grow\);/);
  assert.match(galleryCardRule, /flex-basis: 0;/);
  assert.match(galleryCardRule, /transition-property: flex-grow, filter;/);
  assert.match(galleryCardRule, /overflow: hidden;/);
  assert.match(galleryActiveRule, /--gallery-flex-grow: 4;/);
  assert.doesNotMatch(galleryCardRule + galleryActiveRule, /56px|124px|92px|176px|--gallery-card-basis|--gallery-image-scale/);
  assert.match(galleryThumbRule, /height: clamp\(132px, 24vw, 216px\);/);
  assert.match(galleryThumbRule, /overflow: hidden;/);
  assert.match(galleryImageRule, /height: 100%;/);
  assert.match(galleryImageRule, /object-fit: cover;/);
  assert.doesNotMatch(galleryImageRule, /scale\(/);
  assert.match(masonryRule, /column-width: 132px;/);
  assert.match(masonryRule, /column-gap: 6px;/);
  assert.match(masonryRule, /overflow: visible;/);
  assert.match(masonryCardRule, /display: inline-block;/);
  assert.match(masonryCardRule, /width: 100%;/);
  assert.match(masonryCardRule, /transition-property: transform, filter;/);
  assert.match(masonryHoverRule, /transform: scale\(1\.32\);/);
  assert.match(masonryImageRule, /width: 100%;[\s\S]*height: auto;/);
  assert.doesNotMatch(masonryImageRule, /object-fit:\s*contain|height:\s*100%/);
  assert.match(cardRule, /border: 0;/);
  assert.match(cardRule, /background: transparent;/);
  assert.match(cardRule, /box-shadow: none;/);
  assert.doesNotMatch(cardRule, /padding:/);
  assert.match(layoutShiftRule, /translate3d\(var\(--layout-shift-x/);
  assert.match(layoutShiftRule, /transition: none !important;/);
  assert.match(layoutAnimateRule, /transform var\(--motion-layout\)/);
  assert.match(layoutAnimateRule, /opacity var\(--motion-layout\)/);
  assert.match(selectedRule, /outline: 3px solid var\(--studio-success\);/);
  assert.match(selectedRule, /box-shadow: inset 0 0 0 2px rgba\(84, 209, 139, \.96\)/);
  assert.ok(source.indexOf(".card:focus-visible { outline: 2px solid var(--studio-accent);") < source.indexOf(".card.is-selected"), "选中态描边优先于键盘焦点描边");
  assert.match(source, /\.gallery-row\.is-row-active \{ z-index: 3; \}/);
  assert.match(source, /\.masonry-grid \.card\.is-masonry-left \{ --masonry-transform-origin: left top; \}/);
  assert.match(source, /\.masonry-grid \.card\.is-masonry-right \{ --masonry-transform-origin: right top; \}/);
  assert.match(source, /\.masonry-grid \.card\.is-masonry-middle \{ --masonry-transform-origin: center top; \}/);
  assert.match(source, /\.group-body \{[^}]*transition: height var\(--motion-group\)/);
  assert.match(source, /\.success-particle/);
  assert.match(source, /prefers-reduced-motion[\s\S]*\.success-particle/);
  assert.match(source, /\.card-info/);
  assert.match(source, /\.card-head \{ position: absolute/);
  assert.match(source, /\.card-info \{ position: absolute/);
  assert.match(source, /visibility: hidden/);
  assert.match(source, /\.card\.is-selected \.selection-indicator/);
  assert.doesNotMatch(source, /\.card-head label/);
  assert.match(source, /\.preview-overlay/);
  assert.match(source, /object-fit: contain/);
  assert.match(source, /event\.stopPropagation\(\)/);
  assert.match(source, /key === "Escape"/);
  assert.match(source, /--studio-success: #54D18B;/);
  assert.match(source, /#07080B/);
  assert.match(source, /category: candidate\.category/);
  assert.match(source, /height: auto; max-height: none; transition: filter 140ms ease/);
  assert.doesNotMatch(source, /transition:\s*all/);
  assert.doesNotMatch(source, /\.detail-accordion/);
  assert.doesNotMatch(source, /移入主图|移入详情图|card-actions/);
  assert.doesNotMatch(source, /\.footer\s*\{/);
});

test("M4-A.4R1 锁定原手风琴和瀑布流结构，拦截失败版统一卡片网格", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const galleryRule = source.match(/\.horizontal-gallery \{[^}]*\}/)?.[0] || "";
  const galleryRowRule = source.match(/\.gallery-row \{[^}]*\}/)?.[0] || "";
  const galleryCardRule = source.match(/\.horizontal-gallery \.card \{[^}]*\}/)?.[0] || "";
  const galleryActiveRule = source.match(/\.horizontal-gallery \.card\.is-gallery-active \{[^}]*\}/)?.[0] || "";
  const galleryFewActiveRule = source.match(/\.horizontal-gallery\.is-few \.card\.is-gallery-active \{[^}]*\}/)?.[0] || "";
  const galleryThumbRule = source.match(/\.horizontal-gallery \.thumb \{[^}]*\}/)?.[0] || "";
  const galleryImageRule = source.match(/\.horizontal-gallery \.thumb img \{[^}]*\}/)?.[0] || "";
  const masonryRule = source.match(/\.masonry-grid \{[^}]*\}/)?.[0] || "";
  const masonryCardRule = source.match(/\.masonry-grid \.card \{[^}]*\}/)?.[0] || "";
  const masonryHoverRule = source.match(/\.masonry-grid \.card:hover, \.masonry-grid \.card:focus, \.masonry-grid \.card:focus-within, \.masonry-grid \.card\.is-masonry-hover \{[^}]*\}/)?.[0] || "";
  const masonryImageRule = source.match(/\.masonry-grid \.thumb img \{[^}]*\}/)?.[0] || "";
  const cardHeadRule = source.match(/\.card-head \{[^}]*\}/)?.[0] || "";
  const cardInfoRule = source.match(/\.card-info \{[^}]*\}/)?.[0] || "";

  assert.match(source, /const GALLERY_MAX_ITEMS_PER_ROW = 7;/);
  assert.doesNotMatch(source, /WORKBENCH_CARD_TARGET_WIDTH|WORKBENCH_GRID_GAP|getWorkbenchGridColumnCount|--studio-card-min|--studio-grid-gap/);
  assert.doesNotMatch(source, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(/);
  assert.doesNotMatch(source, /max-items-per-row\s*=\s*3|GALLERY_MAX_ITEMS_PER_ROW\s*=\s*3/);
  assert.match(source, /if \(category === CATEGORY\.MAIN\) \{[\s\S]*body\.appendChild\(renderHorizontalGallery\(category, candidates\)\);[\s\S]*\} else \{[\s\S]*body\.appendChild\(renderMasonryGrid\(category, candidates\)\);/);
  assert.match(source, /function wireGalleryCard\(row, card, isDefault/);
  assert.match(source, /function wireMasonryCard\(grid, card, index, columnCount\)/);

  assert.match(galleryRule, /display: grid;/);
  assert.match(galleryRowRule, /display: flex;/);
  assert.match(galleryRowRule, /gap: 5px;/);
  assert.match(galleryRowRule, /overflow: hidden;/);
  assert.doesNotMatch(galleryRowRule, /grid-template-columns|display:\s*grid/);
  assert.match(galleryCardRule, /flex-grow: var\(--gallery-flex-grow\);/);
  assert.match(galleryCardRule, /flex-basis: 0;/);
  assert.match(galleryCardRule, /flex-direction: column;/);
  assert.match(galleryCardRule, /transition-property: flex-grow, filter;/);
  assert.doesNotMatch(galleryCardRule, /flex-basis:\s*auto|min-width:\s*240px|width:\s*240px/);
  assert.match(galleryActiveRule, /--gallery-flex-grow: 4;/);
  assert.match(galleryFewActiveRule, /--gallery-flex-grow: 3\.4;/);
  assert.match(galleryThumbRule, /height: clamp\(132px, 24vw, 216px\);/);
  assert.match(galleryThumbRule, /overflow: hidden;/);
  assert.doesNotMatch(galleryThumbRule, /aspect-ratio|height:\s*168px|min-height/);
  assert.match(galleryImageRule, /object-fit: cover;/);
  assert.doesNotMatch(galleryImageRule, /object-fit:\s*contain|height:\s*auto/);

  assert.match(masonryRule, /column-width: 132px;/);
  assert.match(masonryRule, /column-count: auto;/);
  assert.match(masonryRule, /column-gap: 6px;/);
  assert.doesNotMatch(masonryRule, /display:\s*grid|grid-template-columns/);
  assert.match(masonryCardRule, /display: inline-block;/);
  assert.match(masonryCardRule, /transition-property: transform, filter;/);
  assert.match(masonryHoverRule, /transform: scale\(1\.32\);/);
  assert.match(masonryImageRule, /width: 100%;[\s\S]*height: auto;[\s\S]*object-fit: initial;/);
  assert.doesNotMatch(masonryImageRule, /height:\s*100%|object-fit:\s*contain/);
  assert.match(cardHeadRule, /position: absolute;/);
  assert.match(cardInfoRule, /position: absolute;/);
  assert.match(cardInfoRule, /visibility: hidden;/);
  assert.doesNotMatch(cardHeadRule + cardInfoRule, /position:\s*static/);
});

test("原生 Side Panel 不创建顶部残留 resize 或 collapse 控件", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  assert.equal(findByClass(shadowRoot, "resize-handle"), null);
  assert.equal(findByClass(shadowRoot, "handle"), null);
  assert.equal(findByClass(shadowRoot, "notice").hidden, true);
});

test("筛选抽屉默认关闭、不占布局宽度，打开关闭不会重置筛选值", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/normal.webp", category: "OTHER" }),
    candidate({ absoluteUrl: "https://img.example.test/noise.webp", category: "OTHER", suspicious: true })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.render();

  const workspace = findByClass(shadowRoot, "workspace");
  const filterPanel = findByClass(shadowRoot, "filter-panel");
  const filterInner = findByClass(shadowRoot, "filter-panel-inner");
  const filterToggle = findByClass(shadowRoot, "filter-toggle");
  const groupBeforeToggle = findByClass(shadowRoot, "group-other");
  assert.equal(instance.state.filterDrawerOpen, false);
  assert.equal(hasClass(workspace, "is-filter-open"), false);
  assert.equal(filterPanel.getAttribute("aria-hidden"), "true");
  assert.ok(filterInner, "筛选抽屉内部节点关闭时仍稳定存在");
  assert.equal(filterToggle.getAttribute("aria-expanded"), "false");
  assert.equal(findByClass(shadowRoot, "check-field").children[0].textContent, "包含低质量图片");

  filterToggle.dispatch("click");
  assert.equal(instance.state.filterDrawerOpen, true);
  assert.equal(hasClass(workspace, "is-filter-open"), true);
  assert.equal(filterPanel.getAttribute("aria-hidden"), "false");
  assert.equal(findByClass(shadowRoot, "filter-panel"), filterPanel, "打开抽屉不重建抽屉节点");
  assert.equal(findByClass(shadowRoot, "filter-panel-inner"), filterInner, "打开抽屉不重建抽屉内部节点");
  assert.equal(findByClass(shadowRoot, "group-other"), groupBeforeToggle, "打开抽屉不触发图片分组完整 render");
  assert.equal(filterToggle.getAttribute("aria-expanded"), "true");
  assert.equal(hasClass(filterToggle, "is-popping"), true);

  const minWidth = findFilterControlByLabel(shadowRoot, "最低宽度");
  minWidth.value = "700";
  minWidth.dispatch("input");
  assert.equal(instance.state.filters.minWidth, "700");
  assert.equal(filterToggle.textContent, "筛选（1）");
  assert.equal(hasClass(filterToggle, "has-active-filters"), true);
  assert.equal(sidebar.countActiveFilters(instance.state), 1);

  documentRef.dispatch("keydown", { key: "Escape" });
  assert.equal(instance.state.filterDrawerOpen, false);
  assert.equal(filterPanel.getAttribute("aria-hidden"), "true");
  assert.equal(findByClass(shadowRoot, "filter-panel"), filterPanel, "关闭抽屉不删除抽屉节点");
  assert.equal(findByClass(shadowRoot, "filter-panel-inner"), filterInner, "关闭抽屉不删除抽屉内部节点");
  assert.equal(documentRef.activeElement, filterToggle);
  assert.equal(instance.state.filters.minWidth, "700");

  filterToggle.dispatch("click");
  const lowQualityCheckbox = findByClass(shadowRoot, "check-field").children.find((child) => child.tagName === "INPUT");
  lowQualityCheckbox.checked = true;
  lowQualityCheckbox.dispatch("change");
  assert.equal(sidebar.countActiveFilters(instance.state), 2);
  findButtonByText(shadowRoot, "重置筛选").dispatch("click");
  assert.equal(instance.state.filters.minWidth, "");
  assert.equal(instance.state.showSuspicious, false);
  assert.equal(filterToggle.textContent, "筛选");
  assert.equal(sidebar.countActiveFilters(instance.state), 0);
});

test("filter drawer rapid toggles keep drawer and image nodes stable", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/other-stable-1.webp", category: "OTHER" }),
    candidate({ absoluteUrl: "https://img.example.test/other-stable-2.webp", category: "OTHER" })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.state.selected.add(items[0].absoluteUrl);
  instance.render();

  const workspace = findByClass(shadowRoot, "workspace");
  const filterPanel = findByClass(shadowRoot, "filter-panel");
  const filterInner = findByClass(shadowRoot, "filter-panel-inner");
  const filterToggle = findByClass(shadowRoot, "filter-toggle");
  const groupOther = findByClass(shadowRoot, "group-other");
  const firstCard = findAllByClass(groupOther, "card")[0];

  filterToggle.dispatch("click");
  filterToggle.dispatch("click");
  filterToggle.dispatch("click");
  assert.equal(findByClass(shadowRoot, "filter-panel"), filterPanel);
  assert.equal(findByClass(shadowRoot, "filter-panel-inner"), filterInner);
  assert.equal(findByClass(shadowRoot, "group-other"), groupOther);
  assert.equal(findAllByClass(groupOther, "card")[0], firstCard);
  assert.equal(hasClass(workspace, "is-filter-open"), true);
  assert.equal(filterPanel.getAttribute("aria-hidden"), "false");
  assert.equal(instance.state.selected.has(items[0].absoluteUrl), true);

  filterToggle.dispatch("click");
  assert.equal(findByClass(shadowRoot, "filter-panel"), filterPanel);
  assert.equal(findByClass(shadowRoot, "filter-panel-inner"), filterInner);
  assert.equal(findByClass(shadowRoot, "group-other"), groupOther);
  assert.equal(findAllByClass(groupOther, "card")[0], firstCard);
  assert.equal(hasClass(workspace, "is-filter-open"), false);
  assert.equal(filterPanel.getAttribute("aria-hidden"), "true");
});

test("MAIN 使用无框手风琴，DETAIL 和 OTHER 使用无框瀑布流且节点稳定", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/main-1.webp", category: "MAIN" }),
    candidate({ absoluteUrl: "https://img.example.test/main-2.webp", category: "MAIN" }),
    candidate({ absoluteUrl: "https://img.example.test/main-3.webp", category: "MAIN" }),
    candidate({ absoluteUrl: "https://img.example.test/main-4.webp", category: "MAIN" }),
    candidate({ absoluteUrl: "https://img.example.test/detail-1.webp", category: "DETAIL", naturalHeight: 1800, renderedHeight: 1200 }),
    candidate({ absoluteUrl: "https://img.example.test/detail-2.webp", category: "DETAIL", naturalHeight: 1600, renderedHeight: 1000 }),
    candidate({ absoluteUrl: "https://img.example.test/other.webp", category: "OTHER" })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.state.selected.add(items[0].absoluteUrl);
  instance.render();

  const mainAccordion = findByClass(shadowRoot, "main-accordion");
  const detailMasonry = findByClass(shadowRoot, "detail-masonry");
  const otherMasonry = findByClass(shadowRoot, "other-masonry");
  assert.ok(mainAccordion);
  assert.ok(detailMasonry);
  assert.ok(otherMasonry);
  assert.equal(hasClass(mainAccordion, "is-many"), true);
  assert.equal(hasClass(mainAccordion, "horizontal-gallery"), true);
  assert.equal(hasClass(detailMasonry, "masonry-grid"), true);
  assert.equal(hasClass(otherMasonry, "masonry-grid"), true);
  assert.equal(hasClass(detailMasonry, "horizontal-gallery"), false);
  assert.equal(findByClass(shadowRoot, "detail-accordion"), null);
  assert.equal(findByClass(shadowRoot, "group-other") !== null, true);

  const mainRows = findAllByClass(mainAccordion, "gallery-row");
  const mainCardsBefore = findAllByClass(mainAccordion, "gallery-card");
  const mainDefault = mainCardsBefore[0];
  const mainTarget = mainCardsBefore[1];
  assert.equal(mainDefault.getAttribute("data-layout-key"), items[0].absoluteUrl);
  assert.equal(mainTarget.getAttribute("data-layout-key"), items[1].absoluteUrl);
  assert.equal(hasClass(mainDefault, "is-gallery-default"), true);
  assert.equal(hasClass(mainDefault, "is-gallery-active"), true);
  mainTarget.dispatch("pointerenter");
  assert.equal(findAllByClass(mainAccordion, "gallery-card")[1], mainTarget, "hover 不重建图片 DOM");
  assert.equal(findAllByClass(mainRows[0], "gallery-card")[1], mainTarget, "hover 不重建本行图片 DOM");
  assert.equal(hasClass(mainTarget, "is-gallery-active"), true);
  assert.equal(hasClass(mainDefault, "is-gallery-active"), false);
  assert.equal(onlyActiveGalleryCard(mainRows[0]), mainTarget);
  assert.equal(items[0].category, "MAIN");
  assert.equal(instance.state.selected.has(items[0].absoluteUrl), true);
  mainRows[0].dispatch("pointerleave");
  assert.equal(hasClass(mainDefault, "is-gallery-active"), false);
  assert.equal(hasClass(mainTarget, "is-gallery-active"), true, "离开主图区域后保留最后悬停项");

  const detailCards = findAllByClass(detailMasonry, "masonry-card");
  const detailDefault = detailCards[0];
  const detailCard = detailCards[1];
  assert.equal(detailDefault.getAttribute("data-layout-key"), items[4].absoluteUrl);
  assert.equal(detailCard.getAttribute("data-layout-key"), items[5].absoluteUrl);
  assert.equal(findAllByClass(detailMasonry, "gallery-card").length, 0);
  assert.equal(hasClass(detailDefault, "is-gallery-active"), false);
  detailCard.dispatch("focusin");
  assert.equal(findAllByClass(detailMasonry, "masonry-card")[1], detailCard, "DETAIL hover/focus 不重建图片 DOM");
  assert.equal(hasClass(detailCard, "is-masonry-hover"), true);
  assert.equal(hasClass(detailDefault, "is-masonry-hover"), false);
  assert.equal(items[4].category, "DETAIL");
  assert.equal(instance.state.selected.has(items[4].absoluteUrl), false);
  detailCard.dispatch("focusout");
  assert.equal(hasClass(detailDefault, "is-masonry-hover"), false);
  assert.equal(hasClass(detailCard, "is-masonry-hover"), false);
  detailMasonry.getBoundingClientRect = () => ({ left: 0, width: 300 });
  detailDefault.getBoundingClientRect = () => ({ left: 4, width: 80 });
  detailCard.getBoundingClientRect = () => ({ left: 218, width: 72 });
  detailDefault.dispatch("pointerenter");
  assert.equal(hasClass(detailDefault, "is-masonry-left"), true, "靠左图片向右侧展开");
  detailCard.dispatch("pointerenter");
  assert.equal(hasClass(detailDefault, "is-masonry-hover"), false, "切换 hover 时不会残留多个浮层状态");
  assert.equal(hasClass(detailCard, "is-masonry-right"), true, "靠右图片向左侧展开");
  assert.equal(hasClass(detailCard, "is-masonry-hover"), true);
  detailCard.dispatch("pointerleave");
  assert.equal(hasClass(detailCard, "is-masonry-hover"), false);

  const otherCards = findAllByClass(otherMasonry, "masonry-card");
  assert.equal(otherCards.length, 1);
  otherCards[0].dispatch("pointerenter");
  assert.equal(hasClass(otherCards[0], "is-masonry-hover"), true);
  otherCards[0].dispatch("pointerleave");
  assert.equal(hasClass(otherCards[0], "is-masonry-hover"), false);
});

test("M4-A.4R1 fixture 保留横向 DETAIL 的选择、预览和下载入口", async () => {
  const sentMessages = [];
  const chromeApi = {
    runtime: {
      sendMessage(message) {
        sentMessages.push(message);
        return Promise.resolve({
          ok: true,
          successCount: message.candidates.length,
          failedCount: 0,
          unconfirmedCount: 0
        });
      }
    }
  };
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, chromeApi, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/main-750x750.jpg", category: "MAIN", naturalWidth: 750, naturalHeight: 750, renderedWidth: 750, renderedHeight: 750, format: "JPG", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/main-800x800.jpeg", category: "MAIN", naturalWidth: 800, naturalHeight: 800, renderedWidth: 800, renderedHeight: 800, format: "JPEG", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/detail-750x450.png", category: "DETAIL", naturalWidth: 750, naturalHeight: 450, renderedWidth: 750, renderedHeight: 450, format: "PNG", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/detail-750x1000.jpg", category: "DETAIL", naturalWidth: 750, naturalHeight: 1000, renderedWidth: 750, renderedHeight: 1000, format: "JPG", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/detail-750x3000.jpeg", category: "DETAIL", naturalWidth: 750, naturalHeight: 3000, renderedWidth: 750, renderedHeight: 3000, format: "JPEG", previewSupported: true })
  ];
  instance.state.candidates = items;
  instance.state.report = { pageUrl: "https://item.taobao.com/item.htm?id=fixture", candidates: items };
  instance.state.platform = { platform: "TAOBAO", hostname: "item.taobao.com" };
  instance.state.downloadSource = {
    tabId: 912,
    windowId: 12,
    pageUrl: "https://item.taobao.com/item.htm?id=fixture",
    platform: "TAOBAO",
    scanGeneration: 3
  };
  instance.render();

  const mainAccordion = findByClass(shadowRoot, "main-accordion");
  const detailMasonry = findByClass(shadowRoot, "detail-masonry");
  assert.equal(findAllByClass(mainAccordion, "gallery-card").length, 2);
  assert.deepEqual(findAllByClass(mainAccordion, "gallery-card").map((card) => card.getAttribute("data-layout-key")), [
    items[0].absoluteUrl,
    items[1].absoluteUrl
  ]);
  const detailCards = findAllByClass(detailMasonry, "masonry-card");
  assert.equal(detailCards.length, 3);
  assert.deepEqual(detailCards.map((card) => card.getAttribute("data-layout-key")), [
    items[2].absoluteUrl,
    items[3].absoluteUrl,
    items[4].absoluteUrl
  ]);
  assert.equal(items[2].category, "DETAIL");
  assert.equal(findAllByClass(detailMasonry, "gallery-card").length, 0);
  assert.equal(findAllByClass(detailMasonry, "thumb")[0].children.find((child) => child.tagName === "IMG").src, items[2].absoluteUrl);

  const detail450Card = detailCards[0];
  findByClass(detail450Card, "thumb").dispatch("click");
  assert.equal(instance.state.selected.has(items[2].absoluteUrl), true);
  assert.equal(hasClass(findAllByClass(findByClass(shadowRoot, "detail-masonry"), "masonry-card")[0], "is-selected"), true);

  const selectedDetailCard = findAllByClass(findByClass(shadowRoot, "detail-masonry"), "masonry-card")[0];
  const previewButton = findByClass(selectedDetailCard, "preview-button");
  previewButton.dispatch("click");
  assert.equal(findByClass(shadowRoot, "preview-overlay").hidden, false);
  assert.equal(findByClass(shadowRoot, "preview-image").src, items[2].absoluteUrl);
  assert.match(findByClass(shadowRoot, "preview-info").textContent, /750×450/);

  findButtonByText(shadowRoot, "保存选中图片（1）").dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].type, core.DOWNLOAD_MESSAGE_TYPE);
  assert.deepEqual(sentMessages[0].source, instance.state.downloadSource);
  assert.equal(sentMessages[0].candidates.length, 1);
  assert.equal(sentMessages[0].candidates[0].absoluteUrl, items[2].absoluteUrl);
  assert.equal(sentMessages[0].candidates[0].category, "DETAIL");
});

test("M4-A.4R4 keeps active MAIN, DETAIL card click, preview boundary and selected badge", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/main-feedback-1.webp", category: "MAIN", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/main-feedback-2.webp", category: "MAIN", previewSupported: true }),
    candidate({ absoluteUrl: "https://img.example.test/detail-feedback-1.webp", category: "DETAIL", naturalWidth: 750, naturalHeight: 450, previewSupported: true })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.render();

  const mainRow = findByClass(findByClass(shadowRoot, "main-accordion"), "gallery-row");
  const mainCards = findAllByClass(mainRow, "gallery-card");
  mainCards[1].dispatch("pointerenter");
  findByClass(mainCards[1], "thumb").dispatch("click");
  assert.equal(instance.state.selected.has(items[1].absoluteUrl), true);

  const refreshedMainRow = findByClass(findByClass(shadowRoot, "main-accordion"), "gallery-row");
  const refreshedMainCards = findAllByClass(refreshedMainRow, "gallery-card");
  assert.equal(onlyActiveGalleryCard(refreshedMainRow).getAttribute("data-layout-key"), items[1].absoluteUrl);
  assert.equal(hasClass(refreshedMainCards[0], "is-gallery-default"), true, "首张仍是默认项，但不抢回当前展示图");
  assert.equal(hasClass(refreshedMainCards[1], "is-selected"), true);
  assert.equal(refreshedMainCards[1].getAttribute("aria-pressed"), "true");
  assert.match(refreshedMainCards[1].getAttribute("aria-label"), /^已选，图片候选：主图/);
  assert.equal(findByClass(refreshedMainCards[1], "selection-indicator").textContent, "已选");
  assert.equal(findByClass(refreshedMainCards[0], "selection-indicator"), null);

  const detailCard = findAllByClass(findByClass(shadowRoot, "detail-masonry"), "masonry-card")[0];
  const detailPreviewBeforeSelection = findByClass(detailCard, "preview-button");
  assert.equal(detailPreviewBeforeSelection.textContent, "预览");
  detailPreviewBeforeSelection.dispatch("click");
  assert.equal(instance.state.selected.has(items[2].absoluteUrl), false, "预览只打开预览，不切换选择");
  assert.equal(findByClass(shadowRoot, "preview-overlay").hidden, false);
  assert.equal(findByClass(shadowRoot, "preview-image").src, items[2].absoluteUrl);

  findByClass(detailCard, "card-info").dispatch("click");
  assert.equal(instance.state.selected.has(items[2].absoluteUrl), true);
  const refreshedDetailCard = findAllByClass(findByClass(shadowRoot, "detail-masonry"), "masonry-card")[0];
  assert.equal(hasClass(refreshedDetailCard, "is-selected"), true);
  assert.equal(refreshedDetailCard.getAttribute("aria-pressed"), "true");
  assert.match(refreshedDetailCard.getAttribute("aria-label"), /^已选，图片候选：详情图/);
  assert.equal(findByClass(refreshedDetailCard, "selection-indicator").textContent, "已选");

  const previewButton = findByClass(refreshedDetailCard, "preview-button");
  assert.equal(previewButton.textContent, "预览");
  previewButton.dispatch("click");
  assert.equal(instance.state.selected.has(items[2].absoluteUrl), true, "选中后点击预览不反向取消选择");
  assert.equal(findByClass(shadowRoot, "preview-overlay").hidden, false);
  assert.equal(findByClass(shadowRoot, "preview-image").src, items[2].absoluteUrl);
});

test("M4-A.4R1 本地 fixture 在 320、480、805px 保持原响应画廊模型", () => {
  const cases = [
    { width: 320, mainPerRow: 4, mainRowSizes: [4, 4, 2], masonryColumns: "1" },
    { width: 480, mainPerRow: 4, mainRowSizes: [4, 4, 2], masonryColumns: "2" },
    { width: 805, mainPerRow: 6, mainRowSizes: [6, 4], masonryColumns: "4" }
  ];
  cases.forEach((fixture) => {
    const documentRef = new UiDocument();
    documentRef.defaultView.innerWidth = fixture.width;
    const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
    const shadowRoot = new UiElement("shadow-root", documentRef);
    instance.mount(shadowRoot);
    const mainItems = Array.from({ length: 10 }, (_value, index) => candidate({
      absoluteUrl: "https://img.example.test/r1-main-" + fixture.width + "-" + index + ".jpg",
      category: "MAIN",
      naturalWidth: index === 0 ? 750 : 800,
      naturalHeight: index === 0 ? 750 : 800,
      renderedWidth: index === 0 ? 750 : 800,
      renderedHeight: index === 0 ? 750 : 800,
      previewSupported: true
    }));
    const detailItems = [
      candidate({ absoluteUrl: "https://img.example.test/r1-detail-" + fixture.width + "-wide.png", category: "DETAIL", naturalWidth: 750, naturalHeight: 450, renderedWidth: 750, renderedHeight: 450, previewSupported: true }),
      candidate({ absoluteUrl: "https://img.example.test/r1-detail-" + fixture.width + "-portrait.jpg", category: "DETAIL", naturalWidth: 750, naturalHeight: 1000, renderedWidth: 750, renderedHeight: 1000, previewSupported: true }),
      candidate({ absoluteUrl: "https://img.example.test/r1-detail-" + fixture.width + "-long.jpeg", category: "DETAIL", naturalWidth: 750, naturalHeight: 3000, renderedWidth: 750, renderedHeight: 3000, previewSupported: true })
    ];
    const items = [...mainItems, ...detailItems];
    instance.state.candidates = items;
    instance.state.report = { candidates: items };
    instance.render();

    const mainAccordion = findByClass(shadowRoot, "main-accordion");
    const detailMasonry = findByClass(shadowRoot, "detail-masonry");
    const rows = findAllByClass(mainAccordion, "gallery-row");
    assert.equal(mainAccordion.getAttribute("data-items-per-row"), String(fixture.mainPerRow), fixture.width + "px MAIN per-row contract");
    assert.deepEqual(rows.map((row) => findAllByClass(row, "gallery-card").length), fixture.mainRowSizes);
    rows.forEach((row) => {
      assert.equal(hasClass(row, "gallery-row"), true);
      assert.notEqual(findAllByClass(row, "gallery-card").length, 1, "MAIN 不退化为 320px 单列普通卡片");
    });
    assert.equal(detailMasonry.getAttribute("data-masonry-columns"), fixture.masonryColumns);
    assert.equal(findAllByClass(detailMasonry, "masonry-card").length, 3);
    assert.equal(findAllByClass(detailMasonry, "gallery-card").length, 0);
    assert.deepEqual(findAllByClass(detailMasonry, "masonry-card").map((card) => card.getAttribute("data-layout-key")), detailItems.map((item) => item.absoluteUrl));
    assert.equal(sidebar.getGalleryItemsPerRow(fixture.width), fixture.mainPerRow);
  });
});

test("横向画廊按数量和宽度确定默认主导与每行上限", () => {
  const documentRef = new UiDocument();
  documentRef.defaultView.innerWidth = 920;
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const setMainCount = (count) => {
    const items = Array.from({ length: count }, (_value, index) => candidate({
      absoluteUrl: "https://img.example.test/main-count-" + index + ".webp",
      category: "MAIN"
    }));
    instance.state.candidates = items;
    instance.state.report = { candidates: items };
    instance.render();
    return findByClass(shadowRoot, "main-accordion");
  };

  assert.equal(hasClass(setMainCount(1), "is-single"), true);
  assert.equal(hasClass(setMainCount(3), "is-few"), true);
  const many = setMainCount(15);
  assert.equal(hasClass(many, "is-many"), true);
  assert.equal(many.getAttribute("data-items-per-row"), "7");
  const rows = findAllByClass(many, "gallery-row");
  assert.equal(rows.length, 3);
  assert.equal(rows[0].children.length, 7);
  assert.equal(rows[1].children.length, 7);
  assert.equal(rows[2].children.length, 1);
  rows.forEach((row, rowIndex) => {
    const cards = findAllByClass(row, "gallery-card");
    assert.equal(row.getAttribute("data-row-index"), String(rowIndex));
    assert.equal(cards[0].getAttribute("data-row-item-index"), "0");
    assert.equal(hasClass(cards[0], "is-gallery-default"), true);
    assert.equal(onlyActiveGalleryCard(row), cards[0]);
  });
  assert.equal(hasClass(findAllByClass(rows[0], "gallery-card")[0], "is-row-first"), true);
  assert.equal(hasClass(findAllByClass(rows[0], "gallery-card")[6], "is-row-last"), true);
  assert.equal(hasClass(findAllByClass(rows[0], "gallery-card")[3], "is-row-middle"), true);
  assert.equal(hasClass(findAllByClass(rows[2], "gallery-card")[0], "is-row-single"), true);
  const rowOneDefault = onlyActiveGalleryCard(rows[0]);
  const rowTwoDefault = onlyActiveGalleryCard(rows[1]);
  const rowThreeDefault = onlyActiveGalleryCard(rows[2]);
  const rowTwoTarget = findAllByClass(rows[1], "gallery-card")[4];
  rowTwoTarget.dispatch("pointerenter");
  assert.equal(onlyActiveGalleryCard(rows[0]), rowOneDefault, "切换第二行不改变第一行主导状态");
  assert.equal(onlyActiveGalleryCard(rows[1]), rowTwoTarget);
  assert.equal(onlyActiveGalleryCard(rows[2]), rowThreeDefault, "切换第二行不改变第三行主导状态");
  assert.equal(findAllByClass(rows[1], "gallery-card")[4], rowTwoTarget, "切换主导图不重建图片 DOM");
  findAllByClass(rows[1], "gallery-card")[2].dispatch("pointerenter");
  assert.equal(onlyActiveGalleryCard(rows[1]), findAllByClass(rows[1], "gallery-card")[2], "快速切换只保留当前目标为主导");
  rows[1].dispatch("pointerleave");
  assert.equal(onlyActiveGalleryCard(rows[1]), findAllByClass(rows[1], "gallery-card")[2], "离开当前行保留最后悬停项");
  assert.equal(onlyActiveGalleryCard(rows[0]), rowOneDefault, "第二行离开不改变第一行主导状态");
  assert.equal(onlyActiveGalleryCard(rows[2]), rowThreeDefault, "第二行离开不改变第三行主导状态");
  assert.equal(sidebar.getGalleryItemsPerRow(920), 7);
  assert.equal(sidebar.getGalleryItemsPerRow(700), 6);
  assert.equal(sidebar.getGalleryItemsPerRow(540), 5);
  assert.equal(sidebar.getGalleryItemsPerRow(360), 4);
});

test("主图、详情图和其他分组支持带高度过程的折叠，默认状态正确", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /getDefaultCollapsedGroups/);
  assert.match(source, /scrollHeight/);
  assert.match(source, /transitionend/);
  assert.match(source, /body\.style\.height = collapsed \? "0px" : "auto"/);
  assert.doesNotMatch(source, /\.group-body[^}]*display:\s*none/);
  assert.doesNotMatch(source, /group\.remove\(\)/);

  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);
  const items = [
    candidate({ absoluteUrl: "https://img.example.test/main.webp", category: "MAIN" }),
    candidate({ absoluteUrl: "https://img.example.test/detail.webp", category: "DETAIL" }),
    candidate({ absoluteUrl: "https://img.example.test/other.webp", category: "OTHER" })
  ];
  instance.state.candidates = items;
  instance.state.report = { candidates: items };
  instance.render();

  const mainGroup = findByClass(shadowRoot, "group-main");
  const detailGroup = findByClass(shadowRoot, "group-detail");
  const otherGroup = findByClass(shadowRoot, "group-other");
  const mainToggle = findByClass(mainGroup, "group-collapse-toggle");
  const detailToggle = findByClass(detailGroup, "group-collapse-toggle");
  const otherToggle = findByClass(otherGroup, "group-collapse-toggle");
  const mainBody = findByClass(mainGroup, "group-body");
  const otherBody = findByClass(otherGroup, "group-body");

  assert.equal(mainToggle.getAttribute("aria-expanded"), "true");
  assert.equal(detailToggle.getAttribute("aria-expanded"), "true");
  assert.equal(otherToggle.getAttribute("aria-expanded"), "false");
  assert.equal(mainBody.style.height, "auto");
  assert.equal(otherBody.style.height, "0px");
  assert.equal(otherBody.getAttribute("aria-hidden"), "true");

  mainToggle.dispatch("click");
  assert.equal(instance.state.collapsedGroups.MAIN, true);
  assert.equal(mainToggle.getAttribute("aria-expanded"), "false");
  assert.equal(mainBody.style.height, "0px");
  assert.equal(mainBody.getAttribute("aria-hidden"), "true");
  mainBody.dispatch("transitionend", { propertyName: "height" });
  assert.equal(mainBody.style.height, "0px");

  mainToggle.dispatch("click");
  assert.equal(instance.state.collapsedGroups.MAIN, false);
  assert.equal(mainToggle.getAttribute("aria-expanded"), "true");
  assert.equal(mainBody.style.height, "240px");
  mainBody.dispatch("transitionend", { propertyName: "height" });
  assert.equal(mainBody.style.height, "auto");
  assert.equal(mainBody.style.overflow, "visible");

  otherToggle.dispatch("click");
  otherToggle.dispatch("click");
  otherBody.dispatch("transitionend", { propertyName: "height" });
  assert.equal(instance.state.collapsedGroups.OTHER, true);
  assert.equal(otherToggle.getAttribute("aria-expanded"), "false");
  assert.equal(otherBody.style.height, "0px");
});

test("成功粒子会清理，错误通知才晃动，reduced-motion 下不产生粒子", async () => {
  const previousMatchMedia = global.matchMedia;
  const scanCollection = (item) => ({
    report: { candidates: [item] },
    platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
    mode: "adapter-dom-evidence",
    warnings: [],
    pageTitle: "商品页"
  });

  try {
    global.matchMedia = () => ({ matches: false });
    const documentRef = new UiDocument();
    const item = candidate({ absoluteUrl: "https://img.example.test/success.webp", category: "MAIN" });
    const instance = sidebar.createSidebar(documentRef, {}, {
      nativeSidePanel: true,
      scanProvider: async () => scanCollection(item)
    });
    const shadowRoot = new UiElement("shadow-root", documentRef);
    instance.mount(shadowRoot);
    await instance.scan();
    assert.equal(instance.state.statusType, "success");
    assert.equal(hasClass(findByClass(shadowRoot, "notice"), "is-shaking"), false);
    const particles = findAllByClass(shadowRoot, "success-particle");
    assert.equal(particles.length, 6);
    particles.forEach((particle) => particle.dispatch("animationend"));
    assert.equal(findAllByClass(shadowRoot, "success-particle").length, 0);

    const failedDocument = new UiDocument();
    const failedInstance = sidebar.createSidebar(failedDocument, {}, {
      nativeSidePanel: true,
      scanProvider: async () => { throw new Error("页面通信失败"); }
    });
    const failedRoot = new UiElement("shadow-root", failedDocument);
    failedInstance.mount(failedRoot);
    await failedInstance.scan();
    assert.equal(failedInstance.state.statusType, "error");
    assert.equal(hasClass(findByClass(failedRoot, "notice"), "is-shaking"), true);
    assert.equal(findAllByClass(failedRoot, "success-particle").length, 0);

    global.matchMedia = () => ({ matches: true });
    const reducedDocument = new UiDocument();
    const reducedItem = candidate({ absoluteUrl: "https://img.example.test/reduced.webp", category: "MAIN" });
    const reducedInstance = sidebar.createSidebar(reducedDocument, {}, {
      nativeSidePanel: true,
      scanProvider: async () => scanCollection(reducedItem)
    });
    const reducedRoot = new UiElement("shadow-root", reducedDocument);
    reducedInstance.mount(reducedRoot);
    await reducedInstance.scan();
    assert.equal(reducedInstance.state.statusType, "success");
    assert.equal(findAllByClass(reducedRoot, "success-particle").length, 0);
  } finally {
    if (previousMatchMedia === undefined) {
      delete global.matchMedia;
    } else {
      global.matchMedia = previousMatchMedia;
    }
  }
});

test("annotation mode uses masonry columns instead of row-aligned grid", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /\.annotation-grid \{ column-width: 190px; column-count: auto; column-gap: 10px; \}/);
  assert.match(source, /\.annotation-card \{ display: inline-block; width: 100%;/);
  assert.match(source, /\.annotation-card \{[^}]*break-inside: avoid;/);
  assert.doesNotMatch(source, /\.annotation-grid \{ display: grid; grid-template-columns/);
});

test("M4-A.1 route layout model uses full-viewport push positions", () => {
  const initial = sidebar.getAssistantRouteLayout(sidebar.ASSISTANT_ROUTE_STATE.INITIAL_ENTERING);
  const home = sidebar.getAssistantRouteLayout(sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  const toWorkbench = sidebar.getAssistantRouteLayout(sidebar.ASSISTANT_ROUTE_STATE.TO_WORKBENCH);
  const workbench = sidebar.getAssistantRouteLayout(sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  const toHome = sidebar.getAssistantRouteLayout(sidebar.ASSISTANT_ROUTE_STATE.TO_HOME);

  assert.equal(initial.transitioning, true);
  assert.equal(home.homeTransform, "translate3d(0, 0, 0)");
  assert.equal(home.workbenchTransform, "translate3d(100%, 0, 0)");
  assert.equal(toWorkbench.homeTransform, "translate3d(-100%, 0, 0)");
  assert.equal(toWorkbench.workbenchTransform, "translate3d(0, 0, 0)");
  assert.equal(workbench.homeTransform, "translate3d(-100%, 0, 0)");
  assert.equal(workbench.workbenchTransform, "translate3d(0, 0, 0)");
  assert.equal(toHome.homeTransform, "translate3d(0, 0, 0)");
  assert.equal(toHome.workbenchTransform, "translate3d(100%, 0, 0)");
  assert.equal(home.homeInteractive, true);
  assert.equal(toWorkbench.homeInteractive, false);
  assert.equal(toWorkbench.workbenchInteractive, true);
  assert.equal(workbench.workbenchInteractive, true);
  assert.equal(toHome.homeInteractive, true);
  assert.equal(toHome.workbenchInteractive, false);
});

test("M4-A.1 production CSS defines full viewport route pages and no absolute module toggle", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /\.assistant-route-page \{[^}]*position: absolute;[^}]*inset: 0;[^}]*width: 100%;[^}]*min-width: 100%;[^}]*height: 100%;/);
  assert.match(source, /\.assistant-route-page \{[^}]*overflow-x: hidden;[^}]*overflow-y: auto;/);
  assert.match(source, /\.assistant-shell \{[\s\S]*?overflow: hidden;/);
  assert.doesNotMatch(source, /\.assistant-layer \{[^}]*width: min\(100%, 420px\)/);
  assert.doesNotMatch(source, /\.assistant-menu-toggle \{[^}]*position: absolute/);
  assert.match(source, /\.assistant-menu-toggle \{[^}]*position: static/);
  assert.match(source, /\.header \{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 1fr\) auto/);
  assert.match(source, /\.header-actions, \.toolbar \{[^}]*flex-wrap: wrap;/);
  assert.match(source, /@media \(max-width: 480px\) \{[^}]*\.header \{ grid-template-columns: 1fr;/);
  assert.match(source, /@media \(max-width: 360px\) \{[^}]*\.header-actions \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
});

test("M4-A.2 removes low-fidelity home title, gray capsule, border list and permanent purple strip", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  const homePage = findByClass(rootElement, "assistant-home-page");

  assert.doesNotMatch(source, /element\("h2", "选择工作模块"\)/);
  assert.doesNotMatch(source, /element\("p", "电商智能助手"\)/);
  assert.doesNotMatch(source, /assistant-menu-eyebrow/);
  assert.doesNotMatch(textTree(homePage), /电商智能助手/);
  assert.doesNotMatch(textTree(homePage), /电商工作台|AI 电商助手|COMMERCE AI|ECOMMERCE SUITE/);
  assert.equal(findByClass(homePage, "assistant-menu-heading"), null);
  assert.doesNotMatch(source, /店铺追踪和 AI 商品图工坊处于规划中。本轮只开放商品页工作台。/);
  assert.doesNotMatch(source, /\.assistant-home-page::before/);
  assert.doesNotMatch(source, /\.assistant-menu-item \{[^}]*border-bottom:/);
  assert.doesNotMatch(source, /\.assistant-planned-note \{[^}]*background: #F3F4F6/);
});

test("M4-A.4R4 restores parent home menu structure and rejects split oversized layout", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /\.assistant-home-page \{[^}]*gap: clamp\(20px, 4\.5vh, 42px\);[^}]*padding: clamp\(30px, 7vh, 66px\)/);
  assert.match(source, /\.assistant-menu-panel \{ display: flex; width: 100%; min-height: 100%; flex-direction: column; \}/);
  assert.match(source, /\.assistant-menu-list \{ display: grid; gap: clamp\(10px, 2\.3vh, 20px\); margin: clamp\(28px, 9vh, 86px\) 0 0;/);
  assert.match(source, /\.assistant-menu-label \{[^}]*font-size: clamp\(34px, 9\.8vw, 82px\);[^}]*letter-spacing: -\.08em;/);
  assert.match(source, /\.assistant-planned-note \{ margin: auto 0 0;/);
  assert.match(source, /@media \(max-width: 760px\)/);
  assert.match(source, /\.assistant-home-page \{ padding: clamp\(26px, 7vh, 56px\) 18px 24px; \}/);
  assert.match(source, /\.assistant-menu-list \{ margin-top: clamp\(24px, 8vh, 64px\); \}/);
  assert.doesNotMatch(source, /\.assistant-menu-panel::before/);
  assert.doesNotMatch(source, /\.assistant-menu-panel::after/);
  assert.doesNotMatch(source, /grid-template-columns: minmax\(220px, \.92fr\) minmax\(360px, 1fr\)/);
  assert.doesNotMatch(source, /font-size: clamp\(48px, 9\.8vw, 116px\)/);

  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  const menuButtons = findAllByClass(rootElement, "assistant-menu-item");
  assert.deepEqual(menuButtons.map((button) => button.getAttribute("data-module-id")), [
    sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH,
    sidebar.ASSISTANT_ROUTE.STORE_TRACKING_PLANNED,
    sidebar.ASSISTANT_ROUTE.AI_IMAGE_STUDIO_PLANNED
  ]);
  assert.deepEqual(menuButtons.map((button) => findByClass(button, "assistant-menu-label").textContent), ["商品页工作台", "店铺追踪", "AI 商品图工坊"]);
  assert.deepEqual(menuButtons.map((button) => findByClass(button, "assistant-menu-index").textContent), ["01", "02", "03"]);
});

test("M4-A.3 layered reveal timing uses overlapping pink, purple and silk full-viewport layers", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.deepEqual(sidebar.ASSISTANT_REVEAL_LAYER_TIMING, {
    durationMs: 1360,
    pinkDelayMs: 0,
    purpleDelayMs: 180,
    silkDelayMs: 360,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)"
  });
  assert.ok(sidebar.ASSISTANT_REVEAL_LAYER_TIMING.purpleDelayMs < sidebar.ASSISTANT_REVEAL_LAYER_TIMING.durationMs);
  assert.ok(sidebar.ASSISTANT_REVEAL_LAYER_TIMING.silkDelayMs < sidebar.ASSISTANT_REVEAL_LAYER_TIMING.durationMs);
  assert.equal(sidebar.ASSISTANT_ROUTE_TRANSITION_MS, 900);
  assert.equal(sidebar.ASSISTANT_INITIAL_REVEAL_MS, 2340);
  assert.match(source, /--assistant-route-duration: \$\{ASSISTANT_ROUTE_TRANSITION_MS\}ms/);
  assert.match(source, /--assistant-layer-duration: \$\{ASSISTANT_REVEAL_LAYER_TIMING\.durationMs\}ms/);
  assert.match(source, /--assistant-item-duration: \$\{ASSISTANT_MODULE_REVEAL_TIMING\.durationMs\}ms/);
  assert.match(source, /\.assistant-reveal-layer \{[^}]*position: absolute;[^}]*inset: 0;[^}]*width: 100%;[^}]*height: 100%;[^}]*transform: translate3d\(100%, 0, 0\);[^}]*will-change: transform;/);
  assert.match(source, /\.assistant-reveal-pink \{[^}]*background: var\(--assistant-pink\);/);
  assert.match(source, /\.assistant-reveal-purple \{[^}]*background: var\(--assistant-purple\);/);
  assert.match(source, /\.assistant-home-page \{[^}]*background: var\(--assistant-silk-base\);/);
  assert.match(source, /\.assistant-shell\.is-initial-entering \.assistant-reveal-pink \{ animation: assistant-layer-reveal var\(--assistant-layer-duration\) var\(--assistant-route-ease\) 0ms both; \}/);
  assert.match(source, /\.assistant-shell\.is-initial-entering \.assistant-reveal-purple \{ animation: assistant-layer-reveal var\(--assistant-layer-duration\) var\(--assistant-route-ease\) var\(--assistant-layer-purple-delay\) both; \}/);
  assert.match(source, /\.assistant-shell\.is-initial-entering \.assistant-home-page \{ animation: assistant-layer-reveal var\(--assistant-layer-duration\) var\(--assistant-route-ease\) var\(--assistant-layer-silk-delay\) both; \}/);
});

test("M4-A.2 module labels have independent clipping windows and staggered upward reveal", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);

  const items = findAllByClass(rootElement, "assistant-menu-item");
  const windows = findAllByClass(rootElement, "assistant-module-reveal-window");
  const labels = findAllByClass(rootElement, "assistant-menu-label");
  assert.equal(windows.length, 3);
  assert.deepEqual(labels.map((label) => label.textContent), ["商品页工作台", "店铺追踪", "AI 商品图工坊"]);
  assert.equal(labels[2].textContent, "AI 商品图工坊");
  assert.equal(findAllByClass(rootElement, "assistant-reveal-layer").length, 2);
  assert.deepEqual(items.map((item) => findByClass(item, "assistant-menu-status").textContent), ["已开放", "规划中", "规划中"]);

  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /\.assistant-module-reveal-window \{[^}]*display: block;[^}]*overflow: hidden;/);
  assert.match(source, /\.assistant-shell\.is-initial-entering \.assistant-module-reveal-content \{[^}]*transform: translate3d\(0, 112%, 0\);[^}]*animation: assistant-module-rise var\(--assistant-item-duration\) var\(--assistant-route-ease\) both;/);
  assert.match(source, /@keyframes assistant-module-rise \{ from \{ transform: translate3d\(0, 112%, 0\); \} to \{ transform: translate3d\(0, 0, 0\); \} \}/);
  assert.match(source, /nth-child\(1\).*animation-delay: var\(--assistant-item-first-delay\)/);
  assert.match(source, /nth-child\(2\).*animation-delay: calc\(var\(--assistant-item-first-delay\) \+ var\(--assistant-item-stagger\)\)/);
  assert.match(source, /nth-child\(3\).*animation-delay: calc\(var\(--assistant-item-first-delay\) \+ var\(--assistant-item-stagger\) \* 2\)/);
  const moduleRiseKeyframes = source.match(/@keyframes assistant-module-rise \{ from \{[^}]+\} to \{[^}]+\} \}/)?.[0] || "";
  assert.doesNotMatch(moduleRiseKeyframes, /opacity/);
});

test("M4-A.2 hover and focus are immediate accent feedback without delay", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.equal(sidebar.ASSISTANT_HOVER_TRANSITION_MS, 140);
  assert.match(source, /--assistant-hover-duration: \$\{ASSISTANT_HOVER_TRANSITION_MS\}ms/);
  assert.match(source, /\.assistant-menu-item \{[^}]*transition: color var\(--assistant-hover-duration\) ease, transform var\(--assistant-hover-duration\) ease;[^}]*transition-delay: 0ms;/);
  assert.match(source, /\.assistant-menu-item:hover:not\(:disabled\), \.assistant-menu-item:focus-visible \{ color: var\(--assistant-hover\); background: transparent; transform: none; \}/);
  assert.doesNotMatch(source, /debounce/i);
  assert.doesNotMatch(source, /\.assistant-menu-item[^}]*transition-delay: (?!0ms)/);
});

test("M4-A.3 procedural silk background uses local canvas/WebGL without video or remote assets", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.equal(sidebar.ASSISTANT_SILK_COLORS.base, "#010103");
  assert.equal(sidebar.ASSISTANT_SILK_COLORS.primaryText, "#F4F1F6");
  assert.equal(sidebar.ASSISTANT_SILK_COLORS.secondaryText, "#918D98");
  assert.equal(sidebar.ASSISTANT_SILK_COLORS.indexAccent, "#9D8AFF");
  assert.equal(sidebar.ASSISTANT_SILK_COLORS.hoverAccent, "#B19EEF");
  assert.equal(sidebar.ASSISTANT_SILK_RENDERING.targetFps, 30);
  assert.equal(sidebar.ASSISTANT_SILK_RENDERING.maxDevicePixelRatio, 1.5);
  assert.equal(sidebar.ASSISTANT_SILK_RENDERING.minFrameIntervalMs, 1000 / 30);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /uniform float u_time/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /ridge\(/);
  const timeMultiplier = Number(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER.match(/float t = u_time \* ([0-9.]+);/)?.[1]);
  assert.equal(timeMultiplier, 0.054);
  assert.ok(timeMultiplier >= 0.052 && timeMultiplier <= 0.056);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /sheetBend/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /broadCurve/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /lateralWarp/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /crossWarp/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /longDrape/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /broadSwell/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /fabricFlow/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /sheetBend[\s\S]*\* 0\.58;/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /broadCurve[\s\S]*\* 0\.66;/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /lateralWarp[\s\S]*\* 0\.26;/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /crossWarp[\s\S]*\* 0\.20;/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /primaryFold = ridge\(silkAxis \* 2\.20 \+ t \* 0\.30, 0\.78\) \* 0\.86/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /troughs =[\s\S]*ridge\(silkAxis \* 2\.12 \+ 3\.14159 \+ t \* 0\.22, 0\.62\) \* 0\.58/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /luminance \+= folds \* \(0\.25 \* fieldLight\);/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /luminance -= troughs \* 0\.34;/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /vec3 base = vec3\(0\.002, 0\.002, 0\.004\);/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /vec3 graphite = vec3\(0\.28, 0\.29, 0\.32\);/);
  assert.match(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /vec3 silverHighlight = vec3\(0\.72, 0\.72, 0\.76\);/);
  assert.doesNotMatch(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /deepPurpleGraphite/);
  assert.doesNotMatch(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /rightLight/);
  assert.doesNotMatch(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /textSafeShadow/);
  assert.doesNotMatch(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /smoothstep\(0\.0, 0\.95, uv\.x\)/);
  assert.doesNotMatch(sidebar.ASSISTANT_SILK_FRAGMENT_SHADER, /folds \* rightLight/);
  assert.match(source, /radial-gradient\(ellipse at 18% 40%, rgba\(1, 1, 3, \.22\), transparent 46%\)/);
  assert.doesNotMatch(source, /rgba\(2, 2, 4, \.78\)/);
  assert.doesNotMatch(source, /rgba\(2, 2, 4, \.86\) 0%/);
  assert.match(source, /createAssistantSilkController/);
  assert.match(source, /getContext\("webgl"/);
  assert.match(source, /requestAnimationFrame/);
  const forbiddenBackgroundAssetPattern = new RegExp("<video|\\.mp4|\\.webm|\\.gif|createImageBitmap|new Image\\(|url\\(['\\\"]?https?://", "i");
  assert.doesNotMatch(source, forbiddenBackgroundAssetPattern);
  const forbiddenRuntimeCodePattern = new RegExp("eval\\(|new Function|importScripts\\(['\\\"]https?://");
  assert.doesNotMatch(source, forbiddenRuntimeCodePattern);
});

test("M4-A.4R3 silk material emphasizes broad black-silver fabric folds without adding assets", () => {
  const shader = sidebar.ASSISTANT_SILK_FRAGMENT_SHADER;
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(shader, /float t = u_time \* 0\.054;/);
  assert.match(shader, /longDrape/);
  assert.match(shader, /broadSwell/);
  assert.match(shader, /primaryFold/);
  assert.match(shader, /secondaryFold/);
  assert.match(shader, /foldShoulder/);
  assert.match(shader, /silverGlance/);
  assert.match(shader, /silverHighlight/);
  assert.match(shader, /wovenThreadA/);
  assert.match(shader, /wovenThreadB/);
  assert.match(shader, /directionalGrain/);
  assert.match(shader, /coolVioletReflection \* \(foldShoulder \* 0\.010 \+ broadShade \* 0\.006\)/);
  assert.doesNotMatch(shader, /deepPurpleGraphite|rightLight|textSafeShadow/);
  assert.doesNotMatch(source, /<video|\.mp4|\.webm|\.gif|createImageBitmap|new Image\(|url\(['"]?https?:\/\//i);
  assert.match(source, /createAssistantSilkController/);
  assert.match(source, /requestAnimationFrame/);
  assert.match(source, /drawFrame\(ASSISTANT_SILK_RENDERING\.staticFrameTimeSeconds \* 1000, true\)/);
});

test("M4-A.4R3 DETAIL restores R1 masonry density without renderer or DOM changes", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const masonryRule = source.match(/\.masonry-grid \{[^}]*\}/)?.[0] || "";
  const detailMasonryRule = source.match(/\.masonry-grid\.detail-masonry \{[^}]*\}/)?.[0] || "";
  const masonryImageRule = source.match(/\.masonry-grid \.thumb img \{[^}]*\}/)?.[0] || "";

  assert.match(source, /if \(category === CATEGORY\.MAIN\) \{[\s\S]*body\.appendChild\(renderHorizontalGallery\(category, candidates\)\);[\s\S]*\} else \{[\s\S]*body\.appendChild\(renderMasonryGrid\(category, candidates\)\);/);
  assert.match(source, /function renderMasonryGrid\(category, candidates\) \{[\s\S]*grid\.className = "grid masonry-grid " \+ lowerCategory \+ "-masonry";/);
  assert.match(masonryRule, /column-width: 132px;/);
  assert.match(masonryRule, /column-count: auto;/);
  assert.match(masonryRule, /column-gap: 6px;/);
  assert.equal(detailMasonryRule, "");
  assert.doesNotMatch(source, /\.masonry-grid\.detail-masonry\s*\{/);
  assert.doesNotMatch(source, /\.masonry-grid\.(detail|other)-masonry\s*\{[^}]*column-width: 320px/);
  assert.match(masonryImageRule, /width: 100%;[\s\S]*height: auto;[\s\S]*object-fit: initial;/);
  assert.doesNotMatch(masonryImageRule, /height:\s*100%|object-fit:\s*cover|object-fit:\s*contain|aspect-ratio/);
});

test("M4-A.4R3 workbench uses dark tokens while preserving layout selectors", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const workbenchRule = source.match(/\.assistant-workbench \{[^}]*\}/)?.[0] || "";
  const routePageRule = source.match(/\.assistant-route-page \{[^}]*\}/)?.[0] || "";
  const headerRule = source.match(/\.header \{[^}]*\}/)?.[0] || "";
  const resultsRule = source.match(/\.results \{[^}]*\}/)?.[0] || "";
  const cardInfoRule = source.match(/\.card-info \{[^}]*\}/)?.[0] || "";
  const filterPanelRule = source.match(/\.filter-panel \{[^}]*\}/)?.[0] || "";

  assert.match(source, /--studio-bg: #07080B;/);
  assert.match(source, /--studio-surface: #0D0F14;/);
  assert.match(source, /--studio-surface-soft: #14171D;/);
  assert.match(source, /--studio-ink: #F2F3F5;/);
  assert.match(source, /--studio-muted: #B3B7C0;/);
  assert.match(source, /--studio-border: rgba\(255, 255, 255, \.10\);/);
  assert.match(source, /\.assistant-shell \{[\s\S]*background: #07080B;/);
  assert.match(workbenchRule, /color-scheme: dark;/);
  assert.match(workbenchRule, /background: var\(--studio-bg\);/);
  assert.match(headerRule, /display: grid;/);
  assert.match(headerRule, /background: var\(--studio-surface\);/);
  assert.match(resultsRule, /background: var\(--studio-bg\);/);
  assert.match(filterPanelRule, /width: 0px;[\s\S]*background: var\(--studio-surface\);/);
  assert.match(cardInfoRule, /rgba\(8, 9, 12, \.95\)/);
  assert.match(routePageRule, /transition: transform var\(--assistant-route-duration\) var\(--assistant-route-ease\);/);
  assert.doesNotMatch(source, /--studio-bg: #F6F4EF|--studio-surface: #FFFDF9|--studio-surface-soft: #EFEEE8|--studio-accent-soft: #F0ECF8|#EEF7F1|rgba\(255, 253, 249|rgba\(241, 249, 244|rgba\(255, 242, 242/);
});

test("M4-A.4R3 top notice uses statusType-driven dark semantic text color tokens", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  const noticeRule = source.match(/\.notice \{[^}]*\}/)?.[0] || "";
  const successRule = source.match(/\.notice\.success \{[^}]*\}/)?.[0] || "";
  const warningRule = source.match(/\.notice\.warning \{[^}]*\}/)?.[0] || "";
  const errorRule = source.match(/\.notice\.error \{[^}]*\}/)?.[0] || "";

  assert.match(source, /--status-error-text: #FF7A7A;/);
  assert.match(source, /--status-success-text: #54D18B;/);
  assert.match(source, /--status-neutral-text: #A8ADB7;/);
  assert.match(noticeRule, /color: var\(--status-neutral-text\);/);
  assert.match(noticeRule, /background: rgba\(13, 15, 20, \.98\);/);
  assert.match(noticeRule, /font-weight: 600;/);
  assert.match(successRule, /color: var\(--status-success-text\);/);
  assert.match(successRule, /background: rgba\(14, 30, 22, \.98\);/);
  assert.match(warningRule, /color: var\(--status-neutral-text\);/);
  assert.match(errorRule, /color: var\(--status-error-text\);/);
  assert.match(errorRule, /background: rgba\(36, 18, 20, \.98\);/);
  assert.match(source, /ui\.notice\.className = "notice" \+ \(state\.statusType \? " " \+ state\.statusType : ""\)/);
  assert.match(source, /ui\.notice\.setAttribute\("data-status-type", state\.statusType \|\| "neutral"\);/);
  assert.doesNotMatch(source, /state\.status\.(?:includes|match|indexOf)|RegExp\([^)]*state\.status|statusType[\s\S]{0,120}state\.status\.(?:includes|match|indexOf)/);

  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const shadowRoot = new UiElement("shadow-root", documentRef);
  instance.mount(shadowRoot);

  sidebar.setStatus(instance.state, "扫描完成", "success");
  instance.render();
  let notice = findByClass(shadowRoot, "notice");
  assert.equal(hasClass(notice, "success"), true);
  assert.equal(notice.getAttribute("data-status-type"), "success");

  sidebar.setStatus(instance.state, "当前页面暂不支持扫描", "error");
  instance.render();
  notice = findByClass(shadowRoot, "notice");
  assert.equal(hasClass(notice, "error"), true);
  assert.equal(hasClass(notice, "is-shaking"), true);
  assert.equal(notice.getAttribute("data-status-type"), "error");

  sidebar.setStatus(instance.state, "正在扫描当前页面……");
  instance.render();
  notice = findByClass(shadowRoot, "notice");
  assert.equal(hasClass(notice, "success"), false);
  assert.equal(hasClass(notice, "error"), false);
  assert.equal(notice.getAttribute("data-status-type"), "neutral");
});

test("M4-A.3 silk canvas is home-only, non-interactive, hidden from assistive tech and fail-safe", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);

  const homePage = findByClass(rootElement, "assistant-home-page");
  const workbenchPage = findByClass(rootElement, "assistant-workbench");
  const canvas = findByClass(homePage, "assistant-silk-canvas");
  const fallback = findByClass(homePage, "assistant-silk-fallback");
  const veil = findByClass(homePage, "assistant-readability-veil");
  assert.ok(canvas);
  assert.ok(fallback);
  assert.ok(veil);
  assert.equal(findByClass(workbenchPage, "assistant-silk-canvas"), null);
  assert.equal(canvas.getAttribute("aria-hidden"), "true");
  assert.equal(canvas.getAttribute("role"), "presentation");
  assert.equal(canvas.tabIndex, -1);

  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /\.assistant-silk-fallback, \.assistant-silk-canvas, \.assistant-readability-veil \{[^}]*pointer-events: none;/);
  assert.match(source, /\.assistant-silk-canvas \{[^}]*background: var\(--assistant-silk-base\);/);
  assert.match(source, /\.assistant-readability-veil \{[^}]*linear-gradient\(90deg/);
  assert.match(source, /setFallback\("WEBGL_UNAVAILABLE"\)/);
  assert.equal(instance.getSilkMetrics().fallback, true);
});

test("M4-A.3 silk lifecycle pauses in workbench, resumes on home and does not duplicate RAF loops", () => {
  let nextFrameId = 0;
  const scheduled = new Map();
  const fakeRoot = {
    devicePixelRatio: 3,
    requestAnimationFrame(callback) {
      nextFrameId += 1;
      scheduled.set(nextFrameId, callback);
      return nextFrameId;
    },
    cancelAnimationFrame(id) {
      scheduled.delete(id);
    }
  };
  const documentRef = new UiDocument();
  const canvas = new UiElement("canvas", documentRef);
  const homePage = new UiElement("section", documentRef);
  const controller = sidebar.createAssistantSilkController({
    root: fakeRoot,
    documentRef,
    canvas,
    homePage
  });

  controller.update({ visible: true, animate: true });
  assert.equal(controller.getMetrics().fallback, true);
  assert.equal(scheduled.size, 0, "fallback mode must not keep a RAF loop alive");
  controller.update({ visible: false, animate: false });
  assert.equal(controller.getMetrics().active, false);

  const rootElement = new UiElement("side-panel-root", documentRef);
  const instance = sidebar.createSidebar(documentRef, fakeRoot, { nativeSidePanel: true });
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  const homeMetrics = instance.getSilkMetrics();
  assert.equal(homeMetrics.fallback, true);
  assert.equal(homeMetrics.maxDevicePixelRatio, 1.5);
  findAllByClass(rootElement, "assistant-menu-item")[0].dispatch("click");
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  assert.equal(instance.getSilkMetrics().active, false);
  findByClass(rootElement, "assistant-menu-toggle").dispatch("click");
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  assert.equal(instance.getSilkMetrics().fallback, true);
});

test("M4-A.3 silk WebGL lifecycle throttles to one RAF and responds to visibility/context loss", () => {
  let nextFrameId = 0;
  const scheduled = new Map();
  const fakeRoot = {
    devicePixelRatio: 3,
    requestAnimationFrame(callback) {
      nextFrameId += 1;
      scheduled.set(nextFrameId, callback);
      return nextFrameId;
    },
    cancelAnimationFrame(id) {
      scheduled.delete(id);
    }
  };
  const documentRef = new UiDocument();
  const canvas = new UiElement("canvas", documentRef);
  canvas.width = 0;
  canvas.height = 0;
  canvas.getBoundingClientRect = () => ({ width: 500, height: 300 });
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    ARRAY_BUFFER: 5,
    STATIC_DRAW: 6,
    FLOAT: 7,
    TRIANGLES: 8,
    createShader: () => ({}),
    shaderSource() {},
    compileShader() {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => "",
    deleteShader() {},
    createProgram: () => ({}),
    attachShader() {},
    linkProgram() {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => "",
    getAttribLocation: () => 0,
    getUniformLocation: () => ({}),
    createBuffer: () => ({}),
    bindBuffer() {},
    bufferData() {},
    viewport() {},
    useProgram() {},
    enableVertexAttribArray() {},
    vertexAttribPointer() {},
    uniform2f() {},
    uniform1f() {},
    drawArrays() {}
  };
  canvas.getContext = (kind) => (kind === "webgl" ? gl : null);
  const homePage = new UiElement("section", documentRef);
  homePage.className = "assistant-home-page";
  const controller = sidebar.createAssistantSilkController({
    root: fakeRoot,
    documentRef,
    canvas,
    homePage
  });

  controller.update({ visible: true, animate: true });
  assert.equal(controller.getMetrics().fallback, false);
  assert.equal(controller.getMetrics().active, true);
  assert.equal(controller.getMetrics().rafScheduled, true);
  assert.equal(controller.getMetrics().loopStarts, 1);
  assert.equal(scheduled.size, 1);
  assert.equal(canvas.width, 750);
  assert.equal(canvas.height, 450);

  controller.update({ visible: true, animate: true });
  assert.equal(scheduled.size, 1, "re-rendering home must not create a second RAF loop");
  const [[frameId, callback]] = Array.from(scheduled.entries());
  scheduled.delete(frameId);
  callback(40);
  assert.equal(scheduled.size, 1, "running silk loop schedules one next frame");

  documentRef.hidden = true;
  documentRef.dispatch("visibilitychange");
  assert.equal(controller.getMetrics().active, false);
  assert.equal(scheduled.size, 0);

  documentRef.hidden = false;
  documentRef.dispatch("visibilitychange");
  assert.equal(controller.getMetrics().active, true);
  assert.equal(scheduled.size, 1);

  controller.update({ visible: true, animate: false });
  assert.equal(controller.getMetrics().active, false);
  assert.equal(scheduled.size, 0);

  controller.update({ visible: true, animate: true });
  assert.equal(scheduled.size, 1);
  canvas.dispatch("webglcontextlost");
  assert.equal(controller.getMetrics().fallback, true);
  assert.equal(controller.getMetrics().contextLostCount, 1);
  assert.equal(scheduled.size, 0);
});

test("M4-A.1 render maps route states to transforms, aria and module button visibility", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);

  const shell = findByClass(rootElement, "assistant-shell");
  const homePage = findByClass(rootElement, "assistant-home-page");
  const workbenchPage = findByClass(rootElement, "assistant-workbench");
  const moduleButton = findByClass(rootElement, "assistant-menu-toggle");
  assert.ok(shell.className.includes("is-home-active"));
  assert.equal(homePage.style.transform, "translate3d(0, 0, 0)");
  assert.equal(workbenchPage.style.transform, "translate3d(100%, 0, 0)");
  assert.equal(homePage.getAttribute("aria-hidden"), "false");
  assert.equal(workbenchPage.getAttribute("aria-hidden"), "true");
  assert.equal(workbenchPage.getAttribute("inert"), "");
  assert.equal(moduleButton.hidden, true);

  findAllByClass(rootElement, "assistant-menu-item")[0].dispatch("click");
  assert.ok(shell.className.includes("is-to-workbench"));
  assert.equal(homePage.style.transform, "translate3d(-100%, 0, 0)");
  assert.equal(workbenchPage.style.transform, "translate3d(0, 0, 0)");
  assert.equal(moduleButton.hidden, false);
  assert.equal(moduleButton.disabled, true);
});

test("M4-A.1 route transition ignores repeated clicks without duplicating pages", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  const items = findAllByClass(rootElement, "assistant-menu-item");

  items[0].dispatch("click");
  items[0].dispatch("click");
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_WORKBENCH);
  assert.equal(instance.state.assistant.routeBusy, true);
  assert.equal(findAllByClass(rootElement, "assistant-home-page").length, 1);
  assert.equal(findAllByClass(rootElement, "assistant-workbench").length, 1);
});

test("M4-A.4R5 transfers route focus before hiding old aria pages", () => withFakeTimers(({ timers, flushDelay }) => {
  const documentRef = new UiDocument();
  documentRef.defaultView.scrollY = 64;
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  documentRef.ariaHiddenFocusWarnings = [];
  documentRef.focusHistory = [];

  const productButton = findAllByClass(rootElement, "assistant-menu-item")[0];
  const homePage = findByClass(rootElement, "assistant-home-page");
  const workbenchPage = findByClass(rootElement, "assistant-workbench");
  productButton.focus();
  productButton.dispatch("click");

  const enterTimer = timers.find((timer) => !timer.cleared && !timer.ran && timer.delay === sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  const backHome = findByClass(rootElement, "assistant-back");
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_WORKBENCH);
  assert.equal(enterTimer.delay, sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  assert.equal(documentRef.activeElement, backHome);
  assert.deepEqual(backHome.lastFocusOptions, { preventScroll: true });
  assert.equal(homePage.getAttribute("aria-hidden"), "true");
  assert.equal(homePage.inert, true);
  assert.equal(workbenchPage.getAttribute("aria-hidden"), "false");
  assert.equal(workbenchPage.inert, false);
  assert.equal(homePage.contains(documentRef.activeElement), false);
  assert.equal(documentRef.ariaHiddenFocusWarnings.length, 0);
  assert.equal(documentRef.defaultView.scrollY, 64);

  flushDelay(sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  assert.equal(documentRef.activeElement, backHome);
  assert.equal(homePage.getAttribute("aria-hidden"), "true");
  assert.equal(workbenchPage.getAttribute("aria-hidden"), "false");

  backHome.dispatch("click");
  const returnTimer = timers.find((timer) => !timer.cleared && !timer.ran && timer.delay === sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_HOME);
  assert.equal(returnTimer.delay, sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  assert.equal(documentRef.activeElement, productButton);
  assert.deepEqual(productButton.lastFocusOptions, { preventScroll: true });
  assert.equal(homePage.getAttribute("aria-hidden"), "false");
  assert.equal(homePage.inert, false);
  assert.equal(workbenchPage.getAttribute("aria-hidden"), "true");
  assert.equal(workbenchPage.inert, true);
  assert.equal(workbenchPage.contains(documentRef.activeElement), false);
  assert.equal(documentRef.ariaHiddenFocusWarnings.length, 0);
  assert.equal(documentRef.defaultView.scrollY, 64);

  flushDelay(sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  assert.equal(documentRef.activeElement, productButton);
  assert.equal(instance.state.assistant.routeReturnFocus, null);
}));

test("M4-A.4R5 repeated route round trips leave focus on the visible page", () => withFakeTimers(({ flushDelay }) => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  documentRef.ariaHiddenFocusWarnings = [];

  const productButton = findAllByClass(rootElement, "assistant-menu-item")[0];
  const homePage = findByClass(rootElement, "assistant-home-page");
  const workbenchPage = findByClass(rootElement, "assistant-workbench");
  for (let index = 0; index < 5; index += 1) {
    productButton.focus();
    productButton.dispatch("click");
    flushDelay(sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
    const backHome = findByClass(rootElement, "assistant-back");
    assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
    assert.equal(documentRef.activeElement, backHome);
    assert.equal(homePage.contains(documentRef.activeElement), false);
    assert.equal(homePage.getAttribute("aria-hidden"), "true");
    assert.equal(workbenchPage.getAttribute("aria-hidden"), "false");

    backHome.dispatch("click");
    flushDelay(sidebar.ASSISTANT_ROUTE_TRANSITION_MS);
    assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
    assert.equal(documentRef.activeElement, productButton);
    assert.equal(workbenchPage.contains(documentRef.activeElement), false);
    assert.equal(homePage.getAttribute("aria-hidden"), "false");
    assert.equal(workbenchPage.getAttribute("aria-hidden"), "true");
  }
  assert.equal(documentRef.ariaHiddenFocusWarnings.length, 0);
}));

test("M4-A.1 reduced motion completes route changes synchronously", () => {
  const previousMatchMedia = global.matchMedia;
  global.matchMedia = () => ({ matches: true });
  try {
    const documentRef = new UiDocument();
    const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
    const rootElement = new UiElement("side-panel-root", documentRef);
    instance.mount(rootElement);
    assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
    assert.equal(instance.state.assistant.routeBusy, false);

    findAllByClass(rootElement, "assistant-menu-item")[0].dispatch("click");
    assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
    assert.equal(instance.state.assistant.routeBusy, false);

    findByClass(rootElement, "assistant-menu-toggle").dispatch("click");
    assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
    assert.equal(instance.state.assistant.routeBusy, false);
  } finally {
    if (previousMatchMedia === undefined) delete global.matchMedia; else global.matchMedia = previousMatchMedia;
  }
});

test("M4-A 一级目录展示三个模块，规划中模块不会进入空白页", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);

  const menu = findByClass(rootElement, "assistant-menu");
  const items = findAllByClass(rootElement, "assistant-menu-item");
  assert.equal(menu.hidden, false);
  assert.equal(menu.getAttribute("aria-hidden"), "false");
  assert.deepEqual(items.map((item) => item.getAttribute("data-module-id")), [
    sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH,
    sidebar.ASSISTANT_ROUTE.STORE_TRACKING_PLANNED,
    sidebar.ASSISTANT_ROUTE.AI_IMAGE_STUDIO_PLANNED
  ]);
  assert.deepEqual(items.map((item) => findByClass(item, "assistant-menu-label").textContent), ["商品页工作台", "店铺追踪", "AI 商品图工坊"]);
  assert.deepEqual(items.map((item) => findByClass(item, "assistant-menu-status").textContent), ["已开放", "规划中", "规划中"]);

  items[1].dispatch("click");
  assert.equal(instance.state.assistant.route, sidebar.ASSISTANT_ROUTE.HOME);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  assert.match(instance.state.status, /规划中/);
  assert.match(textTree(findByClass(rootElement, "assistant-planned-note")), /本轮不进入店铺追踪/);
  assert.ok(findByClass(rootElement, "assistant-workbench"), "规划中模块不创建空白页面");

  items[0].dispatch("click");
  assert.equal(instance.state.assistant.route, sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_WORKBENCH);
});

test("M4-A 一级目录返回和重新进入不清空商品页工作台状态", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  const item = candidate({ absoluteUrl: "https://cdn.example.test/m4-main.webp", category: "MAIN" });
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  instance.state.candidates = [item];
  instance.state.report = { candidates: [item] };
  instance.state.selected.add(item.absoluteUrl);
  instance.state.filters.minWidth = "700";
  instance.render();

  findByClass(rootElement, "assistant-back").dispatch("click");
  assert.equal(instance.state.assistant.route, sidebar.ASSISTANT_ROUTE.HOME);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_HOME);
  assert.equal(instance.state.candidates.length, 1);
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(instance.state.filters.minWidth, "700");

  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
  findAllByClass(rootElement, "assistant-menu-item")[0].dispatch("click");
  assert.equal(instance.state.assistant.route, sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_WORKBENCH);
  assert.equal(instance.state.candidates.length, 1);
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);

  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  findByClass(rootElement, "assistant-menu-toggle").dispatch("click");
  assert.equal(instance.state.assistant.route, sidebar.ASSISTANT_ROUTE.HOME);
  assert.equal(instance.state.assistant.routeState, sidebar.ASSISTANT_ROUTE_STATE.TO_HOME);
  assert.equal(instance.state.candidates.length, 1);
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
});

test("M4-A 商品页工作台图片和商品数据标签页切换不重置图片状态", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  const item = candidate({ absoluteUrl: "https://cdn.example.test/material.webp", category: "DETAIL" });
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.state.candidates = [item];
  instance.state.report = { candidates: [item] };
  instance.state.selected.add(item.absoluteUrl);
  instance.state.filters.minWidth = "600";
  instance.state.collapsedGroups.DETAIL = true;
  instance.render();

  const tabs = findAllByClass(rootElement, "workbench-tab");
  const imageTab = tabs.find((node) => node.textContent.startsWith("图片素材"));
  const productDataTab = tabs.find((node) => node.textContent === "商品数据");
  const imagePanel = findByClass(rootElement, "image-material-panel");
  const productDataPanel = findByClass(rootElement, "product-data-panel");
  const filterPanel = findByClass(rootElement, "filter-panel");
  const saveButton = findByClass(rootElement, "accent");

  productDataTab.dispatch("click");
  assert.equal(instance.state.assistant.productTab, sidebar.PRODUCT_WORKBENCH_TAB.DATA);
  assert.equal(imagePanel.hidden, true);
  assert.equal(productDataPanel.hidden, false);
  assert.equal(filterPanel.hidden, true);
  assert.equal(saveButton.hidden, true);
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
  assert.equal(instance.state.filters.minWidth, "600");
  assert.equal(instance.state.collapsedGroups.DETAIL, true);

  imageTab.dispatch("click");
  assert.equal(instance.state.assistant.productTab, sidebar.PRODUCT_WORKBENCH_TAB.IMAGES);
  assert.equal(imagePanel.hidden, false);
  assert.equal(productDataPanel.hidden, true);
  assert.equal(filterPanel.hidden, false);
  assert.equal(saveButton.hidden, false);
  assert.equal(instance.state.selected.has(item.absoluteUrl), true);
});

test("M4-A 商品数据未校准时失败关闭，不伪造标题价格参数或评论", () => {
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, { nativeSidePanel: true });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  setAssistantRouteSettled(instance, sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE);
  instance.state.assistant.route = sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  instance.render();

  findAllByClass(rootElement, "workbench-tab").find((node) => node.textContent === "商品数据").dispatch("click");
  const productDataPanel = findByClass(rootElement, "product-data-panel");
  const technicalDetails = findByClass(rootElement, "advanced-actions");
  const exportButton = findByClass(productDataPanel, "product-data-export");
  assert.equal(productDataPanel.hidden, false);
  assert.equal(exportButton.disabled, true);
  assert.match(textTree(productDataPanel), /当前商品数据不可用：未通过淘宝冻结合同或读取失败。/);
  assert.match(textTree(productDataPanel), /商品数据 JSON 需等待真实 selector 冻结/);
  assert.doesNotMatch(textTree(productDataPanel), /区块状态未校准|等待真实页面校准样本|导出校准证据/);
  assert.match(textTree(technicalDetails), /导出校准证据/);
  assert.match(textTree(technicalDetails), /等待自动扫描生成校准诊断/);
  assert.equal(sidebar.hasTrustedProductData(instance.state.productData), false);
});

test("M4-A 扫描、失败和清空都会隔离商品数据快照", async () => {
  const documentRef = new UiDocument();
  const item = candidate({ absoluteUrl: "https://cdn.example.test/m4.webp", category: "MAIN" });
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    scanProvider: async () => ({
      mode: "generic-fallback",
      platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
      pageUrl: "https://item.taobao.com/item.htm?id=1",
      tabId: 10,
      windowId: 2,
      warnings: [],
      report: { candidates: [item] }
    })
  });
  instance.mount(new UiElement("side-panel-root", documentRef));

  await instance.scan();
  assert.equal(instance.state.productData.availability, sidebar.PRODUCT_DATA_STATUS.NOT_CALIBRATED);
  assert.equal(instance.state.productData.statusReason, "PRODUCT_DATA_SELECTOR_NOT_FROZEN");
  assert.equal(instance.state.productData.generation, 1);
  assert.equal(sidebar.hasTrustedProductData(instance.state.productData), false);

  instance.state.productData = sidebar.createEmptyProductData({
    availability: sidebar.PRODUCT_DATA_STATUS.READY,
    summary: { title: "stale product" },
    generation: 1
  });
  instance.clearResults();
  assert.equal(instance.state.productData.availability, sidebar.PRODUCT_DATA_STATUS.NOT_CALIBRATED);
  assert.equal(instance.state.productData.statusReason, "RESULTS_CLEARED");
  assert.equal(sidebar.hasTrustedProductData(instance.state.productData), false);

  const failing = sidebar.createSidebar(new UiDocument(), {}, {
    nativeSidePanel: true,
    scanProvider: async () => { throw new Error("scan failed"); }
  });
  failing.mount(new UiElement("side-panel-root", documentRef));
  await failing.scan();
  assert.equal(failing.state.productData.statusReason, "SCAN_FAILED");
  assert.equal(sidebar.hasTrustedProductData(failing.state.productData), false);
});

test("M4-A 商品数据导出协议只接受可信快照并限制评论脱敏输出", () => {
  const state = sidebar.createSidebarState();
  assert.equal(sidebar.buildProductDataExport(state).ok, false);

  state.productData = sidebar.createEmptyProductData({
    platform: "JD",
    pageUrl: "https://item.jd.com/123456789012.html?token=hidden#frag",
    productId: "123456789012",
    generation: 7,
    availability: sidebar.PRODUCT_DATA_STATUS.READY,
    evidenceProfileVersion: "product-data-fixture-v1",
    sections: {
      productInfo: {
        status: sidebar.PRODUCT_DATA_STATUS.READY,
        reasonCode: "FIXTURE_READY",
        fields: {
          title: "Fixture product",
          currentPrice: "99.00"
        }
      },
      params: {
        status: sidebar.PRODUCT_DATA_STATUS.PARTIAL,
        reasonCode: "FIXTURE_READY",
        params: [
          { name: "材质", value: "棉", status: sidebar.PRODUCT_DATA_STATUS.READY }
        ]
      },
      reviews: {
        status: sidebar.PRODUCT_DATA_STATUS.PARTIAL,
        reasonCode: "VISIBLE_REVIEWS_ONLY",
        visibleItems: [
          { content: "review-0", dateText: "2026-08-01", skuText: "sku-0" }
        ]
      }
    },
    summary: {
      title: "Fixture product",
      currentPrice: "99.00",
      thumbnailUrl: "https://img.example.test/private-preview.webp?token=hidden"
    },
    attributes: [
      { label: "材质", value: "棉" },
      { label: "", value: "ignored" }
    ],
    reviews: Array.from({ length: 7 }, (_value, index) => ({
      nickname: "用户" + index,
      rating: "5",
      text: "review-" + index,
      sku: "sku-" + index,
      reviewedAt: "2026-08-" + String(index + 1).padStart(2, "0")
    }))
  });

  const built = sidebar.buildProductDataExport(state, { now: new Date("2026-08-11T00:00:00.000Z") });
  assert.equal(built.ok, true);
  assert.equal(built.report.reportType, "PROJECT_012_PRODUCT_DATA_EXPORT");
  assert.equal(built.report.exportedAt, "2026-08-11T00:00:00.000Z");
  assert.equal(built.report.platform, "JD");
  assert.equal(built.report.generation, 7);
  assert.equal(built.report.summary.title, "Fixture product");
  assert.equal(Object.prototype.hasOwnProperty.call(built.report.summary, "thumbnailUrl"), false);
  assert.deepEqual(built.report.attributes, [{ label: "材质", value: "棉" }]);
  assert.equal(built.report.reviews.length, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(built.report.reviews[0], "nickname"), false);
  assert.equal(JSON.stringify(built.report).includes("private-preview"), false);
});

test("Popup收到工作台启动确认后关闭，启动失败不关闭", async () => {
  const previousChrome = global.chrome;
  const previousWindow = global.window;
  let closeCount = 0;
  global.window = { close: () => { closeCount += 1; } };
  global.chrome = {
    sidePanel: {
      open() {
        return Promise.resolve();
      }
    }
  };
  await popup.injectWorkbench({ id: 12 }, true);
  assert.equal(closeCount, 1);

  global.chrome = {
    sidePanel: {
      open() {
        return Promise.reject(new Error("Side Panel 打开失败"));
      }
    }
  };
  await assert.rejects(() => popup.injectWorkbench({ id: 12 }, true), /Side Panel 打开失败/);
  assert.equal(closeCount, 1);
  if (previousChrome === undefined) delete global.chrome; else global.chrome = previousChrome;
  if (previousWindow === undefined) delete global.window; else global.window = previousWindow;
});

test("新适配器和工作台脚本不扩展 Manifest 权限、不加载远程代码", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.equal(manifest.side_panel.default_path, "side-panel.html");
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.equal(manifest.host_permissions.includes("http://localhost/*"), false);
  assert.equal(manifest.host_permissions.includes("http://0.0.0.0/*"), false);
  assert.equal(manifest.host_permissions.includes("http://*/*"), false);
  assert.equal(manifest.host_permissions.includes("https://*/*"), false);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
  const source = [
    "extension/sidebar.js",
    "extension/side-panel.js",
    "extension/content-bridge.js",
    "extension/side-panel.html"
  ].map((file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8")).join("\n");
  assert.doesNotMatch(source, /https?:\/\/[^"']+\.js/);
  assert.doesNotMatch(source, /cookies|localStorage|sessionStorage|user-data-dir/i);
});

test("内容桥注册幂等且 scan-bridge 已有桥时直接扫描完整集合", async () => {
  const key = contentBridge.BRIDGE_KEY;
  const previous = global[key];
  delete global[key];
  const listeners = [];
  const bridgeChrome = { runtime: { onMessage: { addListener(listener) { listeners.push(listener); } } } };
  try {
    assert.equal(contentBridge.register(bridgeChrome), true);
    assert.equal(contentBridge.register(bridgeChrome), true);
    assert.equal(listeners.length, 1);
  } finally {
    if (previous === undefined) delete global[key]; else global[key] = previous;
  }

  const calls = [];
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      sendMessage(tabId, message, callback) {
        calls.push({ tabId, message });
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE", version: "test" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: "generic-fallback",
            warnings: [],
            report: { candidates: [{ absoluteUrl: "data:image/svg+xml,%3Csvg/%3E" }] },
            pageTitle: "本地测试页"
          }
        });
      }
    },
    scripting: {
      executeScript() {
        throw new Error("已有内容桥响应时不应注入");
      }
    }
  };
  const result = await scanBridge.scanTab(chromeApi, { id: 7, title: "本地测试页", url: "file:///C:/fixture.html" });
  assert.equal(result.tabId, 7);
  assert.equal(result.report.candidates.length, 1);
  assert.deepEqual(calls, [
    { tabId: 7, message: { type: scanBridge.PING_MESSAGE_TYPE } },
    { tabId: 7, message: { type: scanBridge.SCAN_MESSAGE_TYPE } }
  ]);
});

test("工具栏点击直接使用事件 tab.id，持久授权一次请求淘宝天猫完整 origins 并验证", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const calls = [];
  let clickListener;
  const chromeApi = {
    runtime: { lastError: null },
    action: {
      onClicked: {
        addListener(listener) {
          clickListener = listener;
          calls.push("register-action-click");
        }
      }
    },
    sidePanel: {
      setPanelBehavior(value) {
        calls.push({ behavior: value });
      },
      open(options) {
        calls.push({ open: options, grant: serviceWorker.cloneAuthorizedScanContext() });
        return Promise.resolve();
      }
    },
    permissions: {
      request(options, callback) {
        calls.push({ request: options });
        callback(true);
      },
      contains(options, callback) {
        calls.push({ contains: options });
        callback(true);
      }
    },
    tabs: {
      query() {
        throw new Error("action.onClicked 入口不得重新查询活动标签页");
      }
    }
  };

  assert.equal(serviceWorker.registerSidePanelBehavior(chromeApi), true);
  assert.equal(serviceWorker.registerActionClick(chromeApi), true);
  clickListener({ id: 41, windowId: 3, url: "https://item.taobao.com/item.htm?id=1" });
  await serviceWorker.waitForPendingHostPermission(41);

  assert.deepEqual(calls, [
    { behavior: { openPanelOnActionClick: false } },
    "register-action-click",
    { request: { origins: ["*://*.taobao.com/*", "*://*.tmall.com/*"] } },
    {
      open: { tabId: 41 },
      grant: {
        tabId: 41,
        windowId: 3,
        origin: "https://item.taobao.com",
        pageIdentity: "https://item.taobao.com/item.htm?id=1",
        optionalHostPermission: "*://*.taobao.com/*",
        optionalHostPermissionGranted: false,
        restricted: false,
        grantedAt: calls[3].grant.grantedAt
      }
    },
    { contains: { origins: ["*://*.taobao.com/*"] } },
    { contains: { origins: ["*://*.tmall.com/*"] } }
  ]);
  assert.equal(Number.isInteger(calls[3].grant.grantedAt), true);
  serviceWorker.clearAuthorizedScanContext();
});

test("持久授权拒绝或部分授予不会被误报为完整授权", async () => {
  const partialCalls = [];
  const partial = await serviceWorker.requestOptionalHostPermissionForTab({
    runtime: { lastError: null },
    permissions: {
      request(options, callback) {
        partialCalls.push({ request: options });
        callback(true);
      },
      contains(options, callback) {
        partialCalls.push({ contains: options });
        callback(options.origins[0] === "*://*.taobao.com/*");
      }
    }
  }, { id: 1, url: "https://item.taobao.com/item.htm?id=1" });
  assert.equal(partial.status, "PARTIAL");
  assert.equal(partial.granted, false);
  assert.deepEqual(partial.grantedOrigins, ["*://*.taobao.com/*"]);
  assert.deepEqual(partial.missingOrigins, ["*://*.tmall.com/*"]);
  assert.deepEqual(partialCalls, [
    { request: { origins: ["*://*.taobao.com/*", "*://*.tmall.com/*"] } },
    { contains: { origins: ["*://*.taobao.com/*"] } },
    { contains: { origins: ["*://*.tmall.com/*"] } }
  ]);

  const deniedCalls = [];
  const denied = await serviceWorker.requestOptionalHostPermissionForTab({
    runtime: { lastError: null },
    permissions: {
      request(options, callback) {
        deniedCalls.push({ request: options });
        callback(false);
      },
      contains() {
        throw new Error("拒绝后不应继续验证 contains");
      }
    }
  }, { id: 2, url: "https://detail.tmall.com/item.htm?id=1" });
  assert.equal(denied.status, "DENIED");
  assert.equal(denied.granted, false);
  assert.deepEqual(deniedCalls, [
    { request: { origins: ["*://*.taobao.com/*", "*://*.tmall.com/*"] } }
  ]);
});

test("Service Worker 使用授权 tabId 调用 scan-bridge，首次无接收端时按顺序注入再扫描", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const calls = [];
  let bridgeReady = false;
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      get(tabId, callback) {
        calls.push({ get: tabId });
        callback({ id: tabId, windowId: 1, title: "淘宝商品页", url: "https://item.taobao.com/item.htm?id=1" });
      },
      query() {
        throw new Error("授权扫描路径不得重新 query 其他窗口标签页");
      },
      sendMessage(tabId, message, callback) {
        calls.push({ tabId, type: message.type });
        if (message.type === scanBridge.PING_MESSAGE_TYPE && !bridgeReady) {
          chromeApi.runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
          callback();
          chromeApi.runtime.lastError = null;
          return;
        }
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE", version: "test" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: "generic-fallback",
            warnings: [],
            report: { candidates: [candidate()] },
            pageTitle: "淘宝商品页"
          }
        });
      }
    },
    scripting: {
      async executeScript(options) {
        calls.push({ files: options.files, target: options.target });
        assert.deepEqual(calls, [
          { get: 9 },
          { tabId: 9, type: scanBridge.PING_MESSAGE_TYPE },
          { files: scanBridge.CONTENT_BRIDGE_FILES, target: { tabId: 9 } }
        ]);
        bridgeReady = true;
      }
    }
  };

  serviceWorker.rememberActionGrant({ id: 9, windowId: 1, url: "https://item.taobao.com/item.htm?id=1" }, 1000);
  const result = await serviceWorker.scanAuthorizedTab(chromeApi, { now: 1001 });
  assert.equal(result.tabId, 9);
  assert.deepEqual(calls, [
    { get: 9 },
    { tabId: 9, type: scanBridge.PING_MESSAGE_TYPE },
    { files: scanBridge.CONTENT_BRIDGE_FILES, target: { tabId: 9 } },
    { tabId: 9, type: scanBridge.PING_MESSAGE_TYPE },
    { tabId: 9, type: scanBridge.SCAN_MESSAGE_TYPE },
    { get: 9 }
  ]);
  serviceWorker.clearAuthorizedScanContext();
});

test("已授予淘宝天猫 optional host permission 时，新页面扫描不依赖 activeTab 上下文", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const calls = [];
  const makeChromeApi = (url) => ({
    runtime: { lastError: null },
    permissions: {
      contains(options, callback) {
        calls.push({ contains: options, url });
        callback(true);
      }
    },
    tabs: {
      query(options, callback) {
        calls.push({ query: options, url });
        callback([{ id: url.includes("taobao") ? 20 : 21, windowId: 8, title: "product page", url }]);
      },
      get(tabId, callback) {
        calls.push({ get: tabId, url });
        callback({ id: tabId, windowId: 8, title: "product page", url });
      },
      sendMessage(tabId, message, callback) {
        calls.push({ tabId, type: message.type });
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: scanBridge.BRIDGE_NAME, version: "test" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: url.includes("taobao") ? "taobao-adapter" : "tmall-adapter",
            warnings: [],
            report: { candidates: [candidate({ absoluteUrl: "https://cdn.example.test/product.webp" })] },
            pageTitle: "product page",
            pageUrl: url
          }
        });
      }
    },
    scripting: {
      executeScript() {
        throw new Error("已有内容桥时不应注入");
      }
    }
  });

  const taobaoResult = await serviceWorker.scanAuthorizedTab(makeChromeApi("https://item.taobao.com/item.htm?id=new-taobao"));
  assert.equal(taobaoResult.tabId, 20);
  const tmallResult = await serviceWorker.scanAuthorizedTab(makeChromeApi("https://detail.tmall.com/item.htm?id=new-tmall"));
  assert.equal(tmallResult.tabId, 21);
  assert.deepEqual(calls, [
    { query: { active: true, lastFocusedWindow: true }, url: "https://item.taobao.com/item.htm?id=new-taobao" },
    { contains: { origins: ["*://*.taobao.com/*"] }, url: "https://item.taobao.com/item.htm?id=new-taobao" },
    { tabId: 20, type: scanBridge.PING_MESSAGE_TYPE },
    { tabId: 20, type: scanBridge.SCAN_MESSAGE_TYPE },
    { get: 20, url: "https://item.taobao.com/item.htm?id=new-taobao" },
    { query: { active: true, lastFocusedWindow: true }, url: "https://detail.tmall.com/item.htm?id=new-tmall" },
    { contains: { origins: ["*://*.tmall.com/*"] }, url: "https://detail.tmall.com/item.htm?id=new-tmall" },
    { tabId: 21, type: scanBridge.PING_MESSAGE_TYPE },
    { tabId: 21, type: scanBridge.SCAN_MESSAGE_TYPE },
    { get: 21, url: "https://detail.tmall.com/item.htm?id=new-tmall" }
  ]);
});

test("normal HTTPS pages and browser internal pages return friendly unsupported states without injection", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const scanGoogle = serviceWorker.scanAuthorizedTab({
    runtime: { lastError: null },
    permissions: {
      contains() {
        throw new Error("unsupported normal page must not check site permission");
      }
    },
    tabs: {
      query(_options, callback) {
        callback([{ id: 33, windowId: 1, title: "Google", url: "https://www.google.com/search?q=test" }]);
      },
      sendMessage() {
        throw new Error("unsupported normal page must not send page messages");
      }
    },
    scripting: {
      executeScript() {
        throw new Error("unsupported normal page must not inject scripts");
      }
    }
  });
  await assert.rejects(scanGoogle, (error) => {
    assert.equal(error.code, "UNSUPPORTED_PAGE");
    assert.equal(error.userMessage, "当前页面暂不支持扫描，请打开淘宝或天猫商品页。");
    return true;
  });

  const restrictedResponse = sidePanel.errorFromScanResponse({
    ok: false,
    code: "RESTRICTED_URL",
    error: "浏览器内部页面无法扫描。",
    diagnostic: "chrome://extensions/"
  });
  assert.equal(restrictedResponse.message, "浏览器内部页面无法扫描。");
  assert.equal(restrictedResponse.code, "RESTRICTED_URL");
  assert.equal(restrictedResponse.diagnosticMessage, "chrome://extensions/");
  assert.doesNotMatch(restrictedResponse.message, /RESTRICTED_URL|chrome:\/\/extensions/);

  const unsupportedResponse = sidePanel.errorFromScanResponse({
    ok: false,
    code: "UNSUPPORTED_PAGE",
    error: "当前页面暂不支持扫描，请打开淘宝或天猫商品页。",
    diagnostic: "https://www.google.com/search?q=test"
  });
  assert.equal(unsupportedResponse.message, "当前页面暂不支持扫描，请打开淘宝或天猫商品页。");
  assert.doesNotMatch(unsupportedResponse.message, /UNSUPPORTED_PAGE|google/);
});

test("valid marketplace tab with temporarily unreadable URL does not become unsupported", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      contains() {
        throw new Error("URL 不可读时不应检查站点权限");
      }
    },
    tabs: {
      query(_options, callback) {
        callback([{ id: 88, windowId: 3, title: "淘宝商品页" }]);
      },
      sendMessage() {
        throw new Error("URL 不可读时不应进入 content bridge");
      }
    },
    scripting: {
      executeScript() {
        throw new Error("URL 不可读时不应注入页面脚本");
      }
    }
  };

  const pageStatus = await serviceWorker.getCurrentPageStatus(chromeApi);
  assert.equal(pageStatus.ok, true);
  assert.equal(pageStatus.pageType, "PAGE_URL_UNAVAILABLE");
  assert.equal(pageStatus.platform, "UNKNOWN");
  assert.match(pageStatus.userMessage, /正在连接当前页面/);

  await assert.rejects(
    () => serviceWorker.scanAuthorizedTab(chromeApi, { bridgeRetryDelaysMs: [0] }),
    (error) => {
      assert.equal(error.code, "PAGE_URL_UNAVAILABLE");
      assert.doesNotMatch(error.message, /当前页面暂不支持扫描/);
      return true;
    }
  );
});

test("supported Taobao page keeps page identity while content bridge reconnects", async () => {
  serviceWorker.clearAuthorizedScanContext();
  const calls = [];
  let bridgeReady = false;
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      contains(options, callback) {
        calls.push({ contains: options });
        callback(true);
      }
    },
    tabs: {
      query(_options, callback) {
        callback([{ id: 89, windowId: 3, title: "淘宝商品页", url: "https://item.taobao.com/item.htm?id=1000123" }]);
      },
      get(tabId, callback) {
        callback({ id: tabId, windowId: 3, title: "淘宝商品页", url: "https://item.taobao.com/item.htm?id=1000123" });
      },
      sendMessage(tabId, message, callback) {
        calls.push({ tabId, type: message.type });
        if (message.type === scanBridge.PING_MESSAGE_TYPE && !bridgeReady) {
          chromeApi.runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
          callback();
          chromeApi.runtime.lastError = null;
          return;
        }
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: scanBridge.BRIDGE_NAME, version: "test" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: "taobao-adapter",
            warnings: [],
            platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
            report: {
              pageUrl: "https://item.taobao.com/item.htm?id=1000123",
              candidates: [candidate({ absoluteUrl: "https://img.alicdn.test/reconnected.webp" })]
            },
            pageTitle: "淘宝商品页",
            pageUrl: "https://item.taobao.com/item.htm?id=1000123"
          }
        });
      }
    },
    scripting: {
      executeScript(options, callback) {
        calls.push({ executeScript: options.files });
        bridgeReady = true;
        callback();
      }
    }
  };

  const collection = await serviceWorker.scanAuthorizedTab(chromeApi, { bridgeRetryDelaysMs: [0, 0] });
  assert.equal(collection.tabId, 89);
  assert.equal(collection.platform.platform, "TAOBAO");
  assert.deepEqual(calls.map((call) => call.type || (call.executeScript ? "executeScript" : "contains")), [
    "contains",
    scanBridge.PING_MESSAGE_TYPE,
    "executeScript",
    scanBridge.PING_MESSAGE_TYPE,
    scanBridge.SCAN_MESSAGE_TYPE
  ]);
});

test("scan bridge uses bounded reconnect retries without long unconditional delay", async () => {
  const successCalls = [];
  let pingCount = 0;
  const successChrome = {
    runtime: { lastError: null },
    tabs: {
      sendMessage(_tabId, message, callback) {
        successCalls.push(message.type);
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          pingCount += 1;
          if (pingCount < 3) {
            successChrome.runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
            callback();
            successChrome.runtime.lastError = null;
            return;
          }
          callback({ ok: true, bridge: scanBridge.BRIDGE_NAME, version: "test" });
        }
      }
    },
    scripting: {
      executeScript(_options, callback) {
        successCalls.push("executeScript");
        callback();
      }
    }
  };
  const successDelays = [];
  await scanBridge.ensureContentBridge(91, successChrome, {
    bridgeRetryDelaysMs: [0, 250, 500],
    sleep: async (delay) => { successDelays.push(delay); }
  });
  assert.deepEqual(successCalls, [
    scanBridge.PING_MESSAGE_TYPE,
    "executeScript",
    scanBridge.PING_MESSAGE_TYPE,
    scanBridge.PING_MESSAGE_TYPE
  ]);
  assert.deepEqual(successDelays, [250]);

  let failedPings = 0;
  const failureChrome = {
    runtime: { lastError: null },
    tabs: {
      sendMessage(_tabId, message, callback) {
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          failedPings += 1;
          failureChrome.runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
          callback();
          failureChrome.runtime.lastError = null;
        }
      }
    },
    scripting: {
      executeScript(_options, callback) {
        callback();
      }
    }
  };
  const failureDelays = [];
  await assert.rejects(
    () => scanBridge.ensureContentBridge(92, failureChrome, {
      bridgeRetryDelaysMs: [0, 250, 500],
      sleep: async (delay) => { failureDelays.push(delay); }
    }),
    (error) => {
      assert.equal(error.code, "BRIDGE_UNREACHABLE");
      assert.match(error.message, /正在连接当前页面/);
      return true;
    }
  );
  assert.equal(failedPings, 4);
  assert.deepEqual(failureDelays, [250, 500]);
});

test("Side Panel keeps supported Taobao status when bridge is still connecting", async () => {
  const documentRef = new UiDocument();
  const rootElement = new UiElement("side-panel-root", documentRef);
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => ({
      ok: true,
      pageType: "AUTOSCAN_PRODUCT",
      platform: "TAOBAO",
      permissionGroup: "TAOBAO_TMALL",
      permissionState: "GRANTED",
      tabId: 90,
      pageUrl: "https://item.taobao.com/item.htm?id=1000123",
      pageTitle: "淘宝商品页",
      diagnostic: {
        host: "item.taobao.com",
        urlType: "TAOBAO_PRODUCT",
        originPermissionState: "GRANTED",
        bridgePingState: "PENDING",
        reinjectionAttempted: false,
        readyState: "loading",
        attemptCount: 0,
        generation: 1,
        reasonCode: "CONNECTING"
      },
      userMessage: "当前为淘宝商品页，正在连接当前页面。"
    }),
    scanProvider: async () => {
      const error = new Error("正在连接当前页面，请稍后重试读取。");
      error.code = "BRIDGE_RECONNECT_PENDING";
      throw error;
    },
    productDataVisibleExportProvider: async () => null
  });
  instance.mount(rootElement);
  await instance.scan();

  assert.equal(instance.state.platform.platform, "TAOBAO");
  assert.equal(instance.state.activeTabId, 90);
  assert.doesNotMatch(instance.state.status, /当前页面暂不支持扫描/);
  assert.match(instance.state.status, /正在连接当前页面/);
  assert.equal(instance.state.imageScanInFlight, null);
  assert.equal(instance.state.visibleProductInFlight, null);
});

test("manual rescan requests Taobao permission only on the direct user path", async () => {
  const documentRef = new UiDocument();
  const rootElement = new UiElement("side-panel-root", documentRef);
  let permissionCalls = 0;
  let scanCalls = 0;
  const permissionRequests = [];
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => ({
      ok: true,
      pageType: "AUTOSCAN_PRODUCT",
      platform: "TAOBAO",
      permissionGroup: "TAOBAO_TMALL",
      permissionState: "NONE",
      tabId: 91,
      pageUrl: "https://item.taobao.com/item.htm?id=1000123",
      pageTitle: "淘宝商品页",
      diagnostic: {
        host: "item.taobao.com",
        urlType: "TAOBAO_PRODUCT",
        originPermissionState: "NONE",
        bridgePingState: "NOT_CHECKED",
        reasonCode: "AUTOSCAN_PRODUCT"
      }
    }),
    autoScanPermissionProvider: async (request) => {
      permissionCalls += 1;
      permissionRequests.push(request);
      return { status: "GRANTED", granted: true };
    },
    scanProvider: async () => {
      scanCalls += 1;
      return {
        mode: "taobao-adapter",
        warnings: [],
        platform: { platform: "TAOBAO", hostname: "item.taobao.com" },
        report: {
          pageUrl: "https://item.taobao.com/item.htm?id=1000123",
          candidates: [candidate({ absoluteUrl: "https://img.alicdn.test/manual-permission.webp" })]
        },
        tabId: 91,
        pageTitle: "淘宝商品页",
        pageUrl: "https://item.taobao.com/item.htm?id=1000123"
      };
    },
    productDataVisibleExportProvider: async () => null
  });
  instance.mount(rootElement);

  await instance.scan();
  assert.equal(permissionCalls, 0);
  assert.equal(scanCalls, 1);

  await instance.scan({ force: true });
  assert.equal(permissionCalls, 1);
  assert.deepEqual(permissionRequests, [{
    reason: "manual-rescan",
    pageUrl: "https://item.taobao.com/item.htm?id=1000123",
    platform: "TAOBAO",
    tabId: 91
  }]);
  assert.equal(scanCalls, 2);
  assert.equal(instance.state.pageReadinessDiagnostic.originPermissionState, "GRANTED");

  let deniedPermissionCalls = 0;
  let deniedScanCalls = 0;
  const deniedDocument = new UiDocument();
  const deniedInstance = sidebar.createSidebar(deniedDocument, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => ({
      ok: true,
      pageType: "AUTOSCAN_PRODUCT",
      platform: "TAOBAO",
      permissionState: "NONE",
      tabId: 92,
      pageUrl: "https://item.taobao.com/item.htm?id=1000124",
      diagnostic: { host: "item.taobao.com", originPermissionState: "NONE" }
    }),
    autoScanPermissionProvider: async () => {
      deniedPermissionCalls += 1;
      return { status: "DENIED", granted: false };
    },
    scanProvider: async () => {
      deniedScanCalls += 1;
      return { mode: "taobao-adapter", warnings: [], report: { candidates: [] } };
    }
  });
  deniedInstance.mount(new UiElement("side-panel-root", deniedDocument));
  await deniedInstance.scan({ force: true });
  assert.equal(deniedPermissionCalls, 1);
  assert.equal(deniedScanCalls, 0);
  assert.match(deniedInstance.state.status, /未授予淘宝\/天猫商品页权限/);
  assert.equal(deniedInstance.state.imageScanInFlight, null);
  assert.equal(deniedInstance.state.visibleProductInFlight, null);
});

test("Side Panel manual rescan permission request uses the current marketplace origin only", async () => {
  const calls = [];
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      request(options, callback) {
        calls.push({ request: options });
        callback(true);
      },
      contains(options, callback) {
        calls.push({ contains: options });
        callback(options.origins[0] === "*://*.taobao.com/*");
      }
    }
  };

  const granted = await sidePanel.requestAutoscanPermission({
    reason: "manual-rescan",
    pageUrl: "https://item.taobao.com/item.htm?id=1000123"
  }, chromeApi);

  assert.equal(granted.status, "GRANTED");
  assert.equal(granted.granted, true);
  assert.deepEqual(granted.requestedOrigins, ["*://*.taobao.com/*"]);
  assert.deepEqual(calls, [
    { request: { origins: ["*://*.taobao.com/*"] } },
    { contains: { origins: ["*://*.taobao.com/*"] } }
  ]);
});

test("Side Panel 扫描请求经 runtime 消息进入 Service Worker，不直接 tabs.sendMessage 或 executeScript", async () => {
  const calls = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        calls.push(message);
        callback({
          ok: true,
          collection: {
            mode: "generic-fallback",
            warnings: [],
            report: { candidates: [candidate()] },
            tabId: 12,
            pageTitle: "授权商品页"
          }
        });
      }
    },
    tabs: {
      sendMessage() {
        throw new Error("Side Panel 不应直接向页面内容桥发消息");
      }
    },
    scripting: {
      executeScript() {
        throw new Error("Side Panel 不应直接执行页面脚本注入");
      }
    }
  };
  const result = await sidePanel.requestAuthorizedScan(chromeApi);
  assert.equal(result.tabId, 12);
  assert.deepEqual(calls, [{ type: serviceWorker.SCAN_AUTHORIZED_TAB_MESSAGE_TYPE }]);
});

test("Side Panel 授权按钮只在用户点击时请求持久权限，成功后立即扫描，拒绝后不扫描", async () => {
  const documentRef = new UiDocument();
  const calls = [];
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      request(options, callback) {
        calls.push({ request: options });
        callback(true);
      },
      contains(options, callback) {
        calls.push({ contains: options });
        callback(true);
      }
    }
  };
  const instance = sidebar.createSidebar(documentRef, chromeApi, {
    nativeSidePanel: true,
    autoScanPermissionProvider: () => sidePanel.requestAutoscanPermission(chromeApi),
    scanProvider: async () => {
      calls.push("scan");
      return {
        mode: "taobao-adapter",
        warnings: [],
        report: { candidates: [candidate({ absoluteUrl: "https://cdn.example.test/after-grant.webp" })] },
        tabId: 70,
        pageTitle: "授权后扫描"
      };
    }
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);
  assert.deepEqual(calls, [], "挂载和初始化不应自动请求 optional host permission");
  const grantButton = findButtonByText(rootElement, "允许淘宝/天猫自动扫描");
  assert.ok(grantButton);
  grantButton.dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(calls, [
    { request: { origins: ["*://*.taobao.com/*", "*://*.tmall.com/*"] } },
    { contains: { origins: ["*://*.taobao.com/*"] } },
    { contains: { origins: ["*://*.tmall.com/*"] } },
    "scan"
  ]);
  assert.equal(instance.state.candidates.length, 1);

  const deniedCalls = [];
  const deniedChromeApi = {
    runtime: { lastError: null },
    permissions: {
      request(options, callback) {
        deniedCalls.push({ request: options });
        callback(false);
      },
      contains() {
        throw new Error("拒绝授权后不应继续 contains 校验");
      }
    }
  };
  const deniedInstance = sidebar.createSidebar(documentRef, deniedChromeApi, {
    nativeSidePanel: true,
    autoScanPermissionProvider: () => sidePanel.requestAutoscanPermission(deniedChromeApi),
    scanProvider: async () => {
      deniedCalls.push("scan");
      return { mode: "generic-fallback", warnings: [], report: { candidates: [] } };
    }
  });
  const deniedRoot = new UiElement("side-panel-root", documentRef);
  deniedInstance.mount(deniedRoot);
  findButtonByText(deniedRoot, "允许淘宝/天猫自动扫描").dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(deniedCalls, [
    { request: { origins: ["*://*.taobao.com/*", "*://*.tmall.com/*"] } }
  ]);
  assert.match(deniedInstance.state.status, /未授予自动扫描权限/);
});

test("Side Panel 初始化、标签切换和当前页刷新后自动发起后台扫描请求", async () => {
  const documentRef = new UiDocument();
  const rootElement = new UiElement("side-panel-root", documentRef);
  documentRef.getElementById = (id) => id === "sidePanelRoot" ? rootElement : null;
  const runtimeCalls = [];
  const chromeApi = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        runtimeCalls.push(message);
        if (message.type === serviceWorker.PAGE_STATUS_MESSAGE_TYPE) {
          callback({ ok: true, pageType: "AUTOSCAN_PRODUCT", platform: "TAOBAO", calibrationState: "NOT_APPLICABLE" });
          return;
        }
        callback({
          ok: true,
          collection: {
            mode: "generic-fallback",
            warnings: [],
            report: { candidates: [candidate({ absoluteUrl: "https://cdn.example.test/auto.webp" })] },
            tabId: 31,
            pageTitle: "自动扫描页"
          }
        });
      }
    },
    tabs: {}
  };
  const previousInstance = sidePanel.state.instance;
  const instance = sidePanel.init(documentRef, chromeApi);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(instance.state.activeTabId, 31);
  assert.deepEqual(runtimeCalls, [
    { type: serviceWorker.PAGE_STATUS_MESSAGE_TYPE },
    { type: serviceWorker.SCAN_AUTHORIZED_TAB_MESSAGE_TYPE },
    { type: serviceWorker.VISIBLE_PRODUCT_DATA_MESSAGE_TYPE },
    { type: serviceWorker.PRODUCT_DATA_CALIBRATION_MESSAGE_TYPE }
  ]);

  const listeners = {};
  sidePanel.state.instance = {
    state: { activeTabId: 31, busy: false },
    clearResults() {
      this.state.activeTabId = null;
    },
    requestScan(options) {
      runtimeCalls.push({ autoReason: options.reason });
      return { accepted: true };
    }
  };
  sidePanel.registerTabListeners({
    tabs: {
      onActivated: { addListener(listener) { listeners.activated = listener; } },
      onUpdated: { addListener(listener) { listeners.updated = listener; } }
    }
  });
  listeners.activated({ tabId: 32 });
  await new Promise((resolve) => setTimeout(resolve, 0));
  listeners.updated(32, { url: "https://item.taobao.com/item.htm?id=refresh" });
  listeners.updated(32, { status: "complete" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(runtimeCalls.filter((call) => call.autoReason), [
    { autoReason: "tab-activated" },
    { autoReason: "tab-updated" }
  ]);
  sidePanel.state.instance = previousInstance;
});

test("Side Panel 直接打开且无授权时不注入，并提示点击扩展图标授权", async () => {
  serviceWorker.clearAuthorizedScanContext();
  let listener;
  const chromeApi = {
    runtime: {
      lastError: null,
      onMessage: {
        addListener(value) {
          listener = value;
        }
      }
    },
    tabs: {
      get() {
        throw new Error("无授权上下文时不应读取 tab");
      },
      sendMessage() {
        throw new Error("无授权上下文时不应向页面发消息");
      }
    },
    scripting: {
      executeScript() {
        throw new Error("无授权上下文时不应注入");
      }
    }
  };
  assert.equal(serviceWorker.registerMessageListener(chromeApi), true);
  const response = await new Promise((resolve) => {
    assert.equal(listener({ type: serviceWorker.SCAN_AUTHORIZED_TAB_MESSAGE_TYPE }, {}, resolve), true);
  });
  assert.equal(response.ok, false);
  assert.equal(response.code, "ACTIVE_TAB_ACCESS_MISSING");
  assert.match(response.error, /点击扩展工具栏图标授权/);
});

test("Service Worker 授权上下文丢失、切换标签页或导航后安全失败", async () => {
  serviceWorker.clearAuthorizedScanContext();
  await assert.rejects(
    serviceWorker.scanAuthorizedTab({ runtime: { lastError: null }, tabs: {}, scripting: {} }),
    (error) => error.code === "ACTIVE_TAB_ACCESS_MISSING"
  );

  const listeners = {};
  serviceWorker.rememberActionGrant({ id: 7, windowId: 1, url: "https://item.taobao.com/item.htm?id=1" }, 2000);
  assert.equal(serviceWorker.registerTabLifecycleListeners({
    tabs: {
      onActivated: { addListener(listener) { listeners.activated = listener; } },
      onUpdated: { addListener(listener) { listeners.updated = listener; } },
      onRemoved: { addListener(listener) { listeners.removed = listener; } }
    }
  }), true);
  listeners.activated({ tabId: 8, windowId: 1 });
  assert.equal(serviceWorker.cloneAuthorizedScanContext(), null);

  serviceWorker.rememberActionGrant({ id: 7, windowId: 1, url: "https://item.taobao.com/item.htm?id=1" }, 2000);
  listeners.updated(7, { url: "https://other.example.test/product" });
  assert.equal(serviceWorker.cloneAuthorizedScanContext(), null);

  serviceWorker.rememberActionGrant({ id: 7, windowId: 1, url: "https://item.taobao.com/item.htm?id=1" }, 2000);
  listeners.removed(7);
  assert.equal(serviceWorker.cloneAuthorizedScanContext(), null);
});

test("scan-bridge 错误码区分受限页、注入失败、二次握手失败、依赖缺失和扫描失败", async () => {
  const scanWith = (overrides) => {
    const runtime = { lastError: null };
    return scanBridge.scanTab({
      runtime,
      tabs: {
        sendMessage(tabId, message, callback) {
          if (overrides.sendMessage) {
            overrides.sendMessage({ tabId, message, callback, runtime });
            return;
          }
          callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE", version: "test" });
        }
      },
      scripting: {
        async executeScript(options) {
          if (overrides.executeScript) {
            return overrides.executeScript(options);
          }
          return undefined;
        }
      }
    }, overrides.tab || { id: 5, title: "商品页", url: "https://item.taobao.com/item.htm?id=1" }, overrides.options || { bridgeRetryDelaysMs: [0] });
  };

  await assert.rejects(
    scanWith({ tab: { id: 5, url: "chrome://extensions/" } }),
    (error) => error.code === "RESTRICTED_URL" && /RESTRICTED_URL/.test(error.message)
  );

  await assert.rejects(
    scanWith({
      sendMessage({ callback, runtime }) {
        runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
        callback();
        runtime.lastError = null;
      },
      executeScript: () => { throw new Error("Cannot access contents of url. Extension manifest must request permission."); }
    }),
    (error) => error.code === "ACTIVE_TAB_ACCESS_MISSING" && /Cannot access contents/.test(error.message)
  );

  await assert.rejects(
    scanWith({
      sendMessage({ callback, runtime }) {
        runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
        callback();
        runtime.lastError = null;
      },
      executeScript: () => { throw new Error("script parse failed"); }
    }),
    (error) => error.code === "INJECTION_FAILED" && /script parse failed/.test(error.message)
  );

  let pingCount = 0;
  await assert.rejects(
    scanWith({
      sendMessage({ message, callback }) {
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          pingCount += 1;
        }
        callback({ ok: false, code: "BRIDGE_DEPENDENCY_MISSING", error: "缺少 Project012Core.discoverPageImages" });
      }
    }),
    (error) => error.code === "BRIDGE_DEPENDENCY_MISSING" && !/不支持扫描/.test(error.message)
  );
  assert.equal(pingCount, 1);

  await assert.rejects(
    scanWith({
      sendMessage({ message, callback }) {
        if (message.type === scanBridge.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE", version: "test" });
          return;
        }
        callback({ ok: false, code: "SCAN_FAILED", error: "adapter crashed" });
      }
    }),
    (error) => error.code === "SCAN_FAILED" && /adapter crashed/.test(error.message)
  );

  let noReceiverCount = 0;
  await assert.rejects(
    scanWith({
      sendMessage({ callback, runtime }) {
        noReceiverCount += 1;
        runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
        callback();
        runtime.lastError = null;
      }
    }),
    (error) => error.code === "BRIDGE_UNREACHABLE"
  );
  assert.equal(noReceiverCount, 2);
});

test("Service Worker 加载 scan-bridge，Manifest 权限不变且 Side Panel 不保留重复扫描实现", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest.action, "default_popup"), false);
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.equal(manifest.host_permissions.includes("http://localhost/*"), false);
  assert.equal(manifest.host_permissions.includes("http://0.0.0.0/*"), false);
  assert.equal(manifest.host_permissions.includes("http://*/*"), false);
  assert.equal(manifest.host_permissions.includes("https://*/*"), false);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
  const serviceWorkerSource = fs.readFileSync(path.join(__dirname, "..", "extension", "service-worker.js"), "utf8");
  const sidePanelSource = fs.readFileSync(path.join(__dirname, "..", "extension", "side-panel.js"), "utf8");
  assert.match(serviceWorkerSource, /importScripts\("scan-bridge\.js"\)/);
  assert.match(serviceWorkerSource, /scanBridge\.scanTab/);
  assert.match(serviceWorkerSource, /chromeApi\.action\.onClicked\.addListener/);
  assert.doesNotMatch(sidePanelSource, /chromeApi\.tabs\.sendMessage|chromeApi\.scripting\.executeScript|tabs\.query/);
  assert.match(sidePanelSource, /runtime\.sendMessage/);
});

test("JD calibration mode does not enter formal image groups or call scan provider", async () => {
  let formalScanCalls = 0;
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => ({
      ok: true,
      pageType: "JD_PRODUCT",
      platform: "JD",
      permissionGroup: "JD",
      permissionState: "NONE",
      calibrationState: "PERMISSION_REQUIRED",
      userMessage: "当前为京东商品页，需要先授权只读校准。",
      requestedOrigins: ["https://item.jd.com/*"],
      tabId: 73,
      pageTitle: "京东商品页",
      diagnostic: { host: "item.jd.com", code: "JD_PRODUCT" }
    }),
    scanProvider: async () => {
      formalScanCalls += 1;
      throw new Error("JD 校准页不应进入正式图片扫描");
    }
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);

  const result = await instance.scan();

  assert.equal(result.calibrationOnly, true);
  assert.equal(formalScanCalls, 0);
  assert.equal(instance.state.mode, sidebar.JD_CALIBRATION_MODE);
  assert.equal(instance.state.candidates.length, 0);
  assert.equal(instance.state.selected.size, 0);
  assert.equal(instance.state.downloadSource, null);
  assert.equal(findButtonByText(rootElement, "允许京东只读校准").hidden, false);
  assert.equal(findButtonByText(rootElement, "扫描当前京东页面结构").disabled, true);
  assert.equal(findByClass(rootElement, "jd-calibration-panel") !== null, true);
  assert.equal(findButtonByText(rootElement, "保存选中图片（0）").disabled, true);
});


test("Frozen JD product page status enters formal scan provider instead of calibration-only mode", async () => {
  let formalScanCalls = 0;
  const pageUrl = "https://item.jd.com/123456789012.html";
  const documentRef = new UiDocument();
  const instance = sidebar.createSidebar(documentRef, {}, {
    nativeSidePanel: true,
    pageStatusProvider: async () => ({
      ok: true,
      pageType: "JD_PRODUCT",
      platform: "JD",
      permissionGroup: "JD",
      permissionState: "GRANTED",
      calibrationState: "FORMAL_SCAN_READY",
      selectorProfileState: "FROZEN",
      selectorProfileVersion: "jd-selector-profile-v1",
      reviewedEvidenceSampleCount: 4,
      requiredEvidenceSampleCount: 3,
      tabId: 73,
      pageTitle: "JD product fixture",
      diagnostic: { host: "item.jd.com", code: "JD_PRODUCT" }
    }),
    scanProvider: async () => {
      formalScanCalls += 1;
      return {
        mode: sidebar.JD_IMAGE_ADAPTER_MODE,
        adapterId: sidebar.JD_IMAGE_ADAPTER_MODE,
        platform: { platform: "JD", hostname: "item.jd.com" },
        hostname: "item.jd.com",
        tabId: 73,
        windowId: 5,
        pageUrl,
        pageTitle: "JD product fixture",
        report: {
          pageUrl,
          selectorProfile: { selectorProfileState: "FROZEN", profileVersion: "jd-selector-profile-v1" },
          candidates: [candidate({
            absoluteUrl: "https://img10.360buyimg.com/n1/jfs/jd-main.webp",
            category: "MAIN",
            classificationSource: "jd-selector-profile-v1",
            adapterId: "JD_IMAGE_ADAPTER"
          })]
        },
        warnings: []
      };
    }
  });
  const rootElement = new UiElement("side-panel-root", documentRef);
  instance.mount(rootElement);

  const result = await instance.scan();

  assert.equal(result.calibrationOnly, undefined);
  assert.equal(formalScanCalls, 1);
  assert.equal(instance.state.mode, sidebar.JD_IMAGE_ADAPTER_MODE);
  assert.equal(instance.state.candidates.length, 1);
  assert.equal(instance.state.candidates[0].category, "MAIN");
  assert.equal(instance.state.jdCalibration.pageStatus.selectorProfileState, "FROZEN");
  assert.deepEqual(instance.state.downloadSource, {
    tabId: 73,
    pageUrl,
    platform: "JD",
    scanGeneration: 1,
    windowId: 5
  });
});
