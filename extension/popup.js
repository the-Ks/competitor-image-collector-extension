const state = {
  activeTab: null,
  report: null,
  candidates: [],
  selected: new Set(),
  showSuspicious: true
};

const ui = {};

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", () => {
  ui.scanButton = document.getElementById("scanButton");
  ui.saveButton = document.getElementById("saveButton");
  ui.selectAllButton = document.getElementById("selectAllButton");
  ui.clearAllButton = document.getElementById("clearAllButton");
  ui.selectUsefulButton = document.getElementById("selectUsefulButton");
  ui.showSuspiciousCheckbox = document.getElementById("showSuspiciousCheckbox");
  ui.resultGrid = document.getElementById("resultGrid");
  ui.pageContext = document.getElementById("pageContext");
  ui.statusMessage = document.getElementById("statusMessage");
  ui.discoveredCount = document.getElementById("discoveredCount");
  ui.uniqueCount = document.getElementById("uniqueCount");
  ui.suspiciousCount = document.getElementById("suspiciousCount");
  ui.selectedCount = document.getElementById("selectedCount");

  ui.scanButton.addEventListener("click", scanCurrentPage);
  ui.saveButton.addEventListener("click", saveSelectedImages);
  ui.selectAllButton.addEventListener("click", selectAllVisible);
  ui.clearAllButton.addEventListener("click", clearSelection);
  ui.selectUsefulButton.addEventListener("click", selectNonSuspicious);
  ui.showSuspiciousCheckbox.addEventListener("change", () => {
    state.showSuspicious = ui.showSuspiciousCheckbox.checked;
    renderCandidates();
  });

    updateControls();
  });
}

function getEffectiveDimension(primaryValue, fallbackValue) {
  const primary = Number(primaryValue);
  if (Number.isFinite(primary) && primary > 0) {
    return primary;
  }
  const fallback = Number(fallbackValue);
  return Number.isFinite(fallback) && fallback > 0 ? fallback : null;
}

function classifyCandidate(candidate) {
  const sources = Array.isArray(candidate.sources) ? candidate.sources : [];
  const effectiveWidth = getEffectiveDimension(candidate.naturalWidth, candidate.renderedWidth);
  const effectiveHeight = getEffectiveDimension(candidate.naturalHeight, candidate.renderedHeight);
  const searchable = [
    candidate.absoluteUrl,
    candidate.alt,
    candidate.title,
    candidate.ariaLabel,
    candidate.sourceType,
    sources.map((source) => source.attributeName || "").join(" ")
  ].filter(Boolean).join(" ");
  const smallWidth = effectiveWidth !== null && effectiveWidth <= 48;
  const smallHeight = effectiveHeight !== null && effectiveHeight <= 48;
  const tinyWidth = effectiveWidth !== null && effectiveWidth <= 4;
  const tinyHeight = effectiveHeight !== null && effectiveHeight <= 4;
  const reasons = [];

  if (tinyWidth && tinyHeight) {
    reasons.push("疑似追踪像素");
  }
  if (/(?:tracking|pixel|beacon|spacer|transparent|1x1|analytics)/i.test(searchable)) {
    reasons.push("URL或属性疑似追踪资源");
  }
  if (/(?:icon|logo|button|badge|avatar|close|menu)/i.test(searchable) && smallWidth && smallHeight) {
    reasons.push("疑似图标或小型控件");
  }
  if (/(?:css-background|pseudo-)/.test(candidate.sourceType || "") && smallWidth && smallHeight) {
    reasons.push("疑似装饰图");
  }
  if (
    effectiveWidth !== null &&
    effectiveHeight !== null &&
    effectiveWidth <= 24 &&
    effectiveHeight <= 24
  ) {
    reasons.push("疑似极小装饰图");
  }
  return Array.from(new Set(reasons));
}

function classifyReport(report) {
  if (!report || !Array.isArray(report.candidates)) {
    return report;
  }
  const candidates = report.candidates.map((candidate) => {
    const classified = {
      ...candidate,
      suspiciousReasons: classifyCandidate(candidate)
    };
    classified.suspicious = classified.suspiciousReasons.length > 0;
    return classified;
  });
  return {
    ...report,
    candidates,
    suspiciousCount: candidates.filter((candidate) => candidate.suspicious).length
  };
}

