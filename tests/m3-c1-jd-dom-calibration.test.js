"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const jdCalibration = require("../extension/jd-calibration.js");
const platform = require("../extension/platform.js");
const serviceWorker = require("../extension/service-worker.js");
const sidePanel = require("../extension/side-panel.js");

function minimalReport(overrides = {}) {
  return {
    reportType: jdCalibration.REPORT_TYPE,
    schema_version: 1,
    stage: jdCalibration.STAGE,
    page: { page_type: "JD_PRODUCT_UNCALIBRATED", host: "item.jd.com", pathname_pattern: "/:number.html", risk_state: "NONE_DETECTED" },
    calibration: { target_valid_sample_count: 3, valid_sample_count: 0, real_selector_frozen: false },
    image_candidate_counts: { total_image_elements: 1, sampled_count: 1, visible_count: 1 },
    image_candidates: [],
    privacy: { validation: { ok: true, violations: [] } },
    ...overrides
  };
}

function createRuntime() {
  return { lastError: null };
}

function createChromeForJdScan({ url = "https://item.jd.com/100012043978.html", permission = true, getUrl = null, firstPingMissing = false, secondPingFails = false, report = minimalReport() } = {}) {
  const runtime = createRuntime();
  const calls = [];
  let pingCount = 0;
  const tab = { id: 91, windowId: 7, title: "京东商品页", url };
  const chromeApi = {
    runtime,
    permissions: {
      contains(options, callback) {
        calls.push({ contains: options });
        callback(permission);
      }
    },
    tabs: {
      query(options, callback) {
        calls.push({ query: options });
        callback([tab]);
      },
      get(tabId, callback) {
        calls.push({ get: tabId });
        callback({ ...tab, url: getUrl || url });
      },
      sendMessage(tabId, message, callback) {
        calls.push({ sendMessage: { tabId, type: message.type } });
        if (message.type === jdCalibration.PING_MESSAGE_TYPE) {
          pingCount += 1;
          if (firstPingMissing && pingCount === 1) {
            runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
            callback();
            runtime.lastError = null;
            return;
          }
          if (secondPingFails && pingCount === 2) {
            runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
            callback();
            runtime.lastError = null;
            return;
          }
          callback({ ok: true, bridge: jdCalibration.BRIDGE_NAME, version: jdCalibration.BRIDGE_VERSION });
          return;
        }
        if (message.type === jdCalibration.CALIBRATE_MESSAGE_TYPE) {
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
    }
  };
  return { chromeApi, calls };
}

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName.toUpperCase();
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || "";
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this.parentElement = dimensions.parentElement || null;
    this.ownerDocument = dimensions.ownerDocument || null;
    this.style = dimensions.style || {};
    this.textContent = dimensions.textContent || "";
    this.innerText = dimensions.innerText || this.textContent;
    this._rect = dimensions.rect || { width: dimensions.renderedWidth || dimensions.naturalWidth || 0, height: dimensions.renderedHeight || dimensions.naturalHeight || 0, top: 0, left: 0 };
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }
}

class FakeDocument {
  constructor(images = [], riskElements = []) {
    this.baseURI = "https://item.jd.com/100012043978.html?sku=hidden#frag";
    this._images = images;
    this._riskElements = riskElements;
    images.concat(riskElements).forEach((element) => { element.ownerDocument = this; });
  }

  querySelectorAll(selector) {
    if (selector === "img, source") return this._images;
    if (selector === "iframe") return [];
    if (
      selector === "form, input, iframe, div, section" ||
      selector.includes("dialog") ||
      selector.includes("h1") ||
      selector.includes("article")
    ) return this._riskElements;
    return [];
  }
}

function normalJdProductDocument(extraElements = []) {
  const productImage = new FakeElement("img", {
    class: "preview-img main-jd-image",
    src: "https://img14.360buyimg.com/n1/jfs/t1/111/product.jpg"
  }, { naturalWidth: 800, naturalHeight: 800, renderedWidth: 360, renderedHeight: 360 });
  const title = new FakeElement("div", { class: "sku-name itemInfo-wrap" }, { renderedWidth: 620, renderedHeight: 44 });
  const price = new FakeElement("div", { class: "summary-price price" }, { renderedWidth: 280, renderedHeight: 32 });
  const sku = new FakeElement("div", { class: "choose-attrs sku" }, { renderedWidth: 320, renderedHeight: 88 });
  const buy = new FakeElement("button", { class: "btn-append cart buy" }, { renderedWidth: 160, renderedHeight: 42 });
  return new FakeDocument([productImage], [title, price, sku, buy].concat(extraElements));
}

