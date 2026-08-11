"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const test = require("node:test");
const zlib = require("node:zlib");

const ROOT = path.join(__dirname, "..");
const SIDEBAR_SOURCE = path.join(ROOT, "extension", "sidebar.js");
const EXTENSION_SCRIPT_FILES = [
  "core.js",
  "platform.js",
  "structured-adapter.js",
  "adapters.js",
  "taobao-adapter.js",
  "tmall-adapter.js",
  "sidebar.js"
];

function findChromeExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function extractSidebarCss() {
  const source = fs.readFileSync(SIDEBAR_SOURCE, "utf8");
  const customPropertiesMatch = source.match(/const SIDEBAR_CUSTOM_PROPERTIES = \[([\s\S]*?)\]\.join\("; "\) \+ ";";/);
  assert.ok(customPropertiesMatch, "sidebar custom properties should be extractable from the production source");
  const customProperties = Array.from(customPropertiesMatch[1].matchAll(/"([^"]+)"/g), (match) => match[1]).join("; ") + ";";
  const match = source.match(/style\.textContent = `([\s\S]*?)`;\s*\n\s*const shell/);
  assert.ok(match, "sidebar style block should be extractable for browser-level animation checks");
  return match[1].replaceAll("${SIDEBAR_CUSTOM_PROPERTIES}", customProperties);
}

function readExtensionScripts() {
  return EXTENSION_SCRIPT_FILES.map((file) => fs.readFileSync(path.join(ROOT, "extension", file), "utf8"));
}

function parseDurationsMs(value) {
  const matches = String(value).matchAll(/(-?\d+(?:\.\d+)?(?:e[-+]?\d+)?)(ms|s)/gi);
  return Array.from(matches, (match) => {
    const amount = Number(match[1]);
    return match[2].toLowerCase() === "s" ? amount * 1000 : amount;
  });
}

function assertNonDecreasing(values, label) {
  for (let index = 1; index < values.length; index += 1) {
    assert.ok(values[index] >= values[index - 1] - 1, label + " should be non-decreasing: " + values.join(", "));
  }
}

function assertNonIncreasing(values, label) {
  for (let index = 1; index < values.length; index += 1) {
    assert.ok(values[index] <= values[index - 1] + 1, label + " should be non-increasing: " + values.join(", "));
  }
}

function distance(value) {
  return Math.sqrt((Number(value?.x) || 0) ** 2 + (Number(value?.y) || 0) ** 2);
}

function paethPredictor(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const distanceLeft = Math.abs(estimate - left);
  const distanceUp = Math.abs(estimate - up);
  const distanceUpLeft = Math.abs(estimate - upLeft);
  if (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft) {
    return left;
  }
  return distanceUp <= distanceUpLeft ? up : upLeft;
}

function parsePng(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  assert.equal(buffer.subarray(0, signature.length).equals(signature), true, "Chrome screenshot should be PNG");
  let offset = signature.length;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (type === "IHDR") {
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      bitDepth = buffer[dataStart + 8];
      colorType = buffer[dataStart + 9];
      assert.equal(buffer[dataStart + 10], 0, "PNG compression method should be deflate");
      assert.equal(buffer[dataStart + 11], 0, "PNG filter method should be standard adaptive filtering");
      assert.equal(buffer[dataStart + 12], 0, "Chrome screenshot should not be interlaced");
    } else if (type === "IDAT") {
      idatChunks.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }
  assert.equal(bitDepth, 8, "Chrome screenshot parser expects 8-bit PNG output");
  const bytesPerPixel = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  assert.ok(bytesPerPixel, "Chrome screenshot parser expects grayscale/RGB/RGBA PNG output");
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bytesPerPixel;
  const pixels = Buffer.alloc(width * height * bytesPerPixel);
  let sourceOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[sourceOffset];
    sourceOffset += 1;
    const rowStart = y * stride;
    const previousRowStart = rowStart - stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = inflated[sourceOffset + x];
      const left = x >= bytesPerPixel ? pixels[rowStart + x - bytesPerPixel] : 0;
      const up = y > 0 ? pixels[previousRowStart + x] : 0;
      const upLeft = y > 0 && x >= bytesPerPixel ? pixels[previousRowStart + x - bytesPerPixel] : 0;
      let value;
      if (filter === 0) {
        value = raw;
      } else if (filter === 1) {
        value = raw + left;
      } else if (filter === 2) {
        value = raw + up;
      } else if (filter === 3) {
        value = raw + Math.floor((left + up) / 2);
      } else if (filter === 4) {
        value = raw + paethPredictor(left, up, upLeft);
      } else {
        assert.fail("Unsupported PNG filter type " + filter);
      }
      pixels[rowStart + x] = value & 0xFF;
    }
    sourceOffset += stride;
  }
  return { width, height, colorType, bytesPerPixel, pixels };
}

function getPngRgb(image, x, y) {
  const index = ((y * image.width) + x) * image.bytesPerPixel;
  if (image.colorType === 0) {
    return { r: image.pixels[index], g: image.pixels[index], b: image.pixels[index] };
  }
  if (image.colorType === 4) {
    return { r: image.pixels[index], g: image.pixels[index], b: image.pixels[index] };
  }
  return { r: image.pixels[index], g: image.pixels[index + 1], b: image.pixels[index + 2] };
}

function sampleSilkScreenshot(buffer) {
  const image = parsePng(buffer);
  const sampleWidth = 96;
  const sampleHeight = 64;
  let minLuma = 255;
  let maxLuma = 0;
  let sumLuma = 0;
  let sumLumaSquared = 0;
  let silverGreyPixels = 0;
  let purpleDominantPixels = 0;
  let fineGrainEnergy = 0;
  let grainPairs = 0;
  const rowLuma = [];
  for (let y = 0; y < sampleHeight; y += 1) {
    let rowSum = 0;
    let previousLuma = null;
    const sourceY = Math.min(image.height - 1, Math.floor(((y + 0.5) / sampleHeight) * image.height));
    for (let x = 0; x < sampleWidth; x += 1) {
      const sourceX = Math.min(image.width - 1, Math.floor(((x + 0.5) / sampleWidth) * image.width));
      const { r, g, b } = getPngRgb(image, sourceX, sourceY);
      const luma = (r * 0.2126) + (g * 0.7152) + (b * 0.0722);
      minLuma = Math.min(minLuma, luma);
      maxLuma = Math.max(maxLuma, luma);
      sumLuma += luma;
      sumLumaSquared += luma * luma;
      rowSum += luma;
      const channelRange = Math.max(r, g, b) - Math.min(r, g, b);
      if (luma > 14 && channelRange <= 24) {
        silverGreyPixels += 1;
      }
      if (b > r + 14 && b > g + 10) {
        purpleDominantPixels += 1;
      }
      if (previousLuma !== null) {
        fineGrainEnergy += Math.abs(luma - previousLuma);
        grainPairs += 1;
      }
      previousLuma = luma;
    }
    rowLuma.push(rowSum / sampleWidth);
  }
  const count = sampleWidth * sampleHeight;
  const meanLuma = sumLuma / count;
  const lumaStdDev = Math.sqrt(Math.max(0, (sumLumaSquared / count) - (meanLuma * meanLuma)));
  const broadFoldSpread = Math.max(...rowLuma) - Math.min(...rowLuma);
  return {
    minLuma: Math.round(minLuma * 100) / 100,
    maxLuma: Math.round(maxLuma * 100) / 100,
    meanLuma: Math.round(meanLuma * 100) / 100,
    lumaStdDev: Math.round(lumaStdDev * 100) / 100,
    broadFoldSpread: Math.round(broadFoldSpread * 100) / 100,
    averageFineGrainEnergy: Math.round((fineGrainEnergy / Math.max(1, grainPairs)) * 100) / 100,
    silverGreyRatio: Math.round((silverGreyPixels / count) * 1000) / 1000,
    purpleDominantRatio: Math.round((purpleDominantPixels / count) * 1000) / 1000
  };
}

