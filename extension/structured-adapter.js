(function attachProject012StructuredAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012StructuredAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const core = typeof module !== "undefined" && module.exports
    ? require("./core.js")
    : globalThis.Project012Core;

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
    if (element.currentSrc) {
      values.push(element.currentSrc);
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
          values.push(name.endsWith("srcset") ? splitSrcset(attribute.value) : attribute.value);
        }
      });
    }
    return values.flat();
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
            // An inaccessible subtree is not classification evidence.
          }
        }
      });
    });
    return elements;
  }

  function collectEvidence(documentRef, selectors, evidenceResolver) {
    const evidence = new Map();
    const add = (category, element) => {
      readElementValues(element).forEach((rawValue) => {
        const absoluteUrl = resolveUrl(rawValue, documentRef);
        if (!absoluteUrl) {
          return;
        }
        const key = typeof core.getExactImageDedupeKey === "function"
          ? core.getExactImageDedupeKey(absoluteUrl)
          : absoluteUrl;
        const previous = evidence.get(key);
        const priority = category === core.IMAGE_CATEGORIES.MAIN
          ? 3
          : category === core.IMAGE_CATEGORIES.DETAIL ? 2 : 1;
        if (!previous || priority > previous.priority) {
          evidence.set(key, {
            category,
            priority,
            classificationSource: "adapter-dom-evidence"
          });
        }
      });
    };
    if (typeof evidenceResolver === "function") {
      let elements = [];
      try {
        elements = Array.from(documentRef.querySelectorAll("*"));
      } catch (_error) {
        elements = [];
      }
      elements.forEach((element) => {
        const category = evidenceResolver(element, documentRef);
        if (category) {
          add(category, element);
        }
      });
    } else {
      collectElements(documentRef, selectors.main).forEach((element) => add(core.IMAGE_CATEGORIES.MAIN, element));
      collectElements(documentRef, selectors.detail).forEach((element) => add(core.IMAGE_CATEGORIES.DETAIL, element));
    }
    return evidence;
  }

  function createStructuredAdapter(options) {
    const {
      adapterId,
      supportedPlatform,
      hostname,
      mainSelectors,
      detailSelectors,
      warningLabel,
      evidenceResolver
    } = options;
    const main = Object.freeze(Array.from(mainSelectors));
    const detail = Object.freeze(Array.from(detailSelectors));

    function canHandle(context) {
      return context?.platform?.platform === supportedPlatform && context?.hostname === hostname;
    }

    function discover(context = {}) {
      const documentRef = context.document || (typeof document !== "undefined" ? document : null);
      if (!documentRef) {
        throw new Error(warningLabel + "适配器缺少当前页面文档。");
      }
      const report = core.discoverPageImages();
      const evidence = collectEvidence(documentRef, { main, detail }, evidenceResolver);
      const candidates = report.candidates.map((candidate) => {
        const key = typeof core.getExactImageDedupeKey === "function"
          ? core.getExactImageDedupeKey(candidate.absoluteUrl)
          : candidate.absoluteUrl;
        const match = evidence.get(key);
        return core.enrichCandidate({
          ...candidate,
          category: match ? match.category : core.IMAGE_CATEGORIES.OTHER,
          classificationSource: match ? match.classificationSource : "adapter-unclassified",
          adapterId
        }, {
          category: match ? match.category : core.IMAGE_CATEGORIES.OTHER,
          classificationSource: match ? match.classificationSource : "adapter-unclassified",
          adapterId
        });
      });
      const warnings = evidence.size === 0
        ? [warningLabel + "页面未找到可靠的主图或详情图 DOM 证据，未进行猜测。"]
        : [];
      return { ...report, candidates, warnings };
    }

    const adapter = {
      adapterId,
      supportedPlatform,
      id: adapterId,
      platforms: [supportedPlatform],
      canHandle,
      discover,
      collect: discover
    };

    return {
      adapter,
      canHandle,
      collectEvidence: (documentRef) => collectEvidence(documentRef, { main, detail }, evidenceResolver),
      detailSelectors: detail,
      discover,
      mainSelectors: main,
      splitSrcset
    };
  }

  return { createStructuredAdapter, readElementValues, splitSrcset };
});
