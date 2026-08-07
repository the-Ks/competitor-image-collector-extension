"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const core = require("../extension/core.js");
const sidebar = require("../extension/sidebar.js");
const taobao = require("../extension/taobao-adapter.js");

class FakeElement {
  constructor(tagName, attributes = {}, dimensions = {}) {
    this.tagName = tagName;
    this._attributes = new Map(Object.entries(attributes));
    this.attributes = Array.from(this._attributes, ([name, value]) => ({ name, value }));
    this.currentSrc = dimensions.currentSrc || null;
    this.naturalWidth = dimensions.naturalWidth || 0;
    this.naturalHeight = dimensions.naturalHeight || 0;
    this._rect = dimensions.rect || {
      width: dimensions.naturalWidth || 0,
      height: dimensions.naturalHeight || 0
    };
    this._backgroundImage = dimensions.backgroundImage || "none";
    this.parentElement = dimensions.parentElement || null;
    this.parentNode = this.parentElement;
    this.children = [];
    this.shadowRoot = null;
  }

  getAttribute(name) {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  getAttributeNS(namespace, name) {
    return namespace === "http://www.w3.org/1999/xlink"
      ? this.getAttribute("xlink:" + name)
      : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }

  querySelectorAll() {
    return [];
  }
}

class FakeDocument {
  constructor(elements, baseURI = "https://item.taobao.com/item.htm?id=fixture") {
    this.baseURI = baseURI;
    this.title = "匿名淘宝校准样本";
    this._elements = elements;
  }