async function scanCurrentPage() {
  setStatus("正在读取当前活动页面……");
  setBusy(true);

  try {
    const tab = await getActiveTab();
    if (!tab || typeof tab.id !== "number") {
      throw new Error("没有可扫描的当前活动页面。");
    }
    if (isRestrictedPage(tab.url)) {
      throw new Error("当前页面不允许按需注入脚本，请改用普通 HTTP/HTTPS 网页。");
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: discoverPageImages
    });
    const rawResult = results && results[0] ? results[0].result : null;
    const result = classifyReport(rawResult);
    if (!result) {
      throw new Error("页面没有返回扫描结果。");
    }

    state.activeTab = tab;
    state.report = result;
    state.candidates = Array.isArray(result.candidates) ? result.candidates : [];
    state.selected.clear();
    ui.pageContext.textContent = getTabContext(tab, result);
    renderCounts();
    renderCandidates();
    setStatus("扫描完成：发现 " + result.totalOccurrences + " 次资源，去重后 " + result.uniqueCount + " 个候选。", "success");
  } catch (error) {
    state.report = null;
    state.candidates = [];
    state.selected.clear();
    renderCounts();
    renderCandidates();
    setStatus(error instanceof Error ? error.message : "扫描失败。", "error");
  } finally {
    setBusy(false);
  }
}

async function saveSelectedImages() {
  const selectedCandidates = state.candidates.filter((candidate) => state.selected.has(candidate.absoluteUrl));
  if (selectedCandidates.length === 0) {
    setStatus("请先勾选至少一张图片。", "error");
    return;
  }

  setBusy(true);
  let completed = 0;
  let failed = 0;
  let unconfirmed = 0;
  const failures = [];
  const datePath = getLocalDatePath();

  try {
    for (let index = 0; index < selectedCandidates.length; index += 1) {
      const candidate = selectedCandidates[index];
      setStatus("正在保存 " + (index + 1) + "/" + selectedCandidates.length + "……");
      const filename = buildDownloadFilename(candidate, index, datePath);

      try {
        const downloadId = await startDownload({
          url: candidate.absoluteUrl,
          filename,
          conflictAction: "uniquify",
          saveAs: false
        });
        const item = await waitForDownload(downloadId);
        if (item && item.state === "complete") {
          completed += 1;
        } else if (item && item.state === "interrupted") {
          failed += 1;
          failures.push(filename + "：" + (item.error || "下载被中断"));
        } else {
          unconfirmed += 1;
          failures.push(filename + "：已发起但未能确认最终下载状态");
        }
      } catch (error) {
        failed += 1;
        failures.push(filename + "：" + (error instanceof Error ? error.message : "下载请求失败"));
      }
    }
  } finally {
    setBusy(false);
  }

  const summary = "保存完成：成功 " + completed + "，失败 " + failed + "，状态未确认 " + unconfirmed + "。";
  if (failures.length > 0) {
    setStatus(summary + " 首个问题：" + failures[0], failed > 0 ? "error" : "success");
  } else {
    setStatus(summary, "success");
  }
}

function selectAllVisible() {
  getVisibleCandidates().forEach((candidate) => state.selected.add(candidate.absoluteUrl));
  renderCandidates();
}

function clearSelection() {
  state.selected.clear();
  renderCandidates();
}

function selectNonSuspicious() {
  state.selected.clear();
  state.candidates
    .filter((candidate) => !candidate.suspicious)
    .forEach((candidate) => state.selected.add(candidate.absoluteUrl));
  renderCandidates();
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs && tabs.length > 0 ? tabs[0] : null;
}

function getTabContext(tab, report) {
  if (report && report.pageTitle) {
    return report.pageTitle + (report.pageHost ? " · " + report.pageHost : "");
  }
  if (tab && tab.title) {
    return tab.title;
  }
  return tab && tab.url ? tab.url : "当前活动页面";
}

function isRestrictedPage(url) {
  if (!url) {
    return true;
  }
  return /^(chrome|edge|about|chrome-extension|view-source|devtools):/i.test(url);
}

