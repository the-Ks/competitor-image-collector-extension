(function attachProject012TaobaoAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012TaobaoAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;

  const ADAPTER_ID = "TAOBAO_IMAGE_ADAPTER";
  const SUPPORTED_PLATFORM = "TAOBAO";
  const MAIN = core.IMAGE_CATEGORIES.MAIN;
  const DETAIL = core.IMAGE_CATEGORIES.DETAIL;
  const OTHER = core.IMAGE_CATEGORIES.OTHER;
  const MAIN_SELECTORS = Object.freeze([
    "#J_ImgBooth",
    "#J_UlThumb img",
    "[data-project012-role=\"main\"]"
  ]);
  const DETAIL_SELECTORS = Object.freeze([
    "#description img",
    "#detail img",
    "[data-project012-role=\"detail\"]"
  ]);
  const LAZY_ATTRIBUTES = Object.freeze([
    "src",
    "srcset",
    "data-src",
    "data-original",
    "data-lazy",
    "data-lazy-src",
    "data-ks-lazyload",
    "data-lazyload",
    "data-srcset"
  ]);

  function splitSrcset(value) {
    return String(value || "")
      .trim()
      .split(/,\s*(?=(?:https?:|\/\/|\/|\.{1,2}\/|data:|blob:))/i)
      .map((item) => item.trim().split(/\s+/)[0])
      .filter(Boolean);
  }

  function resolveUrl(rawValue, documentRef) {
    try {
      const url = new URL(String(rawValue || "").trim(), documentRef.baseURI || location.href);
      return core.isAllowedDownloadUrl(url.href) ? url.href : null;
    } catch (error) {
      return null;
    }
  }

  function readElementValues(element) {
    if (!element || typeof element.getAttribute !== "function") {
      return [];
    }
    const values = [];
    const currentSrc = element.currentSrc;
    if (currentSrc) {
      values.push(currentSrc);
    }
    LAZY_ATTRIBUTES.forEach((name) => {
      const value = element.getAttribute(name);
      if (!value) {
        return;
      }
      if (name.endsWith("srcset")) {
        values.push(...splitSrcset(value));
      } else {
        values.push(value);
      }
    });
    if (element.attributes) {
      Array.from(element.attributes).forEach((attribute) => {
        const name = String(attribute.name || "").toLowerCase();
        if (name.startsWith("data-") && /(?:src|image|original|lazy|zoom|big)/i.test(name)) {
          values.push(...(name.endsWith("srcset") ? splitSrcset(attribute.value) : [attribute.value]));
        }
      });
    }
    return values;
  }

  function collectElements(documentRef, selectors) {
    const elements = [];
    const seen = new Set();
    selectors.forEach((selector) => {
      let matches = [];
      try {
        matches = Array.from(documentRef.querySelectorAll(selector));
      } catch (error) {
        matches = [];
      }
      matches.forEach((element) => {
        if (!seen.has(element)) {
          seen.add(element);
          elements.push(element);
        }
        if (element && typeof element.querySelectorAll === "function") {
          try {
            Array.from(element.querySelectorAll("img, source")).forEach((child) => {
              if (!seen.has(child)) {
                seen.add(child);
                elements.push(child);
              }
            });
          } catch (error) {
            // A malformed or inaccessible subtree is not classification evidence.
          }
        }
      });
    });
    return elements;
  }

  function collectEvidence(documentRef) {
    const evidence = new Map();
    const add = (category, element) => {
      readElementValues(element).forEach((rawValue) => {
        const absoluteUrl = resolveUrl(rawValue, documentRef);
        if (!absoluteUrl) {
          return;
        }
        const previous = evidence.get(absoluteUrl);
        const priority = category === MAIN ? 3 : category === DETAIL ? 2 : 1;
        if (!previous || priority > previous.priority) {
          evidence.set(absoluteUrl, {
            category,
            priority,
            classificationSource: "taobao-dom-evidence"
          });
        }
      });
    };
    collectElements(documentRef, MAIN_SELECTORS).forEach((element) => add(MAIN, element));
    collectElements(documentRef, DETAIL_SELECTORS).forEach((element) => add(DETAIL, element));
    return evidence;
  }

  function canHandle(context) {
    return context?.platform?.platform === SUPPORTED_PLATFORM &&
      context?.hostname === "item.taobao.com";
  }

  function discover(context = {}) {
    const documentRef = context.document || (typeof document !== "undefined" ? document : null);
    if (!documentRef) {
      throw new Error("淘宝适配器缺少当前页面文档。");
    }
    const report = core.discoverPageImages();
    const evidence = collectEvidence(documentRef);
    const candidates = report.candidates.map((candidate) => {
      const match = evidence.get(candidate.absoluteUrl);
      return core.enrichCandidate({
        ...candidate,
        category: match ? match.category : OTHER,
        classificationSource: match ? match.classificationSource : "taobao-unclassified",
        adapterId: ADAPTER_ID
      }, { category: match ? match.category : OTHER, classificationSource: match ? match.classificationSource : "taobao-unclassified", adapterId: ADAPTER_ID });
    });
    const warnings = evidence.size === 0
      ? ["淘宝页面未找到可靠的主图或详情图 DOM 证据，未进行猜测。"]
      : [];
    return {
      ...report,
      candidates,
      warnings
    };
  }

  const adapter = {
    adapterId: ADAPTER_ID,
    supportedPlatform: SUPPORTED_PLATFORM,
    id: ADAPTER_ID,
    platforms: [SUPPORTED_PLATFORM],
    canHandle,
    discover,
    collect: discover
  };

  return {
    ADAPTER_ID,
    DETAIL_SELECTORS,
    MAIN_SELECTORS,
    adapter,
    canHandle,
    collectEvidence,
    discover,
    splitSrcset
  };
});
