"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const serviceWorker = require("../extension/service-worker.js");
const productDataCalibration = require("../extension/product-data-calibration.js");
const visibleProductReportFixture = require("../system/tests/fixtures/taobao_visible_product_v1.json");

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  };
}

function taskPayload(overrides = {}) {
  return {
    id: 17,
    platform: "TAOBAO",
    task_type: "TAOBAO_PRODUCT_SNAPSHOT",
    target_product_id: "12345678901",
    product_id: "12345678901",
    target_url: "https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail",
    collection_scope: { product_data: true, image_categories: ["MAIN", "DETAIL"] },
    lease_token: "opaque-lease-token-123",
    ...overrides
  };
}

test("manual task target validation preserves the raw full URL and rejects unsupported scope", () => {
  const normalized = serviceWorker.normalizeManualTask(taskPayload());
  assert.equal(normalized.targetUrl, taskPayload().target_url);
  assert.equal(normalized.productId, "12345678901");
  assert.throws(
    () => serviceWorker.normalizeManualTask(taskPayload({ target_url: "https://item.taobao.com/item.htm?id=123" })),
    (error) => error.code === "UNSUPPORTED_PAGE"
  );
  assert.throws(
    () => serviceWorker.normalizeManualTask(taskPayload({ target_url: "https://item.taobao.com/item.htm?id=12345678901&id=12345678901" })),
    (error) => error.code === "UNSUPPORTED_PAGE"
  );
  assert.throws(
    () => serviceWorker.normalizeManualTask(taskPayload({ collection_scope: { product_data: true, image_categories: ["MAIN", "DETAIL", "SKU"] } })),
    (error) => error.code === "UNSUPPORTED_PAGE"
  );
});

test("claim checks the local system, uses the frozen claim contract, and keeps no task when queue is empty", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    return jsonResponse({ task: taskPayload() });
  };
  const claimed = await serviceWorker.claimManualCollectionTask({}, { fetchFn });
  assert.equal(claimed.ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "http://127.0.0.1:18012/api/v1/local-connector/health");
  assert.equal(calls[1].url, serviceWorker.LOCAL_SYSTEM_TAOBAO_TASK_CLAIM_URL);
  assert.equal(calls[1].init.credentials, "omit");
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    schema: "local-collection-task-claim.v1",
    executor: "PROJECT_012_EXTENSION",
    platforms: ["TAOBAO"],
    task_types: ["TAOBAO_PRODUCT_SNAPSHOT"]
  });

  const empty = await serviceWorker.claimManualCollectionTask({}, {
    fetchFn: async (url) => url.endsWith("/health") ? jsonResponse({ status: "ok" }) : jsonResponse({ task: null })
  });
  assert.deepEqual(empty, { ok: false, code: "NO_PENDING_TASK", userMessage: "暂无待执行任务" });
});

test("manual task execution is fail-closed when Chrome cannot open the task tab", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) return jsonResponse({ task: taskPayload() });
    return jsonResponse({ status: "RETRYABLE_FAILED", task: {} });
  };
  const response = await serviceWorker.executeManualCollectionTask({}, { fetchFn });
  assert.equal(response.ok, false);
  assert.equal(response.code, "UNKNOWN_FAILURE");
  assert.equal(response.userMessage, "执行失败，可重试");
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 1);
});

test("a failed task closes only the tab opened for that task and never completes it", async () => {
  const calls = [];
  const removedTabIds = [];
  const target = taskPayload({ id: 18, lease_token: "opaque-lease-token-failure" });
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) return jsonResponse({ task: target });
    if (url.endsWith("/fail")) return jsonResponse({ status: "RETRYABLE_FAILED", task: {} });
    throw new Error("unexpected local endpoint");
  };
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { id: 43, status: "complete", url: target.target_url };
      },
      async remove(tabId) {
        removedTabIds.push(tabId);
      }
    }
  };

  const response = await serviceWorker.executeManualCollectionTask(chromeApi, { fetchFn });

  assert.equal(response.ok, false);
  assert.equal(calls.filter((call) => call.url.endsWith("/complete")).length, 0);
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 1);
  assert.deepEqual(removedTabIds, [43]);
});

test("a successful read with no product change is explicit and closes the task tab", async () => {
  const calls = [];
  const removedTabIds = [];
  const target = taskPayload({ id: 19, lease_token: "opaque-lease-token-no-change" });
  const report = JSON.parse(JSON.stringify(visibleProductReportFixture));
  report.product_id = target.target_product_id;
  report.product_url = target.target_url;
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) return jsonResponse({ task: target });
    if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_PRODUCTS_URL) {
      return jsonResponse({
        status: "accepted",
        schema_version: "taobao-visible-product.v1",
        product_id: Number(target.target_product_id),
        snapshot_id: 901,
        created: false,
        received_at: "2026-08-19T00:00:00+08:00"
      });
    }
    if (url.endsWith("/complete")) return jsonResponse({ status: "SUCCEEDED", task: {} });
    throw new Error("unexpected local endpoint");
  };
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { id: 44, status: "complete", url: target.target_url };
      },
      async get() {
        return { id: 44, status: "complete", url: target.target_url };
      },
      sendMessage(tabId, message, callback) {
        if (message.type === "PROJECT_012_CONTENT_BRIDGE_PING") {
          callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE" });
          return;
        }
        if (message.type === "PROJECT_012_SCAN_PAGE") {
          callback({ ok: true, collection: { pageUrl: target.target_url, candidates: [] } });
          return;
        }
        if (message.type === productDataCalibration.PING_MESSAGE_TYPE) {
          callback({ ok: true, bridge: productDataCalibration.BRIDGE_NAME, version: productDataCalibration.BRIDGE_VERSION });
          return;
        }
        if (message.type === productDataCalibration.VISIBLE_PRODUCT_COLLECT_MESSAGE_TYPE) {
          callback({ ok: true, report });
          return;
        }
        callback({ ok: false, code: "UNEXPECTED_MESSAGE", error: "unexpected" });
      },
      async remove(tabId) {
        removedTabIds.push(tabId);
      }
    }
  };

  const response = await serviceWorker.executeManualCollectionTask(chromeApi, { fetchFn });

  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(response.status, "NO_CHANGE");
  assert.equal(response.userMessage, "本次读取成功，商品数据没有变化");
  assert.equal(calls.filter((call) => call.url.endsWith("/complete")).length, 1);
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 0);
  assert.deepEqual(removedTabIds, [44]);
});

test("manual batch execution drains pending tasks sequentially after an individual failure", async () => {
  const calls = [];
  const tasks = [
    taskPayload({ id: 20, target_product_id: "12345678901", lease_token: "opaque-lease-token-batch-1" }),
    taskPayload({ id: 21, target_product_id: "12345678902", target_url: "https://item.taobao.com/item.htm?id=12345678902", lease_token: "opaque-lease-token-batch-2" })
  ];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) return jsonResponse({ task: tasks.shift() || null });
    if (url.endsWith("/fail")) return jsonResponse({ status: "RETRYABLE_FAILED", task: {} });
    throw new Error("unexpected local endpoint");
  };
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        throw new Error("cannot open task tab");
      }
    }
  };

  const response = await serviceWorker.executeManualCollectionTasks(chromeApi, { fetchFn });

  assert.equal(response.ok, false);
  assert.equal(response.status, "PARTIAL_FAILURE");
  assert.equal(response.processedCount, 2);
  assert.equal(response.failedCount, 2);
  assert.equal(calls.filter((call) => call.url.endsWith("/claim")).length, 3);
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 2);
});