function setBusy(isBusy) {
  ui.scanButton.disabled = isBusy;
  ui.saveButton.disabled = isBusy || state.selected.size === 0;
  ui.selectAllButton.disabled = isBusy || state.candidates.length === 0;
  ui.clearAllButton.disabled = isBusy || state.candidates.length === 0;
  ui.selectUsefulButton.disabled = isBusy || state.candidates.length === 0;
}

function updateControls() {
  const hasCandidates = state.candidates.length > 0;
  ui.saveButton.disabled = state.selected.size === 0;
  ui.selectAllButton.disabled = !hasCandidates;
  ui.clearAllButton.disabled = !hasCandidates;
  ui.selectUsefulButton.disabled = !hasCandidates;
}

function setStatus(message, type) {
  ui.statusMessage.textContent = message;
  ui.statusMessage.classList.toggle("is-error", type === "error");
  ui.statusMessage.classList.toggle("is-success", type === "success");
}

function renderCounts() {
  const report = state.report;
  ui.discoveredCount.textContent = report ? String(report.totalOccurrences) : "0";
  ui.uniqueCount.textContent = report ? String(report.uniqueCount) : "0";
  ui.suspiciousCount.textContent = report ? String(report.suspiciousCount) : "0";
  ui.selectedCount.textContent = String(state.selected.size);
}

function getVisibleCandidates() {
  return state.candidates.filter((candidate) => state.showSuspicious || !candidate.suspicious);
}

function renderCandidates() {
  ui.resultGrid.replaceChildren();
  const visibleCandidates = getVisibleCandidates();

  if (visibleCandidates.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = state.candidates.length > 0
      ? "当前筛选已隐藏全部候选。"
      : "尚未扫描。候选图片会在这里展示。";
    ui.resultGrid.appendChild(empty);
    renderCounts();
    updateControls();
    return;
  }

  const fragment = document.createDocumentFragment();
  visibleCandidates.forEach((candidate) => {
    fragment.appendChild(createCandidateCard(candidate));
  });
  ui.resultGrid.appendChild(fragment);
  renderCounts();
  updateControls();
}

function createCandidateCard(candidate) {
  const card = document.createElement("article");
  card.className = "candidate-card" + (candidate.suspicious ? " is-suspicious" : "");
  card.title = candidate.absoluteUrl;

  const header = document.createElement("div");
  header.className = "candidate-header";

  const checkbox = document.createElement("input");
  checkbox.className = "candidate-check";
  checkbox.type = "checkbox";
  checkbox.checked = state.selected.has(candidate.absoluteUrl);
  checkbox.setAttribute("aria-label", "选择此图片");
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
      state.selected.add(candidate.absoluteUrl);
    } else {
      state.selected.delete(candidate.absoluteUrl);
    }
    renderCounts();
    updateControls();
  });

  const badge = document.createElement("span");
  badge.className = "candidate-badge";
  badge.textContent = candidate.suspicious ? "疑似无意义" : candidate.sourceType;
  header.append(checkbox, badge);

  const thumbWrap = document.createElement("div");
  thumbWrap.className = "thumb-wrap";
  const fallback = document.createElement("span");
  fallback.className = "thumb-fallback";
  fallback.textContent = candidate.previewSupported ? "预览加载失败" : "此协议不保证可预览";
  fallback.hidden = true;
  thumbWrap.appendChild(fallback);

  if (candidate.previewSupported) {
    const image = document.createElement("img");
    image.src = candidate.absoluteUrl;
    image.alt = candidate.alt || "图片候选";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => {
      image.hidden = true;
      fallback.hidden = false;
    });
    thumbWrap.insertBefore(image, fallback);
  } else {
    fallback.hidden = false;
  }

  const meta = document.createElement("p");
  meta.className = "candidate-meta";
  meta.textContent = formatCandidateMeta(candidate);

  card.append(header, thumbWrap, meta);
  if (candidate.suspicious && candidate.suspiciousReasons.length > 0) {
    const reason = document.createElement("p");
    reason.className = "candidate-reason";
    reason.textContent = candidate.suspiciousReasons.join("、");
    card.appendChild(reason);
  }
  return card;
}

