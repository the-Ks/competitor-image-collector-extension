(function attachProject012Sidebar(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Sidebar = api;
    if (root.document && root.document.documentElement) {
      api.ensureHost(root.document);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : root.Project012Core;
  const platformApi = typeof module !== "undefined" && module.exports
    ? require("./platform.js")
    : root.Project012Platform;
  const adaptersApi = typeof module !== "undefined" && module.exports
    ? require("./adapters.js")
    : root.Project012Adapters;
  const taobaoApi = typeof module !== "undefined" && module.exports
    ? require("./taobao-adapter.js")
    : root.Project012TaobaoAdapter;

  const HOST_ID = "project-012-ecommerce-sidebar-host";
  const INSTANCE_KEY = "__project012SidebarInstance";
  const CATEGORY = core.IMAGE_CATEGORIES;
  const CATEGORY_LABELS = Object.freeze({
    [CATEGORY.MAIN]: "主图",
    [CATEGORY.DETAIL]: "详情图",
    [CATEGORY.OTHER]: "其他 / 未分类"
  });
  const CATEGORY_ORDER = [CATEGORY.MAIN, CATEGORY.DETAIL, CATEGORY.OTHER];
  const WORKBENCH_MIN_WIDTH = 320;
  const WORKBENCH_MAX_WIDTH = 900;
  const WORKBENCH_DEFAULT_RATIO = 0.48;

  function clampWorkbenchWidth(value, viewportWidth = 1280) {
    const numeric = Number(value);
    const viewportMax = Math.max(WORKBENCH_MIN_WIDTH, viewportWidth <= 760 ? viewportWidth - 8 : viewportWidth - 12);
    const max = Math.min(WORKBENCH_MAX_WIDTH, viewportMax);
    return Math.round(Math.min(max, Math.max(WORKBENCH_MIN_WIDTH, Number.isFinite(numeric) ? numeric : WORKBENCH_MIN_WIDTH)));
  }

  function getDefaultWorkbenchWidth(viewportWidth = 1280) {
    if (viewportWidth <= 760) {
      return Math.max(WORKBENCH_MIN_WIDTH, viewportWidth - 8);
    }
    const max = Math.min(WORKBENCH_MAX_WIDTH, Math.max(WORKBENCH_MIN_WIDTH, viewportWidth - 12));
    return clampWorkbenchWidth(Math.round(viewportWidth * WORKBENCH_DEFAULT_RATIO), viewportWidth) || max;
  }

  function getClassificationPriority(source) {
    if (source === "MANUAL") {
      return 3;
    }
    if (source && (source === "adapter-dom-evidence" || source.includes("adapter") || source.includes("taobao") || source.includes("tmall"))) {
      return 2;
    }
    return 1;
  }

  function createSidebarState() {
    return {
      busy: false,
      candidates: [],
      filters: {
        category: "ALL",
        minWidth: "",
        minHeight: "",
        format: "ALL",
        hostname: "ALL",
        selection: "ALL"
      },
      mode: core.GENERIC_FALLBACK,
      open: true,
      platform: { platform: platformApi.UNKNOWN_PLATFORM, hostname: "" },
      report: null,
      selected: new Set(),
      showSuspicious: true,
      draggingUrl: null,
      status: "点击扫描当前页面开始。",
      statusType: "",
      warnings: [],
      noticeTimer: null
    };
  }

  function getCandidateWidth(candidate) {
    return core.getEffectiveDimension(candidate.width, core.getEffectiveDimension(candidate.naturalWidth, candidate.renderedWidth));
  }

  function getCandidateHeight(candidate) {
    return core.getEffectiveDimension(candidate.height, core.getEffectiveDimension(candidate.naturalHeight, candidate.renderedHeight));
  }

  function getCandidateFormat(candidate) {
    return candidate.format || core.getCandidateFormat(candidate);
  }

  function getCandidateHostname(candidate) {
    return candidate.hostname || core.getCandidateHostname(candidate) || "UNKNOWN";
  }

  function matchesFilters(state, candidate) {
    const filters = state.filters || {};
    if (!state.showSuspicious && candidate.suspicious) {
      return false;
    }
    if (filters.category && filters.category !== "ALL" && (candidate.category || CATEGORY.OTHER) !== filters.category) {
      return false;
    }
    if (filters.format && filters.format !== "ALL" && getCandidateFormat(candidate) !== filters.format) {
      return false;
    }
    if (filters.hostname && filters.hostname !== "ALL" && getCandidateHostname(candidate) !== filters.hostname) {
      return false;
    }
    if (filters.selection === "SELECTED" && !state.selected.has(candidate.absoluteUrl)) {
      return false;
    }
    if (filters.selection === "UNSELECTED" && state.selected.has(candidate.absoluteUrl)) {
      return false;
    }
    const minWidth = Number(filters.minWidth);
    const minHeight = Number(filters.minHeight);
    if (Number.isFinite(minWidth) && filters.minWidth !== "" && (getCandidateWidth(candidate) || 0) < minWidth) {
      return false;
    }
    if (Number.isFinite(minHeight) && filters.minHeight !== "" && (getCandidateHeight(candidate) || 0) < minHeight) {
      return false;
    }
    return true;
  }

  function getVisibleCandidates(state) {
    return state.candidates.filter((candidate) => matchesFilters(state, candidate));
  }

  function groupCandidates(state, candidates = getVisibleCandidates(state)) {
    const groups = new Map(CATEGORY_ORDER.map((category) => [category, []]));
    candidates.forEach((candidate) => {
      const category = CATEGORY_ORDER.includes(candidate.category) ? candidate.category : CATEGORY.OTHER;
      groups.get(category).push(candidate);
    });
    return groups;
  }

  function selectAllVisible(state) {
    getVisibleCandidates(state).forEach((candidate) => state.selected.add(candidate.absoluteUrl));
  }

  function selectGroup(state, category, checked) {
    getVisibleCandidates(state)
      .filter((candidate) => (candidate.category || CATEGORY.OTHER) === category)
      .forEach((candidate) => {
        if (checked) {
          state.selected.add(candidate.absoluteUrl);
        } else {
          state.selected.delete(candidate.absoluteUrl);
        }
      });
  }

  function clearSelection(state) {
    state.selected.clear();
  }

  function selectNonSuspicious(state) {
    state.selected.clear();
    state.candidates
      .filter((candidate) => !candidate.suspicious)
      .forEach((candidate) => state.selected.add(candidate.absoluteUrl));
  }

  function toggleCandidate(state, absoluteUrl, checked) {
    if (checked) {
      state.selected.add(absoluteUrl);
    } else {
      state.selected.delete(absoluteUrl);
    }
  }

  function moveCandidate(state, absoluteUrl, category) {
    if (!CATEGORY_ORDER.includes(category)) {
      return false;
    }
    const candidate = state.candidates.find((item) => item.absoluteUrl === absoluteUrl);
    if (!candidate) {
      return false;
    }
    const currentPriority = getClassificationPriority(candidate.classificationSource);
    if (currentPriority > getClassificationPriority("MANUAL")) {
      return false;
    }
    candidate.category = category;
    candidate.classificationSource = "MANUAL";
    return true;
  }

  function resetFilters(state) {
    state.filters = {
      category: "ALL",
      minWidth: "",
      minHeight: "",
      format: "ALL",
      hostname: "ALL",
      selection: "ALL"
    };
  }

  function setStatus(state, message, type = "") {
    state.status = message;
    state.statusType = type;
  }

  function getPageUrl() {
    return typeof location !== "undefined" && location.href ? location.href : "";
  }

  function getInitialPlatform(url = getPageUrl()) {
    return platformApi.identifyPlatform(url);
  }

  function normalizeWorkbenchReport(report, collection) {
    const generic = collection.mode === core.GENERIC_FALLBACK;
    return {
      ...report,
      candidates: report.candidates.map((candidate) => core.enrichCandidate(candidate, {
        category: generic ? CATEGORY.OTHER : (candidate.category || CATEGORY.OTHER),
        classificationSource: generic ? "generic-fallback" : (candidate.classificationSource || "adapter"),
        adapterId: generic ? null : (candidate.adapterId || collection.adapterId || null)
      }))
    };
  }

  function createSidebar(documentRef, chromeApi = root.chrome, options = {}) {
    const state = createSidebarState();
    state.showSuspicious = false;
    state.platform = getInitialPlatform();
    state.width = getDefaultWorkbenchWidth(documentRef.defaultView?.innerWidth || root.innerWidth || 1280);
    const registry = adaptersApi.createAdapterRegistry(taobaoApi?.adapter ? [taobaoApi.adapter] : []);
    const tmallAdapter = typeof root.Project012TmallAdapter !== "undefined"
      ? root.Project012TmallAdapter.adapter
      : (typeof module !== "undefined" && module.exports ? require("./tmall-adapter.js").adapter : null);
    if (tmallAdapter) {
      registry.register(tmallAdapter);
    }
    const ui = {};

    const style = documentRef.createElement("style");
    style.textContent = `
      :host { all: initial; }
      * { box-sizing: border-box; }
      .shell { position: fixed; top: 0; right: 0; display: flex; width: clamp(320px, 48vw, 900px); max-width: 100vw; height: 100vh; min-height: 320px; color: #e7f0f2; font: 13px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; pointer-events: none; }
      .shell.is-collapsed { width: 54px !important; height: auto; min-height: 0; top: 45%; }
      .panel { position: relative; display: flex; min-width: 0; flex: 1; flex-direction: column; overflow: hidden; border: 1px solid rgba(158, 205, 211, .32); border-right: 0; border-radius: 16px 0 0 16px; background: rgba(10, 20, 28, .92); box-shadow: -18px 0 54px rgba(0, 0, 0, .34); backdrop-filter: blur(16px); pointer-events: auto; }
      .shell.is-collapsed .panel, .shell.is-collapsed .resize-handle { display: none; }
      .handle { align-self: center; min-width: 54px; min-height: 48px; padding: 0 10px; border: 1px solid rgba(158, 205, 211, .45); border-right: 0; border-radius: 14px 0 0 14px; color: #f6ffff; background: rgba(18, 91, 104, .96); cursor: pointer; font: inherit; font-weight: 700; pointer-events: auto; }
      .shell:not(.is-collapsed) .handle { display: none; }
      .resize-handle { z-index: 2; width: 12px; flex: 0 0 12px; border: 0; border-left: 2px solid rgba(120, 202, 211, .42); background: rgba(10, 20, 28, .32); cursor: col-resize; pointer-events: auto; }
      .resize-handle:hover, .shell.is-resizing .resize-handle { border-left-color: #6dd8e2; background: rgba(70, 170, 183, .42); }
      .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 20px 24px 16px; border-bottom: 1px solid rgba(158, 205, 211, .2); background: rgba(19, 35, 45, .88); }
      .title { margin: 0; color: #f2fbfc; font-size: 22px; letter-spacing: -.03em; }
      .subtle { margin: 4px 0 0; color: #a6c0c5; font-size: 12px; }
      .header-actions, .toolbar { display: flex; flex-wrap: wrap; gap: 8px; }
      button, select, input { font: inherit; }
      button { min-height: 34px; padding: 0 12px; border: 1px solid rgba(158, 205, 211, .2); border-radius: 9px; color: #ccecef; background: rgba(34, 67, 79, .9); cursor: pointer; font-size: 12px; font-weight: 700; transition: background 120ms ease, transform 120ms ease, border-color 120ms ease; }
      button:hover:not(:disabled) { border-color: rgba(109, 216, 226, .7); background: rgba(41, 104, 116, .95); transform: translateY(-1px); }
      button:active:not(:disabled) { transform: translateY(0) scale(.98); }
      button.primary { color: #fff; background: #167d8d; }
      button.accent { color: #fff; background: #b86636; }
      button:disabled { cursor: not-allowed; opacity: .45; }
      button:focus-visible, select:focus-visible, input:focus-visible { outline: 3px solid rgba(109, 216, 226, .55); outline-offset: 2px; }
      .workspace { display: grid; min-height: 0; flex: 1; grid-template-columns: minmax(0, 1fr) 280px; }
      .results { min-width: 0; overflow: auto; padding: 18px 20px 24px; }
      .results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .results-heading h3, .filter-panel h3 { margin: 0; color: #eaf7f8; font-size: 15px; }
      .group { margin-bottom: 20px; }
      .group-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; padding: 8px 10px; border: 1px solid rgba(158, 205, 211, .18); border-radius: 10px; }
      .group-heading.is-drop-target { border-color: #6dd8e2; background: rgba(38, 117, 128, .38); }
      .group-heading label { display: inline-flex; align-items: center; gap: 7px; color: #cdebed; font-weight: 800; }
      .group-count { color: #8eabb1; font-size: 11px; }
      .drop-hint { margin: 0 0 8px; color: #80dbe3; font-size: 10px; }
      .grid { column-width: 150px; column-count: auto; column-gap: 10px; }
      .card { min-width: 0; margin: 0 0 10px; break-inside: avoid; padding: 9px; border: 1px solid rgba(158, 205, 211, .2); border-radius: 12px; background: rgba(24, 43, 53, .78); }
      .card.is-low-quality { border-color: rgba(232, 196, 155, .78); background: rgba(88, 61, 39, .55); }
      .card.is-dragging { opacity: .55; transform: scale(.98); }
      .card-head { display: flex; align-items: flex-start; gap: 7px; }
      .card-head label { min-width: 0; flex: 1; color: #a6c0c5; font-size: 10px; }
      .card-actions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
      .card-actions button { min-height: 26px; padding: 0 7px; font-size: 10px; }
      .thumb { display: grid; min-height: 80px; margin-top: 8px; place-items: center; overflow: hidden; border-radius: 8px; background: rgba(238, 243, 244, .12); }
      .thumb img { display: block; width: 100%; height: auto; max-height: none; object-fit: contain; }
      .thumb-fallback { padding: 12px 8px; color: #a6c0c5; font-size: 10px; text-align: center; }
      .card-meta, .card-reason { margin: 7px 0 0; color: #a6c0c5; font-size: 10px; line-height: 1.45; }
      .card-reason { color: #f0b77e; }
      .empty { padding: 38px 16px; border: 1px dashed rgba(158, 205, 211, .34); border-radius: 12px; color: #8eabb1; text-align: center; }
      .filter-panel { min-width: 0; overflow: auto; padding: 18px; border-left: 1px solid rgba(158, 205, 211, .2); background: rgba(16, 31, 40, .72); }
      .filter-panel h3 { margin-bottom: 14px; }
      .filter-field { display: grid; gap: 5px; margin-bottom: 12px; color: #a6c0c5; font-size: 11px; font-weight: 700; }
      .filter-field input[type=number], .filter-field select { width: 100%; min-height: 32px; padding: 0 8px; border: 1px solid rgba(158, 205, 211, .3); border-radius: 8px; color: #e7f0f2; background: rgba(30, 53, 63, .85); }
      .check-field { display: flex; align-items: center; gap: 7px; margin: 14px 0; color: #a6c0c5; font-size: 11px; }
      .warning { margin: 0 0 12px; color: #f0b77e; font-size: 11px; }
      .notice { position: absolute; z-index: 3; top: 14px; left: 50%; display: flex; align-items: center; gap: 10px; max-width: calc(100% - 28px); padding: 9px 12px; border: 1px solid rgba(109, 216, 226, .48); border-radius: 999px; color: #e8fbfc; background: rgba(19, 65, 75, .95); box-shadow: 0 10px 30px rgba(0, 0, 0, .32); transform: translateX(-50%); pointer-events: auto; animation: notice-in 180ms ease-out; }
      .notice.warning { margin: 0; border-color: rgba(240, 183, 126, .65); color: #ffe7cd; background: rgba(91, 58, 30, .96); }
      .notice.error { margin: 0; border-color: rgba(242, 121, 121, .68); color: #ffe0e0; background: rgba(102, 34, 39, .97); }
      .notice-message { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .notice-close { min-width: 24px; min-height: 24px; padding: 0; border-radius: 50%; }
      .save-bar { justify-content: flex-end; padding: 10px 18px; border-top: 1px solid rgba(158, 205, 211, .2); background: rgba(16, 31, 40, .82); pointer-events: auto; }
      @keyframes notice-in { from { opacity: 0; transform: translate(-50%, -8px); } to { opacity: 1; transform: translate(-50%, 0); } }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
      @media (max-width: 760px) { .shell { width: calc(100vw - 8px); } .workspace { grid-template-columns: 1fr; overflow: auto; } .results { overflow: visible; } .filter-panel { border-top: 1px solid rgba(158, 205, 211, .2); border-left: 0; } }
    `;

    const shell = documentRef.createElement("div");
    shell.className = "shell";
    shell.style.width = state.width + "px";
    const panel = documentRef.createElement("section");
    panel.className = "panel";
    panel.setAttribute("aria-label", "图片工作台");
    const resizeHandle = documentRef.createElement("button");
    resizeHandle.className = "resize-handle";
    resizeHandle.type = "button";
    resizeHandle.setAttribute("aria-label", "调整图片工作台宽度");
    resizeHandle.setAttribute("role", "separator");
    resizeHandle.tabIndex = 0;
    const handle = documentRef.createElement("button");
    handle.className = "handle";
    handle.type = "button";
    handle.textContent = "展开图片工作台";
    shell.append(resizeHandle, panel, handle);

    function element(tag, text) {
      const value = documentRef.createElement(tag);
      if (text !== undefined) {
        value.textContent = text;
      }
      return value;
    }

    const header = element("header");
    header.className = "header";
    const heading = element("div");
    ui.title = element("h2", "图片工作台");
    ui.platform = element("p");
    ui.platform.className = "subtle";
    ui.mode = element("p");
    ui.mode.className = "subtle";
    heading.append(ui.title, ui.platform, ui.mode);
    const headerActions = element("div");
    headerActions.className = "header-actions";
    ui.rescan = element("button", "重新扫描");
    ui.collapse = element("button", "收起");
    headerActions.append(ui.rescan, ui.collapse);
    header.append(heading, headerActions);

    const notice = element("div");
    notice.className = "notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    notice.setAttribute("aria-atomic", "true");
    ui.noticeText = element("span");
    ui.noticeText.className = "notice-message";
    ui.noticeClose = element("button", "×");
    ui.noticeClose.className = "notice-close";
    ui.noticeClose.type = "button";
    ui.noticeClose.setAttribute("aria-label", "关闭通知");
    notice.append(ui.noticeText, ui.noticeClose);
    ui.notice = notice;

    const workspace = element("div");
    workspace.className = "workspace";
    const results = element("section");
    results.className = "results";
    const resultsHeading = element("div");
    resultsHeading.className = "results-heading";
    resultsHeading.appendChild(element("h3", "图片结果"));
    const toolbar = element("div");
    toolbar.className = "toolbar";
    ui.selectAll = element("button", "全选当前结果");
    ui.clearAll = element("button", "清空选择");
    toolbar.append(ui.selectAll, ui.clearAll);
    resultsHeading.appendChild(toolbar);
    ui.warning = element("p");
    ui.warning.className = "warning";
    ui.groups = element("div");
    results.append(resultsHeading, ui.warning, ui.groups);

    const filters = element("aside");
    filters.className = "filter-panel";
    filters.appendChild(element("h3", "筛选"));
    const field = (label, control) => {
      const wrapper = element("label");
      wrapper.className = "filter-field";
      wrapper.append(element("span", label), control);
      return wrapper;
    };
    const select = () => element("select");
    ui.categoryFilter = select();
    ui.formatFilter = select();
    ui.hostnameFilter = select();
    ui.selectionFilter = select();
    ui.minWidth = element("input");
    ui.minWidth.type = "number";
    ui.minWidth.min = "0";
    ui.minWidth.placeholder = "不限";
    ui.minHeight = element("input");
    ui.minHeight.type = "number";
    ui.minHeight.min = "0";
    ui.minHeight.placeholder = "不限";
    filters.append(
      field("图片类型", ui.categoryFilter),
      field("最低宽度", ui.minWidth),
      field("最低高度", ui.minHeight),
      field("图片格式", ui.formatFilter),
      field("来源域名", ui.hostnameFilter),
      field("选择状态", ui.selectionFilter)
    );
    const lowQualityLabel = element("label");
    lowQualityLabel.className = "check-field";
    ui.showSuspicious = documentRef.createElement("input");
    ui.showSuspicious.type = "checkbox";
    ui.showSuspicious.checked = false;
    lowQualityLabel.append(ui.showSuspicious, element("span", "包含低质量图片"));
    ui.reset = element("button", "重置筛选");
    filters.append(lowQualityLabel, ui.reset);
    workspace.append(results, filters);

    ui.save = element("button", "保存选中图片（0）");
    ui.save.className = "accent";
    const saveBar = element("div");
    saveBar.className = "toolbar save-bar";
    saveBar.append(ui.save);
    panel.append(ui.notice, header, workspace, saveBar);

    function option(selectElement, value, label) {
      const item = element("option", label);
      item.value = value;
      selectElement.appendChild(item);
    }

    function setOptions(selectElement, values, allLabel) {
      selectElement.replaceChildren();
      option(selectElement, "ALL", allLabel);
      values.forEach((value) => option(selectElement, value, value));
    }

    function refreshFilterOptions() {
      setOptions(ui.categoryFilter, CATEGORY_ORDER, "全部类型");
      const formats = Array.from(new Set(state.candidates.map(getCandidateFormat).filter(Boolean))).sort();
      const hostnames = Array.from(new Set(state.candidates.map(getCandidateHostname).filter(Boolean))).sort();
      setOptions(ui.formatFilter, formats, "全部格式");
      setOptions(ui.hostnameFilter, hostnames, "全部域名");
      setOptions(ui.selectionFilter, ["SELECTED", "UNSELECTED"], "全部选择状态");
      ui.selectionFilter.querySelectorAll("option").forEach((item) => {
        if (item.value === "SELECTED") item.textContent = "已选择";
        if (item.value === "UNSELECTED") item.textContent = "未选择";
      });
      ui.categoryFilter.value = state.filters.category;
      ui.formatFilter.value = state.filters.format;
      ui.hostnameFilter.value = state.filters.hostname;
      ui.selectionFilter.value = state.filters.selection;
      ui.minWidth.value = state.filters.minWidth;
      ui.minHeight.value = state.filters.minHeight;
    }

    function stopNoticeTimer() {
      if (state.noticeTimer !== null) {
        root.clearTimeout?.(state.noticeTimer);
        state.noticeTimer = null;
      }
    }

    function updateStatus(message, type = "") {
      stopNoticeTimer();
      setStatus(state, message, type);
    }

    function setOpen(isOpen) {
      state.open = Boolean(isOpen);
      shell.classList.toggle("is-collapsed", !state.open);
      handle.textContent = state.open ? "" : "展开图片工作台";
      handle.setAttribute("aria-label", state.open ? "收起图片工作台" : "展开图片工作台");
      panel.setAttribute("aria-hidden", String(!state.open));
    }

    function viewportWidth() {
      return documentRef.defaultView?.innerWidth || root.innerWidth || 1280;
    }

    function applyWidth(value) {
      state.width = clampWorkbenchWidth(value, viewportWidth());
      shell.style.width = state.width + "px";
      resizeHandle.setAttribute("aria-valuemin", String(WORKBENCH_MIN_WIDTH));
      resizeHandle.setAttribute("aria-valuemax", String(Math.min(WORKBENCH_MAX_WIDTH, Math.max(WORKBENCH_MIN_WIDTH, viewportWidth() <= 760 ? viewportWidth() - 8 : viewportWidth() - 12))));
      resizeHandle.setAttribute("aria-valuenow", String(state.width));
    }

    function startResize(event) {
      if (state.busy) {
        return;
      }
      event.preventDefault();
      const startX = Number(event.clientX) || 0;
      const startWidth = state.width;
      shell.classList.add("is-resizing");
      if (documentRef.body?.style) {
        documentRef.body.style.userSelect = "none";
      }
      const move = (moveEvent) => applyWidth(startWidth + startX - (Number(moveEvent.clientX) || 0));
      const end = () => {
        shell.classList.remove("is-resizing");
        if (documentRef.body?.style) {
          documentRef.body.style.userSelect = "";
        }
        documentRef.removeEventListener?.("pointermove", move);
        documentRef.removeEventListener?.("pointerup", end);
      };
      documentRef.addEventListener?.("pointermove", move);
      documentRef.addEventListener?.("pointerup", end, { once: true });
    }

    function renderCandidate(candidate) {
      const card = element("article");
      card.className = "card" + (candidate.suspicious ? " is-low-quality" : "");
      const canManuallyClassify = candidate.category === CATEGORY.OTHER;
      card.draggable = canManuallyClassify;
      if (canManuallyClassify) {
        card.setAttribute("aria-description", "可拖动到主图或详情图，也可使用键盘分类按钮");
        card.addEventListener("dragstart", (event) => {
          state.draggingUrl = candidate.absoluteUrl;
          card.classList.add("is-dragging");
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", candidate.absoluteUrl);
          }
        });
        card.addEventListener("dragend", () => {
          state.draggingUrl = null;
          card.classList.remove("is-dragging");
        });
      }
      const top = element("div");
      top.className = "card-head";
      const checkbox = documentRef.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = state.selected.has(candidate.absoluteUrl);
      checkbox.setAttribute("aria-label", "选择此图片");
      checkbox.addEventListener("change", () => {
        toggleCandidate(state, candidate.absoluteUrl, checkbox.checked);
        render();
      });
      const label = element("label", CATEGORY_LABELS[candidate.category] || CATEGORY_LABELS.OTHER);
      top.append(checkbox, label);
      const thumb = element("div");
      thumb.className = "thumb";
      const fallback = element("span", candidate.previewSupported ? "预览加载失败" : "此协议不保证可预览");
      fallback.className = "thumb-fallback";
      fallback.hidden = true;
      if (candidate.previewSupported) {
        const image = documentRef.createElement("img");
        image.src = candidate.absoluteUrl;
        image.alt = candidate.alt || "图片候选";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => { image.hidden = true; fallback.hidden = false; });
        thumb.append(image, fallback);
      } else {
        fallback.hidden = false;
        thumb.appendChild(fallback);
      }
      const dimensions = getCandidateWidth(candidate) && getCandidateHeight(candidate)
        ? getCandidateWidth(candidate) + "×" + getCandidateHeight(candidate)
        : "尺寸未知";
      const meta = element("p", dimensions + " · " + getCandidateFormat(candidate) + " · " + getCandidateHostname(candidate));
      meta.className = "card-meta";
      card.append(top, thumb, meta);
      if (candidate.suspicious && Array.isArray(candidate.suspiciousReasons) && candidate.suspiciousReasons.length > 0) {
        const reason = element("p", candidate.suspiciousReasons.join("、"));
        reason.className = "card-reason";
        card.appendChild(reason);
      }
      if (canManuallyClassify) {
        const actions = element("div");
        actions.className = "card-actions";
        [CATEGORY.MAIN, CATEGORY.DETAIL].forEach((category) => {
          const action = element("button", "移入" + CATEGORY_LABELS[category]);
          action.type = "button";
          action.addEventListener("click", () => {
            if (moveCandidate(state, candidate.absoluteUrl, category)) {
              updateStatus("已手动移入" + CATEGORY_LABELS[category] + "。", "success");
              render();
            }
          });
          actions.appendChild(action);
        });
        card.appendChild(actions);
      }
      return card;
    }

    function renderGroup(category, candidates) {
      const group = element("section");
      group.className = "group";
      const headingRow = element("div");
      headingRow.className = "group-heading";
      if (category === CATEGORY.MAIN || category === CATEGORY.DETAIL) {
        headingRow.addEventListener("dragover", (event) => {
          if (state.draggingUrl) {
            event.preventDefault();
            headingRow.classList.add("is-drop-target");
          }
        });
        headingRow.addEventListener("dragleave", () => headingRow.classList.remove("is-drop-target"));
        headingRow.addEventListener("drop", (event) => {
          event.preventDefault();
          const absoluteUrl = event.dataTransfer?.getData("text/plain") || state.draggingUrl;
          headingRow.classList.remove("is-drop-target");
          state.draggingUrl = null;
          if (moveCandidate(state, absoluteUrl, category)) {
            updateStatus("已手动移入" + CATEGORY_LABELS[category] + "。", "success");
            render();
          }
        });
      }
      const label = element("label");
      const checkbox = documentRef.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = candidates.length > 0 && candidates.every((candidate) => state.selected.has(candidate.absoluteUrl));
      checkbox.indeterminate = candidates.some((candidate) => state.selected.has(candidate.absoluteUrl)) && !checkbox.checked;
      checkbox.setAttribute("aria-label", "选择" + CATEGORY_LABELS[category]);
      checkbox.addEventListener("change", () => { selectGroup(state, category, checkbox.checked); render(); });
      label.append(checkbox, element("span", CATEGORY_LABELS[category]));
      const count = element("span", String(candidates.length) + " 张");
      count.className = "group-count";
      headingRow.append(label, count);
      group.appendChild(headingRow);
      if (category === CATEGORY.MAIN || category === CATEGORY.DETAIL) {
        group.appendChild(element("p", "释放后移入" + CATEGORY_LABELS[category]));
        group.lastChild.className = "drop-hint";
      }
      if (candidates.length === 0) {
        const empty = element("p", "当前筛选没有结果。");
        empty.className = "empty";
        group.appendChild(empty);
      } else {
        const grid = element("div");
        grid.className = "grid";
        candidates.forEach((candidate) => grid.appendChild(renderCandidate(candidate)));
        group.appendChild(grid);
      }
      return group;
    }

    function render() {
      if (!state.busy && state.status && !state.noticeTimer && (state.statusType === "success" || state.statusType === "warning")) {
        const message = state.status;
        const duration = state.statusType === "warning" ? 3200 : 1800;
        if (typeof root.setTimeout === "function") {
          state.noticeTimer = root.setTimeout(() => {
            state.noticeTimer = null;
            if (!state.busy && state.status === message) {
              setStatus(state, "");
              render();
            }
          }, duration);
        }
      }
      ui.platform.textContent = "当前平台：" + (state.platform.platform || platformApi.UNKNOWN_PLATFORM);
      ui.mode.textContent = state.report
        ? (state.mode === core.GENERIC_FALLBACK
          ? "当前模式：通用发现"
          : "当前模式：" + (state.platform.platform === "TMALL" ? "天猫页面适配" : "淘宝页面适配"))
        : "当前模式：等待扫描";
      ui.warning.textContent = state.warnings.join(" ");
      ui.notice.hidden = !state.status;
      ui.notice.className = "notice" + (state.statusType ? " " + state.statusType : "");
      ui.noticeText.textContent = state.status;
      ui.noticeClose.hidden = state.statusType !== "error";
      ui.notice.setAttribute("aria-live", state.statusType === "error" ? "assertive" : "polite");
      ui.save.textContent = "保存选中图片（" + state.selected.size + "）";
      ui.rescan.disabled = state.busy;
      ui.selectAll.disabled = state.busy || getVisibleCandidates(state).length === 0;
      ui.clearAll.disabled = state.busy || state.selected.size === 0;
      ui.save.disabled = state.busy || state.selected.size === 0;
      ui.showSuspicious.disabled = state.busy || state.candidates.length === 0;
      ui.reset.disabled = state.busy;
      ui.groups.replaceChildren();
      const groups = groupCandidates(state);
      if (state.candidates.length === 0) {
        const empty = element("p", "尚未扫描当前页面。");
        empty.className = "empty";
        ui.groups.appendChild(empty);
      } else {
        CATEGORY_ORDER.forEach((category) => ui.groups.appendChild(renderGroup(category, groups.get(category))));
      }
    }

    async function scan() {
      stopNoticeTimer();
      state.busy = true;
      state.warnings = [];
      updateStatus("正在扫描当前页面……");
      render();
      try {
        const platform = getInitialPlatform();
        const context = {
          pageTitle: documentRef.title || "",
          pageUrl: getPageUrl(),
          platform,
          hostname: platform.hostname,
          document: documentRef
        };
        const collection = await adaptersApi.collectWithFallback(
          context,
          registry,
          () => Promise.resolve(core.discoverPageImages()),
          { enrich: true }
        );
        const report = core.classifyReport(collection.report);
        const normalized = normalizeWorkbenchReport(report, collection);
        state.platform = platform;
        state.mode = collection.mode;
        state.warnings = collection.warnings;
        state.report = normalized;
        state.candidates = normalized.candidates;
        state.selected.clear();
        refreshFilterOptions();
         updateStatus("扫描完成，已整理图片结果。", collection.warnings.length > 0 ? "warning" : "success");
      } catch (error) {
        state.report = null;
        state.candidates = [];
        state.selected.clear();
         updateStatus(error instanceof Error ? error.message : "扫描失败。", "error");
      } finally {
        state.busy = false;
        render();
      }
    }

    async function save() {
      stopNoticeTimer();
      const selected = state.candidates.filter((candidate) => state.selected.has(candidate.absoluteUrl));
      if (selected.length === 0) {
        updateStatus("请先勾选至少一张图片。", "error");
        render();
        return;
      }
      if (!chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
        updateStatus("当前扩展上下文不支持下载消息。", "error");
        render();
        return;
      }
      state.busy = true;
      updateStatus("正在请求保存 " + selected.length + " 张图片……");
      render();
      try {
        const message = {
          type: core.DOWNLOAD_MESSAGE_TYPE,
          candidates: selected.map((candidate, index) => ({
            absoluteUrl: candidate.absoluteUrl,
            filename: core.buildDownloadFilename(candidate, index),
            category: candidate.category,
            classificationSource: candidate.classificationSource
          }))
        };
        const response = await chromeApi.runtime.sendMessage(message);
        if (!response || response.ok !== true) {
          throw new Error(response?.error || "下载请求未被确认。");
        }
        const type = response.failedCount > 0 ? "error" : response.unconfirmedCount > 0 ? "warning" : "success";
        updateStatus("保存完成：成功 " + response.successCount + "，失败 " + response.failedCount + "，状态未确认 " + response.unconfirmedCount + "。", type);
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "保存失败。", "error");
      } finally {
        state.busy = false;
        render();
      }
    }

    function updateFilter(name, value) {
      state.filters[name] = value;
      render();
    }

    handle.addEventListener("click", () => setOpen(!state.open));
    ui.collapse.addEventListener("click", () => setOpen(false));
    resizeHandle.addEventListener("pointerdown", startResize);
    resizeHandle.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 80 : 24;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        applyWidth(state.width + step);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        applyWidth(state.width - step);
      } else if (event.key === "Home") {
        event.preventDefault();
        applyWidth(WORKBENCH_MAX_WIDTH);
      } else if (event.key === "End") {
        event.preventDefault();
        applyWidth(WORKBENCH_MIN_WIDTH);
      }
    });
    ui.noticeClose.addEventListener("click", () => { stopNoticeTimer(); setStatus(state, ""); render(); });
    ui.rescan.addEventListener("click", scan);
    ui.selectAll.addEventListener("click", () => { selectAllVisible(state); render(); });
    ui.clearAll.addEventListener("click", () => { clearSelection(state); render(); });
    ui.showSuspicious.addEventListener("change", () => { state.showSuspicious = ui.showSuspicious.checked; render(); });
    ui.reset.addEventListener("click", () => { resetFilters(state); refreshFilterOptions(); render(); });
    ui.categoryFilter.addEventListener("change", () => updateFilter("category", ui.categoryFilter.value));
    ui.formatFilter.addEventListener("change", () => updateFilter("format", ui.formatFilter.value));
    ui.hostnameFilter.addEventListener("change", () => updateFilter("hostname", ui.hostnameFilter.value));
    ui.selectionFilter.addEventListener("change", () => updateFilter("selection", ui.selectionFilter.value));
    ui.minWidth.addEventListener("input", () => updateFilter("minWidth", ui.minWidth.value));
    ui.minHeight.addEventListener("input", () => updateFilter("minHeight", ui.minHeight.value));
    ui.save.addEventListener("click", save);
    applyWidth(state.width);
    refreshFilterOptions();
    setOpen(true);
    render();

    return {
      close: () => setOpen(false),
      getState: () => state,
      mount: (hostRoot) => hostRoot.append(style, shell),
      open: () => setOpen(true),
      requestScan: () => {
        Promise.resolve().then(scan).catch((error) => {
          updateStatus(error instanceof Error ? error.message : "扫描失败。", "error");
          render();
        });
        return { accepted: true };
      },
      setWidth: applyWidth,
      scan,
      state
    };
  }

  function ensureHost(documentRef = root.document, options = {}) {
    if (!documentRef || !documentRef.documentElement) {
      return null;
    }
    const existing = documentRef.getElementById(HOST_ID);
    if (existing && existing[INSTANCE_KEY]) {
      existing[INSTANCE_KEY].open();
      return existing[INSTANCE_KEY];
    }

    const host = existing || documentRef.createElement("div");
    host.id = HOST_ID;
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.zIndex = "2147483647";
    host.style.pointerEvents = "none";
    if (!existing) {
      documentRef.documentElement.appendChild(host);
    }
    const shadowRoot = host.shadowRoot || host.attachShadow({ mode: "open" });
    const createInstance = typeof options.createInstance === "function"
      ? options.createInstance
      : (documentValue) => createSidebar(documentValue, root.chrome);
    const instance = createInstance(documentRef);
    instance.mount(shadowRoot);
    host[INSTANCE_KEY] = instance;
    return instance;
  }

  return {
    CATEGORY_LABELS,
    CATEGORY_ORDER,
    WORKBENCH_MAX_WIDTH,
    WORKBENCH_MIN_WIDTH,
    clampWorkbenchWidth,
    HOST_ID,
    clearSelection,
    createSidebar,
    createSidebarState,
    ensureHost,
    filterCandidates: getVisibleCandidates,
    getVisibleCandidates,
    getInitialPlatform,
    getClassificationPriority,
    getDefaultWorkbenchWidth,
    groupCandidates,
    moveCandidate,
    normalizeWorkbenchReport,
    resetFilters,
    selectAllVisible,
    selectGroup,
    selectNonSuspicious,
    setStatus,
    toggleCandidate
  };
});