  querySelectorAll(selector) {
    return selector === "*" ? this._elements : [];
  }
}

function connect(parent, child) {
  child.parentElement = parent;
  child.parentNode = parent;
  parent.children.push(child);
  return child;
}

function makeImage(url, className, parent, dimensions = {}) {
  return connect(parent, new FakeElement("img", {
    class: className,
    src: url
  }, dimensions));
}

function makeMain(url, suffix) {
  const carousel = new FakeElement("div", { class: "thumbnails--" + suffix });
  const item = connect(carousel, new FakeElement("div", { class: "thumbnailItem--" + suffix }));
  return makeImage(
    url,
    "thumbnailPic--" + suffix,
    item,
    { naturalWidth: 800, naturalHeight: 800, rect: { width: 68, height: 68 } }
  );
}

function makeDetail(url, suffix, options = {}) {
  const root = new FakeElement("div", { class: "desc-root" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connect(content, new FakeElement("div", { class: "descV8-container" }));
  const item = connect(container, new FakeElement("div", { class: "descV8-singleImage" }));
  return makeImage(
    url,
    options.className || "descV8-singleImage-image",
    item,
    {
      naturalWidth: options.naturalWidth || 790,
      naturalHeight: options.naturalHeight || 1208,
      rect: options.rect || { width: 480, height: 734 }
    }
  );
}

function makeRichTextDetail(url, suffix, options = {}) {
  const root = new FakeElement("div", { class: "desc-root" });
  const content = connect(root, new FakeElement("div", { class: "imageTextInfo-content" }));
  const container = connect(content, new FakeElement("div", { class: "descV8-container" }));
  const richText = connect(container, new FakeElement("div", {
    class: options.moduleClass || "descV8-richtext"
  }));
  return makeImage(
    url,
    "richImg",
    richText,
    {
      naturalWidth: options.naturalWidth || 750,
      naturalHeight: options.naturalHeight || 1200,
      rect: options.rect || { width: 480, height: 768 }
    }
  );
}

function makeHlgListDetail(url, suffix, options = {}) {
  const module = new FakeElement("div", { class: "hlg_list_" + suffix });
  return makeImage(
    url,
    "richImg",
    module,
    {
      naturalWidth: options.naturalWidth || 750,
      naturalHeight: options.naturalHeight || 930,
      rect: options.rect || { width: 480, height: 595 }
    }
  );
}

function makeRecommendationRich(url, suffix, options = {}) {
  const root = new FakeElement("section", { class: "recommend--" + suffix });
  const card = connect(root, new FakeElement("a", { class: "card--" + suffix }));
  const richText = connect(card, new FakeElement("div", { class: "descV8-richtext" }));
  return makeImage(
    url,
    options.className || "richImg",
    richText,
    {
      naturalWidth: options.naturalWidth || 760,
      naturalHeight: options.naturalHeight || 760,
      rect: options.rect || { width: 260, height: 260 }
    }
  );
}

function makeOther(url, className = "other-image", dimensions = {}) {
  return new FakeElement("img", {
    class: className,
    src: url
  }, {
    naturalWidth: dimensions.naturalWidth || 800,
    naturalHeight: dimensions.naturalHeight || 800,
    rect: dimensions.rect || { width: 388, height: 388 }
  });
}

function collectTaobao(elements) {
  const documentRef = new FakeDocument(elements);
  const previous = {
    document: global.document,
    location: global.location,
    window: global.window
  };
  global.document = documentRef;
  global.location = { href: documentRef.baseURI, host: "item.taobao.com" };
  global.window = {
    getComputedStyle(element, pseudo) {
      return { backgroundImage: pseudo ? "none" : (element?._backgroundImage || "none") };
    }
  };
  try {
    return {
      documentRef,
      report: taobao.discover({ document: documentRef })
    };
  } finally {
    if (previous.document === undefined) delete global.document; else global.document = previous.document;
    if (previous.location === undefined) delete global.location; else global.location = previous.location;
    if (previous.window === undefined) delete global.window; else global.window = previous.window;
  }
}

test("匿名化标注结构中 #009-#013 的 thumbnailPic 组合证据全部判为 MAIN", () => {
  const images = Array.from({ length: 5 }, (_, offset) =>
    makeMain("https://img.example.test/main-" + (offset + 9) + ".webp", "random-" + offset)
  );
  const { report } = collectTaobao(images);
  assert.equal(report.candidates.length, 5);
  assert.deepEqual(report.candidates.map((item) => item.category), ["MAIN", "MAIN", "MAIN", "MAIN", "MAIN"]);
  assert.equal(report.candidates.every((item) => item.classificationSource === "adapter-dom-evidence"), true);
});

test("主图规则只接受 thumbnailPic、thumbnailItem 和 thumbnails 组合，不接受尺寸或随机 class 单点猜测", () => {
  const valid = makeMain("https://img.example.test/valid.webp", "suffix-A");
  const noCarouselParent = new FakeElement("div", { class: "thumbnailItem--suffix-B" });
  const noCarousel = makeImage("https://img.example.test/no-carousel.webp", "thumbnailPic--suffix-B", noCarouselParent, {
    naturalWidth: 800,
    naturalHeight: 800
  });
  const mainLike = makeOther("https://img.example.test/mainPic.webp", "mainPic--random");
  const skuImages = Array.from({ length: 13 }, (_, offset) =>
    makeOther("https://img.example.test/value-" + (offset + 36) + ".webp", "valueItemImg--random-" + offset)
  );
  const { report } = collectTaobao([valid, noCarousel, mainLike, ...skuImages]);
  const bySuffix = (suffix) => report.candidates.find((item) => item.absoluteUrl.endsWith(suffix));
  assert.equal(bySuffix("/valid.webp").category, "MAIN");
  assert.equal(bySuffix("/no-carousel.webp").category, "OTHER");
  assert.equal(bySuffix("/mainPic.webp").category, "OTHER");
  assert.equal(skuImages.every((image) => {
    const item = report.candidates.find((candidate) => candidate.absoluteUrl === image.getAttribute("src"));
    return item && item.category === "OTHER";
  }), true);
});

test("详情结构使用稳定 class 组合，class 后缀变化仍可判 DETAIL，淘宝 tps URL 不再单独覆盖详情证据", () => {
  const detailImages = Array.from({ length: 13 }, (_, offset) =>
    makeDetail("https://img.example.test/detail-" + (offset + 22) + ".webp", "detail-" + offset, {
      naturalWidth: offset % 2 === 0 ? 790 : 750,
      naturalHeight: 900 + offset * 31
    })
  );
  const platformMaterial = makeDetail(
    "https://img.example.test/imgextra/i3/O1CN01sample_!!6000000002284-2-tps-1125-1446.png",
    "detail-platform",
    { naturalWidth: 1125, naturalHeight: 1446 }
  );
  const { report } = collectTaobao([...detailImages, platformMaterial]);
  const detailCandidates = report.candidates.filter((item) => /\/detail-\d+\.webp$/.test(item.absoluteUrl));
  const platformCandidate = report.candidates.find((item) => item.absoluteUrl.endsWith(".png"));
  assert.equal(detailCandidates.length, 13);
  assert.equal(detailCandidates.every((item) => item.category === "DETAIL"), true);
  assert.equal(platformCandidate.category, "DETAIL");
  assert.equal(taobao.isTaobaoPlatformMaterialUrl(platformCandidate.absoluteUrl), true);
});

test("richImg 只有在 descV8-richtext 或 hlg_list_* 详情结构内才判为 DETAIL", () => {
  const richText = makeRichTextDetail("https://img.example.test/richtext-detail.webp", "richtext-a");
  const dynamicModule = makeRichTextDetail("https://img.example.test/module-detail.webp", "module-a", {
    moduleClass: "ids-module-fixture dm_module descV8-richtext"
  });
  const hlgFirst = makeHlgListDetail("https://img.example.test/hlg-detail-a.webp", "69158306");
  const hlgSecond = makeHlgListDetail("https://img.example.test/hlg-detail-b.webp", "70546505");
  const bareRich = makeOther("https://img.example.test/bare-rich.webp", "richImg");
  const { report } = collectTaobao([richText, dynamicModule, hlgFirst, hlgSecond, bareRich]);
  const byName = (name) => report.candidates.find((item) => item.absoluteUrl.endsWith(name));
  assert.equal(byName("/richtext-detail.webp").category, "DETAIL");
  assert.equal(byName("/module-detail.webp").category, "DETAIL");
  assert.equal(byName("/hlg-detail-a.webp").category, "DETAIL");
  assert.equal(byName("/hlg-detail-b.webp").category, "DETAIL");
  assert.equal(byName("/bare-rich.webp").category, "OTHER");
});

test("推荐模块内的 richImg 或详情相似类名优先保持 OTHER", () => {
  const richRecommendation = makeRecommendationRich("https://img.example.test/recommend-rich.webp", "module-a");
  const detailLikeRecommendation = makeRecommendationRich("https://img.example.test/recommend-detail-like.webp", "module-b", {
    className: "richImg descV8-singleImage-image"
  });
  const realDetail = makeRichTextDetail("https://img.example.test/real-rich-detail.webp", "real-detail");
  const { report } = collectTaobao([richRecommendation, detailLikeRecommendation, realDetail]);
  const byName = (name) => report.candidates.find((item) => item.absoluteUrl.endsWith(name));
  assert.equal(byName("/real-rich-detail.webp").category, "DETAIL");
  assert.equal(byName("/recommend-rich.webp").category, "OTHER");
  assert.equal(byName("/recommend-detail-like.webp").category, "OTHER");
});

test("详情分类不依赖固定店铺 ID，也不依赖长图尺寸", () => {
  const detail = makeDetail("https://img.example.test/detail-no-store-id.jpg", "different-random", {
    naturalWidth: 600,
    naturalHeight: 700
  });
  const { report } = collectTaobao([detail]);
  assert.equal(report.candidates[0].category, "DETAIL");
});

test("明确淘宝 UI 语义只进入 OTHER 并被普通模式隐藏，标注模式仍保留候选", () => {
  const search = makeOther("https://img.example.test/search.png", "searchHeader--random");
  const avatar = makeOther("https://img.example.test/avatar.png", "avatar--random", {
    naturalWidth: 80,
    naturalHeight: 80,
    rect: { width: 24, height: 24 }
  });
  const product = makeOther("https://img.example.test/product.webp", "product-image");
  const { report } = collectTaobao([search, avatar, product]);
  const classified = core.classifyReport(report);
  const state = sidebar.createSidebarState();
  state.candidates = classified.candidates;
  state.showSuspicious = false;
  assert.equal(classified.candidates.every((item) => item.category === "OTHER"), true);
  assert.equal(sidebar.getVisibleCandidates(state).length, 1);
  assert.equal(sidebar.getVisibleCandidates(state)[0].absoluteUrl.endsWith("/product.webp"), true);
  assert.equal(state.candidates.length, 3);
});

test("人工未确定的 leftAvatar-- 候选保持 OTHER 且不被自动标成明确噪声", () => {
  const uncertainAvatar = makeOther("https://img.example.test/uncertain-avatar.webp", "leftAvatar--random", {
    naturalWidth: 454,
    naturalHeight: 454,
    rect: { width: 24, height: 24 }
  });
  const { report } = collectTaobao([uncertainAvatar]);
  const classified = core.classifyReport(report).candidates[0];
  assert.equal(classified.category, "OTHER");
  assert.equal(classified.suspicious, false);
});

test("安全 URL 完全相同时精确去重，合并来源并保留更完整尺寸", () => {
  const first = makeOther(
    "https://sns.example.test/avatar/sns_logo?source=one#first",
    "avatar--first",
    { naturalWidth: 16, naturalHeight: 16, rect: { width: 16, height: 16 } }
  );
  const second = makeOther(
    "https://user:pass@sns.example.test/avatar/sns_logo?source=two#second",
    "avatar--second",
    { naturalWidth: 84, naturalHeight: 82, rect: { width: 22, height: 22 } }
  );
  const { report } = collectTaobao([first, second]);
  assert.equal(report.candidates.length, 1);
  assert.equal(report.candidates[0].occurrenceCount, 2);
  assert.equal(report.candidates[0].naturalWidth, 84);
  assert.equal(report.candidates[0].naturalHeight, 82);
  assert.equal(report.candidates[0].sources.length, 2);
  assert.equal(
    core.getExactImageDedupeKey(first.getAttribute("src")),
    core.getExactImageDedupeKey(second.getAttribute("src"))
  );
});

test("安全 URL 去重不激进合并不同路径变体", () => {
  const first = makeOther("https://img.example.test/path/image_q50.webp", "product-one");
  const second = makeOther("https://img.example.test/path/image.webp", "product-two");
  const { report } = collectTaobao([first, second]);
  assert.equal(report.candidates.length, 2);
});
