const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const core = require("../extension/core.js");
const popup = require("../extension/popup.js");
const platform = require("../extension/platform.js");
const adapters = require("../extension/adapters.js");
const sidebar = require("../extension/sidebar.js");
const sidePanel = require("../extension/side-panel.js");
const serviceWorker = require("../extension/service-worker.js");
const scanBridge = require("../extension/scan-bridge.js");

function makeDownloadSource(overrides = {}) {
  return {
    tabId: 17,
    pageUrl: "https://item.taobao.com/item.htm?id=source",
    platform: "TAOBAO",
    scanGeneration: 1,
    ...overrides
  };
}

function addActiveDownloadTab(chromeApi, source = makeDownloadSource()) {
  chromeApi.tabs = chromeApi.tabs || {};
  chromeApi.tabs.query = chromeApi.tabs.query || ((_options, callback) => {
    callback([{
      id: source.tabId,
      windowId: source.windowId || 1,
      url: source.pageUrl
    }]);
  });
  return chromeApi;
}

test("platform identification uses hostname boundaries and keeps diagnostics non-sensitive", () => {
  assert.equal(platform.identifyPlatform("https://item.taobao.com/item?id=1").platform, "TAOBAO");
  assert.equal(platform.identifyPlatform("https://sub.amazon.co.uk/product").platform, "UNKNOWN");
  assert.equal(platform.identifyPlatform("https://fake-taobao.com/product").platform, "UNKNOWN");
  assert.equal(platform.identifyPlatform("file:///C:/fixture.html").platform, "UNKNOWN");
  assert.equal(platform.identifyPlatform("https://shop.example.test/product").platform, "UNKNOWN");
  assert.equal(platform.identifyPlatform("https://shop.example.test/product").hostname, "shop.example.test");
});

test("adapter registry rejects invalid or duplicate adapters deterministically", () => {
  const registry = adapters.createAdapterRegistry();
  const adapter = {
    id: "fake-adapter",
    platforms: ["UNKNOWN"],
    canHandle: () => true,
    collect: async () => ({ candidates: [] })
  };

  assert.throws(() => registry.register({}), /Invalid platform adapter/);
  registry.register(adapter);
  assert.throws(() => registry.register(adapter), /Adapter already registered/);
  assert.equal(registry.find({ platform: { platform: "UNKNOWN" } }), adapter);
});

test("unmatched adapters use the generic fallback without deleting candidates", async () => {
  const report = { totalOccurrences: 2, uniqueCount: 1, candidates: [{ absoluteUrl: "https://example.test/image.png" }] };
  const result = await adapters.collectWithFallback(
    { platform: { platform: "UNKNOWN" } },
    adapters.createAdapterRegistry(),
    async () => report
  );

  assert.equal(result.mode, core.GENERIC_FALLBACK);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.report, report);
});

test("Popup and sidebar use the same shared discovery entry point", () => {
  assert.equal(popup.discoverPageImages, core.discoverPageImages);
  assert.equal(popup.classifyReport, core.classifyReport);
  assert.throws(() => adapters.normalizeCollectionResult({}), /no image candidates/);
});

test("adapter rejection falls back and preserves a warning", async () => {
  const result = await adapters.collectWithFallback(
    { platform: { platform: "TAOBAO" } },
    adapters.createAdapterRegistry([{
      id: "test-adapter",
      platforms: ["TAOBAO"],
      canHandle: () => true,
      collect: async () => { throw new Error("test rejection"); }
    }]),
    async () => ({ candidates: [{ absoluteUrl: "https://example.test/fallback.png" }] })
  );

  assert.equal(result.mode, core.GENERIC_FALLBACK);
  assert.match(result.warnings[0], /test-adapter/);
  assert.equal(result.report.candidates.length, 1);
});

