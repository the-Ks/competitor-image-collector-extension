"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const serviceWorker = require("../extension/service-worker.js");

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  };
}

function taskPayload(overrides = {}) {
  return {
    id: 31,
    platform: "TAOBAO",
    task_type: "TAOBAO_PRODUCT_SNAPSHOT",
    target_product_id: "12345678901",
    product_id: "12345678901",
    target_url: "https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail",
    collection_scope: { product_data: true, image_categories: ["MAIN", "DETAIL"] },
    lease_token: "opaque-lease-token-automatic",
    ...overrides
  };
}

test("daily schedule uses the fixed loopback endpoint and fail-closed JSON validation", async () => {
  const calls = [];
  const payload = {
    run_date: "2026-08-18",
    target_count: 3,
    created_count: 3,
    existing_count: 0,
    tasks: []
  };
  const result = await serviceWorker.scheduleDailyCollectionTasks({}, {
    fetchFn: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse(payload);
    }
  });

  assert.deepEqual(result, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, serviceWorker.LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(calls[0].init.body, "{}");
});

test("automatic collection processes a claimed task without a user permission prompt and releases failures", async () => {
  const calls = [];
  let claimCount = 0;
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL) {
      return jsonResponse({
        run_date: "2026-08-18",
        target_count: 1,
        created_count: 1,
        existing_count: 0,
        tasks: []
      });
    }
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) {
      claimCount += 1;
      return jsonResponse({ task: claimCount === 1 ? taskPayload() : null });
    }
    if (url.endsWith("/fail")) return jsonResponse({ status: "RETRYABLE_FAILED", task: {} });
    throw new Error("unexpected local endpoint");
  };
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      contains(_options, callback) {
        callback(true);
      }
    },
    tabs: {
      create() {
        throw new Error("browser tab unavailable");
      }
    }
  };

  const result = await serviceWorker.executeAutomaticCollectionTasks(chromeApi, { fetchFn });

  assert.equal(result.ok, false);
  assert.equal(result.runDate, "2026-08-18");
  assert.equal(result.processedCount, 1);
  assert.equal(result.failedCount, 1);
  assert.equal(calls[0].url, serviceWorker.LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL);
  assert.equal(calls.filter((call) => call.url.endsWith("/claim")).length, 2);
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 1);
  assert.equal(calls.some((call) => call.init?.body?.includes("Cookie")), false);
});

test("daily alarm is a bounded local dispatcher and only registers the named alarm", async () => {
  const listeners = {};
  const created = [];
  const chromeApi = {
    alarms: {
      onAlarm: {
        addListener(listener) {
          listeners.alarm = listener;
        }
      },
      create(name, info) {
        created.push({ name, info });
      }
    },
    runtime: {
      onStartup: { addListener(listener) { listeners.startup = listener; } },
      onInstalled: { addListener(listener) { listeners.installed = listener; } }
    }
  };

  assert.equal(serviceWorker.registerAutomaticCollectionListeners(chromeApi), true);
  assert.equal(typeof listeners.alarm, "function");
  assert.equal(typeof listeners.startup, "function");
  assert.equal(typeof listeners.installed, "function");

  assert.equal(created.length, 2);
  const dailyAlarm = created.find((item) => item.name === serviceWorker.DAILY_COLLECTION_ALARM_NAME);
  const heartbeatAlarm = created.find((item) => item.name === serviceWorker.CONNECTOR_HEARTBEAT_ALARM_NAME);
  assert.ok(dailyAlarm);
  assert.equal(dailyAlarm.info.periodInMinutes, serviceWorker.AUTOMATIC_COLLECTION_DISPATCH_INTERVAL_MINUTES);
  assert.ok(heartbeatAlarm);
  assert.equal(heartbeatAlarm.info.periodInMinutes, serviceWorker.CONNECTOR_HEARTBEAT_INTERVAL_MINUTES);
});
