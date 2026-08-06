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
      status: "点击扫描当前页面开始。",
      statusType: "",
      warnings: []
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

  function createSidebar(documentRef, chromeApi = root.chrome) {
    const state = createSidebarState();
    state.showSuspicious = false;
    state.platform = getInitialPlatform();
    const registry = adaptersApi.createAdapterRegistry(taobaoApi?.adapter ? [taobaoApi.adapter] : []);
    const ui = {};

    const style = documentRef.createElement("style");
    style.textContent = `
      :host { all: initial; }
      * { box-sizing: border-box; }
      .shell { position: fixed; top: 6vh; right: 24px; display: flex; width: min(1100px, calc(100vw - 48px)); height: min(86vh, 820px); min-height: 520px; color: #17323c; font: 13px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; pointer-events: none; }
      .shell.is-collapsed { width: 54px; height: auto; min-height: 0; }
      .panel { display: flex; min-width: 0; flex: 1; flex-direction: column; overflow: hidden; border: 1px solid #cbd9dc; border-radius: 18px; background: #f7fbfb; box-shadow: 0 18px 54px rgba(26, 58, 67, .24); pointer-events: auto; }
      .shell.is-collapsed .panel { display: none; }
      .handle { align-self: flex-start; min-width: 54px; min-height: 44px; padding: 0 10px; border: 1px solid #cbd9dc; border-radius: 14px 0 0 14px; color: #fff; background: #167d8d; cursor: pointer; font: inherit; font-weight: 700; pointer-events: auto; }
      .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 20px 24px 16px; border-bottom: 1px solid #dce7e8; background: #fff; }
      .title { margin: 0; color: #102a33; font-size: 22px; letter-spacing: -.03em; }
      .subtle { margin: 4px 0 0; color: #60737c; font-size: 12px; }
      .header-actions, .toolbar { display: flex; flex-wrap: wrap; gap: 8px; }
      button, select, input { font: inherit; }
      button { min-height: 34px; padding: 0 12px; border: 0; border-radius: 9px; color: #245a68; background: #dceff1; cursor: pointer; font-size: 12px; font-weight: 700; }
      button.primary { color: #fff; background: #167d8d; }
      button.accent { color: #fff; background: #d2763f; }
      button:disabled { cursor: not-allowed; opacity: .45; }
      button:focus-visible, select:focus-visible, input:focus-visible { outline: 3px solid rgba(22, 125, 141, .3); outline-offset: 2px; }
      .workspace { display: grid; min-height: 0; flex: 1; grid-template-columns: minmax(0, 1fr) 280px; }
      .results { min-width: 0; overflow: auto; padding: 18px 20px 88px; }
      .results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .results-heading h3, .filter-panel h3 { margin: 0; color: #17323c; font-size: 15px; }
      .group { margin-bottom: 20px; }
      .group-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
      .group-heading label { display: inline-flex; align-items: center; gap: 7px; color: #385761; font-weight: 800; }
      .group-count { color: #71838a; font-size: 11px; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
      .card { min-width: 0; padding: 9px; border: 1px solid #dce7e8; border-radius: 12px; background: #fff; }
      .card.is-low-quality { border-color: #e8c49b; background: #fffaf3; }
      .card-head { display: flex; align-items: flex-start; gap: 7px; }
      .card-head label { min-width: 0; flex: 1; color: #60737c; font-size: 10px; }
      .thumb { display: grid; height: 122px; margin-top: 8px; place-items: center; overflow: hidden; border-radius: 8px; background: #eef3f4; }
      .thumb img { width: 100%; height: 100%; object-fit: contain; }
      .thumb-fallback { padding: 8px; color: #7b8c92; font-size: 10px; text-align: center; }
      .card-meta, .card-reason { margin: 7px 0 0; color: #60737c; font-size: 10px; line-height: 1.45; }
      .card-reason { color: #a45b27; }
      .empty { padding: 38px 16px; border: 1px dashed #c8d5d8; border-radius: 12px; color: #7b8c92; text-align: center; }
      .filter-panel { min-width: 0; overflow: auto; padding: 18px; border-left: 1px solid #dce7e8; background: #fff; }
      .filter-panel h3 { margin-bottom: 14px; }
      .filter-field { display: grid; gap: 5px; margin-bottom: 12px; color: #51666e; font-size: 11px; font-weight: 700; }
      .filter-field input[type=number], .filter-field select { width: 100%; min-height: 32px; padding: 0 8px; border: 1px solid #cbd9dc; border-radius: 8px; color: #17323c; background: #fff; }
      .check-field { display: flex; align-items: center; gap: 7px; margin: 14px 0; color: #51666e; font-size: 11px; }
      .filter-divider { margin: 16px 0; border: 0; border-top: 1px solid #dce7e8; }
      .warning { margin: 0 0 12px; color: #a45b27; font-size: 11px; }
      .footer { position: absolute; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 20px; border-top: 1px solid #dce7e8; background: rgba(255, 255, 255, .96); pointer-events: auto; }
      .selection-status { color: #385761; font-size: 12px; font-weight: 800; }
      .status { min-width: 0; min-height: 18px; flex: 1; margin: 0; color: #60737c; font-size: 11px; }
      .status.error { color: #b04738; }
      .status.success { color: #257056; }
      @media (max-width: 760px) { .shell { top: 3vh; right: 10px; width: calc(100vw - 20px); height: 92vh; } .workspace { grid-template-columns: 1fr; overflow: auto; } .results { overflow: visible; padding-bottom: 20px; } .filter-panel { border-top: 1px solid #dce7e8; border-left: 0; } .footer { position: sticky; } }
    `;

    const shell = documentRef.createElement("div");
    shell.className = "shell";
    const panel = documentRef.createElement("section");
    panel.className = "panel";
    panel.setAttribute("aria-label", "图片工作台");
    const handle = documentRef.createElement("button");
    handle.className = "handle";
    handle.type = "button";
    shell.append(handle, panel);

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

    const footer = element("footer");
    footer.className = "footer";
    ui.selectionStatus = element("span", "已选择 0 张");
    ui.status = element("p", state.status);
    ui.status.className = "status";
    ui.save = element("button", "保存选中图片");
    ui.save.className = "accent";
    footer.append(ui.selectionStatus, ui.status, ui.save);
    panel.append(header, workspace, footer);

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

    function setOpen(isOpen) {
      state.open = Boolean(isOpen);
      shell.classList.toggle("is-collapsed", !state.open);
      handle.textContent = state.open ? "收起" : "展开";
      handle.setAttribute("aria-label", state.open ? "收起图片工作台" : "展开图片工作台");
      panel.setAttribute("aria-hidden", String(!state.open));
    }

    function renderCandidate(candidate) {
      const card = element("article");
      card.className = "card" + (candidate.suspicious ? " is-low-quality" : "");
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
      return card;
    }

    function renderGroup(category, candidates) {
      const group = element("section");
      group.className = "group";
      const headingRow = element("div");
      headingRow.className = "group-heading";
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
      ui.platform.textContent = "当前平台：" + (state.platform.platform || platformApi.UNKNOWN_PLATFORM);
      ui.mode.textContent = state.report
        ? (state.mode === core.GENERIC_FALLBACK ? "当前模式：通用发现" : "当前模式：淘宝页面适配")
        : "当前模式：等待扫描";
      ui.warning.textContent = state.warnings.join(" ");
      ui.status.textContent = state.status;
      ui.status.className = "status" + (state.statusType ? " " + state.statusType : "");
      ui.selectionStatus.textContent = "已选择 " + state.selected.size + " 张";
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
      state.busy = true;
      state.warnings = [];
      setStatus(state, "正在扫描当前页面……");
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
        setStatus(state, "扫描完成，已整理图片结果。", "success");
      } catch (error) {
        state.report = null;
        state.candidates = [];
        state.selected.clear();
        setStatus(state, error instanceof Error ? error.message : "扫描失败。", "error");
      } finally {
        state.busy = false;
        render();
      }
    }

    async function save() {
      const selected = state.candidates.filter((candidate) => state.selected.has(candidate.absoluteUrl));
      if (selected.length === 0) {
        setStatus(state, "请先勾选至少一张图片。", "error");
        render();
        return;
      }
      if (!chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
        setStatus(state, "当前扩展上下文不支持下载消息。", "error");
        render();
        return;
      }
      state.busy = true;
      setStatus(state, "正在请求保存 " + selected.length + " 张图片……");
      render();
      try {
        const message = {
          type: core.DOWNLOAD_MESSAGE_TYPE,
          candidates: selected.map((candidate, index) => ({
            absoluteUrl: candidate.absoluteUrl,
            filename: core.buildDownloadFilename(candidate, index)
          }))
        };
        const response = await chromeApi.runtime.sendMessage(message);
        if (!response || response.ok !== true) {
          throw new Error(response?.error || "下载请求未被确认。");
        }
        const type = response.failedCount > 0 ? "error" : "success";
        setStatus(state, "保存完成：成功 " + response.successCount + "，失败 " + response.failedCount + "，状态未确认 " + response.unconfirmedCount + "。", type);
      } catch (error) {
        setStatus(state, error instanceof Error ? error.message : "保存失败。", "error");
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
    refreshFilterOptions();
    setOpen(true);
    render();

    return {
      close: () => setOpen(false),
      getState: () => state,
      mount: (hostRoot) => hostRoot.append(style, shell),
      open: () => setOpen(true),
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
    HOST_ID,
    clearSelection,
    createSidebar,
    createSidebarState,
    ensureHost,
    filterCandidates: getVisibleCandidates,
    getVisibleCandidates,
    getInitialPlatform,
    groupCandidates,
    normalizeWorkbenchReport,
    resetFilters,
    selectAllVisible,
    selectGroup,
    selectNonSuspicious,
    setStatus,
    toggleCandidate
  };
});
