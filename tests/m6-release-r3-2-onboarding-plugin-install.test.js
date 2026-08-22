"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const serviceWorker = require("../extension/service-worker.js");

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8")
);

test("the released companion identity and heartbeat contract stay version-aligned", () => {
  assert.equal(manifest.name, "商海观澜采集伴侣");
  assert.equal(manifest.version, "0.2.0");
  assert.equal(serviceWorker.CONNECTOR_EXTENSION_NAME, manifest.name);
  assert.equal(serviceWorker.CONNECTOR_EXTENSION_VERSION, manifest.version);
  assert.equal(serviceWorker.CONNECTOR_HEARTBEAT_SCHEMA, "local-connector-heartbeat.v1");
  assert.equal(serviceWorker.CONNECTOR_HEARTBEAT_INTERVAL_MINUTES, 1);
});

test("heartbeat sends only explicit companion state without browser credentials", async () => {
  serviceWorker.setTaobaoConnectorStatus("NOT_VERIFIED");
  let request = null;
  const result = await serviceWorker.sendConnectorHeartbeat({
    fetchFn: async (url, init) => {
      request = { url, init };
      return {
        ok: true,
        json: async () => ({ status: "accepted", connector: { status: "connected" } })
      };
    }
  });

  assert.equal(result.ok, true);
  assert.equal(request.url, "http://127.0.0.1:18012/api/v1/local-connector/heartbeat");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.credentials, "omit");
  assert.deepEqual(JSON.parse(request.init.body), {
    schema: "local-connector-heartbeat.v1",
    extension_name: "商海观澜采集伴侣",
    extension_version: "0.2.0",
    taobao_status: "NOT_VERIFIED"
  });
  assert.doesNotMatch(request.init.body, /cookie|token|storage|profile/i);
});

test("heartbeat reports only the three task-derived Taobao states", async () => {
  for (const expected of ["AVAILABLE", "LOGIN_EXPIRED", "NOT_VERIFIED"]) {
    assert.equal(serviceWorker.setTaobaoConnectorStatus(expected), expected);
  }
  assert.equal(serviceWorker.setTaobaoConnectorStatus("LOGGED_IN"), "NOT_VERIFIED");
});
