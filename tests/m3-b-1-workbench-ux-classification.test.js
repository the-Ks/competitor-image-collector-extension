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
    this._rect = dimensions.rect || { width: dimensions.naturalWidth || 0, height: dimensions.naturalHeight || 0 };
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

  replaceChildren(...items) {
    this.children = [];
    this.append(...items);
  }

  get lastChild() {
    return this.children[this.children.length - 1] || null;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === "src") this.src = "";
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

  focus() {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
    this.focused = true;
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
  const main = new FakeElement("img", { src: "https://cdn.example.test/main.webp" });
  const detail = new FakeElement("img", { "data-original": "https://cdn.example.test/detail.webp" });
  const other = new FakeElement("img", { src: "https://cdn.example.test/recommend.webp", class: "recommend-card" });
  const documentRef = new FakeDocument([main, detail, other], new Map([
    ["#J_ImgBooth", [main]],
    ["#J_UlThumb img", []],
    ["#detail img", [detail]],
    ["#description img", []]
  ]), "https://detail.tmall.com/item.htm?id=fixture");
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

test("工作台保留 Shadow DOM、右侧停靠、原比例图片和单一顶部通知实现", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /right: 0/);
  assert.match(source, /resize-handle/);
  assert.match(source, /dragover/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /notice/);
  assert.match(source, /aria-atomic/);
  assert.match(source, /prefers-reduced-motion/);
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
  assert.match(source, /#35D07F/);
  assert.match(source, /#090A0C/);
  assert.match(source, /category: candidate\.category/);
  assert.match(source, /height: auto; max-height: none; object-fit: contain/);
  assert.doesNotMatch(source, /\.footer\s*\{/);
  assert.doesNotMatch(source, /object-fit:\s*cover/);
});

test("Popup收到工作台启动确认后关闭，启动失败不关闭", async () => {
  const previousChrome = global.chrome;
  const previousWindow = global.window;
  let closeCount = 0;
  global.window = { close: () => { closeCount += 1; } };
  global.chrome = {
    scripting: {
      executeScript(options) {
        if (options.func) {
          return Promise.resolve([{ result: { accepted: true } }]);
        }
        return Promise.resolve([]);
      }
    }
  };
  await popup.injectWorkbench({ id: 12 }, true);
  assert.equal(closeCount, 1);

  global.chrome = {
    scripting: {
      executeScript(options) {
        if (options.func) {
          return Promise.reject(new Error("页面不允许注入"));
        }
        return Promise.resolve([]);
      }
    }
  };
  await assert.rejects(() => popup.injectWorkbench({ id: 12 }, true), /页面不允许注入/);
  assert.equal(closeCount, 1);
  if (previousChrome === undefined) delete global.chrome; else global.chrome = previousChrome;
  if (previousWindow === undefined) delete global.window; else global.window = previousWindow;
});

test("新适配器和工作台脚本不扩展 Manifest 权限、不加载远程代码", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads"]);
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.doesNotMatch(source, /https?:\/\/[^"']+\.js/);
});