test("JD optional host permission is isolated from Taobao/Tmall autoscan group", () => {
  assert.equal(platform.isJdProductUrl("https://item.jd.com/100012043978.html"), true);
  assert.equal(platform.isJdProductUrl("https://item.jd.com/not-product.html"), false);
  assert.equal(platform.getPermissionGroupForUrl("https://item.jd.com/100012043978.html"), platform.PERMISSION_GROUPS.JD);
  assert.equal(platform.getPermissionGroupForUrl("https://item.taobao.com/item.htm?id=1"), platform.PERMISSION_GROUPS.TAOBAO_TMALL);
  assert.deepEqual(platform.getOptionalHostPermissionsForGroup(platform.PERMISSION_GROUPS.JD), ["https://item.jd.com/*"]);
  assert.deepEqual(platform.getOptionalHostPermissionsForGroup(platform.PERMISSION_GROUPS.TAOBAO_TMALL), ["*://*.taobao.com/*", "*://*.tmall.com/*"]);
});

test("Manifest adds only narrow JD optional host permission", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "downloads", "sidePanel", "alarms"]);
  assert.deepEqual(manifest.optional_host_permissions, ["*://*.taobao.com/*", "*://*.tmall.com/*", "https://item.jd.com/*", "https://*.alicdn.com/*"]);
  assert.deepEqual(manifest.host_permissions, ["http://127.0.0.1/*"]);
  assert.equal(manifest.host_permissions.includes("http://localhost/*"), false);
  assert.equal(manifest.host_permissions.includes("http://0.0.0.0/*"), false);
  assert.equal(manifest.host_permissions.includes("http://*/*"), false);
  assert.equal(manifest.host_permissions.includes("https://*/*"), false);
  assert.equal(manifest.optional_host_permissions.includes("*://*.jd.com/*"), false);
  assert.equal(manifest.optional_host_permissions.includes("<all_urls>"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(manifest.action, "default_popup"), false);
});

test("Side Panel JD permission request uses direct user-click origin and verifies contains", async () => {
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
  const result = await sidePanel.requestJdCalibrationPermission(chromeApi);
  assert.equal(result.granted, true);
  assert.deepEqual(calls, [
    { request: { origins: ["https://item.jd.com/*"] } },
    { contains: { origins: ["https://item.jd.com/*"] } }
  ]);
});

test("JD page status reports frozen selector profile without injection", async () => {
  const { chromeApi, calls } = createChromeForJdScan({ permission: false });
  const status = await serviceWorker.getCurrentPageStatus(chromeApi);
  assert.equal(status.pageType, "JD_PRODUCT");
  assert.equal(status.permissionState, "NONE");
  assert.equal(status.calibrationState, "FORMAL_SCAN_READY");
  assert.equal(status.selectorProfileState, "FROZEN");
  assert.equal(status.selectorProfileVersion, "jd-selector-profile-v1");
  assert.equal(status.reviewedEvidenceSampleCount, 4);
  assert.equal(status.requiredEvidenceSampleCount, 3);
  assert.equal(calls.some((call) => call.executeScript), false);
});

test("JD calibration refuses missing optional permission before injection", async () => {
  const { chromeApi, calls } = createChromeForJdScan({ permission: false });
  await assert.rejects(
    () => serviceWorker.calibrateCurrentJdTab(chromeApi),
    (error) => error.code === "JD_PERMISSION_MISSING" && /授权只读校准/.test(error.message)
  );
  assert.equal(calls.some((call) => call.executeScript), false);
});

test("JD calibration injects only jd-calibration bridge after first missing PING, then collects", async () => {
  const report = minimalReport();
  const { chromeApi, calls } = createChromeForJdScan({ firstPingMissing: true, report });
  const response = await serviceWorker.calibrateCurrentJdTab(chromeApi);
  assert.equal(response.report, report);
  const sequence = calls.filter((call) => call.sendMessage || call.executeScript).map((call) => call.sendMessage?.type || call.executeScript.files.join(","));
  assert.deepEqual(sequence, [
    jdCalibration.PING_MESSAGE_TYPE,
    "jd-calibration.js",
    jdCalibration.PING_MESSAGE_TYPE,
    jdCalibration.CALIBRATE_MESSAGE_TYPE
  ]);
  assert.deepEqual(calls.find((call) => call.executeScript).executeScript, { target: { tabId: 91 }, files: ["jd-calibration.js"] });
});

test("JD calibration returns bridge unreachable when second PING fails", async () => {
  const { chromeApi } = createChromeForJdScan({ firstPingMissing: true, secondPingFails: true });
  await assert.rejects(
    () => serviceWorker.calibrateCurrentJdTab(chromeApi),
    (error) => error.code === "JD_BRIDGE_UNREACHABLE"
  );
});