function formatCandidateMeta(candidate) {
  const dimensions = formatDimensions(candidate);
  const occurrence = "出现 " + candidate.occurrenceCount + " 次";
  const sourceCount = "来源 " + candidate.sources.length + " 个";
  const download = candidate.downloadPossible ? "可尝试下载" : "不保证可下载";
  return [dimensions, occurrence, sourceCount, download].filter(Boolean).join(" · ");
}

function formatDimensions(candidate) {
  const width = candidate.renderedWidth || candidate.naturalWidth;
  const height = candidate.renderedHeight || candidate.naturalHeight;
  return width && height ? width + "×" + height : "尺寸未知";
}

function getLocalDatePath() {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function buildDownloadFilename(candidate, index, datePath) {
  const fallbackStem = "image";
  let originalName = "";
  let pathname = "";

  try {
    const url = new URL(candidate.absoluteUrl);
    pathname = url.pathname;
    originalName = decodeURIComponent(pathname.split("/").pop() || "");
  } catch (error) {
    originalName = "";
  }

  const safeName = sanitizeFilename(originalName || fallbackStem);
  const extension = getReliableExtension(safeName) || getReliableExtension(pathname);
  const stem = sanitizeFilename(extension ? safeName.slice(0, -extension.length) : safeName) || fallbackStem;
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const suffix = "_" + timestamp + "_" + String(index + 1);
  return "competitor-images/" + datePath + "/" + stem + suffix + extension;
}

function sanitizeFilename(value) {
  const cleaned = String(value || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "");
  if (!cleaned || /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(cleaned)) {
    return "image";
  }
  return cleaned.slice(0, 100);
}

function getReliableExtension(value) {
  const match = String(value || "").match(/\.([a-z0-9]{1,5})$/i);
  if (!match) {
    return "";
  }
  const extension = match[1].toLowerCase();
  return /^(avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp)$/.test(extension) ? "." + extension : "";
}

function startDownload(options) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download(options, (downloadId) => {
      const runtimeError = chrome.runtime.lastError;
      if (runtimeError) {
        reject(new Error(runtimeError.message));
        return;
      }
      resolve(downloadId);
    });
  });
}

function searchDownload(downloadId) {
  return new Promise((resolve, reject) => {
    chrome.downloads.search({ id: downloadId }, (items) => {
      const runtimeError = chrome.runtime.lastError;
      if (runtimeError) {
        reject(new Error(runtimeError.message));
        return;
      }
      resolve(items && items.length > 0 ? items[0] : null);
    });
  });
}

async function waitForDownload(downloadId) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const item = await searchDownload(downloadId);
      if (item && item.state !== "in_progress") {
        return item;
      }
    } catch (error) {
      return { state: "unknown", error: error.message };
    }
    await new Promise((resolve) => window.setTimeout(resolve, 250));
  }
  return { state: "unknown", error: "等待下载状态超时" };
}

