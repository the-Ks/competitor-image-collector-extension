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

  const HOST_ID = "project-012-ecommerce-sidebar-host";
  const INSTANCE_KEY = "__project012SidebarInstance";

  function createSidebarState() {
    return {
      busy: false,
      candidates: [],
      mode: core.GENERIC_FALLBACK,
      open: true,
      platform: { platform: platformApi.UNKNOWN_PLATFORM, hostname: "" },
      report: null,
      selected: new Set(),
      showSuspicious: true,
      status: "仅在你点击扫描后读取当前页面。",
      statusType: "",
      warnings: []
    };
  }

  function getVisibleCandidates(state) {
    return state.candidates.filter((candidate) => state.showSuspicious || !candidate.suspicious);
  }

  function selectAllVisible(state) {
    getVisibleCandidates(state).forEach((candidate) => state.selected.add(candidate.absoluteUrl));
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

  function setStatus(state, message, type = "") {
    state.status = message;
    state.statusType = type;
  }

  function createSidebar(documentRef, chromeApi = root.chrome) {
    const state = createSidebarState();
    const registry = adaptersApi.createAdapterRegistry();
    const ui = {};

    const style = documentRef.createElement("style");
    style.textContent = `
      :host { all: initial; }
      * { box-sizing: border-box; }
      .shell { position: fixed; top: 12vh; right: 0; display: flex; width: 374px; max-width: min(92vw, 374px); min-height: 320px; max-height: 76vh; color: #17323c; font: 13px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; pointer-events: none; transition: width 160ms ease; }
      .shell.is-collapsed { width: 46px; }
      .panel { display: flex; min-width: 0; flex: 1; flex-direction: column; overflow: hidden; border: 1px solid #cbd9dc; border-right: 0; border-radius: 16px 0 0 16px; background: #f7fbfb; box-shadow: 0 14px 36px rgba(26, 58, 67, .22); pointer-events: auto; }
      .shell.is-collapsed .panel { display: none; }
      .handle { align-self: flex-start; min-width: 46px; min-height: 42px; padding: 0 8px; border: 1px solid #cbd9dc; border-right: 0; border-radius: 14px 0 0 14px; color: #ffffff; background: #167d8d; cursor: pointer; font: inherit; font-weight: 700; pointer-events: auto; }
      .shell.is-collapsed .handle { border-right: 1px solid #cbd9dc; border-radius: 14px 0 0 14px; }
      .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 14px 14px 10px; border-bottom: 1px solid #dce7e8; }
      .title { margin: 0; color: #102a33; font-size: 17px; }
      .subtle { margin: 4px 0 0; color: #60737c; font-size: 11px; }
      .body { display: flex; min-height: 0; flex: 1; flex-direction: column; gap: 8px; padding: 10px; }
      .toolbar { display: flex; flex-wrap: wrap; gap: 6px; }
      button { min-height: 30px; padding: 0 9px; border: 0; border-radius: 8px; color: #245a68; background: #dceff1; cursor: pointer; font: inherit; font-size: 11px; font-weight: 700; }
      button.primary { color: #ffffff; background: #167d8d; }
      button.accent { color: #ffffff; background: #d2763f; }
      button:disabled { cursor: not-allowed; opacity: .45; }
      .filter { display: flex; align-items: center; gap: 5px; color: #51666e; font-size: 11px; }
      .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
      .stat { padding: 6px; border: 1px solid #dce7e8; border-radius: 8px; background: #ffffff; }
      .stat span, .stat strong { display: block; }
      .stat span { color: #71838a; font-size: 9px; }
      .stat strong { color: #1d4e5a; font-size: 16px; }
      .list { display: grid; min-height: 90px; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; overflow: auto; padding: 2px; }
      .card { min-width: 0; padding: 6px; border: 1px solid #dce7e8; border-radius: 9px; background: #ffffff; }
      .card.suspicious { border-color: #e8c49b; background: #fffaf3; }
      .card-head { display: flex; align-items: flex-start; gap: 5px; }
      .badge { overflow: hidden; color: #a45b27; font-size: 9px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
      .thumb { display: grid; height: 74px; margin-top: 5px; place-items: center; overflow: hidden; border-radius: 6px; background: #eef3f4; }
      .thumb img { width: 100%; height: 100%; object-fit: contain; }
      .meta, .reason, .empty, .status { margin: 5px 0 0; color: #60737c; font-size: 9px; line-height: 1.35; }
      .reason { color: #a45b27; }
      .empty { grid-column: 1 / -1; padding: 25px 10px; text-align: center; }
      .status { min-height: 18px; }
      .status.error { color: #b04738; }
      .status.success { color: #257056; }
      .warning { margin: 0; color: #a45b27; font-size: 10px; }
      @media (max-width: 420px) { .shell { max-width: 94vw; } }
    `;

    const shell = documentRef.createElement("div");
    shell.className = "shell";
    const panel = documentRef.createElement("section");
    panel.className = "panel";
    panel.setAttribute("aria-label", "页面侧边浮窗");
    const handle = documentRef.createElement("button");
    handle.className = "handle";
    handle.type = "button";
    handle.setAttribute("aria-label", "收起页面侧边浮窗");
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
    ui.title = element("h2", "图片采集");
    ui.platform = element("p", "平台：UNKNOWN");
    ui.platform.className = "subtle";
    ui.mode = element("p", "当前使用通用发现模式");
    ui.mode.className = "subtle";
    heading.append(ui.title, ui.platform, ui.mode);
    const headerButton = element("button", "收起");
    headerButton.type = "button";
    header.append(heading, headerButton);

    const body = element("div");
    body.className = "body";
    const toolbar = element("div");
    toolbar.className = "toolbar";
    ui.scan = element("button", "扫描当前页面");
    ui.scan.className = "primary";
    ui.selectAll = element("button", "全选");
    ui.clearAll = element("button", "取消全选");
    ui.selectUseful = element("button", "仅选非疑似");
    ui.save = element("button", "保存选中图片");
    ui.save.className = "accent";
    toolbar.append(ui.scan, ui.selectAll, ui.clearAll, ui.selectUseful, ui.save);

    const filterRow = element("label");
    filterRow.className = "filter";
    ui.showSuspicious = documentRef.createElement("input");
    ui.showSuspicious.type = "checkbox";
    ui.showSuspicious.checked = true;
    filterRow.append(ui.showSuspicious, element("span", "显示疑似图片"));

    const stats = element("div");
    stats.className = "stats";
    const stat = (label) => {
      const item = element("div");
      item.className = "stat";
      const caption = element("span", label);
      const value = element("strong", "0");
      item.append(caption, value);
      stats.appendChild(item);
      return value;
    };
    ui.total = stat("发现");
    ui.unique = stat("去重");
    ui.suspicious = stat("疑似");
    ui.selected = stat("已选");

    ui.warning = element("p");
    ui.warning.className = "warning";
    ui.list = element("div");
    ui.list.className = "list";
    ui.status = element("p", state.status);
    ui.status.className = "status";
    body.append(toolbar, filterRow, stats, ui.warning, ui.list, ui.status);
    panel.append(header, body);

    function setOpen(isOpen) {
      state.open = Boolean(isOpen);
      shell.classList.toggle("is-collapsed", !state.open);
      handle.textContent = state.open ? "收起" : "展开";
      handle.setAttribute("aria-label", state.open ? "收起页面侧边浮窗" : "展开页面侧边浮窗");
      headerButton.textContent = state.open ? "收起" : "展开";
      panel.setAttribute("aria-hidden", String(!state.open));
    }

    function renderCandidate(candidate) {
      const card = element("article");
      card.className = "card" + (candidate.suspicious ? " suspicious" : "");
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
      const badge = element("span", candidate.suspicious ? "疑似无意义" : candidate.sourceType || "图片");
      badge.className = "badge";
      top.append(checkbox, badge);
      const thumb = element("div");
      thumb.className = "thumb";
      if (candidate.previewSupported) {
        const image = documentRef.createElement("img");
        image.src = candidate.absoluteUrl;
        image.alt = candidate.alt || "图片候选";
        image.referrerPolicy = "no-referrer";
        const fallback = element("span", "预览加载失败");
        fallback.hidden = true;
        image.addEventListener("error", () => {
          image.hidden = true;
          fallback.hidden = false;
        });
        thumb.append(image, fallback);
      } else {
        thumb.appendChild(element("span", "此协议不保证可预览"));
      }
      const dimensions = candidate.naturalWidth && candidate.naturalHeight
        ? candidate.naturalWidth + "×" + candidate.naturalHeight
        : candidate.renderedWidth && candidate.renderedHeight
          ? candidate.renderedWidth + "×" + candidate.renderedHeight
          : "尺寸未知";
      const meta = element("p", dimensions + " · 出现 " + candidate.occurrenceCount + " 次");
      meta.className = "meta";
      card.append(top, thumb, meta);
      if (candidate.suspicious && Array.isArray(candidate.suspiciousReasons)) {
        const reason = element("p", candidate.suspiciousReasons.join("、"));
        reason.className = "reason";
        card.appendChild(reason);
      }
      return card;
    }

    function render() {
      ui.platform.textContent = "平台：" + (state.platform.platform || platformApi.UNKNOWN_PLATFORM);
      ui.mode.textContent = state.mode === core.GENERIC_FALLBACK
        ? "当前使用通用发现模式"
        : "当前适配器：" + state.mode;
      const report = state.report;
      ui.total.textContent = report ? String(report.totalOccurrences || 0) : "0";
      ui.unique.textContent = report ? String(report.uniqueCount || 0) : "0";
      ui.suspicious.textContent = report ? String(report.suspiciousCount || 0) : "0";
      ui.selected.textContent = String(state.selected.size);
      ui.warning.textContent = state.warnings.join(" ");
      ui.status.textContent = state.status;
      ui.status.className = "status" + (state.statusType ? " " + state.statusType : "");
      ui.scan.disabled = state.busy;
      ui.selectAll.disabled = state.busy || state.candidates.length === 0;
      ui.clearAll.disabled = state.busy || state.candidates.length === 0;
      ui.selectUseful.disabled = state.busy || state.candidates.length === 0;
      ui.save.disabled = state.busy || state.selected.size === 0;
      ui.showSuspicious.disabled = state.busy || state.candidates.length === 0;
      ui.list.replaceChildren();
      const visible = getVisibleCandidates(state);
      if (visible.length === 0) {
        ui.list.appendChild(element("p", state.candidates.length > 0 ? "当前筛选已隐藏全部候选。" : "尚未扫描当前页面。"));
        ui.list.firstChild.className = "empty";
      } else {
        const fragment = documentRef.createDocumentFragment();
        visible.forEach((candidate) => fragment.appendChild(renderCandidate(candidate)));
        ui.list.appendChild(fragment);
      }
    }

    async function scan() {
      state.busy = true;
      state.warnings = [];
      setStatus(state, "正在读取当前页面……");
      render();
      try {
        const platform = platformApi.identifyPlatform(location.href);
        const context = {
          pageTitle: documentRef.title || "",
          pageUrl: location.href,
          platform,
          hostname: location.hostname
        };
        const collection = await adaptersApi.collectWithFallback(
          context,
          registry,
          () => Promise.resolve(core.discoverPageImages())
        );
        const report = core.classifyReport(collection.report);
        state.platform = platform;
        state.mode = collection.mode;
        state.warnings = collection.warnings;
        state.report = report;
        state.candidates = Array.isArray(report.candidates) ? report.candidates : [];
        state.selected.clear();
        setStatus(state, "扫描完成：发现 " + report.totalOccurrences + " 次资源，去重后 " + report.uniqueCount + " 个候选。", "success");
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
      if (!chromeApi || !chromeApi.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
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
          throw new Error(response && response.error ? response.error : "下载请求未被确认。" );
        }
        setStatus(state, "保存完成：成功 " + response.successCount + "，失败 " + response.failedCount + "，状态未确认 " + response.unconfirmedCount + "。", response.failedCount > 0 ? "error" : "success");
      } catch (error) {
        setStatus(state, error instanceof Error ? error.message : "保存失败。", "error");
      } finally {
        state.busy = false;
        render();
      }
    }

    handle.addEventListener("click", () => setOpen(!state.open));
    headerButton.addEventListener("click", () => setOpen(!state.open));
    ui.scan.addEventListener("click", scan);
    ui.selectAll.addEventListener("click", () => { selectAllVisible(state); render(); });
    ui.clearAll.addEventListener("click", () => { clearSelection(state); render(); });
    ui.selectUseful.addEventListener("click", () => { selectNonSuspicious(state); render(); });
    ui.showSuspicious.addEventListener("change", () => { state.showSuspicious = ui.showSuspicious.checked; render(); });
    ui.save.addEventListener("click", save);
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
    HOST_ID,
    clearSelection,
    createSidebar,
    createSidebarState,
    ensureHost,
    getVisibleCandidates,
    selectAllVisible,
    selectNonSuspicious,
    setStatus,
    toggleCandidate
  };
});