test("JD calibration discards stale URL result after collection", async () => {
  const { chromeApi } = createChromeForJdScan({ getUrl: "https://item.jd.com/200000000000.html" });
  await assert.rejects(
    () => serviceWorker.calibrateCurrentJdTab(chromeApi),
    (error) => error.code === "STALE_SCAN_RESULT"
  );
});

test("JD calibration report is privacy-safe and does not export full URLs or token query values", () => {
  const parent = new FakeElement("div", { class: "sku-gallery imageList stable-class randomabcdef1234567890" });
  const image = new FakeElement("img", {
    class: "main-image stable-token class12345678901234567890",
    src: "https://img30.360buyimg.com/pop/jfs/t1/12345/abc.jpg?sku=100&access_token=secret#frag",
    "data-lazy-img": "//img10.360buyimg.com/imgzone/jfs/t1/54321/detail.png?token=hidden&size=large"
  }, { naturalWidth: 800, naturalHeight: 800, renderedWidth: 400, renderedHeight: 400, parentElement: parent });
  const documentRef = new FakeDocument([image]);
  const report = jdCalibration.buildCalibrationReport(documentRef, { hostname: "item.jd.com", pathname: "/100012043978.html" }, { now: new Date("2026-08-10T00:00:00Z") });
  const json = JSON.stringify(report);
  assert.equal(report.privacy.validation.ok, true);
  assert.equal(json.includes("access_token=secret"), false);
  assert.equal(json.includes("token=hidden"), false);
  assert.equal(json.includes("<img"), false);
  assert.equal(json.includes("localStorage"), false);
  assert.equal(report.image_candidates[0].urlEvidence[0].url.queryParamNames.includes("sku"), true);
  assert.equal(report.image_candidates[0].urlEvidence[0].url.queryParamNames.includes("access_token"), false);
});

test("JD calibration does not block normal product pages with ordinary login entry", () => {
  const loginEntry = new FakeElement("div", { class: "shortcut-login user-login" }, { renderedWidth: 84, renderedHeight: 24, textContent: "登录" });
  const report = jdCalibration.buildCalibrationReport(
    normalJdProductDocument([loginEntry]),
    { hostname: "item.jd.com", pathname: "/100012043978.html" }
  );
  assert.equal(report.page.risk_state, "NONE_DETECTED");
  assert.equal(report.image_candidate_counts.sampled_count, 1);
  assert.equal(report.image_candidate_counts.visible_count, 1);
});

test("JD calibration does not block normal product pages with non-blocking verify text", () => {
  const verifyHint = new FakeElement("div", { class: "service-verify-hint" }, { renderedWidth: 120, renderedHeight: 24, textContent: "正品验证说明" });
  const report = jdCalibration.buildCalibrationReport(
    normalJdProductDocument([verifyHint]),
    { hostname: "item.jd.com", pathname: "/100012043978.html" }
  );
  assert.equal(report.page.risk_state, "NONE_DETECTED");
  assert.equal(report.page.risk_signal_counts.visibleChallengeSignalCount, 1);
});

test("JD calibration ignores hidden captcha or risk template nodes", () => {
  const hiddenCaptcha = new FakeElement("div", { class: "captcha-box risk-control" }, { renderedWidth: 0, renderedHeight: 0 });
  const report = jdCalibration.buildCalibrationReport(
    normalJdProductDocument([hiddenCaptcha]),
    { hostname: "item.jd.com", pathname: "/100012043978.html" }
  );
  assert.equal(report.page.risk_state, "NONE_DETECTED");
  assert.equal(report.page.risk_signal_counts.hiddenChallengeSignalCount, 1);
});

test("JD calibration blocks explicit login takeover pages", () => {
  const loginForm = new FakeElement("form", { class: "passport-login login-form" }, { renderedWidth: 420, renderedHeight: 300 });
  const documentRef = new FakeDocument([], [loginForm]);
  assert.throws(
    () => jdCalibration.buildCalibrationReport(documentRef, { hostname: "passport.jd.com", pathname: "/new/login.aspx" }),
    (error) => error.code === "JD_RISK_CONTROL_DETECTED" && /LOGIN_TAKEOVER_PAGE/.test(error.diagnosticMessage)
  );
});

test("JD calibration blocks visible captcha challenge body", () => {
  const captchaBody = new FakeElement("section", { class: "captcha-box slider-verify" }, { renderedWidth: 360, renderedHeight: 200 });
  const documentRef = new FakeDocument([], [captchaBody]);
  assert.throws(
    () => jdCalibration.buildCalibrationReport(documentRef, { hostname: "item.jd.com", pathname: "/100012043978.html" }),
    (error) => error.code === "JD_RISK_CONTROL_DETECTED" && /VISIBLE_CHALLENGE_BODY/.test(error.diagnosticMessage)
  );
});

