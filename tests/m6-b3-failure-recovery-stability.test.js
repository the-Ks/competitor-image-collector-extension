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
    id: 71,
    platform: "TAOBAO",
    task_type: "TAOBAO_PRODUCT_SNAPSHOT",
    target_product_id: "12345678901",
    product_id: "12345678901",
    target_url: "https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail",
    collection_scope: { product_data: true, image_categories: ["MAIN", "DETAIL"] },
    lease_token: "opaque-lease-token-m6-b3",
    ...overrides
  };
}

function failureFetch(task, calls, failStatus = "BLOCKED") {
  let claimed = false;
  return async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
    if (url.endsWith("/claim")) {
      if (claimed) return jsonResponse({ task: null });
      claimed = true;
      return jsonResponse({ task });
    }
    if (url.endsWith("/fail")) return jsonResponse({ status: failStatus, task: {} });
    throw new Error("unexpected local endpoint");
  };
}

function failureBody(calls) {
  const request = calls.find((call) => call.url.endsWith("/fail"));
  assert.ok(request, "expected the leased task to be released through /fail");
  return JSON.parse(request.init.body);
}

test("a Taobao login redirect is blocked immediately and never completed", async () => {
  const calls = [];
  const removed = [];
  const task = taskPayload();
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { id: 81, status: "complete", url: task.target_url };
      },
      async get() {
        return { id: 81, status: "complete", url: "https://login.taobao.com/member/login.jhtml?redirectURL=product" };
      },
      async remove(tabId) {
        removed.push(tabId);
      }
    }
  };

  const result = await serviceWorker.executeManualCollectionTask(chromeApi, {
    fetchFn: failureFetch(task, calls)
  });

  assert.deepEqual(result, { ok: false, code: "LOGIN_REQUIRED", userMessage: "需要登录淘宝后重试" });
  assert.deepEqual(failureBody(calls), {
    lease_token: task.lease_token,
    error_code: "LOGIN_REQUIRED",
    retryable: false,
    message: "需要登录淘宝后重试"
  });
  assert.equal(calls.some((call) => call.url.endsWith("/complete")), false);
  assert.deepEqual(removed, [81]);

  let heartbeatBody = null;
  await serviceWorker.sendConnectorHeartbeat({
    fetchFn: async (_url, init) => {
      heartbeatBody = JSON.parse(init.body);
      return jsonResponse({ status: "accepted", connector: { status: "connected" } });
    }
  });
  assert.equal(heartbeatBody.taobao_status, "LOGIN_EXPIRED");
});

test("a Taobao verification redirect is blocked with an actionable reason", async () => {
  const calls = [];
  const task = taskPayload({ id: 72, lease_token: "opaque-lease-token-risk" });
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { id: 82, status: "complete", url: task.target_url };
      },
      async get() {
        return { id: 82, status: "complete", url: "https://sec.taobao.com/query.htm?action=verify" };
      },
      async remove() {}
    }
  };

  const result = await serviceWorker.executeManualCollectionTask(chromeApi, {
    fetchFn: failureFetch(task, calls)
  });

  assert.deepEqual(result, { ok: false, code: "RISK_CONTROL", userMessage: "需要完成页面验证" });
  assert.equal(failureBody(calls).retryable, false);
  assert.equal(failureBody(calls).error_code, "RISK_CONTROL");
});

test("automatic execution blocks a task when the exact Taobao permission is missing", async () => {
  const calls = [];
  const task = taskPayload({ id: 73, lease_token: "opaque-lease-token-permission" });
  const fetchFn = failureFetch(task, calls);
  const chromeApi = {
    runtime: { lastError: null },
    permissions: {
      contains(_request, callback) {
        callback(false);
      }
    }
  };

  const result = await serviceWorker.executeAutomaticCollectionTasks(chromeApi, {
    fetchFn: async (url, init) => {
      if (url === serviceWorker.LOCAL_SYSTEM_TAOBAO_DAILY_SCHEDULE_URL) {
        calls.push({ url, init });
        return jsonResponse({ run_date: "2026-08-19", target_count: 1, created_count: 0, existing_count: 1, tasks: [] });
      }
      return fetchFn(url, init);
    }
  });

  assert.equal(result.ok, false);
  assert.equal(failureBody(calls).error_code, "PERMISSION_DENIED");
  assert.equal(failureBody(calls).retryable, false);
  assert.equal(calls.some((call) => call.url.endsWith("/complete")), false);
});

test("page readiness remains a bounded temporary failure instead of incomplete data", async () => {
  const calls = [];
  const task = taskPayload({ id: 74, lease_token: "opaque-lease-token-not-ready" });
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { status: "loading", url: task.target_url };
      }
    }
  };

  const result = await serviceWorker.executeManualCollectionTask(chromeApi, {
    fetchFn: failureFetch(task, calls, "RETRYABLE_FAILED")
  });

  assert.deepEqual(result, { ok: false, code: "PAGE_NOT_READY", userMessage: "页面尚未准备完成，请重新入队" });
  assert.equal(failureBody(calls).error_code, "PAGE_NOT_READY");
  assert.equal(failureBody(calls).retryable, true);
});

