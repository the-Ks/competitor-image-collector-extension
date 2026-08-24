"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const serviceWorker = require("../extension/service-worker.js");

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8")
);

test("the released companion identity and heartbeat contract stay version-aligned", () => {
  assert.equal(manifest.name, "观澜");
  assert.equal(manifest.short_name, "观澜");
  assert.equal(manifest.action.default_title, "观澜");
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
    extension_name: "观澜",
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

test("the released companion uses the Guanlan icon at every manifest size", () => {
  const expectedIconHashes = {
    "16": "12ede804c3c97f8a5ed7b12616eb8c43a8cdfdb7f17cbb5f4488443f911e82b4",
    "32": "60426141013751988e52f1919de510cc761f294801e34ac421cfb30ca5c74a50",
    "48": "213570f27397f1079e252ff81c2b4af8ed6663ad4763e8895dbf0344be532522",
    "128": "0790dbcbe67b049a839b239037248683601d591f71ecc077e73b39e9b1af0c42"
  };

  for (const [size, expectedHash] of Object.entries(expectedIconHashes)) {
    const iconPath = manifest.icons[size];
    const icon = fs.readFileSync(path.join(__dirname, "..", "extension", iconPath));
    assert.equal(icon.readUInt32BE(16), Number(size));
    assert.equal(icon.readUInt32BE(20), Number(size));
    assert.equal(crypto.createHash("sha256").update(icon).digest("hex"), expectedHash);
  }

  assert.deepEqual(manifest.action.default_icon, {
    "16": manifest.icons["16"],
    "32": manifest.icons["32"]
  });
});

test("customer-facing extension surfaces use the Guanlan name", () => {
  const sidePanelHtml = fs.readFileSync(
    path.join(__dirname, "..", "extension", "side-panel.html"),
    "utf8"
  );
  const popupHtml = fs.readFileSync(
    path.join(__dirname, "..", "extension", "popup.html"),
    "utf8"
  );
  const serviceWorkerSource = fs.readFileSync(
    path.join(__dirname, "..", "extension", "service-worker.js"),
    "utf8"
  );

  assert.match(sidePanelHtml, /<title>观澜<\/title>/);
  assert.match(sidePanelHtml, /aria-label="观澜"/);
  assert.match(popupHtml, /<title>观澜<\/title>/);
  assert.doesNotMatch(sidePanelHtml + popupHtml, /Project 012|PROJECT 012|采集伴侣/);
  assert.doesNotMatch(serviceWorkerSource, /请先启动 012-system|确认 012-system/);
});
