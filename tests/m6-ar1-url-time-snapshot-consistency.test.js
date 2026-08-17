"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const platform = require("../extension/platform.js");
const productCalibration = require("../extension/product-data-calibration.js");
const serviceWorker = require("../extension/service-worker.js");

function createVisibleProductChrome({ reportSequence, pingFailures = 0 }) {
  const runtime = { lastError: null };
  const calls = [];
  let pingCount = 0;
  const responses = Array.from(reportSequence);
  return {
    calls,
    chromeApi: {
      runtime,
      tabs: {
        sendMessage(tabId, message, callback) {
          calls.push({ tabId, type: message.type });
          if (message.type === productCalibration.PING_MESSAGE_TYPE) {
            pingCount += 1;
            if (pingCount <= pingFailures) {
              runtime.lastError = { message: "Could not establish connection. Receiving end does not exist." };
              callback();
              runtime.lastError = null;
              return;
            }
            callback({ ok: true, bridge: productCalibration.BRIDGE_NAME, version: productCalibration.BRIDGE_VERSION });
            return;
          }
          if (message.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE) {
            const response = responses.shift();
            callback(response || { ok: false, code: "TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE", error: "not ready" });
            return;
          }
          callback({ ok: false, code: "UNEXPECTED_MESSAGE", error: "unexpected message" });
        }
      },
      scripting: {
        executeScript(options, callback) {
          calls.push({ executeScript: options });
          callback([{ result: true }]);
        }
      }
    }
  };
}

test("M6-A.R1 canonicalizes Taobao query variants without changing product identity", () => {
  const shortUrl = "https://item.taobao.com/item.htm?id=1055488863462";
  const longUrl = "https://item.taobao.com/item.htm?abbucket=16&skuId=9001&spm=abc&id=1055488863462";
  const reorderedUrl = "https://item.taobao.com/item.htm?mi_id=x&id=1055488863462&utparam=y";
  const canonical = "https://item.taobao.com/item.htm?id=1055488863462";

  assert.equal(platform.getCanonicalProductUrl(shortUrl), canonical);
  assert.equal(platform.getCanonicalProductUrl(longUrl), canonical);
  assert.equal(platform.getCanonicalProductUrl(reorderedUrl), canonical);
  assert.equal(serviceWorker.getPageIdentity(shortUrl), canonical);
  assert.equal(serviceWorker.getPageIdentity(longUrl), canonical);
  assert.equal(platform.isSupportedAutoscanProductUrl(longUrl), true);
  assert.equal(platform.isSupportedAutoscanProductUrl("https://item.taobao.com/item.htm?spm=abc"), false);
  assert.equal(platform.isSupportedAutoscanProductUrl("https://detail.taobao.com/item.htm?id=1055488863462"), false);
  assert.equal(platform.isSupportedAutoscanProductUrl("https://item.taobao.com/search?id=1055488863462"), false);
});

test("M6-A.R1 delayed visible product data retries after bridge reconnect and returns immediately", async () => {
  const report = { product_id: "1055488863462", product: { title: "ANON_TITLE" } };
  const fake = createVisibleProductChrome({
    pingFailures: 1,
    reportSequence: [
      { ok: false, code: "TAOBAO_VISIBLE_EXPORT_PRICE_UNREADABLE", error: "page hydration pending" },
      { ok: true, report }
    ]
  });
  const delays = [];
  const result = await productCalibration.collectVisibleProductDataTab(
    fake.chromeApi,
    { id: 7, url: "https://item.taobao.com/item.htm?id=1055488863462" },
    {
      bridgeRetryDelaysMs: [0],
      visibleProductReadRetryDelaysMs: [0, 25],
      sleep: async (delay) => { delays.push(delay); }
    }
  );

  assert.deepEqual(result, report);
  assert.deepEqual(delays, [25]);
  assert.equal(fake.calls.filter((call) => call.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE).length, 2);
  assert.equal(fake.calls.filter((call) => call.type === productCalibration.PING_MESSAGE_TYPE).length, 3);
  assert.equal(fake.calls.filter((call) => call.executeScript).length, 1);
});

test("M6-A.R1 stale page readiness retry stops and releases the read path", async () => {
  const fake = createVisibleProductChrome({
    reportSequence: [{ ok: false, code: "TAOBAO_VISIBLE_EXPORT_TITLE_UNREADABLE", error: "page hydration pending" }]
  });

  await assert.rejects(
    productCalibration.collectVisibleProductDataTab(
      fake.chromeApi,
      { id: 8, url: "https://item.taobao.com/item.htm?id=1055488863462" },
      {
        bridgeRetryDelaysMs: [0],
        visibleProductReadRetryDelaysMs: [0, 25],
        isCurrent: async () => false,
        sleep: async () => {}
      }
    ),
    (error) => error.code === "STALE_SCAN_RESULT"
  );
  assert.equal(fake.calls.filter((call) => call.type === productCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE).length, 1);
});