test("closing the task page during loading releases the lease without completing the task", async () => {
  const calls = [];
  const removedByCleanup = [];
  const task = taskPayload({ id: 81, lease_token: "opaque-lease-token-page-closed" });
  let onRemoved = null;
  const chromeApi = {
    runtime: { lastError: null },
    tabs: {
      async create() {
        return { id: 91, status: "loading", url: task.target_url };
      },
      onUpdated: {
        addListener() {},
        removeListener() {}
      },
      onRemoved: {
        addListener(listener) {
          onRemoved = listener;
        },
        removeListener() {}
      },
      async remove(tabId) {
        removedByCleanup.push(tabId);
      }
    }
  };

  const execution = serviceWorker.executeManualCollectionTask(chromeApi, {
    fetchFn: failureFetch(task, calls, "RETRYABLE_FAILED")
  });
  for (let attempt = 0; attempt < 20 && !onRemoved; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  assert.equal(typeof onRemoved, "function");
  onRemoved(91);
  const result = await execution;

  assert.deepEqual(result, { ok: false, code: "STALE_TARGET", userMessage: "监控页面已切换，未覆盖当前商品" });
  assert.equal(failureBody(calls).error_code, "STALE_TARGET");
  assert.equal(failureBody(calls).retryable, true);
  assert.equal(calls.some((call) => call.url.endsWith("/complete")), false);
  assert.deepEqual(removedByCleanup, [91]);
});

test("reader failure codes distinguish temporary page readiness from incomplete pages", async () => {
  const cases = [
    { id: 77, code: "TAOBAO_VISIBLE_EXPORT_UNSUPPORTED_PAGE", expected: "UNSUPPORTED_PAGE", retryable: false },
    { id: 78, code: "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE", expected: "INCOMPLETE_PAGE", retryable: false },
    { id: 79, code: "TAOBAO_VISIBLE_EXPORT_CONTRACT_UNKNOWN", expected: "INCOMPLETE_PAGE", retryable: false },
    { id: 80, code: "TAOBAO_VISIBLE_EXPORT_TRAVERSAL_TRUNCATED", expected: "PAGE_NOT_READY", retryable: true },
  ];
  for (const current of cases) {
    const calls = [];
    const task = taskPayload({ id: current.id, lease_token: `opaque-lease-token-reader-${current.id}` });
    const chromeApi = {
      runtime: { lastError: null },
      tabs: {
        async create() {
          return { id: current.id, status: "complete", url: task.target_url };
        },
        async get() {
          return { id: current.id, status: "complete", url: task.target_url };
        },
        sendMessage(_tabId, message, callback) {
          if (message.type === "PROJECT_012_CONTENT_BRIDGE_PING") {
            callback({ ok: true, bridge: "PROJECT_012_CONTENT_BRIDGE" });
            return;
          }
          callback({ ok: false, code: current.code, error: "anonymous fixture failure" });
        },
        async remove() {}
      }
    };
    const result = await serviceWorker.executeManualCollectionTask(chromeApi, {
      fetchFn: async (url, init) => {
        calls.push({ url, init });
        if (url.endsWith("/health")) return jsonResponse({ status: "ok" });
        if (url.endsWith("/claim")) return jsonResponse({ task });
        if (url.endsWith("/fail")) return jsonResponse({ status: "BLOCKED", task: {} });
        throw new Error("unexpected local endpoint");
      }
    });
    assert.equal(result.code, current.expected);
    assert.equal(failureBody(calls).error_code, current.expected);
    assert.equal(failureBody(calls).retryable, current.retryable);
  }
});

test("a failed execution releases its in-flight promise so the next invocation can run", async () => {
  const calls = [];
  const tasks = [
    taskPayload({ id: 75, lease_token: "opaque-lease-token-release-1" }),
    taskPayload({ id: 76, target_product_id: "12345678902", product_id: "12345678902", target_url: "https://item.taobao.com/item.htm?id=12345678902", lease_token: "opaque-lease-token-release-2" })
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
        throw new Error("temporary browser failure");
      }
    }
  };

  const first = await serviceWorker.executeManualCollectionTask(chromeApi, { fetchFn });
  const second = await serviceWorker.executeManualCollectionTask(chromeApi, { fetchFn });

  assert.equal(first.ok, false);
  assert.equal(second.ok, false);
  assert.equal(calls.filter((call) => call.url.endsWith("/claim")).length, 2);
  assert.equal(calls.filter((call) => call.url.endsWith("/fail")).length, 2);
});

test("a leased task renews through the existing local task channel while execution is active", async () => {
  const calls = [];
  const task = { id: 80, leaseToken: "opaque-lease-token-renew" };
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/renew")) return jsonResponse({ status: "LEASED", task: {} });
    throw new Error("unexpected local endpoint");
  };
  let scheduled = null;
  const controller = serviceWorker.startManualTaskLeaseRenewal(task, {
    fetchFn,
    leaseRenewIntervalMs: 1,
    setTimeoutFn(callback) {
      scheduled = callback;
      return 1;
    },
    clearTimeoutFn() {}
  });

  assert.equal(calls.length, 0);
  assert.equal(typeof scheduled, "function");
  await scheduled();
  controller.assertHealthy();
  controller.stop();

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://127.0.0.1:18012/api/v1/local-connector/tasks/80/renew");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "omit");
  assert.deepEqual(JSON.parse(calls[0].init.body), { lease_token: task.leaseToken });
});
