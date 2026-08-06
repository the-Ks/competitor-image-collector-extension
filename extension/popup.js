const projectCore = typeof module !== "undefined" && module.exports
  ? require("./core.js")
  : globalThis.Project012Core;
const {
  buildDownloadFilename,
  classifyCandidate,
  classifyReport,
  discoverPageImages,
  getEffectiveDimension,
  getLocalDatePath,
  getReliableExtension,
  sanitizeFilename
} = projectCore;

const WORKBENCH_SCRIPT_FILES = Object.freeze([
  "core.js",
  "platform.js",
  "structured-adapter.js",
  "adapters.js",
  "taobao-adapter.js",
  "tmall-adapter.js",
  "sidebar.js"
]);

const state = {
  activeTab: null,
  report: null,
  candidates: [],
  selected: new Set(),
  showSuspicious: false
};

const ui = {};

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", () => {
    ui.scanButton = document.getElementById("scanButton");
    ui.openSidebarButton = document.getElementById("openSidebarButton");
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
    ui.openSidebarButton.addEventListener("click", openSidebar);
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

async function scanCurrentPage() {
  setStatus("正在打开图片工作台……");
  setBusy(true);

  try {
    const tab = await getActiveTab();
    if (!tab || typeof tab.id !== "number") {
      throw new Error("没有可扫描的当前活动页面。");
    }
    if (isRestrictedPage(tab.url)) {
      throw new Error("当前页面不支持打开图片工作台，请打开普通网页后重试。");
    }

    await injectWorkbench(tab, true);
    state.activeTab = tab;
    ui.pageContext.textContent = getTabContext(tab, null);
    setStatus("图片工作台已打开，正在扫描当前页面……", "success");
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

async function openSidebar() {
  setStatus("正在打开图片工作台……");
  setBusy(true);

  try {
    const tab = await getActiveTab();
    if (!tab || typeof tab.id !== "number") {
      throw new Error("没有可注入的当前活动页面。");
    }
    if (isRestrictedPage(tab.url)) {
      throw new Error("当前页面不支持打开图片工作台，请打开普通网页后重试。");
    }

    await injectWorkbench(tab, false);
    state.activeTab = tab;
    ui.pageContext.textContent = getTabContext(tab, null);
    setStatus("图片工作台已打开。", "success");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "图片工作台打开失败。", "error");
  } finally {
    setBusy(false);
  }
}

async function injectWorkbench(tab, scanAfterOpen) {
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: Array.from(WORKBENCH_SCRIPT_FILES)
  });
  if (scanAfterOpen) {
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const instance = globalThis.Project012Sidebar &&
          globalThis.Project012Sidebar.ensureHost(document);
        if (!instance || typeof instance.requestScan !== "function") {
          throw new Error("图片工作台未能初始化。");
        }
        return instance.requestScan();
      }
    });
    const acknowledgement = Array.isArray(result) ? result[0]?.result : result?.result || result;
    if (!acknowledgement || acknowledgement.accepted !== true) {
      throw new Error("图片工作台未确认已接收扫描任务。");
    }
    clearPopupState();
    if (globalThis.window && typeof globalThis.window.close === "function") {
      globalThis.window.close();
    }
    return acknowledgement;
  }
  return { accepted: true };
}

function clearPopupState() {
  state.report = null;
  state.candidates = [];
  state.selected.clear();
  renderCounts();
  if (ui.resultGrid) {
    renderCandidates();
  }
  setStatus("", "");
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
  if (ui.scanButton) ui.scanButton.disabled = isBusy;
  if (ui.openSidebarButton) {
    ui.openSidebarButton.disabled = isBusy;
  }
  if (ui.saveButton) ui.saveButton.disabled = isBusy || state.selected.size === 0;
  if (ui.selectAllButton) ui.selectAllButton.disabled = isBusy || state.candidates.length === 0;
  if (ui.clearAllButton) ui.clearAllButton.disabled = isBusy || state.candidates.length === 0;
  if (ui.selectUsefulButton) ui.selectUsefulButton.disabled = isBusy || state.candidates.length === 0;
}

function updateControls() {
  const hasCandidates = state.candidates.length > 0;
  if (ui.saveButton) ui.saveButton.disabled = state.selected.size === 0;
  if (ui.selectAllButton) ui.selectAllButton.disabled = !hasCandidates;
  if (ui.clearAllButton) ui.clearAllButton.disabled = !hasCandidates;
  if (ui.selectUsefulButton) ui.selectUsefulButton.disabled = !hasCandidates;
}

function setStatus(message, type) {
  if (!ui.statusMessage) return;
  ui.statusMessage.textContent = message;
  ui.statusMessage.classList.toggle("is-error", type === "error");
  ui.statusMessage.classList.toggle("is-success", type === "success");
}

function renderCounts() {
  const report = state.report;
  if (ui.discoveredCount) ui.discoveredCount.textContent = report ? String(report.totalOccurrences) : "0";
  if (ui.uniqueCount) ui.uniqueCount.textContent = report ? String(report.uniqueCount) : "0";
  if (ui.suspiciousCount) ui.suspiciousCount.textContent = report ? String(report.suspiciousCount) : "0";
  if (ui.selectedCount) ui.selectedCount.textContent = String(state.selected.size);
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
  badge.textContent = candidate.suspicious ? "低质量图片" : (candidate.category || "图片");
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
  const format = candidate.format || projectCore.getCandidateFormat(candidate);
  const hostname = candidate.hostname || projectCore.getCandidateHostname(candidate);
  return [dimensions, format, hostname].filter(Boolean).join(" · ");
}

function formatDimensions(candidate) {
  const width = candidate.renderedWidth || candidate.naturalWidth;
  const height = candidate.renderedHeight || candidate.naturalHeight;
  return width && height ? width + "×" + height : "尺寸未知";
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

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    ...projectCore,
    classifyCandidate,
    classifyReport,
    discoverPageImages,
    getEffectiveDimension,
    getReliableExtension,
    sanitizeFilename,
    WORKBENCH_SCRIPT_FILES,
    getWorkbenchScriptFiles: () => Array.from(WORKBENCH_SCRIPT_FILES),
    injectWorkbench,
    isRestrictedPage,
    state
  };
}