class CdpSession {
  constructor(webSocketUrl) {
    this.nextId = 0;
    this.pending = new Map();
    this.ws = new WebSocket(webSocketUrl);
    this.ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) {
        return;
      }
      const handlers = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) {
        handlers.reject(new Error(JSON.stringify(message.error)));
      } else {
        handlers.resolve(message.result);
      }
    });
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    const promise = new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
    this.ws.send(JSON.stringify({ id, method, params }));
    return promise;
  }

  close() {
    this.ws.close();
  }
}

async function waitForChrome(port) {
  const started = Date.now();
  while (Date.now() - started < 10000) {
    try {
      const response = await fetch("http://127.0.0.1:" + port + "/json/version");
      if (response.ok) {
        return response.json();
      }
    } catch (_error) {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Timed out waiting for local Chrome DevTools endpoint");
}

async function withChrome(callback) {
  const executable = findChromeExecutable();
  if (!executable) {
    return { skipped: true, reason: "Chrome/Edge executable not found" };
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "project012-animation-"));
  const port = 9400 + Math.floor(Math.random() * 500);
  const chrome = spawn(executable, [
    "--headless=new",
    "--remote-debugging-port=" + port,
    "--remote-allow-origins=*",
    "--user-data-dir=" + userDataDir,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-sync",
    "--disable-extensions",
    "about:blank"
  ], { stdio: ["ignore", "ignore", "ignore"] });

  try {
    await waitForChrome(port);
    const target = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json();
    const cdp = new CdpSession(target.webSocketDebuggerUrl);
    await cdp.open();
    try {
      await cdp.send("Runtime.enable");
      await cdp.send("Page.enable");
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 900,
        height: 820,
        deviceScaleFactor: 1,
        mobile: false
      });
      return { skipped: false, value: await callback(cdp) };
    } finally {
      cdp.close();
    }
  } finally {
    chrome.kill();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_error) {
      // Temporary diagnostic profile cleanup failure should not hide test results.
    }
  }
}

function animationProbeExpression(cssText) {
  return `
(async () => {
  const css = ${JSON.stringify(cssText)};
  document.body.style.margin = "0";
  document.body.style.background = "#090A0C";
  const host = document.createElement("div");
  document.body.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const imageUrl = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='180' height='240'><rect width='180' height='240' fill='#5f6f89'/><circle cx='90' cy='80' r='42' fill='#cfe2ff'/><rect x='32' y='150' width='116' height='56' fill='#263957'/></svg>");
  const card = (className, label) => "<article class='card " + className + "'><div class='thumb'><img alt='" + label + "' src='" + imageUrl + "'></div></article>";
  shadow.innerHTML = "<style>" + css + "</style>" +
    "<div class='workspace' style='width: 880px; height: 720px;'>" +
      "<main class='results'>" +
        "<section class='horizontal-gallery main-accordion is-many'><div class='gallery-row'>" +
          card("gallery-card is-gallery-default is-gallery-active", "main-a") +
          card("gallery-card", "main-b") +
          card("gallery-card", "main-c") +
          card("gallery-card", "main-d") +
        "</div></section>" +
        "<section class='masonry-grid detail-masonry' style='margin-top:20px; width: 520px;'>" +
          card("masonry-card is-masonry-left", "detail-a") +
          card("masonry-card is-masonry-middle", "detail-b") +
          card("masonry-card is-masonry-right", "detail-c") +
          card("masonry-card is-masonry-left", "detail-d") +
        "</section>" +
        "<section class='masonry-grid reflow-masonry' style='margin-top:20px; width: 520px;'>" +
          card("masonry-card", "reflow-a") +
          card("masonry-card", "reflow-b") +
          card("masonry-card", "reflow-c") +
          card("masonry-card", "reflow-d") +
        "</section>" +
      "</main>" +
      "<aside class='filter-panel'><div class='filter-panel-inner'><h3>筛选</h3><p>本地隔离动画采样</p></div></aside>" +
    "</div>";

  const $ = (selector) => shadow.querySelector(selector);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await raf();
  await raf();

  function rect(element) {
    const value = element.getBoundingClientRect();
    return {
      left: Math.round(value.left * 10) / 10,
      top: Math.round(value.top * 10) / 10,
      width: Math.round(value.width * 10) / 10,
      height: Math.round(value.height * 10) / 10
    };
  }

  function durationInfo(element) {
    const style = getComputedStyle(element);
    return {
      transitionProperty: style.transitionProperty,
      transitionDuration: style.transitionDuration,
      transitionTimingFunction: style.transitionTimingFunction,
      flexGrow: style.flexGrow,
      transform: style.transform,
      width: style.width,
      opacity: style.opacity
    };
  }

  function animationInfo(element) {
    return element.getAnimations().map((animation) => ({
      property: animation.transitionProperty || null,
      playState: animation.playState,
      currentTime: Math.round(animation.currentTime || 0),
      duration: Math.round(animation.effect?.getTiming?.().duration || 0)
    }));
  }

  function scaleOf(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return 1;
    }
    const match = transform.match(/matrix\\(([^,]+)/);
    return match ? Math.round(Number(match[1]) * 1000) / 1000 : transform;
  }

  function translateXOf(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return 0;
    }
    const matrix = transform.match(/matrix\\(([^)]+)\\)/);
    if (!matrix) {
      return 0;
    }
    const values = matrix[1].split(",").map((part) => Number(part.trim()));
    return Math.round((values[4] || 0) * 10) / 10;
  }

  function translationOf(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return { x: 0, y: 0 };
    }
    const matrix = transform.match(/matrix\\(([^)]+)\\)/);
    if (!matrix) {
      return { x: 0, y: 0 };
    }
    const values = matrix[1].split(",").map((part) => Number(part.trim()));
    return {
      x: Math.round((values[4] || 0) * 10) / 10,
      y: Math.round((values[5] || 0) * 10) / 10
    };
  }

  async function sampleAt(times, collect) {
    const output = [];
    let previous = 0;
    for (const time of times) {
      await sleep(Math.max(0, time - previous));
      previous = time;
      output.push({ t: time, ...collect() });
    }
    return output;
  }

  async function collectFrameGaps(totalMs) {
    const gaps = [];
    let previous = performance.now();
    const endAt = previous + totalMs;
    while (performance.now() < endAt) {
      await raf();
      const now = performance.now();
      gaps.push(Math.round((now - previous) * 10) / 10);
      previous = now;
    }
    return gaps;
  }

  const mainA = $(".gallery-card:nth-child(1)");
  const mainB = $(".gallery-card:nth-child(2)");
  const row = $(".gallery-row");
  const masonry = $(".masonry-card:nth-child(2)");
  const masonryNeighbor = $(".masonry-card:nth-child(3)");
  const workspace = $(".workspace");
  const results = $(".results");
  const panel = $(".filter-panel");
  const inner = $(".filter-panel-inner");
  const reflowGrid = $(".reflow-masonry");
  const reflowFirst = $(".reflow-masonry .masonry-card:nth-child(1)");
  const reflowThird = $(".reflow-masonry .masonry-card:nth-child(3)");
  const before = {
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
    mainA: durationInfo(mainA),
    mainB: durationInfo(mainB),
    masonry: durationInfo(masonry),
    drawerPanel: durationInfo(panel),
    drawerInner: durationInfo(inner),
    mainRow: rect(row),
    mainArect: rect(mainA),
    mainBrect: rect(mainB),
    masonryRect: rect(masonry),
    masonryNeighborRect: rect(masonryNeighbor),
    drawerPanelRect: rect(panel),
    resultsRect: rect(results),
    innerTranslateX: translateXOf(inner)
  };

  mainA.classList.remove("is-gallery-active");
  mainB.classList.add("is-gallery-active");
  row.classList.add("is-row-active");
  const mainFramesPromise = collectFrameGaps(980);
  const main = await sampleAt([0, 225, 450, 675, 980], () => ({
    aWidth: rect(mainA).width,
    bWidth: rect(mainB).width,
    aFlex: Number(getComputedStyle(mainA).flexGrow),
    bFlex: Number(getComputedStyle(mainB).flexGrow),
    rowWidth: rect(row).width,
    summedCardWidth: Math.round(Array.from(row.children).reduce((sum, child) => sum + child.getBoundingClientRect().width, 0) * 10) / 10,
    animationsA: animationInfo(mainA),
    animationsB: animationInfo(mainB)
  }));
  const mainFrames = await mainFramesPromise;

  masonry.classList.add("is-masonry-hover");
  const masonryFramesPromise = collectFrameGaps(900);
  const masonryForward = await sampleAt([0, 205, 410, 615, 900], () => ({
    scale: scaleOf(masonry),
    rect: rect(masonry),
    neighborRect: rect(masonryNeighbor),
    animations: animationInfo(masonry)
  }));
  const masonryFrames = await masonryFramesPromise;
  masonry.classList.remove("is-masonry-hover");
  const masonryReverse = await sampleAt([0, 205, 410, 615, 900], () => ({
    scale: scaleOf(masonry),
    animations: animationInfo(masonry)
  }));

  workspace.classList.add("is-filter-open");
  const drawerFramesPromise = collectFrameGaps(1080);
  const drawerForward = await sampleAt([0, 250, 500, 750, 1080], () => ({
    panelWidth: rect(panel).width,
    resultsWidth: rect(results).width,
    innerTranslateX: translateXOf(inner),
    innerOpacity: Math.round(Number(getComputedStyle(inner).opacity) * 1000) / 1000,
    panelAnimations: animationInfo(panel),
    innerAnimations: animationInfo(inner)
  }));
  const drawerFrames = await drawerFramesPromise;

  workspace.classList.remove("is-filter-open");
  const drawerReverse = await sampleAt([0, 250, 500, 750, 1080], () => ({
    panelWidth: rect(panel).width,
    resultsWidth: rect(results).width,
    innerTranslateX: translateXOf(inner),
    innerOpacity: Math.round(Number(getComputedStyle(inner).opacity) * 1000) / 1000,
    panelAnimations: animationInfo(panel),
    innerAnimations: animationInfo(inner)
  }));

  const reflowBeforeFirst = rect(reflowFirst);
  const reflowBeforeThird = rect(reflowThird);
  reflowGrid.insertBefore(reflowThird, reflowFirst);
  reflowThird.classList.add("is-layout-entering");
  reflowThird.style.setProperty("--layout-shift-x", (reflowBeforeThird.left - rect(reflowThird).left) + "px");
  reflowThird.style.setProperty("--layout-shift-y", (reflowBeforeThird.top - rect(reflowThird).top) + "px");
  reflowFirst.style.setProperty("--layout-shift-x", (reflowBeforeFirst.left - rect(reflowFirst).left) + "px");
  reflowFirst.style.setProperty("--layout-shift-y", (reflowBeforeFirst.top - rect(reflowFirst).top) + "px");
  reflowThird.classList.add("is-layout-shifting");
  reflowFirst.classList.add("is-layout-shifting");
  reflowThird.getBoundingClientRect();
  await raf();
  reflowThird.classList.remove("is-layout-shifting");
  reflowFirst.classList.remove("is-layout-shifting");
  reflowThird.classList.add("is-layout-animating");
  reflowFirst.classList.add("is-layout-animating");
  const reflow = await sampleAt([0, 225, 450, 675, 960], () => ({
    firstTransform: getComputedStyle(reflowFirst).transform,
    thirdTransform: getComputedStyle(reflowThird).transform,
    firstTranslate: translationOf(reflowFirst),
    thirdTranslate: translationOf(reflowThird),
    thirdOpacity: Math.round(Number(getComputedStyle(reflowThird).opacity) * 1000) / 1000,
    firstAnimations: animationInfo(reflowFirst),
    thirdAnimations: animationInfo(reflowThird)
  }));

  workspace.classList.add("is-filter-open");
  await sleep(250);
  const quickReverseStart = {
    panelWidth: rect(panel).width,
    resultsWidth: rect(results).width,
    innerTranslateX: translateXOf(inner),
    innerOpacity: Math.round(Number(getComputedStyle(inner).opacity) * 1000) / 1000
  };
  workspace.classList.remove("is-filter-open");
  const quickReverse = await sampleAt([0, 187, 375], () => ({
    panelWidth: rect(panel).width,
    resultsWidth: rect(results).width,
    innerTranslateX: translateXOf(inner),
    innerOpacity: Math.round(Number(getComputedStyle(inner).opacity) * 1000) / 1000,
    panelAnimations: animationInfo(panel),
    innerAnimations: animationInfo(inner)
  }));

  return {
    before,
    main,
    masonryForward,
    masonryReverse,
    drawerForward,
    drawerReverse,
    reflow,
    quickReverseStart,
    quickReverse,
    frames: {
      main: mainFrames,
      masonry: masonryFrames,
      drawer: drawerFrames
    },
    nodeStable: {
      mainA: mainA === $(".gallery-card:nth-child(1)"),
      mainB: mainB === $(".gallery-card:nth-child(2)"),
      masonry: masonry === $(".masonry-card:nth-child(2)"),
      masonryNeighbor: masonryNeighbor === $(".masonry-card:nth-child(3)"),
      drawerPanel: panel === $(".filter-panel"),
      drawerInner: inner === $(".filter-panel-inner"),
      results: results === $(".results"),
      reflowFirst: reflowFirst === $(".reflow-masonry .masonry-card:nth-child(2)"),
      reflowThird: reflowThird === $(".reflow-masonry .masonry-card:nth-child(1)")
    }
  };
})()
`;
}