test("sidebar state keeps selection semantics when suspicious candidates are hidden", () => {
  const state = sidebar.createSidebarState();
  state.candidates = [
    { absoluteUrl: "https://example.test/main.png", suspicious: false },
    { absoluteUrl: "https://example.test/icon.png", suspicious: true }
  ];

  sidebar.selectAllVisible(state);
  assert.equal(state.selected.size, 2);
  state.showSuspicious = false;
  assert.deepEqual(sidebar.getVisibleCandidates(state).map((item) => item.absoluteUrl), ["https://example.test/main.png"]);
  assert.equal(state.selected.size, 2);
  sidebar.selectNonSuspicious(state);
  assert.deepEqual(Array.from(state.selected), ["https://example.test/main.png"]);
  sidebar.toggleCandidate(state, "https://example.test/main.png", false);
  assert.equal(state.selected.size, 0);
});

test("网页覆盖层宿主已移除，原生 Side Panel 负责承载工作台", () => {
  const source = fs.readFileSync(require.resolve("../extension/sidebar.js"), "utf8");
  assert.doesNotMatch(source, /HOST_ID|ensureHost|project-012-ecommerce-sidebar-host/);
  assert.doesNotMatch(source, /chrome\.downloads/);
  const html = fs.readFileSync(require.resolve("../extension/side-panel.html"), "utf8");
  assert.match(html, /id="sidePanelRoot"/);
  assert.match(html, /side-panel\.js/);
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

test("Service Worker 关闭声明式 Side Panel 点击入口", () => {
  let behavior;
  const chromeApi = {
    sidePanel: {
      setPanelBehavior(value) {
        behavior = value;
        return Promise.resolve();
      }
    }
  };
  assert.equal(serviceWorker.registerSidePanelBehavior(chromeApi), true);
  assert.deepEqual(behavior, { openPanelOnActionClick: false });
});

test("service worker validates candidates and reports final download states", async () => {
  const calls = [];
  const chromeApi = {
    runtime: { lastError: null },
    downloads: {
      download(options, callback) {
        calls.push(options);
        callback(41);
      },
      search(_query, callback) {
        callback([{ id: 41, state: "complete" }]);
      }
    }
  };
  const result = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: makeDownloadSource(),
    candidates: [{
      absoluteUrl: "https://example.test/image.png",
      filename: "competitor-images/2026-08-06/image_1.png"
    }, {
      absoluteUrl: "javascript:alert(1)",
      filename: "competitor-images/2026-08-06/bad.png"
    }]
  }, addActiveDownloadTab(chromeApi), { maxAttempts: 1, delayMs: 0 });

  assert.equal(calls.length, 1);
  assert.equal(result.successCount, 1);
  assert.equal(result.failedCount, 1);
  assert.equal(result.unconfirmedCount, 0);
  assert.equal(result.results[1].status, "failed");
});

test("service worker rejects download messages without explicit page source", async () => {
  let listener;
  const chromeApi = {
    runtime: {
      onMessage: { addListener(value) { listener = value; } }
    }
  };
  assert.equal(serviceWorker.registerMessageListener(chromeApi), true);
  const responsePromise = new Promise((resolve) => {
    assert.equal(listener({
      type: core.DOWNLOAD_MESSAGE_TYPE,
      candidates: [{
        absoluteUrl: "https://example.test/image.png",
        filename: "competitor-images/2026-08-06/image.png"
      }]
    }, {}, resolve), true);
  });
  const response = await responsePromise;
  assert.equal(response.ok, false);
  assert.equal(response.code, "DOWNLOAD_SOURCE_MISSING");
});

test("service worker reports a Chrome API error as a failed item", async () => {
  const chromeApi = {
    runtime: { lastError: null },
    downloads: {
      download(_options, callback) {
        chromeApi.runtime.lastError = { message: "downloads unavailable" };
        callback();
      },
      search() {
        throw new Error("search should not run after download failure");
      }
    }
  };
  const result = await serviceWorker.downloadSelected({
    type: core.DOWNLOAD_MESSAGE_TYPE,
    source: makeDownloadSource(),
    candidates: [{
      absoluteUrl: "https://example.test/image.png",
      filename: "competitor-images/2026-08-06/image.png"
    }]
  }, addActiveDownloadTab(chromeApi), { maxAttempts: 1, delayMs: 0 });

  assert.equal(result.failedCount, 1);
  assert.match(result.results[0].error, /downloads unavailable/);
});