function discoverPageImages() {
  const candidates = new Map();
  const lazyAttributeNames = new Set([
    "data-src",
    "data-original",
    "data-lazy",
    "data-lazy-src",
    "data-ks-lazyload",
    "data-lazyload"
  ]);
  const imageExtensions = /(?:avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp)(?:[?#]|$)/i;
  const allowedProtocols = new Set(["http:", "https:", "data:", "blob:", "file:"]);

  function toFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
  }

  function readAttribute(element, name) {
    return element && typeof element.getAttribute === "function"
      ? element.getAttribute(name)
      : null;
  }

  function elementMetadata(element) {
    const tagName = element && element.tagName ? element.tagName.toLowerCase() : "document";
    const rect = element && typeof element.getBoundingClientRect === "function"
      ? element.getBoundingClientRect()
      : null;
    return {
      tagName,
      alt: readAttribute(element, "alt"),
      title: readAttribute(element, "title"),
      ariaLabel: readAttribute(element, "aria-label"),
      naturalWidth: element && "naturalWidth" in element ? toFiniteNumber(element.naturalWidth) : null,
      naturalHeight: element && "naturalHeight" in element ? toFiniteNumber(element.naturalHeight) : null,
      renderedWidth: rect ? toFiniteNumber(rect.width) : null,
      renderedHeight: rect ? toFiniteNumber(rect.height) : null
    };
  }

  function resolveUrl(rawValue) {
    const raw = String(rawValue || "").trim();
    if (!raw) {
      return null;
    }
    let url;
    try {
      url = new URL(raw, document.baseURI);
    } catch (error) {
      return null;
    }
    if (!allowedProtocols.has(url.protocol)) {
      return null;
    }
    if (url.protocol === "data:" && !/^data:image\//i.test(url.href)) {
      return null;
    }
    return url;
  }

  function looksLikeImageValue(rawValue, force) {
    const value = String(rawValue || "").trim();
    if (!value) {
      return false;
    }
    if (force || /^data:image\//i.test(value) || /^(?:blob:|https?:|file:|\/\/|\/|\.{1,2}\/)/i.test(value)) {
      return true;
    }
    return imageExtensions.test(value) || /(?:image|img|photo|picture|avatar|thumbnail|original|lazy|zoom|big)/i.test(value);
  }

  function splitSrcset(value) {
    return String(value || "")
      .trim()
      .split(/,\s*(?=(?:https?:|\/\/|\/|\.{1,2}\/|data:|blob:))/i)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => item.split(/\s+/)[0])
      .filter(Boolean);
  }

  function extractCssUrls(value) {
    const urls = [];
    const pattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi;
    let match;
    while ((match = pattern.exec(String(value || "")) !== null)) {
      const raw = match[1] || match[2] || match[3] || "";
      if (raw.trim()) {
        urls.push(raw.trim());
      }
    }
    return urls;
  }

  function isPreviewSupported(url) {
    return ["http:", "https:", "data:", "blob:"].includes(url.protocol);
  }

  function isDownloadPossible(url) {
    return ["http:", "https:", "data:", "blob:", "file:"].includes(url.protocol);
  }

  function addCandidate(rawValue, sourceType, element, attributeName, scope, force) {
    if (!looksLikeImageValue(rawValue, force)) {
      return;
    }
    const url = resolveUrl(rawValue);
    if (!url) {
      return;
    }

    const metadata = elementMetadata(element);
    const source = {
      sourceType,
      tagName: metadata.tagName,
      attributeName: attributeName || null,
      rawValue: String(rawValue).trim(),
      scope
    };
    const existing = candidates.get(url.href);

    if (existing) {
      existing.occurrenceCount += 1;
      if (!existing.alt && metadata.alt) {
        existing.alt = metadata.alt;
      }
      if (!existing.title && metadata.title) {
        existing.title = metadata.title;
      }
      if (!existing.ariaLabel && metadata.ariaLabel) {
        existing.ariaLabel = metadata.ariaLabel;
      }
      existing.naturalWidth = Math.max(existing.naturalWidth || 0, metadata.naturalWidth || 0) || null;
      existing.naturalHeight = Math.max(existing.naturalHeight || 0, metadata.naturalHeight || 0) || null;
      existing.renderedWidth = Math.max(existing.renderedWidth || 0, metadata.renderedWidth || 0) || null;
      existing.renderedHeight = Math.max(existing.renderedHeight || 0, metadata.renderedHeight || 0) || null;
      const sourceKey = JSON.stringify(source);
      if (!existing.sources.some((item) => JSON.stringify(item) === sourceKey)) {
        existing.sources.push(source);
      }
      return;
    }

    candidates.set(url.href, {
      absoluteUrl: url.href,
      rawValue: String(rawValue).trim(),
      sourceType,
      tagName: metadata.tagName,
      attributeName: attributeName || null,
      alt: metadata.alt,
      title: metadata.title,
      ariaLabel: metadata.ariaLabel,
      naturalWidth: metadata.naturalWidth,
      naturalHeight: metadata.naturalHeight,
      renderedWidth: metadata.renderedWidth,
      renderedHeight: metadata.renderedHeight,
      occurrenceCount: 1,
      suspicious: false,
      suspiciousReasons: [],
      previewSupported: isPreviewSupported(url),
      downloadPossible: isDownloadPossible(url),
      scope,
      sources: [source]
    });
  }

  function addSrcset(value, sourceType, element, attributeName, scope) {
    splitSrcset(value).forEach((rawValue) => {
      addCandidate(rawValue, sourceType, element, attributeName, scope, true);
    });
  }

  function inspectElement(element, scope) {
    const tagName = element && element.tagName ? element.tagName.toLowerCase() : "";
    if (!tagName) {
      return;
    }

    if (tagName === "img") {
      addCandidate(readAttribute(element, "src"), "img-src", element, "src", scope, true);
      addCandidate(element.currentSrc, "img-currentSrc", element, "currentSrc", scope, true);
      addSrcset(readAttribute(element, "srcset"), "img-srcset", element, "srcset", scope);
    }

    if (tagName === "source") {
      addSrcset(readAttribute(element, "srcset"), "picture-source-srcset", element, "srcset", scope);
    }

    if (tagName === "video") {
      addCandidate(readAttribute(element, "poster"), "video-poster", element, "poster", scope, true);
    }

    if (tagName === "image") {
      addCandidate(readAttribute(element, "href"), "svg-image-href", element, "href", scope, true);
      addCandidate(readAttribute(element, "xlink:href"), "svg-image-xlink:href", element, "xlink:href", scope, true);
      try {
        addCandidate(element.getAttributeNS("http://www.w3.org/1999/xlink", "href"), "svg-image-xlink:href", element, "xlink:href", scope, true);
      } catch (error) {
        // Some SVG implementations do not expose getAttributeNS.
      }
    }

    if (tagName === "meta") {
      const property = (readAttribute(element, "property") || "").toLowerCase();
      const name = (readAttribute(element, "name") || "").toLowerCase();
      if (property === "og:image") {
        addCandidate(readAttribute(element, "content"), "meta-og:image", element, "content", scope, true);
      }
      if (name === "twitter:image") {
        addCandidate(readAttribute(element, "content"), "meta-twitter:image", element, "content", scope, true);
      }
    }

    if (element.attributes) {
      Array.from(element.attributes).forEach((attribute) => {
        const attributeName = attribute.name.toLowerCase();
        if (!attributeName.startsWith("data-")) {
          return;
        }
        if (attributeName === "data-srcset") {
          addSrcset(attribute.value, "lazy-data-srcset", element, attribute.name, scope);
          return;
        }
        if (lazyAttributeNames.has(attributeName) || /(?:src|image|original|lazy|zoom|big)/i.test(attributeName)) {
          addCandidate(attribute.value, "lazy-data-attribute", element, attribute.name, scope, false);
        }
      });
    }

    try {
      const computedStyle = window.getComputedStyle(element);
      extractCssUrls(computedStyle.backgroundImage).forEach((rawValue) => {
        addCandidate(rawValue, "css-background", element, "background-image", scope, true);
      });
      extractCssUrls(window.getComputedStyle(element, "::before").backgroundImage).forEach((rawValue) => {
        addCandidate(rawValue, "pseudo-before", element, "::before background-image", scope, true);
      });
      extractCssUrls(window.getComputedStyle(element, "::after").backgroundImage).forEach((rawValue) => {
        addCandidate(rawValue, "pseudo-after", element, "::after background-image", scope, true);
      });
    } catch (error) {
      // Computed style is not available for every document node.
    }
  }

  function scanRoot(root, scope) {
    if (!root || typeof root.querySelectorAll !== "function") {
      return;
    }
    Array.from(root.querySelectorAll("*")).forEach((element) => {
      inspectElement(element, scope);
      if (element.shadowRoot) {
        scanRoot(element.shadowRoot, "open-shadow-root");
      }
    });
  }

  scanRoot(document, "document");
  const resultCandidates = Array.from(candidates.values());

  return {
    pageTitle: document.title || "",
    pageUrl: location.href,
    pageHost: location.host || "",
    totalOccurrences: resultCandidates.reduce((total, candidate) => total + candidate.occurrenceCount, 0),
    uniqueCount: resultCandidates.length,
    suspiciousCount: resultCandidates.filter((candidate) => candidate.suspicious).length,
    candidates: resultCandidates
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    classifyCandidate,
    classifyReport,
    discoverPageImages,
    getEffectiveDimension
  };
}