function documentScopeProbeExpression(scripts) {
  return `
(async () => {
  const sources = ${JSON.stringify(scripts)};
  for (const source of sources) {
    (0, eval)(source);
  }
  document.body.innerHTML = "<div id='sidePanelRoot'></div>";
  document.body.style.margin = "0";
  document.body.style.background = "#090A0C";
  const rootElement = document.getElementById("sidePanelRoot");
  const sidebar = globalThis.Project012Sidebar.createSidebar(document, {
    runtime: { sendMessage: () => {} }
  }, {
    nativeSidePanel: true,
    scanProvider: async () => ({ mode: "GENERIC_FALLBACK", candidates: [], warnings: [] })
  });
  sidebar.mount(rootElement);
  sidebar.state.assistant.route = globalThis.Project012Sidebar.ASSISTANT_ROUTE.PRODUCT_WORKBENCH;
  sidebar.state.assistant.routeState = globalThis.Project012Sidebar.ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE;
  sidebar.state.assistant.routeBusy = false;
  sidebar.render();
  const groups = document.querySelector(".workbench-groups");
  const imageUrl = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='180' height='240'><rect width='180' height='240' fill='#5f6f89'/><circle cx='90' cy='80' r='42' fill='#cfe2ff'/><rect x='32' y='150' width='116' height='56' fill='#263957'/></svg>");
  function card(className, label) {
    const article = document.createElement("article");
    article.className = "card " + className;
    const thumb = document.createElement("div");
    thumb.className = "thumb";
    const image = document.createElement("img");
    image.alt = label;
    image.src = imageUrl;
    thumb.appendChild(image);
    article.appendChild(thumb);
    return article;
  }
  groups.replaceChildren();
  const gallery = document.createElement("section");
  gallery.className = "horizontal-gallery main-accordion is-many";
  const galleryRow = document.createElement("div");
  galleryRow.className = "gallery-row";
  galleryRow.append(
    card("gallery-card is-gallery-default is-gallery-active", "main-a"),
    card("gallery-card", "main-b"),
    card("gallery-card", "main-c"),
    card("gallery-card", "main-d")
  );
  gallery.appendChild(galleryRow);
  const detail = document.createElement("section");
  detail.className = "masonry-grid detail-masonry";
  detail.style.marginTop = "20px";
  detail.style.width = "520px";
  detail.append(
    card("masonry-card is-masonry-middle", "detail-a"),
    card("masonry-card is-masonry-right", "detail-b")
  );
  groups.append(gallery, detail);

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await raf();
  await raf();

  function rect(element) {
    const value = element.getBoundingClientRect();
    return {
      left: Math.round(value.left * 10) / 10,
      width: Math.round(value.width * 10) / 10
    };
  }

  function customProperty(element, name) {
    return getComputedStyle(element).getPropertyValue(name).trim();
  }

  function durationInfo(element) {
    const style = getComputedStyle(element);
    return {
      transitionProperty: style.transitionProperty,
      transitionDuration: style.transitionDuration,
      transitionTimingFunction: style.transitionTimingFunction,
      width: style.width,
      transform: style.transform,
      opacity: style.opacity,
      motionGallery: style.getPropertyValue("--motion-gallery").trim(),
      motionZoom: style.getPropertyValue("--motion-zoom").trim(),
      motionDrawer: style.getPropertyValue("--motion-drawer").trim(),
      motionEase: style.getPropertyValue("--motion-ease").trim()
    };
  }

  function animationInfo(element) {
    return element.getAnimations().map((animation) => ({
      property: animation.transitionProperty || null,
      playState: animation.playState,
      currentTime: Math.round(animation.currentTime || 0),
      duration: Math.round(animation.effect?.getTiming?.().duration || 0),
      targetClass: animation.effect?.target?.className || ""
    }));
  }

  function scaleOf(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return 1;
    }
    const match = transform.match(/matrix\\(([^,]+)/);
    return match ? Math.round(Number(match[1]) * 1000) / 1000 : transform;
  }

  function translateXOf(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return 0;
    }
    const matrix = transform.match(/matrix\\(([^)]+)\\)/);
    if (!matrix) {
      return 0;
    }
    const values = matrix[1].split(",").map((part) => Number(part.trim()));
    return Math.round((values[4] || 0) * 10) / 10;
  }

  async function sampleAt(times, collect) {
    const output = [];
    let previous = 0;
    for (const time of times) {
      await sleep(Math.max(0, time - previous));
      previous = time;
      output.push({ t: time, ...collect() });
    }
    return output;
  }

  const mainCards = Array.from(document.querySelectorAll(".gallery-row .gallery-card"));
  const masonryCards = Array.from(document.querySelectorAll(".detail-masonry .masonry-card"));
  const mainA = mainCards[0];
  const mainB = mainCards[1];
  const masonry = masonryCards[0];
  const workspace = document.querySelector(".workspace");
  const results = document.querySelector(".results");
  const drawerPanel = document.querySelector(".filter-panel");
  const drawerInner = document.querySelector(".filter-panel-inner");
  const missing = [];
  if (!mainA) missing.push("mainA");
  if (!mainB) missing.push("mainB");
  if (!masonry) missing.push("masonry");
  if (!workspace) missing.push("workspace");
  if (!results) missing.push("results");
  if (!drawerPanel) missing.push("drawerPanel");
  if (!drawerInner) missing.push("drawerInner");
  if (missing.length > 0) {
    throw new Error("document-scope fixture missing: " + JSON.stringify({ missing, groupsFound: Boolean(groups), groupChildCount: groups?.children?.length || 0, mainCardCount: mainCards.length, masonryCardCount: masonryCards.length }));
  }
  const before = {
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
    rootTokens: {
      fast: customProperty(document.documentElement, "--motion-fast"),
      base: customProperty(document.documentElement, "--motion-base"),
      drawer: customProperty(document.documentElement, "--motion-drawer"),
      gallery: customProperty(document.documentElement, "--motion-gallery"),
      zoom: customProperty(document.documentElement, "--motion-zoom"),
      layout: customProperty(document.documentElement, "--motion-layout"),
      group: customProperty(document.documentElement, "--motion-group"),
      ease: customProperty(document.documentElement, "--motion-ease")
    },
    bodyGallery: customProperty(document.body, "--motion-gallery"),
    cardGallery: customProperty(mainA, "--motion-gallery"),
    mainA: durationInfo(mainA),
    masonry: durationInfo(masonry),
    drawerPanel: durationInfo(drawerPanel),
    drawerInner: durationInfo(drawerInner),
    resultsRect: rect(results)
  };

  mainA.classList.remove("is-gallery-active");
  mainB.classList.add("is-gallery-active");
  const main = await sampleAt([0, 225, 450, 675, 980], () => ({
    aWidth: rect(mainA).width,
    bWidth: rect(mainB).width,
    animationsA: animationInfo(mainA),
    animationsB: animationInfo(mainB)
  }));

  masonry.classList.add("is-masonry-hover");
  const masonryForward = await sampleAt([0, 205, 410, 615, 900], () => ({
    scale: scaleOf(masonry),
    animations: animationInfo(masonry)
  }));

  workspace.classList.add("is-filter-open");
  const drawerForward = await sampleAt([0, 250, 500, 750, 1080], () => ({
    panelWidth: rect(drawerPanel).width,
    resultsWidth: rect(results).width,
    innerTranslateX: translateXOf(drawerInner),
    innerOpacity: Math.round(Number(getComputedStyle(drawerInner).opacity) * 1000) / 1000,
    panelAnimations: animationInfo(drawerPanel),
    innerAnimations: animationInfo(drawerInner)
  }));

  const mainNodeAfter = document.querySelector(".gallery-row .gallery-card");
  const masonryNodeAfter = document.querySelector(".detail-masonry .masonry-card");
  const drawerPanelAfter = document.querySelector(".filter-panel");
  const drawerInnerAfter = document.querySelector(".filter-panel-inner");

  return {
    before,
    main,
    masonryForward,
    drawerForward,
    nodeStable: {
      main: mainA === mainNodeAfter,
      masonry: masonry === masonryNodeAfter,
      drawerPanel: drawerPanel === drawerPanelAfter,
      drawerInner: drawerInner === drawerInnerAfter
    }
  };
})()
`;
}

