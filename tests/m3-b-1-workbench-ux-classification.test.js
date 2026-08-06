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

test("工作台保留 Shadow DOM、右侧停靠、原比例图片和单一顶部通知实现", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "extension", "sidebar.js"), "utf8");
  assert.match(source, /right: 0/);
  assert.match(source, /resize-handle/);
  assert.match(source, /dragover/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /notice/);
  assert.match(source, /aria-atomic/);
  assert.match(source, /prefers-reduced-motion/);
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