test("JD calibration blocks visible risk control overlays", () => {
  const riskOverlay = new FakeElement("div", { class: "risk-control challenge-layer" }, {
    renderedWidth: 1024,
    renderedHeight: 640,
    rect: { width: 1024, height: 640, top: 0, left: 0 },
    style: { position: "fixed" }
  });
  assert.throws(
    () => jdCalibration.buildCalibrationReport(normalJdProductDocument([riskOverlay]), { hostname: "item.jd.com", pathname: "/100012043978.html" }),
    (error) => error.code === "JD_RISK_CONTROL_DETECTED" && /BLOCKING_CHALLENGE_OVERLAY/.test(error.diagnosticMessage)
  );
});

test("JD calibration blocks captcha overlay even when product DOM remains in background", () => {
  const captchaOverlay = new FakeElement("div", { class: "security-verification captcha-mask" }, {
    renderedWidth: 900,
    renderedHeight: 520,
    rect: { width: 900, height: 520, top: 20, left: 0 },
    style: { position: "fixed" },
    textContent: "安全验证"
  });
  assert.throws(
    () => jdCalibration.buildCalibrationReport(normalJdProductDocument([captchaOverlay]), { hostname: "item.jd.com", pathname: "/100012043978.html" }),
    (error) => error.code === "JD_RISK_CONTROL_DETECTED" && /BLOCKING_CHALLENGE_OVERLAY/.test(error.diagnosticMessage)
  );
});

test("JD calibration collect remains read-only and does not emit formal image categories", () => {
  const loginEntry = new FakeElement("div", { class: "shortcut-login user-login" }, { renderedWidth: 84, renderedHeight: 24 });
  const report = jdCalibration.buildCalibrationReport(
    normalJdProductDocument([loginEntry]),
    { hostname: "item.jd.com", pathname: "/100012043978.html" }
  );
  const json = JSON.stringify(report);
  assert.equal(report.page.calibration_state, "READY_FOR_EXPORT");
  assert.equal(report.calibration.real_selector_frozen, false);
  assert.equal(report.calibration.valid_sample_count, 0);
  assert.equal(/\b(MAIN|DETAIL|OTHER)\b/.test(json), false);
  assert.equal(report.image_candidates[0].visible, true);
  assert.ok(report.image_candidates[0].urlEvidence.length > 0);
  assert.equal(json.includes("完整商品标题"), false);
});

test("JD risk assessment exposes anonymous signal counts without storing matched text", () => {
  const verifyHint = new FakeElement("div", { class: "service-verify-hint" }, { renderedWidth: 120, renderedHeight: 24, textContent: "正品验证说明" });
  const report = jdCalibration.buildCalibrationReport(
    normalJdProductDocument([verifyHint]),
    { hostname: "item.jd.com", pathname: "/100012043978.html" }
  );
  const json = JSON.stringify(report);
  assert.equal(report.page.risk_reason_codes.length, 0);
  assert.equal(typeof report.page.risk_signal_counts.visibleChallengeSignalCount, "number");
  assert.equal(json.includes("正品验证说明"), false);
});

test("JD content bridge registration is idempotent", () => {
  const previous = globalThis[jdCalibration.BRIDGE_KEY];
  delete globalThis[jdCalibration.BRIDGE_KEY];
  let listenerCount = 0;
  const chromeApi = {
    runtime: {
      onMessage: {
        addListener() {
          listenerCount += 1;
        }
      }
    }
  };
  assert.equal(jdCalibration.registerContentBridge(chromeApi), true);
  assert.equal(jdCalibration.registerContentBridge(chromeApi), true);
  assert.equal(listenerCount, 1);
  if (previous === undefined) delete globalThis[jdCalibration.BRIDGE_KEY]; else globalThis[jdCalibration.BRIDGE_KEY] = previous;
});

test("JD calibration export rejects privacy validation failure before download", async () => {
  let downloadCalled = false;
  const response = await serviceWorker.downloadJdCalibrationReport({
    type: serviceWorker.JD_CALIBRATION_EXPORT_MESSAGE_TYPE,
    report: minimalReport({ unsafe: "https://example.test/path?access_token=secret" })
  }, {
    runtime: { lastError: null },
    downloads: {
      download() {
        downloadCalled = true;
      }
    }
  });
  assert.equal(response.ok, false);
  assert.equal(downloadCalled, false);
});