function homeRevealProbeExpression(scripts, width) {
  return `
(async () => {
  const sources = ${JSON.stringify(scripts)};
  for (const source of sources) {
    (0, eval)(source);
  }
  document.body.innerHTML = "<div id='sidePanelRoot'></div>";
  document.body.style.margin = "0";
  document.body.style.background = "#090A0C";
  const rootElement = document.getElementById("sidePanelRoot");
  const sidebar = globalThis.Project012Sidebar.createSidebar(document, {
    runtime: { sendMessage: () => {} }
  }, {
    nativeSidePanel: true,
    scanProvider: async () => ({ mode: "GENERIC_FALLBACK", candidates: [], warnings: [] })
  });
  sidebar.mount(rootElement);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await raf();
  await raf();
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  function rect(element) {
    const value = element.getBoundingClientRect();
    return {
      left: Math.round(value.left * 10) / 10,
      right: Math.round(value.right * 10) / 10,
      top: Math.round(value.top * 10) / 10,
      bottom: Math.round(value.bottom * 10) / 10,
      width: Math.round(value.width * 10) / 10,
      height: Math.round(value.height * 10) / 10
    };
  }

  function translate(element) {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") {
      return { x: 0, y: 0 };
    }
    const matrix3d = transform.match(/matrix3d\\(([^)]+)\\)/);
    if (matrix3d) {
      const values = matrix3d[1].split(",").map((part) => Number(part.trim()));
      return { x: Math.round((values[12] || 0) * 10) / 10, y: Math.round((values[13] || 0) * 10) / 10 };
    }
    const matrix = transform.match(/matrix\\(([^)]+)\\)/);
    if (!matrix) {
      return { x: 0, y: 0 };
    }
    const values = matrix[1].split(",").map((part) => Number(part.trim()));
    return { x: Math.round((values[4] || 0) * 10) / 10, y: Math.round((values[5] || 0) * 10) / 10 };
  }

  function layerState() {
    const pink = $(".assistant-reveal-pink");
    const purple = $(".assistant-reveal-purple");
    const home = $(".assistant-home-page");
    const homeRect = rect(home);
    return {
      routeState: sidebar.state.assistant.routeState,
      pinkXRatio: Math.round((translate(pink).x / rect(pink).width) * 1000) / 1000,
      purpleXRatio: Math.round((translate(purple).x / rect(purple).width) * 1000) / 1000,
      homeXRatio: Math.round((translate(home).x / homeRect.width) * 1000) / 1000,
      homeRect,
      pinkAnimations: pink.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) })),
      purpleAnimations: purple.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) })),
      homeAnimations: home.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) }))
    };
  }

  function silkState() {
    const canvas = $(".assistant-silk-canvas");
    const fallback = $(".assistant-silk-fallback");
    const veil = $(".assistant-readability-veil");
    const home = $(".assistant-home-page");
    const canvasStyle = getComputedStyle(canvas);
    const homeStyle = getComputedStyle(home);
    const veilStyle = getComputedStyle(veil);
    return {
      canvasExists: Boolean(canvas),
      fallbackExists: Boolean(fallback),
      veilExists: Boolean(veil),
      canvasAriaHidden: canvas.getAttribute("aria-hidden"),
      canvasRole: canvas.getAttribute("role"),
      canvasTabIndex: canvas.tabIndex,
      canvasPointerEvents: canvasStyle.pointerEvents,
      canvasPosition: canvasStyle.position,
      canvasRect: rect(canvas),
      homeBackground: homeStyle.backgroundColor,
      homeColor: homeStyle.color,
      veilPointerEvents: veilStyle.pointerEvents,
      veilBackground: veilStyle.backgroundImage,
      metrics: sidebar.getSilkMetrics()
    };
  }

  function textState() {
    return $$(".assistant-menu-item").map((item) => {
      const label = item.querySelector(".assistant-module-reveal-content");
      const index = item.querySelector(".assistant-menu-index");
      const status = item.querySelector(".assistant-menu-status");
      return {
        text: label.textContent,
        y: translate(label).y,
        rect: rect(label),
        indexOpacity: Math.round(Number(getComputedStyle(index).opacity) * 1000) / 1000,
        statusOpacity: Math.round(Number(getComputedStyle(status).opacity) * 1000) / 1000,
        animations: label.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) })),
        indexAnimations: index.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) })),
        statusAnimations: status.getAnimations().map((animation) => ({ playState: animation.playState, currentTime: Math.round(animation.currentTime || 0), delay: Math.round(animation.effect.getTiming().delay || 0), duration: Math.round(animation.effect.getTiming().duration || 0) }))
      };
    });
  }

  async function sampleAt(times, collect) {
    const output = [];
    let previous = 0;
    for (const time of times) {
      await sleep(Math.max(0, time - previous));
      previous = time;
      output.push({ t: time, ...collect() });
    }
    return output;
  }

  const timelineSamples = await sampleAt([80, 240, 430, 620, 1000, 1200, 1400, 1600, 2450], () => ({
    layers: layerState(),
    labels: textState()
  }));
  const stable = {
    width: ${Number(width)},
    bodyScrollWidth: document.scrollingElement.scrollWidth,
    viewportWidth: window.innerWidth,
    homeRect: rect($(".assistant-home-page")),
    labelTexts: $$(".assistant-menu-label").map((element) => element.textContent),
    itemRects: $$(".assistant-menu-item").map(rect),
    routeState: sidebar.state.assistant.routeState,
    homeAriaHidden: $(".assistant-home-page").getAttribute("aria-hidden"),
    workbenchAriaHidden: $(".assistant-workbench").getAttribute("aria-hidden"),
    workbenchInert: $(".assistant-workbench").hasAttribute("inert"),
    silk: silkState()
  };
  return { timelineSamples, stable };
})()
`;
}

