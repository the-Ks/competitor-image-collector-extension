(function attachProject012Core(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Core = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const GENERIC_FALLBACK = "GENERIC_FALLBACK";
  const DOWNLOAD_MESSAGE_TYPE = "PROJECT_012_DOWNLOAD_SELECTED";
  const ANNOTATION_EXPORT_MESSAGE_TYPE = "PROJECT_012_EXPORT_ANNOTATION_REPORT";
  const IMAGE_CATEGORIES = Object.freeze({
    MAIN: "MAIN",
    DETAIL: "DETAIL",
    OTHER: "OTHER"
  });
  const allowedProtocols = new Set(["http:", "https:", "data:", "blob:", "file:"]);

  function getEffectiveDimension(primaryValue, fallbackValue) {
    const primary = Number(primaryValue);
    if (Number.isFinite(primary) && primary > 0) {
      return primary;
    }
    const fallback = Number(fallbackValue);
    return Number.isFinite(fallback) && fallback > 0 ? fallback : null;
  }

  function getExactImageDedupeKey(value) {
    const raw = String(value || "").trim();
    if (!raw) {
      return "";
    }
    if (/^data:/i.test(raw)) {
      return raw;
    }
    try {
      const url = new URL(raw);
      if (["http:", "https:", "file:", "blob:"].includes(url.protocol)) {
        url.username = "";
        url.password = "";
        url.search = "";
        url.hash = "";
        return url.href;
      }
      return raw;
    } catch (_error) {
      return raw;
    }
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
    const sourceContext = sources.map((source) => [
      source.elementId,
      source.className,
      source.role,
      source.context
    ].filter(Boolean).join(" ")).filter(Boolean).join(" ");
    const sourceTypes = sources.map((source) => source.sourceType || "").join(" ");
    const noiseContext = [sourceContext, candidate.alt, candidate.title, candidate.ariaLabel].filter(Boolean).join(" ");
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
    if (/(?:css-background|pseudo-)/.test(sourceTypes || candidate.sourceType || "") && smallWidth && smallHeight) {
      reasons.push("疑似装饰图");
    }
    if (
      /(?:^|[-_\s])(logo|avatar|icon|badge|button|menu|nav|navigation|arrow|close|recommend|recommendation|advert|ad|banner|decoration)(?:$|[-_\s])/i.test(noiseContext) ||
      /(?:淘宝|天猫|推荐|广告|头像|图标|导航|装饰|箭头|按钮)/.test(noiseContext)
    ) {
      reasons.push("疑似页面Logo、图标、头像、推荐或广告");
    }
    if (
      /(?:^|[\s_-])(?:searchHeader--|image-search-|shopIconImg--|creditLevelIconImg--|starIconImg--|avatar--|descV8-charity-icon(?:--|$)|ww-inline(?:--|$)|toolkit-(?:toolbar|item|panel|container)?|headerBackground--)/i.test(noiseContext)
    ) {
      reasons.push("疑似淘宝页面UI素材");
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
      const reasons = Array.from(new Set([
        ...(Array.isArray(candidate.suspiciousReasons) ? candidate.suspiciousReasons : []),
        ...classifyCandidate(candidate)
      ]));
      const classified = {
        ...candidate,
        suspiciousReasons: reasons,
        qualityStatus: reasons.length > 0 ? "LOW_QUALITY" : "STANDARD"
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

  function getCandidateFormat(candidate) {
    if (candidate && typeof candidate.format === "string" && candidate.format.trim()) {
      return candidate.format.trim().toUpperCase();
    }
    try {
      const url = new URL(candidate && candidate.absoluteUrl);
      const pathname = url.pathname.toLowerCase();
      const match = pathname.match(/\.([a-z0-9]{1,5})$/);
      if (match && /^(avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp)$/.test(match[1])) {
        return match[1].toUpperCase();
      }
      const dataMatch = url.href.match(/^data:image\/([a-z0-9.+-]+)/i);
      return dataMatch ? dataMatch[1].toUpperCase() : "UNKNOWN";
    } catch (error) {
      return "UNKNOWN";
    }
  }

  function getCandidateHostname(candidate) {
    try {
      return new URL(candidate && candidate.absoluteUrl).hostname.toLowerCase();
    } catch (error) {
      return "";
    }
  }

  function enrichCandidate(candidate, extras = {}) {
    return {
      ...candidate,
      width: getEffectiveDimension(candidate.naturalWidth, candidate.renderedWidth),
      height: getEffectiveDimension(candidate.naturalHeight, candidate.renderedHeight),
      format: getCandidateFormat(candidate),
      hostname: getCandidateHostname(candidate),
      category: extras.category || candidate.category || IMAGE_CATEGORIES.OTHER,
      classificationSource: extras.classificationSource || candidate.classificationSource || "generic-discovery",
      adapterId: extras.adapterId === undefined ? (candidate.adapterId || null) : extras.adapterId
    };
  }

  function getLocalDatePath(now = new Date()) {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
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

  function buildDownloadFilename(candidate, index, datePath = getLocalDatePath()) {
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

  function isAllowedDownloadUrl(value) {
    try {
      const url = new URL(value);
      return allowedProtocols.has(url.protocol) &&
        (url.protocol !== "data:" || /^data:image\//i.test(url.href));
    } catch (error) {
      return false;
    }
  }

  function isSafeRelativeFilename(value) {
    return typeof value === "string" &&
      value.startsWith("competitor-images/") &&
      !value.includes("\\") &&
      !value.split("/").some((part) => !part || part === "." || part === "..");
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
      const read = (name) => readAttribute(element, name);
      const context = [];
      let current = element;
      for (let depth = 0; current && depth < 4; depth += 1) {
        ["id", "class", "role", "aria-label"].forEach((name) => {
          const value = readAttribute(current, name);
          if (value) {
            context.push(value);
          }
        });
        current = current.parentElement;
      }
      return {
        tagName,
        alt: read("alt"),
        title: read("title"),
        ariaLabel: read("aria-label"),
        elementId: read("id"),
        className: read("class"),
        role: read("role"),
        context: context.join(" "),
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
      while ((match = pattern.exec(String(value || ""))) !== null) {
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
      return allowedProtocols.has(url.protocol);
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
        elementId: metadata.elementId,
        className: metadata.className,
        role: metadata.role,
        context: metadata.context,
        scope
      };
      const dedupeKey = getExactImageDedupeKey(url.href);
      const existing = candidates.get(dedupeKey);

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
        existing.width = getEffectiveDimension(existing.naturalWidth, existing.renderedWidth);
        existing.height = getEffectiveDimension(existing.naturalHeight, existing.renderedHeight);
        const sourceKey = JSON.stringify(source);
        if (!existing.sources.some((item) => JSON.stringify(item) === sourceKey)) {
          existing.sources.push(source);
        }
        existing.suspiciousReasons = Array.from(new Set([
          ...(Array.isArray(existing.suspiciousReasons) ? existing.suspiciousReasons : []),
          ...classifyCandidate(existing)
        ]));
        existing.suspicious = existing.suspiciousReasons.length > 0;
        existing.qualityStatus = existing.suspicious ? "LOW_QUALITY" : "STANDARD";
        return;
      }

      candidates.set(dedupeKey, {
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
        width: getEffectiveDimension(metadata.naturalWidth, metadata.renderedWidth),
        height: getEffectiveDimension(metadata.naturalHeight, metadata.renderedHeight),
        format: getCandidateFormat({ absoluteUrl: url.href }),
        hostname: url.hostname.toLowerCase(),
        occurrenceCount: 1,
        suspicious: false,
        suspiciousReasons: [],
        qualityStatus: "STANDARD",
        category: IMAGE_CATEGORIES.OTHER,
        classificationSource: "generic-discovery",
        adapterId: null,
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

  return {
    ANNOTATION_EXPORT_MESSAGE_TYPE,
    IMAGE_CATEGORIES,
    DOWNLOAD_MESSAGE_TYPE,
    GENERIC_FALLBACK,
    buildDownloadFilename,
    classifyCandidate,
    classifyReport,
    discoverPageImages,
    getExactImageDedupeKey,
    getEffectiveDimension,
    getCandidateFormat,
    getCandidateHostname,
    enrichCandidate,
    getLocalDatePath,
    getReliableExtension,
    isAllowedDownloadUrl,
    isSafeRelativeFilename,
    sanitizeFilename
  };
});
