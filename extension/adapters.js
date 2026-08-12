(function attachProject012Adapters(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Adapters = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;
  const GENERIC_FALLBACK = core.GENERIC_FALLBACK;
  const { IMAGE_CATEGORIES } = core;

  function isAdapter(value) {
    const canDiscover = typeof value?.discover === "function" || typeof value?.collect === "function";
    const adapterId = value?.adapterId || value?.id;
    const supportedPlatform = value?.supportedPlatform || (Array.isArray(value?.platforms) ? value.platforms[0] : null);
    return Boolean(value) &&
      typeof adapterId === "string" && adapterId.trim() !== "" &&
      (Array.isArray(value.platforms) || typeof supportedPlatform === "string") &&
      typeof value.canHandle === "function" &&
      canDiscover;
  }

  function adapterIdOf(adapter) {
    return adapter.adapterId || adapter.id;
  }

  function adapterPlatformsOf(adapter) {
    if (Array.isArray(adapter.platforms)) {
      return adapter.platforms;
    }
    return adapter.supportedPlatform ? [adapter.supportedPlatform] : [];
  }

  function createAdapterRegistry(initialAdapters = []) {
    const adapters = new Map();

    function register(adapter) {
      if (!isAdapter(adapter)) {
        throw new TypeError("Invalid platform adapter");
      }
      const id = adapterIdOf(adapter);
      if (adapters.has(id)) {
        throw new Error("Adapter already registered: " + id);
      }
      adapters.set(id, adapter);
      return adapter;
    }

    function find(context) {
      for (const adapter of adapters.values()) {
        const platforms = adapterPlatformsOf(adapter);
        if (platforms.length > 0 && !platforms.includes(context.platform?.platform)) {
          continue;
        }
        if (adapter.canHandle(context)) {
          return adapter;
        }
      }
      return null;
    }

    initialAdapters.forEach(register);

    return {
      find,
      list: () => Array.from(adapters.values()),
      register
    };
  }

  function normalizeCandidate(candidate, options = {}) {
    return core.enrichCandidate(candidate, {
      category: options.generic
        ? IMAGE_CATEGORIES.OTHER
        : candidate.category || IMAGE_CATEGORIES.OTHER,
      classificationSource: options.generic
        ? "generic-fallback"
        : candidate.classificationSource || options.adapterId || "adapter",
      adapterId: options.generic ? null : (candidate.adapterId || options.adapterId || null)
    });
  }

  function normalizeCollectionResult(value, options = {}) {
    const report = value && Array.isArray(value.candidates)
      ? value
      : value && value.report && Array.isArray(value.report.candidates)
        ? value.report
        : null;
    if (!report) {
      throw new Error("Adapter returned no image candidates");
    }
    if (!options.enrich) {
      return report;
    }
    const candidates = report.candidates.map((candidate) => normalizeCandidate(candidate, options));
    return {
      ...report,
      candidates,
      warnings: Array.isArray(report.warnings) ? report.warnings : []
    };
  }

  function invokeAdapter(adapter, context) {
    if (typeof adapter.discover === "function") {
      return adapter.discover(context);
    }
    return adapter.collect(context);
  }

  async function collectWithFallback(context, registry, genericCollect, options = {}) {
    const warnings = [];
    let adapter = null;
    try {
      adapter = registry.find(context);
    } catch (error) {
      warnings.push("平台适配器匹配失败，已回退到通用发现模式。" +
        (error instanceof Error && error.message ? " " + error.message : ""));
    }

    if (!adapter) {
      const report = normalizeCollectionResult(await genericCollect(context), { generic: true, enrich: options.enrich === true });
      return {
        mode: GENERIC_FALLBACK,
        adapterId: null,
        warnings: warnings.concat(report.warnings || []),
        report
      };
    }

    const adapterId = adapterIdOf(adapter);
    try {
      const result = normalizeCollectionResult(await invokeAdapter(adapter, context), { adapterId, enrich: options.enrich === true });
      return {
        mode: adapterId,
        adapterId,
        warnings: warnings.concat(result.warnings || []),
        report: result
      };
    } catch (error) {
      warnings.push("适配器 " + adapterId + " 未完成处理，已回退到通用发现模式。" +
        (error instanceof Error && error.message ? " " + error.message : ""));
      const report = normalizeCollectionResult(await genericCollect(context), { generic: true, enrich: options.enrich === true });
      return {
        mode: GENERIC_FALLBACK,
        adapterId,
        warnings: warnings.concat(report.warnings || []),
        report
      };
    }
  }

  return {
    collectWithFallback,
    createAdapterRegistry,
    isAdapter,
    normalizeCollectionResult,
    adapterIdOf
  };
});
