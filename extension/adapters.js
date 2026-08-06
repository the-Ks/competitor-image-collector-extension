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

  function isAdapter(value) {
    return value &&
      typeof value.id === "string" &&
      value.id.trim() !== "" &&
      Array.isArray(value.platforms) &&
      typeof value.canHandle === "function" &&
      typeof value.collect === "function";
  }

  function createAdapterRegistry(initialAdapters = []) {
    const adapters = new Map();

    function register(adapter) {
      if (!isAdapter(adapter)) {
        throw new TypeError("Invalid platform adapter");
      }
      if (adapters.has(adapter.id)) {
        throw new Error("Adapter already registered: " + adapter.id);
      }
      adapters.set(adapter.id, adapter);
      return adapter;
    }

    function find(context) {
      for (const adapter of adapters.values()) {
        if (adapter.platforms.length > 0 && !adapter.platforms.includes(context.platform?.platform)) {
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

  function normalizeCollectionResult(value) {
    if (value && Array.isArray(value.candidates)) {
      return value;
    }
    if (value && value.report && Array.isArray(value.report.candidates)) {
      return value.report;
    }
    throw new Error("Adapter returned no image candidates");
  }

  async function collectWithFallback(context, registry, genericCollect) {
    const warnings = [];
    let adapter = null;
    try {
      adapter = registry.find(context);
    } catch (error) {
      warnings.push("平台适配器匹配失败，已回退到通用发现模式。" +
        (error instanceof Error && error.message ? " " + error.message : ""));
    }

    if (!adapter) {
      return {
        mode: GENERIC_FALLBACK,
        adapterId: null,
        warnings,
        report: normalizeCollectionResult(await genericCollect(context))
      };
    }

    try {
      return {
        mode: adapter.id,
        adapterId: adapter.id,
        warnings,
        report: normalizeCollectionResult(await adapter.collect(context))
      };
    } catch (error) {
      warnings.push("适配器 " + adapter.id + " 未完成处理，已回退到通用发现模式。" +
        (error instanceof Error && error.message ? " " + error.message : ""));
      return {
        mode: GENERIC_FALLBACK,
        adapterId: adapter.id,
        warnings,
        report: normalizeCollectionResult(await genericCollect(context))
      };
    }
  }

  return {
    collectWithFallback,
    createAdapterRegistry,
    isAdapter,
    normalizeCollectionResult
  };
});