async function runAnimationProbe(cdp, motionPreference) {
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: motionPreference }]
  });
  const result = await cdp.send("Runtime.evaluate", {
    expression: animationProbeExpression(extractSidebarCss()),
    awaitPromise: true,
    returnByValue: true
  });
  assert.ifError(result.exceptionDetails);
  return result.result.value;
}

async function runDocumentScopeProbe(cdp, motionPreference) {
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: motionPreference }]
  });
  const result = await cdp.send("Runtime.evaluate", {
    expression: documentScopeProbeExpression(readExtensionScripts()),
    awaitPromise: true,
    returnByValue: true
  });
  assert.ifError(result.exceptionDetails);
  return result.result.value;
}

async function runHomeRevealProbe(cdp, motionPreference, width) {
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: motionPreference }]
  });
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false
  });
  const result = await cdp.send("Runtime.evaluate", {
    expression: homeRevealProbeExpression(readExtensionScripts(), width),
    awaitPromise: true,
    returnByValue: true
  });
  assert.ifError(result.exceptionDetails);
  return result.result.value;
}

function silkMaterialProbeExpression(scripts, width, height) {
  return `
(async () => {
  const sources = ${JSON.stringify(scripts)};
  for (const source of sources) {
    (0, eval)(source);
  }
  document.body.innerHTML = "<div id='sidePanelRoot'></div>";
  document.body.style.margin = "0";
  document.body.style.background = "#090A0C";
  const rootElement = document.getElementById("sidePanelRoot");
  const sidebar = globalThis.Project012Sidebar.createSidebar(document, {
    runtime: { sendMessage: () => {} }
  }, {
    nativeSidePanel: true,
    scanProvider: async () => ({ mode: "GENERIC_FALLBACK", candidates: [], warnings: [] })
  });
  sidebar.mount(rootElement);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await raf();
  await raf();
  await sleep(2600);
  await raf();
  await sleep(160);
  await raf();
  const canvas = document.querySelector(".assistant-silk-canvas");
  const home = document.querySelector(".assistant-home-page");
  const menuPanel = document.querySelector(".assistant-menu-panel");
  const veil = document.querySelector(".assistant-readability-veil");
  if (menuPanel) {
    menuPanel.style.visibility = "hidden";
  }
  if (veil) {
    veil.style.visibility = "hidden";
  }
  await raf();
  await raf();
  return {
    width: ${Number(width)},
    height: ${Number(height)},
    routeState: sidebar.state.assistant.routeState,
    canvasExists: Boolean(canvas),
    canvasWidth: Math.round(canvas.getBoundingClientRect().width),
    canvasHeight: Math.round(canvas.getBoundingClientRect().height),
    homeScrollWidth: document.scrollingElement.scrollWidth,
    viewportWidth: window.innerWidth,
    homeBackground: getComputedStyle(home).backgroundColor,
    metrics: sidebar.getSilkMetrics()
  };
})()
`;
}

async function runSilkMaterialProbe(cdp, width, height) {
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }]
  });
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false
  });
  const result = await cdp.send("Runtime.evaluate", {
    expression: silkMaterialProbeExpression(readExtensionScripts(), width, height),
    awaitPromise: true,
    returnByValue: true
  });
  assert.ifError(result.exceptionDetails);
  const screenshot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    clip: { x: 0, y: 0, width, height, scale: 1 }
  });
  return { ...result.result.value, ...sampleSilkScreenshot(Buffer.from(screenshot.data, "base64")) };
}

