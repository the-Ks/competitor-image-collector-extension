"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const {
  classifyCandidate,
  classifyReport,
  discoverPageImages,
  getEffectiveDimension
} = require("../extension/popup.js");

const TINY_REASON = "疑似极小装饰图";

function makeCandidate(overrides = {}) {
  return {
    absoluteUrl: "https://example.test/image.png",
    rawValue: "https://example.test/image.png",
    sourceType: "img-src",
    tagName: "img",
    attributeName: "src",
    alt: "",
    title: "",
    ariaLabel: "",
    naturalWidth: null,
    naturalHeight: null,
    renderedWidth: null,
    renderedHeight: null,
    occurrenceCount: 1,
    suspicious: false,
    suspiciousReasons: [],
    previewSupported: true,
    downloadPossible: true,
    scope: "document",
    sources: [{ sourceType: "img-src", attributeName: "src" }],
    ...overrides
  };
}

function hasTinyReason(overrides) {
  return classifyCandidate(makeCandidate(overrides)).includes(TINY_REASON);
}

for (const [label, width, height] of [
  ["15x14", 15, 14],
  ["16x16", 16, 16],
  ["24x24", 24, 24]
]) {
  test(`marks ${label} as a tiny decorative image`, () => {
    assert.equal(hasTinyReason({ naturalWidth: width, naturalHeight: height }), true);
  });
}

for (const [label, width, height] of [
  ["25x24", 25, 24],
  ["24x25", 24, 25],
  ["15x40", 15, 40],
  ["40x15", 40, 15],
  ["800x800", 800, 800],
  ["750x1200", 750, 1200]
]) {
  test(`does not apply the tiny rule to ${label}`, () => {
    assert.equal(hasTinyReason({ naturalWidth: width, naturalHeight: height }), false);
  });
}

test("falls back to rendered dimensions when native dimensions are missing", () => {
  assert.equal(
    hasTinyReason({
      naturalWidth: null,
      naturalHeight: null,
      renderedWidth: 15,
      renderedHeight: 14
    }),
    true
  );
});

test("prefers valid native dimensions over smaller rendered dimensions", () => {
  assert.equal(getEffectiveDimension(800, 15), 800);
  assert.equal(
    hasTinyReason({
      naturalWidth: 800,
      naturalHeight: 800,
      renderedWidth: 15,
      renderedHeight: 14
    }),
    false
  );
});

for (const [label, overrides] of [
  ["all dimensions missing", {}],
  ["zero dimensions", { naturalWidth: 0, naturalHeight: 0, renderedWidth: 0, renderedHeight: 0 }],
  ["negative dimensions", { naturalWidth: -1, naturalHeight: -1, renderedWidth: -2, renderedHeight: -2 }],
  ["non-numeric dimensions", { naturalWidth: "unknown", naturalHeight: "unknown", renderedWidth: "unknown", renderedHeight: "unknown" }]
]) {
  test(`does not mark when ${label}`, () => {
    assert.equal(hasTinyReason(overrides), false);
  });
}

test("keeps existing suspicious reasons alongside the tiny-image reason", () => {
  const reasons = classifyCandidate(makeCandidate({
    absoluteUrl: "https://example.test/tracking-pixel.png",
    naturalWidth: 16,
    naturalHeight: 16
  }));

  assert.equal(reasons.includes(TINY_REASON), true);
  assert.ok(reasons.length >= 2);
});

test("keeps suspicious candidates and normal downloadable candidates in the report", () => {
  const report = classifyReport({
    totalOccurrences: 2,
    uniqueCount: 2,
    suspiciousCount: 0,
    candidates: [
      makeCandidate({ naturalWidth: 15, naturalHeight: 14 }),
      makeCandidate({
        absoluteUrl: "https://example.test/product.webp",
        naturalWidth: 800,
        naturalHeight: 800
      })
    ]
  });

  assert.equal(report.candidates.length, 2);
  assert.equal(report.suspiciousCount, 1);
  assert.equal(report.candidates[0].suspicious, true);
  assert.equal(report.candidates[1].suspicious, false);
  assert.equal(report.candidates[1].downloadPossible, true);
});

class FakeElement {
  constructor(tagName, attributes, dimensions = {}) {
    this.tagName = tagName;
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || null;
    this.naturalWidth = dimensions.naturalWidth;
    this.naturalHeight = dimensions.naturalHeight;
    this._rect = dimensions.rect || { width: 0, height: 0 };
    this.shadowRoot = null;
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  getAttributeNS(namespace, name) {
    return namespace === "http://www.w3.org/1999/xlink"
      ? this.getAttribute(`xlink:${name}`)
      : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }
}

test("preserves URL deduplication while classifying the retained candidate", () => {
  const first = new FakeElement("img", { src: "https://example.test/repeated.png" }, {
    naturalWidth: 800,
    naturalHeight: 800,
    rect: { width: 800, height: 800 }
  });
  const second = new FakeElement("img", { src: "https://example.test/repeated.png" }, {
    naturalWidth: 800,
    naturalHeight: 800,
    rect: { width: 800, height: 800 }
  });
  const previous = {
    document: global.document,
    location: global.location,
    window: global.window
  };

  try {
    global.document = {
      baseURI: "https://example.test/page",
      title: "M2 test fixture",
      querySelectorAll: () => [first, second]
    };
    global.location = { href: "https://example.test/page", host: "example.test" };
    global.window = {
      getComputedStyle: () => ({ backgroundImage: "none" })
    };

    const report = classifyReport(discoverPageImages());
    assert.equal(report.candidates.length, 1);
    assert.equal(report.candidates[0].occurrenceCount, 2);
    assert.equal(report.candidates[0].suspicious, false);
    assert.equal(report.candidates[0].downloadPossible, true);
  } finally {
    if (previous.document === undefined) delete global.document;
    else global.document = previous.document;
    if (previous.location === undefined) delete global.location;
    else global.location = previous.location;
    if (previous.window === undefined) delete global.window;
    else global.window = previous.window;
  }
});