test("Side Panel animations expose real intermediate frames in isolated local Chrome", { timeout: 30000 }, async (t) => {
  const run = await withChrome(async (cdp) => ({
    noPreference: await runAnimationProbe(cdp, "no-preference"),
    reduced: await runAnimationProbe(cdp, "reduce")
  }));
  if (run.skipped) {
    t.skip(run.reason);
    return;
  }

  const { noPreference, reduced } = run.value;

  await t.test("no-preference computed styles keep non-zero durations and balanced easing", () => {
    assert.equal(noPreference.before.reduce, false);
    assert.deepEqual(parseDurationsMs(noPreference.before.mainA.transitionDuration), [900, 160]);
    assert.deepEqual(parseDurationsMs(noPreference.before.masonry.transitionDuration), [820, 160]);
    assert.deepEqual(parseDurationsMs(noPreference.before.drawerPanel.transitionDuration), [1000, 1000]);
    assert.match(noPreference.before.mainA.transitionTimingFunction, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
    assert.match(noPreference.before.drawerPanel.transitionTimingFunction, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
  });

  await t.test("MAIN flex-grow animation has monotonic intermediate widths and stable nodes", () => {
    assert.equal(noPreference.nodeStable.mainA, true);
    assert.equal(noPreference.nodeStable.mainB, true);
    assert.ok(noPreference.main[0].animationsA.some((animation) => animation.property === "flex-grow" && animation.duration === 900));
    assert.ok(noPreference.main[1].animationsB.some((animation) => animation.property === "flex-grow" && animation.playState === "running"));
    assertNonIncreasing(noPreference.main.map((sample) => sample.aWidth), "old MAIN panel width");
    assertNonDecreasing(noPreference.main.map((sample) => sample.bWidth), "new MAIN panel width");
    assert.ok(noPreference.main[1].aWidth < noPreference.main[0].aWidth && noPreference.main[1].aWidth > noPreference.main.at(-1).aWidth);
    assert.ok(noPreference.main[2].bWidth > noPreference.main[0].bWidth && noPreference.main[2].bWidth < noPreference.main.at(-1).bWidth);
    noPreference.main.forEach((sample) => {
      const rowGap = 15;
      assert.ok(Math.abs((sample.summedCardWidth + rowGap) - sample.rowWidth) <= 1.5, "MAIN row should stay filled during animation");
    });
  });

  await t.test("DETAIL/OTHER transform animation interpolates scale without moving masonry neighbors", () => {
    assert.equal(noPreference.nodeStable.masonry, true);
    assert.equal(noPreference.nodeStable.masonryNeighbor, true);
    assert.ok(noPreference.masonryForward[0].animations.some((animation) => animation.property === "transform" && animation.duration === 820));
    assertNonDecreasing(noPreference.masonryForward.map((sample) => sample.scale), "masonry hover scale");
    assertNonIncreasing(noPreference.masonryReverse.map((sample) => sample.scale), "masonry restore scale");
    assert.ok(noPreference.masonryForward[1].scale > 1 && noPreference.masonryForward[1].scale < 1.32);
    assert.ok(noPreference.masonryForward[2].scale > noPreference.masonryForward[1].scale && noPreference.masonryForward[2].scale < 1.32);
    noPreference.masonryForward.forEach((sample) => {
      assert.deepEqual(sample.neighborRect, noPreference.before.masonryNeighborRect);
    });
  });

  await t.test("filter drawer interpolates width, content transform, opacity, result width, and reverse motion", () => {
    assert.equal(noPreference.nodeStable.drawerPanel, true);
    assert.equal(noPreference.nodeStable.drawerInner, true);
    assert.equal(noPreference.nodeStable.results, true);
    assert.ok(noPreference.drawerForward[0].panelAnimations.some((animation) => animation.property === "width" && animation.duration === 1000));
    assert.ok(noPreference.drawerForward[0].innerAnimations.some((animation) => animation.property === "transform" && animation.duration === 1000));
    assertNonDecreasing(noPreference.drawerForward.map((sample) => sample.panelWidth), "drawer opening width");
    assertNonIncreasing(noPreference.drawerForward.map((sample) => sample.resultsWidth), "results width during drawer open");
    assertNonIncreasing(noPreference.drawerForward.map((sample) => sample.innerTranslateX), "drawer inner translateX during open");
    assertNonDecreasing(noPreference.drawerForward.map((sample) => sample.innerOpacity), "drawer inner opacity during open");
    assertNonIncreasing(noPreference.drawerReverse.map((sample) => sample.panelWidth), "drawer closing width");
    assertNonDecreasing(noPreference.drawerReverse.map((sample) => sample.resultsWidth), "results width during drawer close");
    assert.ok(noPreference.drawerForward[1].panelWidth > noPreference.drawerForward[0].panelWidth && noPreference.drawerForward[1].panelWidth < noPreference.drawerForward.at(-1).panelWidth);
    assert.ok(noPreference.drawerForward[2].resultsWidth < noPreference.drawerForward[0].resultsWidth && noPreference.drawerForward[2].resultsWidth > noPreference.drawerForward.at(-1).resultsWidth);
  });

  await t.test("quick drawer reversal continues from current progress instead of jumping to endpoints", () => {
    assert.ok(noPreference.quickReverseStart.panelWidth > 1 && noPreference.quickReverseStart.panelWidth < noPreference.drawerForward.at(-1).panelWidth);
    assert.ok(noPreference.quickReverse[0].panelWidth > 1 && noPreference.quickReverse[0].panelWidth < noPreference.drawerForward.at(-1).panelWidth);
    assert.ok(
      Math.abs(noPreference.quickReverse[0].panelWidth - noPreference.quickReverseStart.panelWidth) <= 20,
      "quick reverse should begin near current progress, not at an endpoint"
    );
    assert.ok(noPreference.quickReverse[1].panelWidth < noPreference.quickReverse[0].panelWidth);
    assert.ok(noPreference.quickReverse[1].panelAnimations.some((animation) => animation.property === "width" && animation.playState === "running"));
  });

  await t.test("gallery reflow uses FLIP transform classes instead of jumping to the final layout", () => {
    assert.equal(noPreference.nodeStable.reflowFirst, true);
    assert.equal(noPreference.nodeStable.reflowThird, true);
    assert.ok(noPreference.reflow[0].firstAnimations.some((animation) => animation.property === "transform" && animation.duration >= 900));
    assert.ok(noPreference.reflow[0].thirdAnimations.some((animation) => animation.property === "transform" && animation.duration >= 900));
    assert.match(noPreference.reflow[0].firstTransform, /^matrix\(/);
    assert.match(noPreference.reflow[0].thirdTransform, /^matrix\(/);
    assert.notEqual(noPreference.reflow[0].firstTransform, noPreference.reflow.at(-1).firstTransform);
    assert.notEqual(noPreference.reflow[0].thirdTransform, noPreference.reflow.at(-1).thirdTransform);
    assert.ok(distance(noPreference.reflow[0].firstTranslate) > distance(noPreference.reflow.at(-1).firstTranslate));
    assert.ok(distance(noPreference.reflow[0].thirdTranslate) > distance(noPreference.reflow.at(-1).thirdTranslate));
    assert.ok(distance(noPreference.reflow.at(-1).firstTranslate) <= 1);
    assert.ok(distance(noPreference.reflow.at(-1).thirdTranslate) <= 1);
    assert.ok(noPreference.reflow[0].thirdOpacity < 1);
    assert.ok(noPreference.reflow.at(-1).thirdOpacity >= 0.99);
  });

  await t.test("animation frame cadence has no long-task evidence in the isolated page", () => {
    for (const [name, gaps] of Object.entries(noPreference.frames)) {
      assert.ok(gaps.length >= 20, name + " should produce repeated requestAnimationFrame ticks");
      const steadyGaps = gaps.slice(1);
      assert.ok(Math.max(...steadyGaps) < 100, name + " should not contain a >100ms steady-state frame gap: " + gaps.join(", "));
    }
  });

  await t.test("reduced-motion mode keeps full user-controlled layout transitions", () => {
    assert.equal(reduced.before.reduce, true);
    assert.deepEqual(parseDurationsMs(reduced.before.mainA.transitionDuration), [900, 160]);
    assert.deepEqual(parseDurationsMs(reduced.before.masonry.transitionDuration), [820, 160]);
    assert.deepEqual(parseDurationsMs(reduced.before.drawerPanel.transitionDuration), [1000, 1000]);
    assert.deepEqual(parseDurationsMs(reduced.before.drawerInner.transitionDuration), [900, 1000]);
    assert.ok(reduced.main[0].animationsA.some((animation) => animation.property === "flex-grow" && animation.duration === 900));
    assert.ok(reduced.drawerForward[0].panelAnimations.some((animation) => animation.property === "width" && animation.duration === 1000));
    assert.ok(reduced.drawerForward[1].panelWidth > reduced.drawerForward[0].panelWidth && reduced.drawerForward[1].panelWidth < reduced.drawerForward.at(-1).panelWidth);
    assert.ok(reduced.masonryForward[1].scale > 1 && reduced.masonryForward[1].scale < 1.32);
    assert.ok(reduced.drawerForward.at(-1).panelWidth > reduced.before.drawerPanelRect.width);
  });
});

test("Side Panel document scope exposes motion tokens to real computed styles", { timeout: 30000 }, async (t) => {
  const run = await withChrome(async (cdp) => ({
    noPreference: await runDocumentScopeProbe(cdp, "no-preference"),
    reduced: await runDocumentScopeProbe(cdp, "reduce")
  }));
  if (run.skipped) {
    t.skip(run.reason);
    return;
  }

  const { noPreference, reduced } = run.value;

  await t.test("ordinary document root, body, and card inherit production motion tokens", () => {
    assert.equal(noPreference.before.reduce, false);
    assert.deepEqual(noPreference.before.rootTokens, {
      fast: "160ms",
      base: "220ms",
      drawer: "1000ms",
      gallery: "900ms",
      zoom: "820ms",
      layout: "900ms",
      group: "520ms",
      ease: "cubic-bezier(0.25, 0.1, 0.25, 1)"
    });
    assert.equal(noPreference.before.bodyGallery, "900ms");
    assert.equal(noPreference.before.cardGallery, "900ms");
    assert.deepEqual(parseDurationsMs(noPreference.before.mainA.transitionDuration), [900, 160]);
    assert.deepEqual(parseDurationsMs(noPreference.before.masonry.transitionDuration), [820, 160]);
    assert.deepEqual(parseDurationsMs(noPreference.before.drawerPanel.transitionDuration), [1000, 1000]);
    assert.deepEqual(parseDurationsMs(noPreference.before.drawerInner.transitionDuration), [900, 1000]);
    assert.match(noPreference.before.mainA.transitionTimingFunction, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
    assert.match(noPreference.before.masonry.transitionTimingFunction, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
    assert.match(noPreference.before.drawerPanel.transitionTimingFunction, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
  });

  await t.test("ordinary document MAIN, masonry, and drawer transitions create running animations", () => {
    assert.ok(noPreference.main[0].animationsA.some((animation) => animation.property === "flex-grow" && animation.duration === 900));
    assert.ok(noPreference.main[1].animationsB.some((animation) => animation.property === "flex-grow" && animation.playState === "running"));
    assert.ok(noPreference.masonryForward[0].animations.some((animation) => animation.property === "transform" && animation.duration === 820));
    assert.ok(noPreference.drawerForward[0].panelAnimations.some((animation) => animation.property === "width" && animation.duration === 1000));
    assert.ok(noPreference.drawerForward[0].innerAnimations.some((animation) => animation.property === "transform" && animation.duration === 1000));
    assert.ok(noPreference.drawerForward[0].innerAnimations.some((animation) => animation.property === "opacity" && animation.duration === 900));
  });

  await t.test("ordinary document animations expose non-endpoint intermediate values", () => {
    assertNonIncreasing(noPreference.main.map((sample) => sample.aWidth), "ordinary document old MAIN width");
    assertNonDecreasing(noPreference.main.map((sample) => sample.bWidth), "ordinary document new MAIN width");
    assert.ok(noPreference.main[1].aWidth < noPreference.main[0].aWidth && noPreference.main[1].aWidth > noPreference.main.at(-1).aWidth);
    assert.ok(noPreference.main[2].bWidth > noPreference.main[0].bWidth && noPreference.main[2].bWidth < noPreference.main.at(-1).bWidth);
    assertNonDecreasing(noPreference.masonryForward.map((sample) => sample.scale), "ordinary document masonry scale");
    assert.ok(noPreference.masonryForward[1].scale > 1 && noPreference.masonryForward[1].scale < 1.32);
    assertNonDecreasing(noPreference.drawerForward.map((sample) => sample.panelWidth), "ordinary document drawer width");
    assertNonIncreasing(noPreference.drawerForward.map((sample) => sample.resultsWidth), "ordinary document results width");
    assertNonIncreasing(noPreference.drawerForward.map((sample) => sample.innerTranslateX), "ordinary document drawer translateX");
    assertNonDecreasing(noPreference.drawerForward.map((sample) => sample.innerOpacity), "ordinary document drawer opacity");
    assert.ok(noPreference.drawerForward[1].panelWidth > noPreference.drawerForward[0].panelWidth && noPreference.drawerForward[1].panelWidth < noPreference.drawerForward.at(-1).panelWidth);
    assert.ok(noPreference.drawerForward[2].resultsWidth < noPreference.drawerForward[0].resultsWidth && noPreference.drawerForward[2].resultsWidth > noPreference.drawerForward.at(-1).resultsWidth);
  });

  await t.test("ordinary document reduced-motion still resolves tokens and reaches correct endpoints", () => {
    assert.equal(reduced.before.reduce, true);
    assert.equal(reduced.before.rootTokens.gallery, "900ms");
    assert.equal(reduced.before.rootTokens.zoom, "820ms");
    assert.equal(reduced.before.rootTokens.drawer, "1000ms");
    assert.deepEqual(parseDurationsMs(reduced.before.mainA.transitionDuration), [900, 160]);
    assert.deepEqual(parseDurationsMs(reduced.before.masonry.transitionDuration), [820, 160]);
    assert.deepEqual(parseDurationsMs(reduced.before.drawerPanel.transitionDuration), [1000, 1000]);
    assert.ok(reduced.main[0].animationsA.some((animation) => animation.property === "flex-grow" && animation.duration === 900));
    assert.ok(reduced.masonryForward[1].scale > 1 && reduced.masonryForward[1].scale < 1.32);
    assert.ok(reduced.drawerForward.at(-1).panelWidth > reduced.drawerForward[0].panelWidth);
    assert.ok(reduced.drawerForward.at(-1).innerOpacity >= 0.99);
  });

  await t.test("ordinary document animation nodes stay stable", () => {
    assert.deepEqual(noPreference.nodeStable, {
      main: true,
      masonry: true,
      drawerPanel: true,
      drawerInner: true
    });
    assert.deepEqual(reduced.nodeStable, {
      main: true,
      masonry: true,
      drawerPanel: true,
      drawerInner: true
    });
  });
});

test("M4-A.3 home route reveals layered silk menu with staggered text and stable narrow layouts", { timeout: 45000 }, async (t) => {
  const run = await withChrome(async (cdp) => ({
    noPreference805: await runHomeRevealProbe(cdp, "no-preference", 805),
    reduced320: await runHomeRevealProbe(cdp, "reduce", 320),
    reduced360: await runHomeRevealProbe(cdp, "reduce", 360),
    reduced400: await runHomeRevealProbe(cdp, "reduce", 400),
    reduced480: await runHomeRevealProbe(cdp, "reduce", 480)
  }));
  if (run.skipped) {
    t.skip(run.reason);
    return;
  }

  const { noPreference805, reduced320, reduced360, reduced400, reduced480 } = run.value;

  await t.test("pink, purple and silk layers overlap on the same reveal timeline", () => {
    const samples = noPreference805.timelineSamples.map((sample) => sample.layers);
    assert.ok(samples[0].pinkXRatio < 1 && samples[0].pinkXRatio > 0, "pink should start moving first");
    assert.ok(samples[0].purpleXRatio >= 0.98, "purple should still be waiting at the first pink sample");
    assert.ok(samples[1].purpleXRatio < 1 && samples[1].purpleXRatio > 0, "purple should start before pink finishes");
    assert.ok(samples[2].homeXRatio < 1 && samples[2].homeXRatio > 0, "silk home layer should start before purple finishes");
    assert.ok(samples[2].pinkXRatio > 0 && samples[2].purpleXRatio > 0, "all three layers should overlap during the reveal");
    assert.ok(samples[5].homeXRatio <= 0.18, "silk home layer should be close to covering the viewport by the late reveal sample");
    assert.equal(samples.at(-1).routeState, globalThis.Project012Sidebar?.ASSISTANT_ROUTE_STATE?.HOME_ACTIVE || "HOME_ACTIVE");
    assert.equal(samples.at(-1).homeRect.left, 0);
    assert.equal(samples.at(-1).homeRect.width, 805);
    assert.equal(samples[0].pinkAnimations[0].duration, 1360);
    assert.equal(samples[1].purpleAnimations[0].delay, 180);
    assert.equal(samples[2].homeAnimations[0].delay, 360);
  });

  await t.test("silk canvas is dark, non-interactive and running only when home is active", () => {
    const silk = noPreference805.stable.silk;
    assert.equal(silk.canvasExists, true);
    assert.equal(silk.fallbackExists, true);
    assert.equal(silk.veilExists, true);
    assert.equal(silk.canvasAriaHidden, "true");
    assert.equal(silk.canvasRole, "presentation");
    assert.equal(silk.canvasTabIndex, -1);
    assert.equal(silk.canvasPointerEvents, "none");
    assert.equal(silk.veilPointerEvents, "none");
    assert.equal(silk.canvasPosition, "absolute");
    assert.equal(silk.canvasRect.left, 0);
    assert.equal(silk.canvasRect.width, 805);
    assert.match(silk.homeBackground, /rgb\(1, 1, 3\)|rgba\(1, 1, 3, 1\)/);
    assert.match(silk.homeColor, /rgb\(244, 241, 246\)|rgba\(244, 241, 246, 1\)/);
    assert.ok(silk.veilBackground.includes("linear-gradient"));
    assert.equal(silk.metrics.targetFps, 30);
    assert.equal(silk.metrics.maxDevicePixelRatio, 1.5);
    assert.equal(silk.metrics.fallback, false);
    assert.equal(silk.metrics.active, true);
    assert.equal(silk.metrics.rafScheduled, true);
    assert.ok(silk.metrics.drawCount >= 1);
  });

  await t.test("module labels rise from their own clipping windows with staggered delays", () => {
    const labelsAt40 = noPreference805.timelineSamples[0].labels;
    const labelsAt1000 = noPreference805.timelineSamples[4].labels;
    const labelsAt1200 = noPreference805.timelineSamples[5].labels;
    const labelsAt1400 = noPreference805.timelineSamples[6].labels;
    const labelsAt1600 = noPreference805.timelineSamples[7].labels;
    const final = noPreference805.timelineSamples.at(-1).labels;
    assert.deepEqual(final.map((label) => label.text), ["商品页工作台", "店铺追踪", "AI 商品图工坊"]);
    assert.ok(labelsAt40.every((label) => label.y > 20), "all labels should begin below their own line window");
    assert.ok(labelsAt40.every((label) => label.indexOpacity === 0 && label.statusOpacity === 0), "index and status should not float on the blank silk layer before labels reveal");
    assert.ok(labelsAt1200[0].y < labelsAt40[0].y && labelsAt1200[0].y > 0, "first label should be rising first");
    assert.ok(labelsAt1200[0].indexOpacity > 0 && labelsAt1200[0].statusOpacity > 0, "first index and status should reveal with the first label");
    assert.ok(labelsAt1400[1].y < labelsAt40[1].y && labelsAt1400[1].y > 0, "second label should be rising after the first");
    assert.ok(labelsAt1400[1].indexOpacity > 0 && labelsAt1400[1].statusOpacity > 0, "second index and status should reveal with the second label");
    assert.ok(labelsAt1600[2].y < labelsAt40[2].y && labelsAt1600[2].y > 0, "third label should be rising after the second");
    assert.ok(labelsAt1600[2].indexOpacity > 0 && labelsAt1600[2].statusOpacity > 0, "third index and status should reveal with the third label");
    assert.ok(final.every((label) => Math.abs(label.y) <= 1), "all labels should settle at their final position");
    assert.ok(final.every((label) => label.indexOpacity === 1 && label.statusOpacity === 1), "index and status should be visible in final state");
    assert.deepEqual(labelsAt1000.map((label) => label.animations[0].delay), [1000, 1170, 1340]);
    assert.deepEqual(labelsAt1000.map((label) => label.indexAnimations[0].delay), [1000, 1170, 1340]);
    assert.deepEqual(labelsAt1000.map((label) => label.statusAnimations[0].delay), [1000, 1170, 1340]);
    assert.ok(labelsAt1000.every((label) => label.animations[0].duration === 1000));
  });

  await t.test("reduced motion and 320-805px stable layouts end without horizontal overflow or inactive interception", () => {
    for (const sample of [noPreference805, reduced320, reduced360, reduced400, reduced480]) {
      assert.equal(sample.stable.routeState, "HOME_ACTIVE");
      assert.equal(sample.stable.homeAriaHidden, "false");
      assert.equal(sample.stable.workbenchAriaHidden, "true");
      assert.equal(sample.stable.workbenchInert, true);
      assert.ok(sample.stable.bodyScrollWidth <= sample.stable.viewportWidth, "home layout should not create horizontal overflow at " + sample.stable.width);
      assert.equal(sample.stable.homeRect.left, 0);
      assert.equal(sample.stable.homeRect.width, sample.stable.viewportWidth);
      assert.deepEqual(sample.stable.labelTexts, ["商品页工作台", "店铺追踪", "AI 商品图工坊"]);
      assert.equal(sample.stable.silk.canvasPointerEvents, "none");
      if (sample.stable.width === 320 || sample.stable.width === 360 || sample.stable.width === 400 || sample.stable.width === 480) {
        assert.equal(sample.stable.silk.metrics.active, false, "reduced-motion should not keep a continuous RAF loop at " + sample.stable.width);
      }
      for (let index = 1; index < sample.stable.itemRects.length; index += 1) {
        assert.ok(sample.stable.itemRects[index].top >= sample.stable.itemRects[index - 1].bottom - 1, "module rows should not overlap at " + sample.stable.width);
      }
    }
  });
});

test("M4-A.4R2 silk material renders readable black silver fabric across production viewport sizes", { timeout: 45000 }, async (t) => {
  const run = await withChrome(async (cdp) => ({
    width1366: await runSilkMaterialProbe(cdp, 1366, 768),
    width1910: await runSilkMaterialProbe(cdp, 1910, 1068),
    width1920: await runSilkMaterialProbe(cdp, 1920, 1080)
  }));
  if (run.skipped) {
    t.skip(run.reason);
    return;
  }

  for (const sample of Object.values(run.value)) {
    const materialSummary = JSON.stringify({
      width: sample.width,
      range: Math.round((sample.maxLuma - sample.minLuma) * 100) / 100,
      lumaStdDev: sample.lumaStdDev,
      broadFoldSpread: sample.broadFoldSpread,
      averageFineGrainEnergy: sample.averageFineGrainEnergy,
      silverGreyRatio: sample.silverGreyRatio,
      purpleDominantRatio: sample.purpleDominantRatio
    });
    assert.equal(sample.routeState, "HOME_ACTIVE");
    assert.equal(sample.canvasExists, true);
    assert.equal(sample.metrics.fallback, false);
    assert.ok(sample.metrics.drawCount >= 1);
    assert.equal(sample.canvasWidth, sample.width);
    assert.equal(sample.canvasHeight, sample.height);
    assert.ok(sample.homeScrollWidth <= sample.viewportWidth, "home silk should not create horizontal overflow at " + sample.width);
    assert.match(sample.homeBackground, /rgb\(1, 1, 3\)|rgba\(1, 1, 3, 1\)/);
    assert.ok(sample.maxLuma - sample.minLuma >= 12, "silk needs visible dark-to-silver fold range: " + materialSummary);
    assert.ok(sample.lumaStdDev >= 3.2, "silk needs material contrast: " + materialSummary);
    assert.ok(sample.broadFoldSpread >= 4.5, "silk needs broad fold variation: " + materialSummary);
    assert.ok(sample.averageFineGrainEnergy >= 0.45, "silk needs woven micro-texture: " + materialSummary);
    assert.ok(sample.silverGreyRatio >= 0.10, "silk needs visible graphite/silver fabric pixels: " + materialSummary);
    assert.ok(sample.purpleDominantRatio <= 0.18, "purple reflection must stay secondary: " + materialSummary);
  }
});

test("gallery and masonry hover listeners do not register duplicate mouse fallback handlers in Chrome-only Side Panel", () => {
  const source = fs.readFileSync(SIDEBAR_SOURCE, "utf8");
  assert.match(source, /addEventListener\("pointerenter"/);
  assert.match(source, /addEventListener\("pointerleave"/);
  assert.doesNotMatch(source, /addEventListener\("mouseenter"/);
  assert.doesNotMatch(source, /addEventListener\("mouseleave"/);
});
