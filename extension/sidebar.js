(function attachProject012Sidebar(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012Sidebar = api;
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
  const jdApi = typeof module !== "undefined" && module.exports
    ? require("./jd-adapter.js")
    : root.Project012JdAdapter;
  const productDataApi = typeof module !== "undefined" && module.exports
    ? require("./product-data-contract.js")
    : root.Project012ProductDataContract;

  const CATEGORY = core.IMAGE_CATEGORIES;
  const CATEGORY_LABELS = Object.freeze({
    [CATEGORY.MAIN]: "主图",
    [CATEGORY.DETAIL]: "详情图",
    [CATEGORY.OTHER]: "其他 / 未分类"
  });
  const CATEGORY_ORDER = [CATEGORY.MAIN, CATEGORY.DETAIL, CATEGORY.OTHER];
  const PRODUCT_IMAGE_IMPORT_MODE = Object.freeze({
    MAIN_DETAIL: "MAIN_DETAIL",
    MAIN_ONLY: "MAIN_ONLY",
    MAIN_SKU: "MAIN_SKU",
    ALL_PRODUCT: "ALL_PRODUCT",
    MANUAL: "MANUAL",
    NONE: "NONE"
  });
  const PRODUCT_IMAGE_IMPORT_MODE_LABELS = Object.freeze({
    [PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL]: "主图 + 详情图（默认）",
    [PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY]: "仅主图",
    [PRODUCT_IMAGE_IMPORT_MODE.MAIN_SKU]: "主图 + SKU 图",
    [PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT]: "全部商品图片",
    [PRODUCT_IMAGE_IMPORT_MODE.MANUAL]: "手动选择",
    [PRODUCT_IMAGE_IMPORT_MODE.NONE]: "不导入图片"
  });
  const MANUAL_LABEL = Object.freeze({
    MAIN: "MAIN",
    DETAIL: "DETAIL",
    NOISE: "NOISE",
    UNKNOWN: "UNKNOWN"
  });
  const MANUAL_LABELS = Object.freeze({
    [MANUAL_LABEL.MAIN]: "主图",
    [MANUAL_LABEL.DETAIL]: "详情图",
    [MANUAL_LABEL.NOISE]: "噪声/排除",
    [MANUAL_LABEL.UNKNOWN]: "暂不确定"
  });
  const MANUAL_LABEL_ORDER = [MANUAL_LABEL.MAIN, MANUAL_LABEL.DETAIL, MANUAL_LABEL.NOISE, MANUAL_LABEL.UNKNOWN];
  const SENSITIVE_EVIDENCE_PATTERN = new RegExp([
    "cook" + "ie",
    "tok" + "en",
    "local" + "Storage",
    "session" + "Storage",
    "stor" + "age",
    "password",
    "secret",
    "authorization",
    "auth"
  ].join("|"), "i");
  const WORKBENCH_MIN_WIDTH = 320;
  const WORKBENCH_MAX_WIDTH = 900;
  const WORKBENCH_DEFAULT_RATIO = 0.48;
  const DRAG_MOVE_THRESHOLD = 6;
  const GALLERY_MAX_ITEMS_PER_ROW = 7;
  const JD_CALIBRATION_MODE = "JD_READONLY_DOM_CALIBRATION";
  const JD_IMAGE_ADAPTER_MODE = "JD_IMAGE_ADAPTER";
  const ASSISTANT_ROUTE = Object.freeze({
    HOME: "ASSISTANT_HOME",
    PRODUCT_WORKBENCH: "PRODUCT_WORKBENCH",
    STORE_TRACKING_PLANNED: "STORE_TRACKING_PLANNED",
    AI_IMAGE_STUDIO_PLANNED: "AI_IMAGE_STUDIO_PLANNED"
  });
  const ASSISTANT_ROUTE_STATE = Object.freeze({
    INITIAL_ENTERING: "INITIAL_ENTERING",
    HOME_ACTIVE: "HOME_ACTIVE",
    TO_WORKBENCH: "TO_WORKBENCH",
    WORKBENCH_ACTIVE: "WORKBENCH_ACTIVE",
    TO_HOME: "TO_HOME"
  });
  const ASSISTANT_ROUTE_TRANSITION_MS = 900;
  const ASSISTANT_ROUTE_TRANSITION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const ASSISTANT_REVEAL_LAYER_TIMING = Object.freeze({
    durationMs: 1360,
    pinkDelayMs: 0,
    purpleDelayMs: 180,
    silkDelayMs: 360,
    easing: ASSISTANT_ROUTE_TRANSITION_EASE
  });
  const ASSISTANT_MODULE_REVEAL_TIMING = Object.freeze({
    firstDelayMs: 1000,
    durationMs: 1000,
    staggerMs: 170,
    easing: ASSISTANT_ROUTE_TRANSITION_EASE
  });
  const ASSISTANT_HOVER_TRANSITION_MS = 140;
  const ASSISTANT_SILK_COLORS = Object.freeze({
    base: "#010103",
    primaryText: "#F4F1F6",
    secondaryText: "#918D98",
    indexAccent: "#9D8AFF",
    hoverAccent: "#B19EEF",
    pinkReveal: "#B19EEF",
    purpleReveal: "#5227FF"
  });
  const ASSISTANT_SILK_RENDERING = Object.freeze({
    targetFps: 30,
    minFrameIntervalMs: 1000 / 30,
    maxDevicePixelRatio: 1.5,
    staticFrameTimeSeconds: 8.4
  });
  const ASSISTANT_SILK_VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;
  const ASSISTANT_SILK_FRAGMENT_SHADER = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;

float ridge(float value, float width) {
  float wave = 0.5 + 0.5 * sin(value);
  return smoothstep(1.0 - width, 1.0, wave);
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_resolution.xy, vec2(1.0));
  vec2 p = uv - 0.5;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);

  float t = u_time * 0.054;
  float diagonal = p.x * 0.54 + p.y * 0.94;
  float cross = p.x * -0.82 + p.y * 0.62;
  float fabricFlow = sin(p.x * -0.42 + p.y * 0.74 + t * 0.18) * 0.18;
  float longDrape = sin(diagonal * 0.82 + sin(cross * 0.72 - t * 0.16) * 1.35 + t * 0.20) * 0.74;
  float broadSwell = sin((diagonal + longDrape * 0.42) * 1.42 - cross * 0.20 + t * 0.24) * 0.68;
  float sheetBend = sin((diagonal + broadSwell * 0.36) * 1.72 + sin(cross * 0.86 - t * 0.18) * 1.18 + t * 0.28) * 0.58;
  float broadCurve = sin((cross + sheetBend * 0.82 + fabricFlow) * 1.72 + p.x * 0.46 + t * 0.30) * 0.66;
  float lateralWarp = sin((p.x * 1.06 - p.y * 2.08) + sheetBend * 1.76 - t * 0.26) * 0.26;
  float crossWarp = sin((p.x + p.y) * 2.18 + sin(cross * 0.96 + t * 0.14) * 1.18 - t * 0.22) * 0.20;
  float silkAxis = diagonal + longDrape + sheetBend + broadCurve + lateralWarp + crossWarp + broadSwell + fabricFlow;

  float primaryFold = ridge(silkAxis * 2.20 + t * 0.30, 0.78) * 0.86;
  float secondaryFold = ridge((silkAxis + sin(cross * 1.16 + sheetBend + fabricFlow) * 0.22) * 3.85 - t * 0.28, 0.62) * 0.48;
  float foldShoulder = ridge((silkAxis - p.x * 0.12 + p.y * 0.28 + broadSwell * 0.58) * 2.05 + t * 0.16, 0.80) * 0.34;
  float folds = primaryFold + secondaryFold + foldShoulder;
  float troughs =
    ridge(silkAxis * 2.12 + 3.14159 + t * 0.22, 0.62) * 0.58 +
    ridge((silkAxis - p.x * 0.18 + crossWarp) * 4.15 + 2.2 - t * 0.22, 0.52) * 0.34;

  float ridgeSlope = 0.5 + 0.5 * sin(silkAxis * 2.20 + t * 0.30 + 1.5708);
  float broadShade = 0.5 + 0.5 * sin(cross * 1.02 - t * 0.16 + sin(silkAxis * 0.82 + sheetBend + broadSwell) * 1.18);
  float fieldLight = 0.82 + 0.18 * sin((p.x - p.y) * 0.92 + sheetBend * 0.68 + t * 0.06);
  float wovenThreadA = 0.5 + 0.5 * sin((diagonal + fabricFlow * 0.36) * 96.0 + broadCurve * 2.6);
  float wovenThreadB = 0.5 + 0.5 * sin((cross + broadSwell * 0.30) * 138.0 - sheetBend * 2.0);
  float wovenThreads = (wovenThreadA * 0.64 + wovenThreadB * 0.36 - 0.5) * 0.016;
  float directionalGrain = sin(diagonal * 156.0 + cross * 2.6) * sin(cross * 126.0 - diagonal * 1.7) * 0.005;
  float silverGlance = pow(clamp(primaryFold * 0.58 + secondaryFold * 0.30 + ridgeSlope * 0.26 + broadShade * 0.10 - troughs * 0.28, 0.0, 1.0), 1.72);
  float topSoft = smoothstep(-0.1, 0.72, uv.y) * (1.0 - smoothstep(0.82, 1.0, uv.y));
  float radialBody = 1.0 - smoothstep(0.46, 0.82, length((uv - 0.5) * vec2(0.92, 0.86)));
  float cornerShade = smoothstep(0.56, 0.92, length((uv - 0.5) * vec2(0.95, 0.90)));

  float luminance = 0.008;
  luminance += broadShade * 0.052;
  luminance += folds * (0.25 * fieldLight);
  luminance += silverGlance * 0.030;
  luminance += wovenThreads + directionalGrain;
  luminance -= troughs * 0.34;
  luminance += topSoft * 0.014;
  luminance += radialBody * 0.008;
  luminance -= cornerShade * 0.026;
  luminance = clamp(luminance, 0.003, 0.32);

  vec3 base = vec3(0.002, 0.002, 0.004);
  vec3 graphite = vec3(0.28, 0.29, 0.32);
  vec3 silverHighlight = vec3(0.72, 0.72, 0.76);
  vec3 coolVioletReflection = vec3(0.055, 0.048, 0.080);
  vec3 color = base + graphite * luminance;
  color += silverHighlight * silverGlance * 0.18;
  color += coolVioletReflection * (foldShoulder * 0.010 + broadShade * 0.006);
  color -= vec3(0.007, 0.007, 0.010) * troughs * 0.17;
  gl_FragColor = vec4(color, 1.0);
}
`;
  const PRODUCT_WORKBENCH_TAB = Object.freeze({
    IMAGES: "IMAGES",
    DATA: "DATA"
  });
  const PRODUCT_DATA_STATUS = productDataApi?.SECTION_STATUS || Object.freeze({
    NOT_CALIBRATED: "NOT_CALIBRATED",
    NOT_VISIBLE: "NOT_VISIBLE",
    NOT_AVAILABLE: "NOT_AVAILABLE",
    NOT_PRESENT: "NOT_PRESENT",
    PARTIAL: "PARTIAL",
    READY: "READY",
    AMBIGUOUS: "AMBIGUOUS",
    BLOCKED: "BLOCKED"
  });
  const TAOBAO_SELECTOR_CONTRACT_VERSION = productDataApi?.TAOBAO_SELECTOR_CONTRACT_VERSION || "taobao-selector-contract.v1";
  const FROZEN_SELECTOR_REAL_RETEST_PENDING_REASON = productDataApi?.PRODUCT_DATA_FROZEN_RETEST_PENDING_REASON || "FROZEN_SELECTOR_REAL_RETEST_PENDING";
  const LOCAL_VISIBLE_PRODUCT_EXPORT_READY_REASON = "LOCAL_VISIBLE_PRODUCT_EXPORT_READY";
  const TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION = productDataApi?.TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION || "taobao-visible-product.v1";
  const VISIBLE_PRODUCT_UNAVAILABLE_TEXT = "页面未显示";
  const VISIBLE_PRODUCT_READ_STATUS = Object.freeze({
    IDLE: "IDLE",
    READING: "READING",
    READY: "READY",
    UNAVAILABLE: "UNAVAILABLE"
  });
  const TOP_LEVEL_MODULES = Object.freeze([
    { id: ASSISTANT_ROUTE.PRODUCT_WORKBENCH, index: "01", label: "商品页工作台", status: "已开放" },
    { id: ASSISTANT_ROUTE.STORE_TRACKING_PLANNED, index: "02", label: "店铺追踪", status: "规划中" },
    { id: ASSISTANT_ROUTE.AI_IMAGE_STUDIO_PLANNED, index: "03", label: "AI 商品图工坊", status: "规划中" }
  ]);
  const ASSISTANT_INITIAL_REVEAL_MS = ASSISTANT_MODULE_REVEAL_TIMING.firstDelayMs +
    (TOP_LEVEL_MODULES.length - 1) * ASSISTANT_MODULE_REVEAL_TIMING.staggerMs +
    ASSISTANT_MODULE_REVEAL_TIMING.durationMs;
  const PRODUCT_REVIEW_LIMIT = 5;
  const SIDEBAR_CUSTOM_PROPERTIES = [
    "--motion-fast: 160ms",
    "--motion-base: 220ms",
    "--motion-drawer: 1000ms",
    "--motion-gallery: 900ms",
    "--motion-zoom: 820ms",
    "--motion-layout: 900ms",
    "--motion-group: 520ms",
    "--motion-ease: cubic-bezier(0.25, 0.1, 0.25, 1)",
    "--motion-pop: cubic-bezier(.18, 1.35, .32, 1)",
    "--drawer-width: 280px"
  ].join("; ") + ";";

  function createEmptyProductData(overrides = {}) {
    if (productDataApi?.createEmptyProductDataSnapshot) {
      return productDataApi.createEmptyProductDataSnapshot({
        platform: platformApi.UNKNOWN_PLATFORM,
        ...overrides
      });
    }
    return {
      schemaVersion: "product-data.v1",
      platform: platformApi.UNKNOWN_PLATFORM,
      pageIdentity: "",
      generation: 0,
      summary: {},
      attributes: [],
      reviews: [],
      sections: {},
      availability: PRODUCT_DATA_STATUS.NOT_CALIBRATED,
      evidenceProfileVersion: "product-data-not-frozen",
      statusReason: "PRODUCT_DATA_SELECTOR_NOT_FROZEN",
      ...overrides
    };
  }

  function createAssistantState() {
    return {
      route: ASSISTANT_ROUTE.HOME,
      routeState: ASSISTANT_ROUTE_STATE.INITIAL_ENTERING,
      routeBusy: true,
      productTab: PRODUCT_WORKBENCH_TAB.IMAGES,
      routeReturnFocus: null,
      routeTimer: null
    };
  }

  function getAssistantRouteLayout(routeState) {
    switch (routeState) {
      case ASSISTANT_ROUTE_STATE.INITIAL_ENTERING:
        return {
          homeTransform: "translate3d(0, 0, 0)",
          workbenchTransform: "translate3d(100%, 0, 0)",
          homeInteractive: false,
          workbenchInteractive: false,
          homeVisible: true,
          workbenchVisible: false,
          transitioning: true
        };
      case ASSISTANT_ROUTE_STATE.HOME_ACTIVE:
        return {
          homeTransform: "translate3d(0, 0, 0)",
          workbenchTransform: "translate3d(100%, 0, 0)",
          homeInteractive: true,
          workbenchInteractive: false,
          homeVisible: true,
          workbenchVisible: false,
          transitioning: false
        };
      case ASSISTANT_ROUTE_STATE.TO_WORKBENCH:
        return {
          homeTransform: "translate3d(-100%, 0, 0)",
          workbenchTransform: "translate3d(0, 0, 0)",
          homeInteractive: false,
          workbenchInteractive: true,
          homeVisible: true,
          workbenchVisible: true,
          transitioning: true
        };
      case ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE:
        return {
          homeTransform: "translate3d(-100%, 0, 0)",
          workbenchTransform: "translate3d(0, 0, 0)",
          homeInteractive: false,
          workbenchInteractive: true,
          homeVisible: false,
          workbenchVisible: true,
          transitioning: false
        };
      case ASSISTANT_ROUTE_STATE.TO_HOME:
        return {
          homeTransform: "translate3d(0, 0, 0)",
          workbenchTransform: "translate3d(100%, 0, 0)",
          homeInteractive: true,
          workbenchInteractive: false,
          homeVisible: true,
          workbenchVisible: true,
          transitioning: true
        };
      default:
        return getAssistantRouteLayout(ASSISTANT_ROUTE_STATE.HOME_ACTIVE);
    }
  }

  function getAssistantRouteStateClass(routeState) {
    return "is-" + String(routeState || ASSISTANT_ROUTE_STATE.HOME_ACTIVE).toLowerCase().replaceAll("_", "-");
  }

  function createAssistantSilkController(options) {
    const rootRef = options?.root || {};
    const documentRef = options?.documentRef || {};
    const canvas = options?.canvas || null;
    const homePage = options?.homePage || null;
    const metrics = {
      active: false,
      fallback: false,
      fallbackReason: "",
      frameCount: 0,
      drawCount: 0,
      rafScheduled: false,
      loopStarts: 0,
      contextLostCount: 0,
      contextRestoredCount: 0,
      targetFps: ASSISTANT_SILK_RENDERING.targetFps,
      maxDevicePixelRatio: ASSISTANT_SILK_RENDERING.maxDevicePixelRatio
    };
    let initialized = false;
    let gl = null;
    let program = null;
    let positionBuffer = null;
    let positionLocation = -1;
    let resolutionLocation = null;
    let timeLocation = null;
    let rafId = null;
    let visible = false;
    let animate = false;
    let lastDrawTime = -Infinity;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let lost = false;

    function setFallback(reason) {
      metrics.fallback = true;
      metrics.fallbackReason = reason || "UNKNOWN";
      homePage?.classList?.add?.("is-silk-fallback");
      stopLoop();
    }

    function clearFallback() {
      metrics.fallback = false;
      metrics.fallbackReason = "";
      homePage?.classList?.remove?.("is-silk-fallback");
    }

    function compileShader(type, source) {
      const shader = gl.createShader(type);
      if (!shader) {
        throw new Error("SHADER_CREATE_FAILED");
      }
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader) || "SHADER_COMPILE_FAILED";
        gl.deleteShader(shader);
        throw new Error(info);
      }
      return shader;
    }

    function initialize() {
      if (initialized) {
        return !metrics.fallback;
      }
      initialized = true;
      if (!canvas || typeof canvas.getContext !== "function") {
        setFallback("WEBGL_UNAVAILABLE");
        drawStaticFallback();
        return false;
      }
      try {
        gl = canvas.getContext("webgl", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: "low-power"
        }) || canvas.getContext("experimental-webgl");
        if (!gl) {
          throw new Error("WEBGL_UNAVAILABLE");
        }
        const vertexShader = compileShader(gl.VERTEX_SHADER, ASSISTANT_SILK_VERTEX_SHADER);
        const fragmentShader = compileShader(gl.FRAGMENT_SHADER, ASSISTANT_SILK_FRAGMENT_SHADER);
        program = gl.createProgram();
        if (!program) {
          throw new Error("PROGRAM_CREATE_FAILED");
        }
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || "PROGRAM_LINK_FAILED");
        }
        positionLocation = gl.getAttribLocation(program, "a_position");
        resolutionLocation = gl.getUniformLocation(program, "u_resolution");
        timeLocation = gl.getUniformLocation(program, "u_time");
        positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        clearFallback();
        drawFrame(ASSISTANT_SILK_RENDERING.staticFrameTimeSeconds * 1000, true);
        return true;
      } catch (error) {
        setFallback(error instanceof Error ? error.message : "WEBGL_INIT_FAILED");
        drawStaticFallback();
        return false;
      }
    }

    function getPixelRatio() {
      const value = Number(rootRef.devicePixelRatio) || 1;
      return Math.max(1, Math.min(ASSISTANT_SILK_RENDERING.maxDevicePixelRatio, value));
    }

    function getCanvasRect() {
      if (typeof canvas?.getBoundingClientRect === "function") {
        const rect = canvas.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          return rect;
        }
      }
      if (typeof homePage?.getBoundingClientRect === "function") {
        const rect = homePage.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          return rect;
        }
      }
      return { width: canvas?.clientWidth || 320, height: canvas?.clientHeight || 480 };
    }

    function resizeCanvas() {
      const rect = getCanvasRect();
      const dpr = getPixelRatio();
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));
      if (canvasWidth === nextWidth && canvasHeight === nextHeight) {
        return;
      }
      canvasWidth = nextWidth;
      canvasHeight = nextHeight;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      gl.viewport(0, 0, nextWidth, nextHeight);
    }

    function drawStaticFallback() {
      if (!canvas || typeof canvas.getContext !== "function") {
        return false;
      }
      let context = null;
      try {
        context = canvas.getContext("2d");
      } catch (_) {
        context = null;
      }
      if (!context) {
        return false;
      }
      const rect = getCanvasRect();
      const dpr = getPixelRatio();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#020204");
      gradient.addColorStop(0.34, "#181520");
      gradient.addColorStop(0.48, "#050507");
      gradient.addColorStop(0.72, "#211D27");
      gradient.addColorStop(1, "#030305");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 0.34;
      context.strokeStyle = "#6C6574";
      context.lineWidth = Math.max(18, width * 0.045);
      for (let index = 0; index < 4; index += 1) {
        context.beginPath();
        const offset = (index - 1.5) * height * 0.22;
        context.moveTo(-width * 0.08, height * 0.28 + offset);
        context.bezierCurveTo(width * 0.24, height * 0.02 + offset, width * 0.46, height * 0.64 + offset, width * 1.08, height * 0.20 + offset);
        context.stroke();
      }
      context.globalAlpha = 1;
      return true;
    }

    function drawFrame(timestamp, force) {
      if (lost || metrics.fallback || !initialize()) {
        return false;
      }
      const minInterval = ASSISTANT_SILK_RENDERING.minFrameIntervalMs;
      if (!force && timestamp - lastDrawTime < minInterval - 1) {
        return false;
      }
      try {
        resizeCanvas();
        const seconds = (Number.isFinite(timestamp) ? timestamp : 0) / 1000;
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(resolutionLocation, canvasWidth, canvasHeight);
        gl.uniform1f(timeLocation, seconds);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        lastDrawTime = force ? -Infinity : timestamp;
        metrics.drawCount += 1;
        return true;
      } catch (error) {
        setFallback(error instanceof Error ? error.message : "WEBGL_DRAW_FAILED");
        drawStaticFallback();
        return false;
      }
    }

    function shouldPauseForHiddenDocument() {
      return documentRef.hidden === true;
    }

    function tick(timestamp) {
      rafId = null;
      metrics.rafScheduled = false;
      metrics.frameCount += 1;
      if (!visible || !animate || shouldPauseForHiddenDocument()) {
        metrics.active = false;
        return;
      }
      drawFrame(Number(timestamp) || 0, false);
      scheduleLoop();
    }

    function scheduleLoop() {
      if (!visible || !animate || metrics.fallback || shouldPauseForHiddenDocument()) {
        metrics.active = false;
        return;
      }
      if (rafId !== null || typeof rootRef.requestAnimationFrame !== "function") {
        metrics.rafScheduled = rafId !== null;
        return;
      }
      rafId = rootRef.requestAnimationFrame(tick);
      metrics.rafScheduled = true;
      metrics.loopStarts += 1;
      metrics.active = true;
    }

    function stopLoop() {
      if (rafId !== null && typeof rootRef.cancelAnimationFrame === "function") {
        rootRef.cancelAnimationFrame(rafId);
      }
      rafId = null;
      metrics.rafScheduled = false;
      metrics.active = false;
    }

    function update(next) {
      visible = next?.visible === true;
      animate = next?.animate === true;
      if (!visible) {
        stopLoop();
        return;
      }
      initialize();
      if (metrics.fallback) {
        drawStaticFallback();
        return;
      }
      drawFrame(ASSISTANT_SILK_RENDERING.staticFrameTimeSeconds * 1000, true);
      if (animate && !shouldPauseForHiddenDocument()) {
        scheduleLoop();
      } else {
        stopLoop();
      }
    }

    function handleVisibilityChange() {
      if (shouldPauseForHiddenDocument()) {
        stopLoop();
        return;
      }
      if (visible) {
        drawFrame(ASSISTANT_SILK_RENDERING.staticFrameTimeSeconds * 1000, true);
        if (animate) {
          scheduleLoop();
        }
      }
    }

    function handleContextLost(event) {
      event?.preventDefault?.();
      metrics.contextLostCount += 1;
      lost = true;
      stopLoop();
      setFallback("WEBGL_CONTEXT_LOST");
    }

    function handleContextRestored() {
      metrics.contextRestoredCount += 1;
      lost = false;
      initialized = false;
      gl = null;
      program = null;
      positionBuffer = null;
      clearFallback();
      if (visible) {
        update({ visible, animate });
      }
    }

    documentRef.addEventListener?.("visibilitychange", handleVisibilityChange);
    canvas?.addEventListener?.("webglcontextlost", handleContextLost);
    canvas?.addEventListener?.("webglcontextrestored", handleContextRestored);

    return {
      drawStaticFallback,
      getMetrics: () => ({ ...metrics }),
      update,
      stop: stopLoop
    };
  }

  function redactReviewNickname(value) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) {
      return "";
    }
    if (text.length <= 1) {
      return "*";
    }
    return text.slice(0, 1) + "***";
  }

  function safeProductDataText(value) {
    if (value === 0) {
      return "0";
    }
    if (value === null || value === undefined) {
      return "";
    }
    return String(value).trim();
  }

  function isKnownTaobaoSelectorContractSummary(selectorContract) {
    return Boolean(
      selectorContract &&
      selectorContract.platform === "TAOBAO" &&
      selectorContract.version === TAOBAO_SELECTOR_CONTRACT_VERSION &&
      selectorContract.status === "FROZEN"
    );
  }

  function isFrozenTaobaoProductDataCalibrationSummary(report) {
    const calibration = report?.calibration || {};
    return Boolean(
      report &&
      isKnownTaobaoSelectorContractSummary(report.selectorContract) &&
      calibration.real_selector_frozen === true &&
      calibration.product_selector_frozen === true &&
      calibration.params_selector_frozen === true &&
      calibration.reviews_selector_frozen === true
    );
  }

  function isVisibleProductExportReadySummary(report) {
    const calibration = report?.calibration || {};
    return Boolean(
      isFrozenTaobaoProductDataCalibrationSummary(report) &&
      calibration.candidate_plan_real_validation === "PASS" &&
      calibration.frozen_contract_real_retest === "PASS" &&
      report.selectorContract?.postFreezeRealRetest === "PASS" &&
      safeProductDataText(report.page?.product_id)
    );
  }

  function getVisibleProductReadProductId(sidebarState) {
    return safeProductDataText(sidebarState?.productData?.productId || sidebarState?.productDataCalibrationReport?.page?.product_id);
  }

  function canReadLocalVisibleProductReport(sidebarState) {
    const platform = safeProductDataText(
      sidebarState?.platform?.platform ||
      sidebarState?.productData?.platform ||
      sidebarState?.productDataCalibrationReport?.platform ||
      sidebarState?.productDataCalibrationReport?.page?.platform
    ).toUpperCase();
    const unknownPlatform = safeProductDataText(platformApi.UNKNOWN_PLATFORM).toUpperCase();
    return !platform || platform === unknownPlatform || platform === "TAOBAO";
  }

  function hasCurrentVisibleProductReport(sidebarState) {
    const productId = getVisibleProductReadProductId(sidebarState);
    const reportProductId = safeProductDataText(sidebarState?.visibleProductReport?.product_id);
    return Boolean(
      isTaobaoVisibleProductReport(sidebarState?.visibleProductReport) &&
      productId &&
      reportProductId === productId
    );
  }

  function hasLocalVisibleProductExportReady(sidebarState) {
    return canReadLocalVisibleProductReport(sidebarState) &&
      (
        isVisibleProductExportReadySummary(sidebarState?.productDataCalibrationReport) ||
        hasCurrentVisibleProductReport(sidebarState)
      );
  }

  function isTaobaoVisibleProductReport(report) {
    if (productDataApi?.isTaobaoVisibleProductExport) {
      return productDataApi.isTaobaoVisibleProductExport(report);
    }
    return Boolean(report && report.schema_version === TAOBAO_VISIBLE_PRODUCT_SCHEMA_VERSION && report.platform === "TAOBAO");
  }

  function hasTrustedProductData(productData) {
    if (productDataApi?.isTrustedProductDataExportable?.(productData)) {
      return true;
    }
    if (!productData || productData.availability !== PRODUCT_DATA_STATUS.READY) {
      return false;
    }
    const summary = productData.summary || {};
    const hasSummary = Object.keys(summary).some((key) => key !== "thumbnailUrl" && safeProductDataText(summary[key]));
    const hasAttributes = Array.isArray(productData.attributes) && productData.attributes.some((item) => safeProductDataText(item?.label) && safeProductDataText(item?.value));
    const hasReviews = Array.isArray(productData.reviews) && productData.reviews.some((item) => safeProductDataText(item?.text));
    return hasSummary || hasAttributes || hasReviews;
  }

  function buildProductDataExport(state, options = {}) {
    const productData = state?.productData || createEmptyProductData();
    if (productDataApi?.buildProductDataExport) {
      const built = productDataApi.buildProductDataExport(productData, options);
      if (built.ok) {
        return built;
      }
      const legacyTrusted = productData?.availability === PRODUCT_DATA_STATUS.READY &&
        hasTrustedProductData(productData) &&
        !productData.sections;
      if (!legacyTrusted) {
        return built;
      }
    }
    if (!hasTrustedProductData(productData)) {
      return {
        ok: false,
        code: "NO_TRUSTED_PRODUCT_DATA",
        message: "暂无可导出的商品数据"
      };
    }
    const exportedAt = options.now instanceof Date ? options.now : new Date();
    const summary = {};
    Object.entries(productData.summary || {}).forEach(([key, value]) => {
      const text = safeProductDataText(value);
      if (text && key !== "thumbnailUrl") {
        summary[key] = text;
      }
    });
    const attributes = Array.isArray(productData.attributes)
      ? productData.attributes
        .map((item) => ({ label: safeProductDataText(item?.label), value: safeProductDataText(item?.value) }))
        .filter((item) => item.label && item.value)
      : [];
    const reviews = Array.isArray(productData.reviews)
      ? productData.reviews.slice(0, PRODUCT_REVIEW_LIMIT).map((item) => ({
        rating: safeProductDataText(item?.rating),
        text: safeProductDataText(item?.text),
        sku: safeProductDataText(item?.sku),
        reviewedAt: safeProductDataText(item?.reviewedAt),
        nickname: redactReviewNickname(item?.nickname)
      })).filter((item) => item.text || item.rating || item.sku || item.reviewedAt || item.nickname)
      : [];
    return {
      ok: true,
      report: {
        reportType: "PROJECT_012_PRODUCT_DATA_EXPORT",
        schemaVersion: 1,
        schema_version: 1,
        exportedAt: exportedAt.toISOString(),
        platform: productData.platform || platformApi.UNKNOWN_PLATFORM,
        pageUrl: productDataApi?.getCanonicalUrl ? productDataApi.getCanonicalUrl(productData.pageUrl || "") : "",
        canonicalUrl: productDataApi?.getCanonicalUrl ? productDataApi.getCanonicalUrl(productData.canonicalUrl || productData.pageUrl || "") : "",
        productId: safeProductDataText(productData.productId),
        adapterVersion: productData.adapterVersion || "product-data-legacy-fixture",
        generation: Number.isInteger(productData.generation) ? productData.generation : 0,
        availability: productData.availability,
        evidenceProfileVersion: productData.evidenceProfileVersion || "product-data-not-frozen",
        sections: productData.sections || {},
        summary,
        attributes,
        reviews
      }
    };
  }

  function boundedDiagnosticReasons(values) {
    return (Array.isArray(values) ? values : [])
      .map(safeProductDataText)
      .filter((value) => /^[A-Z0-9_]+$/.test(value))
      .slice(0, 6);
  }

  function safeCandidateDiagnosticRole(role) {
    if (!role || typeof role !== "object") {
      return null;
    }
    const safe = {
      candidateType: safeProductDataText(role.candidateType),
      status: safeProductDataText(role.status),
      candidateCount: Number.isFinite(Number(role.candidateCount)) ? Math.max(0, Math.round(Number(role.candidateCount))) : 0,
      eligibleCount: Number.isFinite(Number(role.eligibleCount)) ? Math.max(0, Math.round(Number(role.eligibleCount))) : 0,
      selectedCount: Number.isFinite(Number(role.selectedCount)) ? Math.max(0, Math.round(Number(role.selectedCount))) : 0,
      score: Number.isFinite(Number(role.score)) ? Math.max(0, Math.round(Number(role.score))) : 0,
      scoreMargin: Number.isFinite(Number(role.scoreMargin)) ? Math.round(Number(role.scoreMargin)) : 0,
      ambiguityReason: /^[A-Z0-9_]+$/.test(safeProductDataText(role.ambiguityReason)) ? safeProductDataText(role.ambiguityReason) : "",
      positiveRuleHits: boundedDiagnosticReasons(role.positiveRuleHits),
      negativeRuleHits: boundedDiagnosticReasons(role.negativeRuleHits)
    };
    if (Number.isFinite(Number(role.logicalCandidateCount))) {
      safe.logicalCandidateCount = Math.max(0, Math.round(Number(role.logicalCandidateCount)));
    }
    if (Number.isFinite(Number(role.collapsedCandidateCount))) {
      safe.collapsedCandidateCount = Math.max(0, Math.round(Number(role.collapsedCandidateCount)));
    }
    if (/^[A-Z0-9_]+$/.test(safeProductDataText(role.clusterResolutionReason))) {
      safe.clusterResolutionReason = safeProductDataText(role.clusterResolutionReason);
    }
    return safe;
  }

  function buildProductDataCalibrationUiSummary(report) {
    if (!report || report.reportType !== "PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT") {
      return null;
    }
    const resolution = report.candidateResolution || {};
    return {
      reportType: "PROJECT_012_PRODUCT_DATA_CALIBRATION_SUMMARY",
      sourceReportType: "PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT",
      schemaVersion: Number.isFinite(Number(report.schemaVersion || report.schema_version))
        ? Number(report.schemaVersion || report.schema_version)
        : 0,
      evidenceSchemaVersion: safeProductDataText(report.evidenceSchemaVersion || report.evidence_schema_version),
      platform: safeProductDataText(report.platform || report.page?.platform),
      page: {
        product_id: safeProductDataText(report.page?.product_id)
      },
      candidatePlan: {
        version: safeProductDataText(report.candidatePlan?.version)
      },
      selectorContract: {
        platform: safeProductDataText(report.selectorContract?.platform),
        version: safeProductDataText(report.selectorContract?.version),
        status: safeProductDataText(report.selectorContract?.status),
        sourceAudit: safeProductDataText(report.selectorContract?.sourceAudit),
        postFreezeRealRetest: safeProductDataText(report.selectorContract?.postFreezeRealRetest)
      },
      calibration: {
        real_selector_frozen: report.calibration?.real_selector_frozen === true,
        product_selector_frozen: report.calibration?.product_selector_frozen === true,
        params_selector_frozen: report.calibration?.params_selector_frozen === true,
        reviews_selector_frozen: report.calibration?.reviews_selector_frozen === true,
        candidate_plan_real_validation: safeProductDataText(report.calibration?.candidate_plan_real_validation || report.candidatePlan?.candidate_plan_real_validation),
        frozen_contract_real_retest: safeProductDataText(report.calibration?.frozen_contract_real_retest || report.selectorContract?.postFreezeRealRetest),
        trusted_product_data_export: safeProductDataText(report.calibration?.trusted_product_data_export || report.selectorContract?.trustedProductDataExport),
        status: safeProductDataText(report.calibration?.status)
      },
      privacy: {
        validation: {
          ok: report.privacy?.validation?.ok === true,
          violationCount: Array.isArray(report.privacy?.validation?.violations)
            ? report.privacy.validation.violations.length
            : 0
        }
      },
      candidateResolution: {
        status: safeProductDataText(resolution.status),
        productRoot: safeCandidateDiagnosticRole(resolution.productRoot),
        productTitle: safeCandidateDiagnosticRole(resolution.productTitle),
        productPrice: safeCandidateDiagnosticRole(resolution.productPrice),
        productOriginalPrice: safeCandidateDiagnosticRole(resolution.productOriginalPrice),
        priceStructureType: /^[A-Z0-9_]+$/.test(safeProductDataText(resolution.priceStructureType)) ? safeProductDataText(resolution.priceStructureType) : "",
        paramsRoot: safeCandidateDiagnosticRole(resolution.paramsRoot),
        paramItems: safeCandidateDiagnosticRole(resolution.paramItems),
        paramName: safeCandidateDiagnosticRole(resolution.paramName),
        paramValue: safeCandidateDiagnosticRole(resolution.paramValue),
        reviewsRoot: safeCandidateDiagnosticRole(resolution.reviewsRoot),
        reviewItems: safeCandidateDiagnosticRole(resolution.reviewItems),
        reviewContent: safeCandidateDiagnosticRole(resolution.reviewContent),
        reviewsEmptyState: safeCandidateDiagnosticRole(resolution.reviewsEmptyState),
        reviewsState: safeProductDataText(resolution.reviewsState)
      }
    };
  }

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

  function getGalleryItemsPerRow(viewportWidth = 900) {
    const width = Number(viewportWidth);
    if (!Number.isFinite(width) || width >= 860) {
      return GALLERY_MAX_ITEMS_PER_ROW;
    }
    if (width >= 660) {
      return 6;
    }
    if (width >= 500) {
      return 5;
    }
    return 4;
  }

  function getDefaultCollapsedGroups() {
    return {
      [CATEGORY.MAIN]: false,
      [CATEGORY.DETAIL]: false,
      [CATEGORY.OTHER]: true
    };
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

  function hasExceededDragThreshold(start, current, threshold = DRAG_MOVE_THRESHOLD) {
    if (!start || !current) {
      return false;
    }
    const dx = Number(current.x) - Number(start.x);
    const dy = Number(current.y) - Number(start.y);
    const distance = Math.sqrt((Number.isFinite(dx) ? dx : 0) ** 2 + (Number.isFinite(dy) ? dy : 0) ** 2);
    return distance >= threshold;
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
      nativeSidePanel: false,
      assistant: createAssistantState(),
      activeTabId: null,
      downloadSource: null,
      scanGeneration: 0,
      imageScanInFlight: null,
      visibleProductInFlight: null,
      productData: createEmptyProductData(),
      productDataCalibrationReport: null,
      productDataCalibrationTabId: null,
      visibleProductReport: null,
      visibleProductReportTabId: null,
      visibleProductError: "",
      visibleProductErrorCode: "",
      visibleProductStatus: VISIBLE_PRODUCT_READ_STATUS.IDLE,
      pageReadinessDiagnostic: null,
      localSystemSaveInFlight: false,
      localSystemSaveMessage: "",
      localSystemSaveType: "",
      localSystemSaveRequestId: "",
      localSystemImageProgress: null,
      localSystemImageUploadFailures: [],
      localSystemImageUploadSummary: null,
      productImageImportMode: PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL,
      manualTaskExecutionInFlight: false,
      manualTaskMessage: "",
      manualTaskMessageType: "",
      annotationMode: false,
      jdCalibration: {
        pageStatus: null,
        permissionState: "UNKNOWN",
        calibrationState: "UNKNOWN",
        report: null,
        lastReportTabId: null
      },
      pageContext: "",
      platform: { platform: platformApi.UNKNOWN_PLATFORM, hostname: "" },
      report: null,
      selected: new Set(),
      manualLabels: new Map(),
      showSuspicious: true,
      filterDrawerOpen: false,
      collapsedGroups: getDefaultCollapsedGroups(),
      galleryActiveKeys: new Map(),
      draggingUrl: null,
      draggingCategory: null,
      dragOverCategory: null,
      pointerGesture: null,
      suppressNextCardClick: false,
      previewCandidate: null,
      previewReturnFocus: null,
      status: "",
      statusType: "",
      warnings: [],
      noticeTimer: null,
      particleSerial: 0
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

  function getPreviewMetadata(candidate) {
    const width = getCandidateWidth(candidate);
    const height = getCandidateHeight(candidate);
    const dimensions = width && height ? width + "×" + height : "尺寸未知";
    return dimensions + " · " + getCandidateFormat(candidate) + " · " + getCandidateHostname(candidate);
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

  function normalizeProductImageImportMode(value) {
    return Object.values(PRODUCT_IMAGE_IMPORT_MODE).includes(value)
      ? value
      : PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL;
  }

  function isReliableProductImageCandidate(candidate) {
    if (!candidate || candidate.suspicious === true || !candidate.absoluteUrl) {
      return false;
    }
    const source = String(candidate.classificationSource || "");
    return source !== "generic-fallback" && source !== "generic-discovery";
  }

  function isSkuImageCandidate(candidate) {
    return String(candidate?.productImageCategory || candidate?.uploadCategory || candidate?.category || "").toLowerCase() === "sku";
  }

  function getProductImageUploadCategory(candidate, allowOther = false) {
    if (isSkuImageCandidate(candidate)) {
      return "sku";
    }
    const category = candidate?.category || CATEGORY.OTHER;
    if (category === CATEGORY.MAIN) return "main";
    if (category === CATEGORY.DETAIL) return "detail";
    if (category === CATEGORY.OTHER && allowOther) return "other";
    return "";
  }

  function dedupeProductImageUploadCandidates(candidates) {
    const seen = new Set();
    return candidates.filter((candidate) => {
      const key = String(candidate?.absoluteUrl || "").trim();
      if (!key || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  function buildProductImageUploadQueue(state, modeValue = state?.productImageImportMode, retryFailures = null) {
    if (Array.isArray(retryFailures)) {
      return retryFailures.map((item, index) => ({
        absoluteUrl: item.absoluteUrl || item.source_url || "",
        source_url: item.source_url || item.absoluteUrl || "",
        category: item.category || "other",
        sort_order: Number.isInteger(item.sort_order) && item.sort_order > 0 ? item.sort_order : index + 1
      })).filter((item) => item.absoluteUrl && item.source_url && item.category);
    }
    const mode = normalizeProductImageImportMode(modeValue);
    if (mode === PRODUCT_IMAGE_IMPORT_MODE.NONE) {
      return [];
    }
    const candidates = Array.isArray(state?.candidates) ? state.candidates : [];
    const reliable = candidates.filter(isReliableProductImageCandidate);
    let selected = [];
    if (mode === PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL) {
      selected = reliable.filter((candidate) => {
        const category = candidate.category || CATEGORY.OTHER;
        return !isSkuImageCandidate(candidate) &&
          (category === CATEGORY.MAIN || category === CATEGORY.DETAIL);
      });
    } else if (mode === PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY) {
      selected = reliable.filter((candidate) => (candidate.category || CATEGORY.OTHER) === CATEGORY.MAIN);
    } else if (mode === PRODUCT_IMAGE_IMPORT_MODE.MAIN_SKU) {
      selected = reliable.filter((candidate) => (candidate.category || CATEGORY.OTHER) === CATEGORY.MAIN || isSkuImageCandidate(candidate));
    } else if (mode === PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT) {
      selected = reliable.filter((candidate) => {
        const category = candidate.category || CATEGORY.OTHER;
        return category === CATEGORY.MAIN ||
          category === CATEGORY.DETAIL ||
          category === CATEGORY.OTHER ||
          isSkuImageCandidate(candidate);
      });
    } else if (mode === PRODUCT_IMAGE_IMPORT_MODE.MANUAL) {
      selected = candidates.filter((candidate) => state?.selected?.has(candidate.absoluteUrl));
    }
    return dedupeProductImageUploadCandidates(selected).map((candidate, index) => ({
      absoluteUrl: candidate.absoluteUrl,
      source_url: candidate.absoluteUrl,
      category: getProductImageUploadCategory(
        candidate,
        mode === PRODUCT_IMAGE_IMPORT_MODE.MANUAL || mode === PRODUCT_IMAGE_IMPORT_MODE.ALL_PRODUCT
      ),
      sort_order: index + 1
    })).filter((item) => item.absoluteUrl && item.category);
  }

  function normalizeManualLabel(label) {
    return MANUAL_LABEL_ORDER.includes(label) ? label : MANUAL_LABEL.UNKNOWN;
  }

  function formatAnnotationSequence(value) {
    return String(Math.max(1, Number(value) || 1)).padStart(3, "0");
  }

  function getCandidateIndex(state, candidate, fallbackIndex = 0) {
    if (!state || !Array.isArray(state.candidates) || !candidate) {
      return fallbackIndex;
    }
    const directIndex = state.candidates.indexOf(candidate);
    if (directIndex >= 0) {
      return directIndex;
    }
    if (candidate.absoluteUrl) {
      const urlIndex = state.candidates.findIndex((item) => item.absoluteUrl === candidate.absoluteUrl);
      if (urlIndex >= 0) {
        return urlIndex;
      }
    }
    return fallbackIndex;
  }

  function getCandidateAnnotationIdentity(candidate, index = 0) {
    const displayIndex = Math.max(1, Number.isInteger(index) ? index + 1 : Number(index) || 1);
    const sequence = formatAnnotationSequence(displayIndex);
    const existingId = typeof candidate?.candidateId === "string" ? candidate.candidateId.trim() : "";
    return {
      candidateId: existingId || "candidate-" + sequence,
      displayIndex,
      displayNumber: "#" + sequence
    };
  }

  function getManualLabel(state, candidate, index = 0) {
    const identity = getCandidateAnnotationIdentity(candidate, getCandidateIndex(state, candidate, index));
    return normalizeManualLabel(state.manualLabels.get(identity.candidateId));
  }

  function setManualLabel(state, candidate, label, index = 0) {
    const identity = getCandidateAnnotationIdentity(candidate, getCandidateIndex(state, candidate, index));
    const normalized = normalizeManualLabel(label);
    state.manualLabels.set(identity.candidateId, normalized);
    return normalized;
  }

  function clearManualLabels(state) {
    state.manualLabels.clear();
  }

  function getAnnotationStats(state) {
    const stats = {
      total: state.candidates.length,
      [MANUAL_LABEL.MAIN]: 0,
      [MANUAL_LABEL.DETAIL]: 0,
      [MANUAL_LABEL.NOISE]: 0,
      [MANUAL_LABEL.UNKNOWN]: 0
    };
    state.candidates.forEach((candidate, index) => {
      stats[getManualLabel(state, candidate, index)] += 1;
    });
    return stats;
  }

  function getPositiveDimension(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
  }

  function getNaturalSizeText(candidate) {
    const naturalWidth = getPositiveDimension(candidate.naturalWidth);
    const naturalHeight = getPositiveDimension(candidate.naturalHeight);
    if (naturalWidth && naturalHeight) {
      return naturalWidth + "×" + naturalHeight;
    }
    const width = getCandidateWidth(candidate);
    const height = getCandidateHeight(candidate);
    return width && height ? "可用尺寸 " + width + "×" + height : "尺寸未知";
  }

  function sanitizeEvidenceText(value, maxLength = 160) {
    if (value === null || value === undefined) {
      return "";
    }
    const normalized = String(value)
      .replace(/[\u0000-\u001f]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!normalized) {
      return "";
    }
    if (SENSITIVE_EVIDENCE_PATTERN.test(normalized)) {
      return "[redacted]";
    }
    if (/<\s*(html|body|script|style|div|span|img)\b/i.test(normalized)) {
      return "[redacted]";
    }
    return normalized.slice(0, maxLength);
  }

  function safeUrlForReport(value) {
    if (!value || typeof value !== "string") {
      return "";
    }
    if (/^data:/i.test(value)) {
      const mediaType = value.match(/^data:([^;,]+)/i)?.[1] || "unknown";
      return "data:" + mediaType;
    }
    if (/^blob:/i.test(value)) {
      try {
        const inner = new URL(value.slice(5));
        return inner.origin && inner.origin !== "null" ? "blob:" + inner.origin : "blob:";
      } catch (_error) {
        return "blob:";
      }
    }
    try {
      const parsed = new URL(value);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        parsed.username = "";
        parsed.password = "";
        parsed.search = "";
        parsed.hash = "";
        return parsed.origin + parsed.pathname;
      }
      if (parsed.protocol === "file:") {
        return "file://[local-file]";
      }
      parsed.search = "";
      parsed.hash = "";
      return parsed.href;
    } catch (_error) {
      return "";
    }
  }

  function summarizeDiscoverySource(candidate) {
    const sources = Array.isArray(candidate.sources) ? candidate.sources : [];
    const source = sources[0] || candidate || {};
    const parts = [
      source.sourceType || candidate.sourceType,
      source.tagName || candidate.tagName,
      source.attributeName || candidate.attributeName
    ].map((item) => sanitizeEvidenceText(item, 64)).filter(Boolean);
    return parts.join(" / ") || "UNKNOWN";
  }

  function sanitizeSourceEvidence(source) {
    return {
      sourceType: sanitizeEvidenceText(source.sourceType, 64) || null,
      tagName: sanitizeEvidenceText(source.tagName, 32) || null,
      attributeName: sanitizeEvidenceText(source.attributeName, 64) || null,
      elementId: sanitizeEvidenceText(source.elementId, 80) || null,
      className: sanitizeEvidenceText(source.className, 120) || null,
      role: sanitizeEvidenceText(source.role, 64) || null,
      context: sanitizeEvidenceText(source.context, 180) || null,
      scope: sanitizeEvidenceText(source.scope, 64) || null
    };
  }

  function buildDomEvidence(candidate) {
    const sources = Array.isArray(candidate.sources) ? candidate.sources : [];
    return {
      sourceType: sanitizeEvidenceText(candidate.sourceType, 64) || null,
      tagName: sanitizeEvidenceText(candidate.tagName, 32) || null,
      attributeName: sanitizeEvidenceText(candidate.attributeName, 64) || null,
      scope: sanitizeEvidenceText(candidate.scope, 64) || null,
      occurrenceCount: Number.isInteger(candidate.occurrenceCount) ? candidate.occurrenceCount : null,
      naturalWidth: getPositiveDimension(candidate.naturalWidth),
      naturalHeight: getPositiveDimension(candidate.naturalHeight),
      renderedWidth: getPositiveDimension(candidate.renderedWidth),
      renderedHeight: getPositiveDimension(candidate.renderedHeight),
      effectiveWidth: getCandidateWidth(candidate),
      effectiveHeight: getCandidateHeight(candidate),
      sources: sources.slice(0, 5).map(sanitizeSourceEvidence)
    };
  }

  function buildAnnotationReport(state, options = {}) {
    const exportedAt = options.now instanceof Date ? options.now : new Date();
    const pageUrl = options.pageUrl || state.report?.pageUrl || state.report?.sourcePageUrl || "";
    return {
      reportType: "PROJECT_012_TAOBAO_IMAGE_LABELS",
      schemaVersion: 1,
      exportedAt: exportedAt.toISOString(),
      platform: state.platform?.platform || platformApi.UNKNOWN_PLATFORM,
      mode: state.mode || core.GENERIC_FALLBACK,
      pageUrl: safeUrlForReport(pageUrl),
      stats: getAnnotationStats(state),
      candidates: state.candidates.map((candidate, index) => {
        const identity = getCandidateAnnotationIdentity(candidate, index);
        return {
          candidateId: identity.candidateId,
          displayIndex: identity.displayIndex,
          manualLabel: getManualLabel(state, candidate, index),
          automaticCategory: candidate.category || CATEGORY.OTHER,
          naturalWidth: getPositiveDimension(candidate.naturalWidth),
          naturalHeight: getPositiveDimension(candidate.naturalHeight),
          sourceDomain: getCandidateHostname(candidate),
          safeImageUrl: safeUrlForReport(candidate.absoluteUrl),
          discoverySource: summarizeDiscoverySource(candidate),
          domEvidence: buildDomEvidence(candidate)
        };
      })
    };
  }

  function buildAnnotationReportFilename(now = new Date()) {
    const timestamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    return "competitor-images/" + core.getLocalDatePath(now) + "/taobao-image-labels-" + timestamp + ".json";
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
    state.showSuspicious = false;
  }

  function countActiveFilters(state) {
    const filters = state?.filters || {};
    return [
      filters.category && filters.category !== "ALL",
      filters.minWidth !== undefined && filters.minWidth !== null && String(filters.minWidth).trim() !== "",
      filters.minHeight !== undefined && filters.minHeight !== null && String(filters.minHeight).trim() !== "",
      filters.format && filters.format !== "ALL",
      filters.hostname && filters.hostname !== "ALL",
      filters.selection && filters.selection !== "ALL",
      state?.showSuspicious === true
    ].filter(Boolean).length;
  }

  function setStatus(state, message, type = "") {
    state.status = typeof message === "string" ? message.trim() : "";
    state.statusType = state.status ? type : "";
  }

  function isJdCalibrationPageStatus(status) {
    if (!status) {
      return false;
    }
    if (status.pageType === "JD_NON_PRODUCT") {
      return true;
    }
    return status.pageType === "JD_PRODUCT" && status.selectorProfileState !== "FROZEN";
  }

  function resetJdCalibrationState(state) {
    state.jdCalibration = {
      pageStatus: null,
      permissionState: "UNKNOWN",
      calibrationState: "UNKNOWN",
      report: null,
      lastReportTabId: null
    };
  }

  function applyJdCalibrationStatus(state, status) {
    if (!isJdCalibrationPageStatus(status)) {
      resetJdCalibrationState(state);
      return false;
    }
    const host = status.diagnostic?.host || "";
    state.jdCalibration.pageStatus = status;
    state.jdCalibration.permissionState = status.permissionState || "UNKNOWN";
    state.jdCalibration.calibrationState = status.calibrationState || "UNKNOWN";
    state.jdCalibration.report = null;
    state.jdCalibration.lastReportTabId = null;
    state.platform = { platform: "JD", hostname: host };
    state.mode = JD_CALIBRATION_MODE;
    state.activeTabId = Number.isInteger(status.tabId) ? status.tabId : null;
    state.pageContext = status.pageTitle || host || "当前京东页面";
    state.filterDrawerOpen = false;
    return true;
  }

  function rememberJdFormalPageStatus(state, status) {
    if (!status || status.pageType !== "JD_PRODUCT" || status.selectorProfileState !== "FROZEN") {
      return false;
    }
    const host = status.diagnostic?.host || "";
    state.jdCalibration.pageStatus = status;
    state.jdCalibration.permissionState = status.permissionState || "UNKNOWN";
    state.jdCalibration.calibrationState = status.calibrationState || "UNKNOWN";
    state.jdCalibration.report = null;
    state.jdCalibration.lastReportTabId = null;
    state.platform = { platform: "JD", hostname: host || "item.jd.com" };
    state.activeTabId = Number.isInteger(status.tabId) ? status.tabId : state.activeTabId;
    state.pageContext = status.pageTitle || host || state.pageContext;
    return true;
  }

  function isAutoscanProductPageStatus(status) {
    return status?.pageType === "AUTOSCAN_PRODUCT" || status?.pageType === "TAOBAO_PRODUCT";
  }

  function rememberAutoscanProductPageStatus(state, status, scanGeneration) {
    if (!isAutoscanProductPageStatus(status)) {
      return false;
    }
    const platformId = safeProductDataText(status.platform || platformApi.UNKNOWN_PLATFORM).toUpperCase();
    if (platformId !== "TAOBAO" && platformId !== "TMALL") {
      return false;
    }
    const host = safeProductDataText(status.diagnostic?.host || "");
    const pageUrl = safeProductDataText(status.pageUrl || "");
    const productId = getProductIdFromPageUrl(platformId, pageUrl);
    state.platform = { platform: platformId, hostname: host };
    state.mode = platformId === "TMALL" ? "tmall-adapter" : "taobao-adapter";
    state.activeTabId = Number.isInteger(status.tabId) ? status.tabId : state.activeTabId;
    state.pageContext = status.pageTitle || host || state.pageContext || "当前商品页";
    state.productData = createEmptyProductData({
      platform: platformId,
      pageUrl,
      productId,
      pageIdentity: pageUrl ? "CURRENT_PAGE_STATUS" : "CURRENT_PAGE_URL",
      generation: scanGeneration,
      statusReason: "SCAN_PENDING"
    });
    state.pageReadinessDiagnostic = {
      urlType: safeProductDataText(status.diagnostic?.urlType || status.pageType || "UNKNOWN"),
      originPermissionState: safeProductDataText(status.diagnostic?.originPermissionState || status.permissionState || "UNKNOWN"),
      bridgePingState: safeProductDataText(status.diagnostic?.bridgePingState || "NOT_CHECKED"),
      reinjectionAttempted: status.diagnostic?.reinjectionAttempted === true,
      readyState: safeProductDataText(status.diagnostic?.readyState || "UNKNOWN"),
      attemptCount: Number.isInteger(status.diagnostic?.attemptCount) ? status.diagnostic.attemptCount : 0,
      generation: Number.isInteger(status.diagnostic?.generation) ? status.diagnostic.generation : scanGeneration,
      reasonCode: safeProductDataText(status.diagnostic?.reasonCode || status.pageType || "UNKNOWN")
    };
    return true;
  }

  function rememberPageReadinessFailure(state, error, scanGeneration, fallbackReason = "SCAN_FAILED") {
    const code = safeProductDataText(error?.code || fallbackReason || "SCAN_FAILED");
    const current = state.pageReadinessDiagnostic || {};
    state.pageReadinessDiagnostic = {
      urlType: current.urlType || safeProductDataText(state.platform?.platform || platformApi.UNKNOWN_PLATFORM),
      originPermissionState: current.originPermissionState || "UNKNOWN",
      bridgePingState: /BRIDGE|INJECTION|PAGE_URL|ACTIVE_TAB/i.test(code) ? "FAILED" : (current.bridgePingState || "NOT_CHECKED"),
      reinjectionAttempted: current.reinjectionAttempted === true || /INJECTION|BRIDGE/i.test(code),
      readyState: current.readyState || "UNKNOWN",
      attemptCount: Number.isInteger(current.attemptCount) ? current.attemptCount : 0,
      generation: Number.isInteger(current.generation) ? current.generation : scanGeneration,
      reasonCode: code
    };
  }

  function getPageUrl() {
    return typeof location !== "undefined" && location.href ? location.href : "";
  }

  function getInitialPlatform(url = getPageUrl()) {
    return platformApi.identifyPlatform(url);
  }

  function getProductIdFromPageUrl(platformId, pageUrl) {
    if (typeof productDataApi?.extractProductId === "function") {
      return safeProductDataText(productDataApi.extractProductId(platformId, pageUrl));
    }
    return "";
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

  function isMarketplaceDownloadPlatform(platformId) {
    return platformId === "TAOBAO" || platformId === "TMALL" || platformId === "JD";
  }

  function isSupportedDownloadPageUrl(platformId, pageUrl) {
    if (platformId === "JD") {
      return platformApi.isJdProductUrl(pageUrl);
    }
    return platformApi.isSupportedAutoscanProductUrl(pageUrl);
  }

  function createDownloadSource(collection, report, platform, scanGeneration) {
    const tabId = Number.isInteger(collection?.tabId) ? collection.tabId : null;
    const pageUrl = typeof collection?.pageUrl === "string" && collection.pageUrl
      ? collection.pageUrl
      : (typeof report?.pageUrl === "string" ? report.pageUrl : "");
    const platformId = typeof platform?.platform === "string" ? platform.platform : "";
    if (!Number.isInteger(tabId) || !pageUrl || !isMarketplaceDownloadPlatform(platformId)) {
      return null;
    }
    const identifiedPlatform = platformApi.identifyPlatform(pageUrl).platform;
    if (identifiedPlatform !== platformId || !isSupportedDownloadPageUrl(platformId, pageUrl)) {
      return null;
    }
    const source = {
      tabId,
      pageUrl,
      platform: platformId,
      scanGeneration
    };
    if (Number.isInteger(collection?.windowId)) {
      source.windowId = collection.windowId;
    }
    return source;
  }

  function createSidebar(documentRef, chromeApi = root.chrome, options = {}) {
    const state = createSidebarState();
    state.nativeSidePanel = options.nativeSidePanel === true;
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
    const jdAdapter = typeof root.Project012JdAdapter !== "undefined"
      ? root.Project012JdAdapter.adapter
      : jdApi?.adapter;
    if (jdAdapter) {
      registry.register(jdAdapter);
    }
    const ui = {};

    const style = documentRef.createElement("style");
    style.textContent = `
      :root { ${SIDEBAR_CUSTOM_PROPERTIES} }
      :host { all: initial; color-scheme: dark; ${SIDEBAR_CUSTOM_PROPERTIES} }
      * { box-sizing: border-box; }
      .shell { position: fixed; top: 0; right: 0; display: flex; width: clamp(320px, 48vw, 900px); max-width: 100vw; height: 100vh; min-height: 320px; color: #F1F3F5; font: 13px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; pointer-events: none; }
      .shell.native-side-panel { position: static; width: 100% !important; max-width: none; height: 100%; min-height: 100%; pointer-events: auto; }
      .shell.is-collapsed { width: 54px !important; height: auto; min-height: 0; top: 45%; }
      .panel { position: relative; display: flex; min-width: 0; flex: 1; flex-direction: column; overflow: hidden; border: 1px solid #30363D; border-right: 0; border-radius: 16px 0 0 16px; background: rgba(17, 20, 25, .96); box-shadow: -18px 0 54px rgba(0, 0, 0, .52); backdrop-filter: blur(16px); pointer-events: auto; }
      .shell.native-side-panel .panel { border: 0; border-radius: 0; box-shadow: none; }
      .shell.is-collapsed .panel, .shell.is-collapsed .resize-handle { display: none; }
      .assistant-shell { --assistant-route-duration: ${ASSISTANT_ROUTE_TRANSITION_MS}ms; --assistant-route-ease: ${ASSISTANT_ROUTE_TRANSITION_EASE}; --assistant-layer-duration: ${ASSISTANT_REVEAL_LAYER_TIMING.durationMs}ms; --assistant-layer-purple-delay: ${ASSISTANT_REVEAL_LAYER_TIMING.purpleDelayMs}ms; --assistant-layer-silk-delay: ${ASSISTANT_REVEAL_LAYER_TIMING.silkDelayMs}ms; --assistant-item-first-delay: ${ASSISTANT_MODULE_REVEAL_TIMING.firstDelayMs}ms; --assistant-item-duration: ${ASSISTANT_MODULE_REVEAL_TIMING.durationMs}ms; --assistant-item-stagger: ${ASSISTANT_MODULE_REVEAL_TIMING.staggerMs}ms; --assistant-hover-duration: ${ASSISTANT_HOVER_TRANSITION_MS}ms; --assistant-pink: ${ASSISTANT_SILK_COLORS.pinkReveal}; --assistant-purple: ${ASSISTANT_SILK_COLORS.purpleReveal}; --assistant-silk-base: ${ASSISTANT_SILK_COLORS.base}; --assistant-ink: ${ASSISTANT_SILK_COLORS.primaryText}; --assistant-muted: ${ASSISTANT_SILK_COLORS.secondaryText}; --assistant-index: ${ASSISTANT_SILK_COLORS.indexAccent}; --assistant-hover: ${ASSISTANT_SILK_COLORS.hoverAccent}; --studio-bg: #07080B; --studio-surface: #0D0F14; --studio-surface-soft: #14171D; --studio-ink: #F2F3F5; --studio-muted: #B3B7C0; --studio-subtle: #7F858F; --studio-border: rgba(255, 255, 255, .10); --studio-divider: rgba(255, 255, 255, .08); --studio-accent: #687083; --studio-accent-soft: #1C2028; --studio-success: #54D18B; --studio-warning: #E4B56B; --studio-error: #FF7A7A; --status-error-text: #FF7A7A; --status-success-text: #54D18B; --status-neutral-text: #A8ADB7; --studio-shadow: 0 18px 42px rgba(0, 0, 0, .38); position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; flex: 1; overflow: hidden; background: #07080B; }
      .assistant-route-page { position: absolute; inset: 0; display: flex; width: 100%; min-width: 100%; height: 100%; min-height: 0; overflow-x: hidden; overflow-y: auto; transition: transform var(--assistant-route-duration) var(--assistant-route-ease); will-change: transform; }
      .assistant-route-page.is-route-inactive, .assistant-route-page[inert] { pointer-events: none; }
      .assistant-shell.is-route-transitioning .assistant-route-page { pointer-events: none; }
      .assistant-reveal-layer { position: absolute; inset: 0; width: 100%; height: 100%; min-width: 100%; transform: translate3d(100%, 0, 0); will-change: transform; pointer-events: none; }
      .assistant-reveal-pink { z-index: 1; background: var(--assistant-pink); }
      .assistant-reveal-purple { z-index: 2; background: var(--assistant-purple); }
      .assistant-home-page { z-index: 3; flex-direction: column; gap: clamp(20px, 4.5vh, 42px); padding: clamp(30px, 7vh, 66px) clamp(22px, 5vw, 58px) clamp(18px, 4vh, 36px); color: var(--assistant-ink); background: var(--assistant-silk-base); font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif; }
      .assistant-silk-fallback, .assistant-silk-canvas, .assistant-readability-veil { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      .assistant-silk-fallback { z-index: 0; background:
        radial-gradient(ellipse at 18% 32%, rgba(54, 47, 74, .20), transparent 38%),
        radial-gradient(ellipse at 52% 54%, rgba(76, 66, 100, .18), transparent 44%),
        radial-gradient(ellipse at 86% 76%, rgba(49, 43, 66, .22), transparent 36%),
        linear-gradient(138deg, #010103 0%, #100E16 29%, #030305 51%, #15111D 72%, #020204 100%);
      }
      .assistant-silk-canvas { z-index: 1; display: block; background: var(--assistant-silk-base); }
      .assistant-home-page.is-silk-fallback .assistant-silk-canvas { display: none; }
      .assistant-readability-veil { z-index: 2; background:
        radial-gradient(ellipse at 18% 40%, rgba(1, 1, 3, .22), transparent 46%),
        radial-gradient(ellipse at 50% 50%, transparent 24%, rgba(1, 1, 3, .16) 100%),
        linear-gradient(90deg, rgba(1, 1, 3, .18) 0%, rgba(1, 1, 3, .12) 42%, rgba(1, 1, 3, .10) 72%, rgba(1, 1, 3, .18) 100%);
      }
      .assistant-menu-panel { position: relative; z-index: 3; }
      .assistant-workbench { z-index: 1; flex-direction: column; color: var(--studio-ink); color-scheme: dark; background: var(--studio-bg); }
      .assistant-menu-toggle { position: static; flex: 0 0 auto; border-color: var(--studio-border); color: var(--studio-ink); background: var(--studio-surface); }
      .assistant-menu-toggle[hidden] { display: none; }
      .assistant-menu-toggle:hover:not(:disabled), .assistant-menu-toggle:focus-visible { border-color: var(--studio-accent); background: var(--studio-accent-soft); }
      .assistant-menu { margin: 0; }
      .assistant-menu-panel { display: flex; width: 100%; min-height: 100%; flex-direction: column; }
      @keyframes assistant-layer-reveal { from { transform: translate3d(100%, 0, 0); } to { transform: translate3d(0, 0, 0); } }
      @keyframes assistant-module-rise { from { transform: translate3d(0, 112%, 0); } to { transform: translate3d(0, 0, 0); } }
      @keyframes assistant-index-rise { from { opacity: 0; transform: translate3d(0, 112%, 0); } to { opacity: 1; transform: translateY(.35em); } }
      @keyframes assistant-status-rise { from { opacity: 0; transform: translate3d(0, 112%, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
      .assistant-shell.is-initial-entering .assistant-reveal-pink { animation: assistant-layer-reveal var(--assistant-layer-duration) var(--assistant-route-ease) 0ms both; }
      .assistant-shell.is-initial-entering .assistant-reveal-purple { animation: assistant-layer-reveal var(--assistant-layer-duration) var(--assistant-route-ease) var(--assistant-layer-purple-delay) both; }
      .assistant-shell.is-initial-entering .assistant-home-page { animation: assistant-layer-reveal var(--assistant-layer-duration) var(--assistant-route-ease) var(--assistant-layer-silk-delay) both; }
      .assistant-menu-title { display: none; }
      .assistant-menu-list { display: grid; gap: clamp(10px, 2.3vh, 20px); margin: clamp(28px, 9vh, 86px) 0 0; padding: 0; list-style: none; }
      .assistant-menu-item { position: relative; display: block; width: 100%; min-height: clamp(58px, 12vh, 112px); padding: 0; border: 0; border-radius: 0; color: var(--assistant-ink); background: transparent; text-align: left; transform: none; opacity: 1; transition: color var(--assistant-hover-duration) ease, transform var(--assistant-hover-duration) ease; transition-delay: 0ms; }
      .assistant-menu-item:hover:not(:disabled), .assistant-menu-item:focus-visible { color: var(--assistant-hover); background: transparent; transform: none; }
      .assistant-menu-item:focus-visible { outline-color: rgba(177, 158, 239, .56); }
      .assistant-module-title-row { display: inline-flex; max-width: 100%; align-items: flex-start; gap: clamp(7px, 1.4vw, 12px); white-space: nowrap; }
      .assistant-module-reveal-window { display: block; max-width: 100%; overflow: hidden; padding-bottom: .07em; }
      .assistant-module-reveal-content { display: inline-block; transform: translate3d(0, 0, 0); transition: color var(--assistant-hover-duration) ease; transition-delay: 0ms; will-change: transform; }
      .assistant-menu-label { display: inline-block; color: currentColor; font-size: clamp(34px, 9.8vw, 82px); font-weight: 950; letter-spacing: -.08em; line-height: .98; }
      .assistant-menu-index { color: var(--assistant-index); font-size: clamp(11px, 1.9vw, 15px); font-weight: 900; line-height: 1; transform: translateY(.35em); transition: color var(--assistant-hover-duration) ease, opacity var(--assistant-hover-duration) ease; transition-delay: 0ms; }
      .assistant-menu-status { display: block; margin-top: clamp(2px, .8vh, 6px); color: var(--assistant-muted); font-size: clamp(10px, 1.6vw, 12px); font-weight: 800; letter-spacing: .02em; transition: color var(--assistant-hover-duration) ease, opacity var(--assistant-hover-duration) ease; transition-delay: 0ms; }
      .assistant-menu-item:hover:not(:disabled) .assistant-menu-index, .assistant-menu-item:focus-visible .assistant-menu-index, .assistant-menu-item:hover:not(:disabled) .assistant-menu-status, .assistant-menu-item:focus-visible .assistant-menu-status { color: var(--assistant-hover); opacity: 1; }
      .assistant-shell.is-initial-entering .assistant-module-reveal-content { transform: translate3d(0, 112%, 0); animation: assistant-module-rise var(--assistant-item-duration) var(--assistant-route-ease) both; }
      .assistant-shell.is-initial-entering .assistant-menu-index { opacity: 0; animation: assistant-index-rise var(--assistant-item-duration) var(--assistant-route-ease) both; }
      .assistant-shell.is-initial-entering .assistant-menu-status { opacity: 0; animation: assistant-status-rise var(--assistant-item-duration) var(--assistant-route-ease) both; }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(1) .assistant-module-reveal-content { animation-delay: var(--assistant-item-first-delay); }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(2) .assistant-module-reveal-content { animation-delay: calc(var(--assistant-item-first-delay) + var(--assistant-item-stagger)); }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(3) .assistant-module-reveal-content { animation-delay: calc(var(--assistant-item-first-delay) + var(--assistant-item-stagger) * 2); }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(1) .assistant-menu-index, .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(1) .assistant-menu-status { animation-delay: var(--assistant-item-first-delay); }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(2) .assistant-menu-index, .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(2) .assistant-menu-status { animation-delay: calc(var(--assistant-item-first-delay) + var(--assistant-item-stagger)); }
      .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(3) .assistant-menu-index, .assistant-shell.is-initial-entering .assistant-menu-list > li:nth-child(3) .assistant-menu-status { animation-delay: calc(var(--assistant-item-first-delay) + var(--assistant-item-stagger) * 2); }
      .assistant-planned-note { margin: auto 0 0; max-width: 62ch; padding: 0; border: 0; border-radius: 0; color: var(--assistant-muted); background: transparent; font-size: clamp(11px, 1.7vw, 12px); line-height: 1.6; }
      .assistant-back { min-height: 28px; padding: 0; border: 0; color: #C6CCD4; background: transparent; font-size: 12px; }
      .assistant-back:hover:not(:disabled) { color: #F1F3F5; background: transparent; transform: none; }
      .handle { align-self: center; min-width: 54px; min-height: 48px; padding: 0 10px; border: 1px solid #30363D; border-right: 0; border-radius: 14px 0 0 14px; color: #F1F3F5; background: #111419; cursor: pointer; font: inherit; font-weight: 700; pointer-events: auto; }
      .shell:not(.is-collapsed) .handle { display: none; }
      .resize-handle { z-index: 2; width: 12px; flex: 0 0 12px; border: 0; border-left: 2px solid #30363D; background: rgba(9, 10, 12, .6); cursor: col-resize; pointer-events: auto; }
      .resize-handle:hover, .shell.is-resizing .resize-handle { border-left-color: #D7DBE0; background: rgba(48, 54, 61, .7); }
      .header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: flex-start; gap: 14px 16px; padding: 20px 24px 16px; border-bottom: 1px solid var(--studio-divider); background: var(--studio-surface); }
      .header > div:first-child { min-width: 0; }
      .title { margin: 0; color: var(--studio-ink); font-size: 22px; letter-spacing: -.03em; }
      .subtle { margin: 4px 0 0; color: var(--studio-muted); font-size: 12px; }
      .header-actions, .toolbar { display: flex; flex-wrap: wrap; gap: 8px; }
      .header-actions { max-width: 100%; align-items: flex-start; justify-content: flex-end; }
      .header-actions > button, .header-actions > .advanced-actions { flex: 0 0 auto; }
      .advanced-actions { position: relative; }
      .advanced-actions summary { min-height: 34px; padding: 8px 12px; border: 1px solid var(--studio-border); border-radius: 9px; color: var(--studio-muted); background: var(--studio-surface); cursor: pointer; font-size: 12px; font-weight: 800; list-style: none; }
      .advanced-actions summary::-webkit-details-marker { display: none; }
      .advanced-actions[open] summary { color: var(--studio-ink); border-color: var(--studio-accent); background: var(--studio-accent-soft); }
      .advanced-actions-body { position: absolute; z-index: 6; top: calc(100% + 8px); right: 0; display: grid; gap: 8px; min-width: 220px; width: min(420px, calc(100vw - 36px)); max-height: min(78vh, 620px); overflow: auto; padding: 10px; border: 1px solid var(--studio-border); border-radius: 12px; background: var(--studio-surface); box-shadow: var(--studio-shadow); }
      .advanced-diagnostics-section { border: 1px solid var(--studio-border); border-radius: 10px; background: var(--studio-surface-soft); overflow: hidden; }
      .advanced-diagnostics-section summary { border: 0; border-radius: 0; background: transparent; }
      .advanced-diagnostics-section[open] summary { background: var(--studio-accent-soft); }
      button, select, input { font: inherit; }
      button { min-height: 34px; padding: 0 12px; border: 1px solid var(--studio-border); border-radius: 9px; color: var(--studio-ink); background: var(--studio-surface); cursor: pointer; font-size: 12px; font-weight: 700; transition: background var(--motion-fast) var(--motion-ease), transform var(--motion-fast) var(--motion-ease), border-color var(--motion-fast) var(--motion-ease), box-shadow var(--motion-fast) var(--motion-ease); }
      button:hover:not(:disabled) { border-color: var(--studio-accent); background: var(--studio-accent-soft); transform: translateY(-1px); }
      button:active:not(:disabled) { transform: translateY(0) scale(.98); }
      button.primary { color: #FFFFFF; border-color: var(--studio-accent); background: var(--studio-accent); }
      button.accent { color: #FFFFFF; border-color: var(--studio-success); background: var(--studio-success); }
      button.is-popping:not(:disabled) { animation: button-pop var(--motion-base) var(--motion-pop); }
      button:disabled { cursor: not-allowed; opacity: .45; }
      button:focus-visible, select:focus-visible, input:focus-visible { outline: 3px solid rgba(168, 173, 183, .28); outline-offset: 2px; }
      .workspace { display: flex; min-height: 0; flex: 1; overflow: hidden; }
      .results { min-width: 0; flex: 1 1 auto; overflow: auto; padding: 18px 20px 24px; background: var(--studio-bg); }
      .product-summary { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 12px; margin-bottom: 14px; padding: 12px; border: 1px solid var(--studio-border); border-radius: 14px; background: var(--studio-surface); }
      .product-summary-thumb { display: grid; width: 64px; height: 64px; place-items: center; overflow: hidden; border-radius: 12px; background: var(--studio-surface-soft); color: var(--studio-muted); font-size: 11px; }
      .product-summary-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
      .product-summary-main { min-width: 0; display: grid; gap: 7px; }
      .product-summary-title { display: -webkit-box; margin: 0; overflow: hidden; color: var(--studio-ink); font-size: 14px; font-weight: 850; line-height: 1.25; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
      .product-summary-grid { display: flex; flex-wrap: wrap; gap: 6px; }
      .product-summary-chip { padding: 4px 7px; border-radius: 999px; color: var(--studio-muted); background: var(--studio-surface-soft); font-size: 10px; font-weight: 800; }
      .workbench-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
      .workbench-tab { min-height: 38px; border-color: var(--studio-border); background: var(--studio-surface); }
      .workbench-tab[aria-selected=true] { border-color: var(--studio-accent); color: #FFFFFF; background: var(--studio-accent); }
      .image-material-panel[hidden], .product-data-panel[hidden], .save-bar[hidden] { display: none; }
      .results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .results-heading h3, .filter-panel h3 { margin: 0; color: var(--studio-ink); font-size: 15px; }
      .filter-toggle { position: relative; }
      .filter-toggle.is-active { border-color: var(--studio-accent); background: var(--studio-accent-soft); }
      .filter-toggle.has-active-filters { padding-right: 20px; border-color: rgba(84, 209, 139, .66); color: var(--studio-success); }
      .filter-toggle.has-active-filters::after { content: ""; position: absolute; top: 8px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: var(--studio-success); box-shadow: none; }
      .annotation-toggle.is-active { border-color: var(--studio-success); color: var(--studio-success); background: rgba(84, 209, 139, .12); }
      .annotation-summary { display: flex; flex-wrap: wrap; gap: 6px 10px; margin: 0 0 12px; color: var(--studio-muted); font-size: 11px; }
      .annotation-summary strong { color: var(--studio-ink); }
      .annotation-grid { column-width: 190px; column-count: auto; column-gap: 10px; }
      .annotation-card { display: inline-block; width: 100%; min-width: 0; margin: 0 0 10px; break-inside: avoid; overflow: hidden; border: 1px solid var(--studio-border); border-radius: 12px; background: var(--studio-surface); }
      .annotation-card:hover, .annotation-card:focus-within { border-color: var(--studio-accent); }
      .annotation-number { padding: 8px 10px 0; color: var(--studio-ink); font-size: 12px; font-weight: 800; }
      .annotation-thumb { display: grid; min-height: 100px; margin: 8px 8px 0; place-items: center; overflow: hidden; border-radius: 8px; background: var(--studio-surface-soft); }
      .annotation-thumb img { display: block; width: 100%; height: auto; object-fit: contain; }
      .annotation-thumb .thumb-fallback { padding: 16px 8px; }
      .annotation-details { display: grid; gap: 3px; padding: 9px 10px 6px; }
      .annotation-details p { margin: 0; color: var(--studio-muted); font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }
      .annotation-details .annotation-auto { color: var(--studio-ink); font-weight: 700; }
      .annotation-details .annotation-manual { color: var(--studio-success); font-weight: 700; }
      .annotation-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 8px 10px 10px; }
      .annotation-label { min-height: 30px; padding: 0 6px; color: var(--studio-muted); background: var(--studio-surface-soft); font-size: 10px; }
      .annotation-label.is-active { border-color: var(--studio-success); color: var(--studio-success); background: rgba(84, 209, 139, .12); }
      .jd-calibration-panel { display: grid; gap: 12px; padding: 16px; border: 1px solid var(--studio-border); border-radius: 14px; background: var(--studio-surface); }
      .jd-calibration-panel h4 { margin: 0; color: var(--studio-ink); font-size: 15px; }
      .jd-calibration-panel p { margin: 0; color: var(--studio-muted); font-size: 12px; line-height: 1.55; }
      .jd-calibration-panel strong { color: var(--studio-ink); }
      .jd-calibration-panel .jd-warning { color: var(--studio-warning); }
      .jd-calibration-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .jd-calibration-stat { padding: 9px 10px; border: 1px solid var(--studio-border); border-radius: 10px; background: var(--studio-surface-soft); }
      .jd-calibration-stat span { display: block; color: var(--studio-muted); font-size: 10px; }
      .jd-calibration-stat strong { display: block; margin-top: 2px; font-size: 13px; }
      .group { position: relative; margin-bottom: 20px; }
      .group.is-drop-target { outline: 2px dashed var(--studio-accent); outline-offset: 4px; border-radius: 12px; }
      .group-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; padding: 8px 10px; border: 1px solid var(--studio-border); border-radius: 10px; background: var(--studio-surface); }
      .group-heading.is-drop-target { border-color: var(--studio-accent); background: var(--studio-accent-soft); }
      .group-collapse-toggle { display: inline-flex; min-width: 0; flex: 1 1 auto; align-items: center; justify-content: flex-start; gap: 8px; padding: 0; border: 0; color: var(--studio-ink); background: transparent; text-align: left; }
      .group-collapse-toggle:hover:not(:disabled) { border-color: transparent; background: transparent; transform: none; }
      .group-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 800; }
      .group-arrow { display: inline-grid; width: 18px; height: 18px; flex: 0 0 18px; place-items: center; color: var(--studio-muted); transform: rotate(90deg); transition: transform var(--motion-group) var(--motion-ease), color var(--motion-fast) var(--motion-ease); }
      .group.is-collapsed .group-arrow { transform: rotate(0deg); }
      .group-collapse-toggle:hover .group-arrow, .group-collapse-toggle:focus-visible .group-arrow { color: var(--studio-accent); }
      .group-select { display: inline-flex; flex: 0 0 auto; align-items: center; gap: 7px; color: var(--studio-muted); font-size: 11px; font-weight: 800; }
      .group-count { color: var(--studio-muted); font-size: 11px; }
      .group-body { height: auto; overflow: visible; opacity: 1; transition: height var(--motion-group) var(--motion-ease), opacity calc(var(--motion-group) - 80ms) var(--motion-ease); }
      .group.is-collapsed .group-body { overflow: hidden; pointer-events: none; }
      .drop-hint { display: none; margin: 0 0 8px; color: var(--studio-muted); font-size: 10px; }
      .workbench-groups.is-dragging .drop-hint { display: block; }
      .workbench-groups.is-dragging .group-heading { border-color: rgba(104, 112, 131, .62); }
      .grid { column-width: 132px; column-count: auto; column-gap: 6px; overflow: visible; }
      .accordion-grid { column-width: auto; column-count: initial; }
      .horizontal-gallery { display: grid; width: 100%; gap: 6px; overflow: visible; column-width: auto; column-count: initial; }
      .gallery-row { position: relative; z-index: 0; display: flex; width: 100%; min-width: 0; gap: 5px; align-items: stretch; overflow: hidden; isolation: isolate; }
      .gallery-row.is-row-active { z-index: 3; }
      .horizontal-gallery .card { --gallery-flex-grow: 1; --gallery-card-z: 1; position: relative; z-index: var(--gallery-card-z); display: flex; flex-grow: var(--gallery-flex-grow); flex-shrink: 1; flex-basis: 0; min-width: 0; margin: 0; overflow: hidden; flex-direction: column; scroll-snap-align: start; transition-property: flex-grow, filter; transition-duration: var(--motion-gallery), var(--motion-fast); transition-timing-function: var(--motion-ease); }
      .horizontal-gallery .card.is-gallery-active { --gallery-flex-grow: 4; --gallery-card-z: 2; }
      .horizontal-gallery.is-single .card, .horizontal-gallery.is-single .card.is-gallery-active { --gallery-flex-grow: 1; }
      .horizontal-gallery.is-few .card.is-gallery-active { --gallery-flex-grow: 3.4; }
      .horizontal-gallery .thumb { height: clamp(132px, 24vw, 216px); overflow: hidden; }
      .horizontal-gallery .thumb img { width: 100%; height: 100%; object-fit: cover; object-position: center; transition: filter var(--motion-fast) var(--motion-ease); }
      .masonry-grid { column-width: 132px; column-count: auto; column-gap: 6px; overflow: visible; }
      .masonry-grid .card { --masonry-transform-origin: center center; display: inline-block; width: 100%; margin: 0 0 6px; transform-origin: var(--masonry-transform-origin); transition-property: transform, filter; transition-duration: var(--motion-zoom), var(--motion-fast); transition-timing-function: var(--motion-ease); }
      .masonry-grid .card.is-masonry-left { --masonry-transform-origin: left top; }
      .masonry-grid .card.is-masonry-right { --masonry-transform-origin: right top; }
      .masonry-grid .card.is-masonry-middle { --masonry-transform-origin: center top; }
      .masonry-grid .card:hover, .masonry-grid .card:focus, .masonry-grid .card:focus-within, .masonry-grid .card.is-masonry-hover { z-index: 6; transform: scale(1.32); }
      .masonry-grid .thumb img { width: 100%; height: auto; object-fit: initial; }
      .card { position: relative; min-width: 0; margin: 0 0 6px; break-inside: avoid; overflow: visible; border: 0; border-radius: 8px; background: transparent; box-shadow: none; cursor: pointer; transition: filter var(--motion-fast) var(--motion-ease), transform var(--motion-fast) var(--motion-ease), outline-color var(--motion-fast) var(--motion-ease), box-shadow var(--motion-fast) var(--motion-ease), background var(--motion-fast) var(--motion-ease); }
      .card.is-layout-shifting { opacity: var(--layout-start-opacity, 1); transform: translate3d(var(--layout-shift-x, 0px), var(--layout-shift-y, 0px), 0) !important; transition: none !important; will-change: transform, opacity; }
      .card.is-layout-entering { opacity: 0; }
      .card.is-layout-animating { opacity: 1; transform: translate3d(0, 0, 0) !important; transition: transform var(--motion-layout) var(--motion-ease), opacity var(--motion-layout) var(--motion-ease), filter var(--motion-fast) var(--motion-ease) !important; will-change: transform, opacity; }
      .card:hover, .card:focus-visible, .card:focus-within { filter: brightness(1.04); }
      .card:focus-visible { outline: 2px solid var(--studio-accent); outline-offset: 2px; }
      .card.is-selected, .card.is-selected:hover, .card.is-selected:focus-visible, .card.is-selected:focus-within { outline: 3px solid var(--studio-success); outline-offset: -3px; background: rgba(84, 209, 139, .10); box-shadow: inset 0 0 0 2px rgba(84, 209, 139, .96), 0 0 0 1px rgba(84, 209, 139, .50), 0 12px 28px rgba(15, 118, 76, .26); filter: none; }
      .card.is-low-quality:not(.is-selected) { filter: saturate(.74) brightness(.9); }
      .card.is-dragging { opacity: .55; transform: scale(.98); }
      .card-head { position: absolute; z-index: 2; top: 8px; right: 8px; left: 8px; display: flex; align-items: center; justify-content: space-between; pointer-events: none; opacity: 0; visibility: hidden; transition: opacity 140ms ease, visibility 140ms ease; }
      .card:hover .card-head, .card:focus .card-head, .card:focus-within .card-head { opacity: 1; visibility: visible; }
      .card-checkbox { width: 20px; height: 20px; margin: 0; accent-color: var(--studio-success); pointer-events: auto; cursor: pointer; }
      .selection-indicator { position: absolute; z-index: 4; bottom: 8px; left: 8px; display: grid; min-width: 42px; height: 24px; padding: 0 9px; place-items: center; border: 1px solid rgba(255, 255, 255, .78); border-radius: 999px; color: #062F1F; background: var(--studio-success); box-shadow: 0 8px 20px rgba(5, 71, 44, .35); font-size: 12px; font-weight: 900; letter-spacing: .02em; line-height: 1; opacity: 0; pointer-events: none; transition: opacity 140ms ease; }
      .card.is-selected .selection-indicator { opacity: 1; }
      .preview-button { display: grid; min-width: 44px; height: 28px; min-height: 28px; padding: 0 10px; place-items: center; border-color: var(--studio-border); border-radius: 999px; color: var(--studio-ink); background: rgba(13, 15, 20, .92); font-size: 12px; font-weight: 800; line-height: 1; pointer-events: auto; }
      .preview-button:hover:not(:disabled) { border-color: var(--studio-accent); background: var(--studio-accent-soft); }
      .thumb { display: block; min-height: 0; overflow: visible; background: transparent; }
      .thumb img { display: block; width: 100%; height: auto; max-height: none; transition: filter 140ms ease; }
      .card:hover .thumb img, .card:focus-within .thumb img { filter: brightness(1.06); }
      .thumb-fallback { padding: 12px 8px; color: var(--studio-muted); font-size: 10px; text-align: center; }
      .card-info { position: absolute; z-index: 1; right: 0; bottom: 0; left: 0; display: grid; gap: 3px; padding: 28px 9px 9px; color: var(--studio-ink); background: linear-gradient(180deg, transparent, rgba(8, 9, 12, .95) 42%); pointer-events: none; opacity: 0; visibility: hidden; transition: opacity 140ms ease, visibility 140ms ease; }
      .card:hover .card-info, .card:focus .card-info, .card:focus-within .card-info { pointer-events: auto; opacity: 1; visibility: visible; }
      .card-category { color: var(--studio-ink); font-size: 11px; font-weight: 800; }
      .card-meta, .card-reason { margin: 0; color: var(--studio-muted); font-size: 10px; line-height: 1.45; }
      .card-reason { color: var(--studio-warning); }
      .empty { padding: 38px 16px; border: 1px dashed var(--studio-border); border-radius: 12px; color: var(--studio-muted); background: rgba(20, 23, 29, .58); text-align: center; }
      .filter-panel { width: 0px; min-width: 0; flex: 0 0 auto; overflow: hidden; border-left: 1px solid transparent; background: var(--studio-surface); pointer-events: none; transition: width var(--motion-drawer) var(--motion-ease), border-color var(--motion-drawer) var(--motion-ease); }
      .workspace.is-filter-open .filter-panel { width: var(--drawer-width); border-left-color: var(--studio-divider); pointer-events: auto; }
      .filter-panel-inner { width: var(--drawer-width); height: 100%; overflow: auto; padding: 18px; opacity: 0; transform: translateX(100%); transition: opacity 900ms var(--motion-ease), transform var(--motion-drawer) var(--motion-ease); }
      .workspace.is-filter-open .filter-panel-inner { opacity: 1; transform: translateX(0); }
      .filter-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
      .filter-heading h3 { margin: 0; }
      .filter-close { min-width: 54px; padding: 0 10px; }
      .filter-field { display: grid; gap: 5px; margin-bottom: 12px; color: var(--studio-muted); font-size: 11px; font-weight: 700; }
      .filter-field input[type=number], .filter-field select { width: 100%; min-height: 32px; padding: 0 8px; border: 1px solid var(--studio-border); border-radius: 8px; color: var(--studio-ink); background: var(--studio-surface); }
      .product-data-panel { display: grid; gap: 12px; }
      .product-data-section { border: 1px solid var(--studio-border); border-radius: 14px; background: var(--studio-surface); overflow: hidden; }
      .product-data-section summary { cursor: pointer; padding: 12px 14px; color: var(--studio-ink); font-weight: 850; }
      .product-data-body { display: grid; gap: 8px; padding: 0 14px 14px; color: var(--studio-muted); font-size: 12px; }
      .product-data-empty { margin: 0; color: var(--studio-muted); line-height: 1.55; }
      .product-data-row { display: grid; grid-template-columns: minmax(82px, .4fr) minmax(0, 1fr); gap: 10px; }
      .product-data-label { color: var(--studio-muted); }
      .product-data-value { min-width: 0; overflow-wrap: anywhere; color: var(--studio-ink); }
      .visible-product-card { display: grid; min-width: 0; gap: 12px; padding: 12px; border: 1px solid var(--studio-border); border-radius: 12px; background: #101319; }
      .visible-product-title { margin: 0; color: var(--studio-ink); font-size: 14px; font-weight: 800; line-height: 1.45; overflow-wrap: anywhere; word-break: break-word; }
      .visible-product-store { margin: -3px 0 0; color: var(--studio-muted); font-size: 12px; overflow-wrap: anywhere; word-break: break-word; }
      .visible-product-price-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .visible-product-price { display: grid; min-width: 0; gap: 3px; padding: 10px; border: 1px solid var(--studio-border); border-radius: 10px; background: #151922; }
      .visible-product-price span:first-child { color: var(--studio-muted); font-size: 11px; }
      .visible-product-price span:last-child { color: var(--studio-ink); font-size: 13px; font-weight: 800; overflow-wrap: anywhere; word-break: break-word; }
      .visible-product-price-current { border-color: rgba(255, 106, 0, .42); background: rgba(255, 106, 0, .10); }
      .visible-product-price-current span:last-child { color: #FF7A1A; font-size: 16px; font-weight: 950; }
      .visible-product-price-original { background: #11141B; }
      .visible-product-price-original span:last-child { color: #9CA3AF; font-weight: 700; text-decoration-color: rgba(156, 163, 175, .55); }
      .visible-product-status-row { display: flex; flex-wrap: wrap; gap: 6px; }
      .visible-product-status-chip { display: inline-flex; max-width: 100%; align-items: center; gap: 5px; padding: 5px 8px; border: 1px solid var(--studio-border); border-radius: 999px; color: var(--studio-muted); background: #131720; font-size: 11px; font-weight: 800; line-height: 1.3; overflow-wrap: anywhere; }
      .visible-product-status-chip strong { color: var(--studio-ink); font-weight: 850; }
      .visible-product-list { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
      .visible-product-list li { min-width: 0; padding: 8px 10px; border: 1px solid var(--studio-border); border-radius: 9px; background: #131720; color: var(--studio-ink); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; word-break: break-word; }
      .visible-product-promotion-list li { border-color: rgba(255, 106, 0, .34); color: #FFD6BA; background: rgba(255, 106, 0, .10); }
      .visible-product-param-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
      .visible-product-param { display: grid; min-width: 0; gap: 3px; padding: 8px 10px; border: 1px solid var(--studio-border); border-radius: 9px; background: #131720; font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; word-break: break-word; }
      .visible-product-param-name { color: var(--studio-muted); }
      .visible-product-param-value { color: var(--studio-ink); font-weight: 750; }
      .product-data-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .product-image-import-field { display: grid; flex: 1 1 180px; min-width: 180px; gap: 4px; color: var(--studio-muted); font-size: 11px; font-weight: 800; }
      .product-image-import-field select { width: 100%; min-height: 34px; padding: 0 8px; border: 1px solid var(--studio-border); border-radius: 9px; color: var(--studio-ink); background: var(--studio-surface); }
      .product-data-retry-images[hidden] { display: none; }
      .product-data-export-note { margin: 0; color: var(--studio-muted); font-size: 11px; }
      .product-data-local-system-note { flex-basis: 100%; }
      .product-data-local-system-note.is-success { color: var(--studio-success); }
      .product-data-local-system-note.is-error { color: var(--studio-error); }
      .product-data-local-save:not(:disabled) { border-color: rgba(84, 209, 139, .38); }
      .product-data-task-note { flex-basis: 100%; }
      .product-data-task-note.is-success { color: var(--studio-success); }
      .product-data-task-note.is-warning { color: var(--studio-warning); }
      .product-data-task-note.is-error { color: var(--studio-error); }
      .check-field { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; margin: 14px 0; padding: 9px 10px; border: 1px solid var(--studio-border); border-radius: 10px; color: var(--studio-muted); background: var(--studio-surface); font-size: 11px; font-weight: 700; cursor: pointer; }
      .check-field:hover, .check-field:focus-within { border-color: var(--studio-accent); color: var(--studio-ink); }
      .check-field span { min-width: 0; flex: 1; overflow: visible; white-space: normal; }
      .check-field input[type=checkbox] { flex: 0 0 auto; width: 18px; height: 18px; margin: 0; accent-color: var(--studio-success); cursor: pointer; }
      .warning { margin: 0 0 12px; color: var(--studio-warning); font-size: 11px; }
      .notice { position: absolute; z-index: 3; top: 14px; left: 50%; display: flex; align-items: center; gap: 10px; max-width: calc(100% - 28px); padding: 9px 12px; border: 1px solid var(--studio-border); border-radius: 999px; color: var(--status-neutral-text); background: rgba(13, 15, 20, .98); box-shadow: var(--studio-shadow); font-weight: 600; transform: translateX(-50%); pointer-events: auto; animation: notice-in 180ms ease-out; }
      .notice.success { border-color: rgba(84, 209, 139, .48); color: var(--status-success-text); background: rgba(14, 30, 22, .98); }
      .notice.warning { margin: 0; border-color: rgba(168, 173, 183, .30); color: var(--status-neutral-text); background: rgba(13, 15, 20, .98); }
      .notice.error { margin: 0; border-color: rgba(255, 122, 122, .48); color: var(--status-error-text); background: rgba(36, 18, 20, .98); }
      .notice.error.is-shaking { animation: notice-in 180ms var(--motion-ease), error-shake 360ms var(--motion-ease); }
      .notice-message { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .notice[hidden], .notice-close[hidden] { display: none; }
      .notice-close { min-width: 24px; min-height: 24px; padding: 0; border-radius: 50%; }
      .save-bar { justify-content: flex-end; padding: 10px 18px; border-top: 1px solid var(--studio-divider); background: rgba(7, 8, 11, .96); pointer-events: auto; }
      .particle-layer { position: absolute; z-index: 4; inset: 0; overflow: hidden; pointer-events: none; }
      .success-particle { position: absolute; right: 24px; bottom: 18px; width: 6px; height: 6px; border-radius: 50%; background: var(--studio-success); opacity: 0; transform: translate(0, 0) scale(.7); animation: success-particle 700ms var(--motion-ease) forwards; }
      .success-particle:nth-child(2n) { background: var(--studio-accent); }
      .preview-overlay { position: absolute; z-index: 10; inset: 0; display: grid; place-items: center; padding: 52px 24px 24px; background: rgba(0, 0, 0, .90); }
      .preview-overlay[hidden] { display: none; }
      .preview-dialog { position: relative; display: flex; max-width: 100%; max-height: 100%; flex-direction: column; align-items: center; gap: 10px; }
      .preview-close { position: absolute; z-index: 1; top: -42px; right: 0; display: grid; width: 34px; min-width: 34px; height: 34px; min-height: 34px; padding: 0; place-items: center; border-radius: 50%; color: #F1F3F5; background: #191D22; font-size: 22px; line-height: 1; }
      .preview-image { display: block; max-width: calc(100vw - 48px); max-height: calc(100vh - 120px); width: auto; height: auto; object-fit: contain; }
      .preview-info { margin: 0; color: #F1F3F5; font-size: 11px; text-align: center; }
      .preview-fallback { max-width: 320px; margin: 0; padding: 22px; border: 1px solid #ef6464; border-radius: 10px; color: #ffd0d0; background: #191D22; text-align: center; }
      @keyframes notice-in { from { opacity: 0; transform: translate(-50%, -8px); } to { opacity: 1; transform: translate(-50%, 0); } }
      @keyframes button-pop { 0% { transform: scale(1); } 45% { transform: scale(1.05); } 100% { transform: scale(1); } }
      @keyframes error-shake { 0%, 100% { transform: translateX(-50%); } 18% { transform: translateX(calc(-50% - 5px)); } 36% { transform: translateX(calc(-50% + 5px)); } 54% { transform: translateX(calc(-50% - 3px)); } 72% { transform: translateX(calc(-50% + 3px)); } }
      @keyframes success-particle { 0% { opacity: 0; transform: translate(0, 0) scale(.7); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--particle-x, -18px), var(--particle-y, -42px)) scale(.2); } }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } .assistant-route-page, .assistant-menu-item, .assistant-module-reveal-content { transition-duration: 1ms !important; transition-delay: 0ms !important; } .assistant-shell.is-initial-entering .assistant-reveal-layer, .assistant-shell.is-initial-entering .assistant-home-page, .assistant-shell.is-initial-entering .assistant-module-reveal-content, .assistant-shell.is-initial-entering .assistant-menu-index, .assistant-shell.is-initial-entering .assistant-menu-status { animation-duration: 1ms !important; animation-delay: 0ms !important; } .assistant-shell.is-initial-entering .assistant-module-reveal-content { transform: translate3d(0, 0, 0) !important; } .assistant-shell.is-initial-entering .assistant-menu-index, .assistant-shell.is-initial-entering .assistant-menu-status { opacity: 1 !important; } .success-particle { display: none !important; animation: none !important; } .notice.error.is-shaking { animation: none !important; } .notice { animation: none !important; } }
      @media (max-width: 760px) { :host { --drawer-width: 260px; } .shell { width: calc(100vw - 8px); } .assistant-home-page { padding: clamp(26px, 7vh, 56px) 18px 24px; } .assistant-menu-list { margin-top: clamp(24px, 8vh, 64px); } .results { overflow: auto; padding-right: 14px; padding-left: 14px; } .horizontal-gallery .card.is-gallery-active { --gallery-flex-grow: 3.2; } .masonry-grid { column-width: 118px; } }
      @media (max-width: 480px) { .header { grid-template-columns: 1fr; padding: 16px 16px 14px; } .header-actions { justify-content: flex-start; width: 100%; } .advanced-actions-body { right: auto; left: 0; max-width: calc(100vw - 36px); } .visible-product-price-grid, .visible-product-param-grid { grid-template-columns: 1fr; } }
      @media (max-width: 360px) { .header-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } .header-actions > button, .header-actions > .advanced-actions { width: 100%; min-width: 0; } .advanced-actions summary { width: 100%; text-align: center; } }
    `;

    const shell = documentRef.createElement("div");
    shell.className = "shell" + (state.nativeSidePanel ? " native-side-panel" : "");
    shell.style.width = state.width + "px";
    const panel = documentRef.createElement("section");
    panel.className = "panel";
    panel.setAttribute("aria-label", "电商智能助手商品页工作台");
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
    if (state.nativeSidePanel) {
      shell.append(panel);
    } else {
      shell.append(resizeHandle, panel, handle);
    }

    function element(tag, text) {
      const value = documentRef.createElement(tag);
      if (text !== undefined) {
        value.textContent = text;
      }
      return value;
    }

    const assistantRoot = element("div");
    assistantRoot.className = "assistant-shell";
    ui.assistantRoot = assistantRoot;
    ui.menuToggle = element("button", "模块 +");
    ui.menuToggle.className = "assistant-menu-toggle";
    ui.menuToggle.type = "button";
    ui.menuToggle.setAttribute("aria-label", "返回电商智能助手一级目录");
    ui.menuToggle.setAttribute("aria-controls", "project012-assistant-menu");
    const revealPink = element("div");
    revealPink.className = "assistant-reveal-layer assistant-reveal-pink";
    revealPink.setAttribute("aria-hidden", "true");
    ui.revealPink = revealPink;
    const revealPurple = element("div");
    revealPurple.className = "assistant-reveal-layer assistant-reveal-purple";
    revealPurple.setAttribute("aria-hidden", "true");
    ui.revealPurple = revealPurple;
    const assistantMenu = element("section");
    assistantMenu.className = "assistant-route-page assistant-home-page assistant-menu";
    assistantMenu.id = "project012-assistant-menu";
    assistantMenu.setAttribute("id", "project012-assistant-menu");
    assistantMenu.setAttribute("role", "region");
    assistantMenu.setAttribute("aria-label", "电商智能助手一级目录");
    ui.assistantMenu = assistantMenu;
    const silkFallback = element("div");
    silkFallback.className = "assistant-silk-fallback";
    silkFallback.setAttribute("aria-hidden", "true");
    ui.silkFallback = silkFallback;
    const silkCanvas = element("canvas");
    silkCanvas.className = "assistant-silk-canvas";
    silkCanvas.setAttribute("aria-hidden", "true");
    silkCanvas.setAttribute("role", "presentation");
    silkCanvas.tabIndex = -1;
    ui.silkCanvas = silkCanvas;
    const readabilityVeil = element("div");
    readabilityVeil.className = "assistant-readability-veil";
    readabilityVeil.setAttribute("aria-hidden", "true");
    ui.readabilityVeil = readabilityVeil;
    const menuPanel = element("nav");
    menuPanel.className = "assistant-menu-panel";
    menuPanel.setAttribute("aria-label", "一级模块");
    const menuList = element("ul");
    menuList.className = "assistant-menu-list";
    ui.menuItems = new Map();
    TOP_LEVEL_MODULES.forEach((item) => {
      const wrap = element("li");
      const button = element("button");
      button.className = "assistant-menu-item" + (item.id === ASSISTANT_ROUTE.PRODUCT_WORKBENCH ? "" : " is-planned");
      button.type = "button";
      button.setAttribute("data-module-id", item.id);
      button.setAttribute("aria-label", item.label + (item.status === "规划中" ? "，规划中" : ""));
      const titleRow = element("span");
      titleRow.className = "assistant-module-title-row";
      const revealWindow = element("span");
      revealWindow.className = "assistant-module-reveal-window";
      const revealContent = element("span");
      revealContent.className = "assistant-module-reveal-content assistant-menu-label";
      revealContent.textContent = item.label;
      revealWindow.appendChild(revealContent);
      const index = element("span", item.index);
      index.className = "assistant-menu-index";
      titleRow.append(revealWindow, index);
      const status = element("span", item.status);
      status.className = "assistant-menu-status";
      button.append(titleRow, status);
      wrap.appendChild(button);
      menuList.appendChild(wrap);
      ui.menuItems.set(item.id, button);
    });
    ui.plannedNote = element("p", "店铺追踪和 AI 商品图工坊处于规划中，本轮只开放商品页工作台。");
    ui.plannedNote.className = "assistant-planned-note";
    menuPanel.append(menuList, ui.plannedNote);
    assistantMenu.append(silkFallback, silkCanvas, readabilityVeil, menuPanel);
    ui.silkController = createAssistantSilkController({
      root,
      documentRef,
      canvas: silkCanvas,
      homePage: assistantMenu
    });
    ui.workbenchRoot = element("div");
    ui.workbenchRoot.className = "assistant-route-page assistant-workbench";
    assistantRoot.append(revealPink, revealPurple, assistantMenu, ui.workbenchRoot);

    const header = element("header");
    header.className = "header";
    const heading = element("div");
    ui.backHome = element("button", "← 电商智能助手");
    ui.backHome.className = "assistant-back";
    ui.backHome.type = "button";
    ui.backHome.setAttribute("aria-label", "返回电商智能助手一级目录");
    ui.title = element("h2", "商品页工作台");
    ui.platform = element("p");
    ui.platform.className = "subtle";
    ui.mode = element("p");
    ui.mode.className = "subtle";
    ui.pageContext = element("p");
    ui.pageContext.className = "subtle";
    heading.append(ui.backHome, ui.title, ui.platform, ui.mode, ui.pageContext);
    const headerActions = element("div");
    headerActions.className = "header-actions";
    ui.autoScanPermission = element("button", "允许淘宝/天猫自动扫描");
    ui.autoScanPermission.className = "autoscan-permission";
    ui.autoScanPermission.type = "button";
    ui.autoScanPermission.setAttribute("aria-label", "允许淘宝和天猫商品页后续自动扫描");
    ui.jdPermission = element("button", "允许京东只读校准");
    ui.jdPermission.className = "jd-calibration-permission";
    ui.jdPermission.type = "button";
    ui.jdPermission.setAttribute("aria-label", "允许当前京东商品页只读 DOM 校准");
    ui.jdCalibrate = element("button", "扫描当前京东页面结构");
    ui.jdCalibrate.className = "jd-calibration-run";
    ui.jdCalibrate.type = "button";
    ui.jdCalibrate.setAttribute("aria-label", "只读扫描当前京东页面结构并生成校准样本");
    ui.jdExport = element("button", "导出京东校准样本");
    ui.jdExport.className = "jd-calibration-export";
    ui.jdExport.type = "button";
    ui.jdExport.setAttribute("aria-label", "导出隐私安全的京东 DOM 校准 JSON 样本");
    ui.rescan = element("button", "重新扫描");
    ui.annotationToggle = element("button", "全部候选 / 标注模式");
    ui.annotationToggle.className = "annotation-toggle";
    ui.exportAnnotations = element("button", "导出标注报告");
    ui.collapse = element("button", "收起");
    if (state.nativeSidePanel) {
      ui.collapse.hidden = true;
    }
    const advancedActions = element("details");
    advancedActions.className = "advanced-actions";
    const advancedSummary = element("summary", "技术详情");
    advancedSummary.setAttribute("aria-label", "展开技术详情和校准入口");
    const advancedBody = element("div");
    advancedBody.className = "advanced-actions-body";
    advancedBody.append(ui.autoScanPermission, ui.jdPermission, ui.jdCalibrate, ui.jdExport, ui.annotationToggle, ui.exportAnnotations);
    ui.advancedActionsBody = advancedBody;
    advancedActions.append(advancedSummary, advancedBody);
    headerActions.append(ui.menuToggle, ui.rescan, advancedActions, ui.collapse);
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

    const previewOverlay = element("div");
    previewOverlay.className = "preview-overlay";
    previewOverlay.hidden = true;
    previewOverlay.setAttribute("role", "dialog");
    previewOverlay.setAttribute("aria-modal", "true");
    previewOverlay.setAttribute("aria-label", "图片预览");
    const previewDialog = element("div");
    previewDialog.className = "preview-dialog";
    const previewClose = element("button", "×");
    previewClose.className = "preview-close";
    previewClose.type = "button";
    previewClose.setAttribute("aria-label", "关闭图片预览");
    const previewImage = element("img");
    previewImage.className = "preview-image";
    previewImage.alt = "图片预览";
    previewImage.hidden = true;
    previewImage.referrerPolicy = "no-referrer";
    const previewFallback = element("p", "图片预览加载失败。");
    previewFallback.className = "preview-fallback";
    previewFallback.hidden = true;
    const previewInfo = element("p");
    previewInfo.className = "preview-info";
    previewDialog.append(previewClose, previewImage, previewFallback, previewInfo);
    previewOverlay.appendChild(previewDialog);
    ui.previewOverlay = previewOverlay;
    ui.previewClose = previewClose;
    ui.previewImage = previewImage;
    ui.previewFallback = previewFallback;
    ui.previewInfo = previewInfo;

    const workspace = element("div");
    workspace.className = "workspace";
    const results = element("section");
    results.className = "results";
    ui.productSummary = element("section");
    ui.productSummary.className = "product-summary";
    ui.productSummary.setAttribute("aria-label", "商品摘要");
    ui.productSummaryThumb = element("div", "主图");
    ui.productSummaryThumb.className = "product-summary-thumb";
    ui.productSummaryMain = element("div");
    ui.productSummaryMain.className = "product-summary-main";
    ui.productSummaryTitle = element("p", "当前页面未读取到商品数据");
    ui.productSummaryTitle.className = "product-summary-title";
    ui.productSummaryGrid = element("div");
    ui.productSummaryGrid.className = "product-summary-grid";
    ui.productSummaryMain.append(ui.productSummaryTitle, ui.productSummaryGrid);
    ui.productSummary.append(ui.productSummaryThumb, ui.productSummaryMain);
    ui.workbenchTabs = element("div");
    ui.workbenchTabs.className = "workbench-tabs";
    ui.imageTab = element("button", "图片素材 0");
    ui.imageTab.className = "workbench-tab";
    ui.imageTab.type = "button";
    ui.imageTab.setAttribute("role", "tab");
    ui.imageTab.setAttribute("aria-controls", "project012-image-material-panel");
    ui.productDataTab = element("button", "商品数据");
    ui.productDataTab.className = "workbench-tab";
    ui.productDataTab.type = "button";
    ui.productDataTab.setAttribute("role", "tab");
    ui.productDataTab.setAttribute("aria-controls", "project012-product-data-panel");
    ui.workbenchTabs.append(ui.imageTab, ui.productDataTab);
    ui.imageMaterialPanel = element("section");
    ui.imageMaterialPanel.className = "image-material-panel";
    ui.imageMaterialPanel.id = "project012-image-material-panel";
    ui.imageMaterialPanel.setAttribute("role", "tabpanel");
    ui.imageMaterialPanel.setAttribute("aria-label", "图片素材");
    ui.productDataPanel = element("section");
    ui.productDataPanel.className = "product-data-panel";
    ui.productDataPanel.id = "project012-product-data-panel";
    ui.productDataPanel.setAttribute("role", "tabpanel");
    ui.productDataPanel.setAttribute("aria-label", "商品数据");
    const resultsHeading = element("div");
    resultsHeading.className = "results-heading";
    resultsHeading.appendChild(element("h3", "图片素材"));
    const toolbar = element("div");
    toolbar.className = "toolbar";
    ui.selectAll = element("button", "全选当前结果");
    ui.clearAll = element("button", "清空选择");
    ui.filterToggle = element("button", "筛选");
    ui.filterToggle.className = "filter-toggle";
    ui.filterToggle.type = "button";
    ui.filterToggle.setAttribute("aria-controls", "project012-filter-drawer");
    ui.filterToggle.setAttribute("aria-expanded", "false");
    ui.filterToggle.setAttribute("aria-label", "打开筛选抽屉");
    toolbar.append(ui.filterToggle, ui.selectAll, ui.clearAll);
    resultsHeading.appendChild(toolbar);
    ui.warning = element("p");
    ui.warning.className = "warning";
    ui.annotationSummary = element("p");
    ui.annotationSummary.className = "annotation-summary";
    ui.annotationSummary.hidden = true;
    ui.groups = element("div");
    ui.groups.className = "workbench-groups";
    ui.imageMaterialPanel.append(resultsHeading, ui.warning, ui.annotationSummary, ui.groups);
    results.append(ui.productSummary, ui.workbenchTabs, ui.imageMaterialPanel, ui.productDataPanel);

    const filters = element("aside");
    filters.className = "filter-panel";
    filters.id = "project012-filter-drawer";
    filters.setAttribute("id", "project012-filter-drawer");
    filters.setAttribute("aria-label", "筛选条件");
    filters.setAttribute("aria-hidden", "true");
    ui.filterPanel = filters;
    const filterInner = element("div");
    filterInner.className = "filter-panel-inner";
    ui.filterPanelInner = filterInner;
    const filterHeading = element("div");
    filterHeading.className = "filter-heading";
    filterHeading.appendChild(element("h3", "筛选"));
    ui.filterClose = element("button", "关闭");
    ui.filterClose.className = "filter-close";
    ui.filterClose.type = "button";
    ui.filterClose.setAttribute("aria-label", "关闭筛选抽屉");
    filterHeading.appendChild(ui.filterClose);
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
    const lowQualityLabel = element("label");
    lowQualityLabel.className = "check-field";
    ui.showSuspicious = documentRef.createElement("input");
    ui.showSuspicious.type = "checkbox";
    ui.showSuspicious.checked = false;
    ui.showSuspicious.setAttribute("aria-label", "包含低质量图片");
    lowQualityLabel.append(element("span", "包含低质量图片"), ui.showSuspicious);
    ui.reset = element("button", "重置筛选");
    filterInner.append(filterHeading, field("图片类型", ui.categoryFilter), field("最低宽度", ui.minWidth), field("最低高度", ui.minHeight), field("图片格式", ui.formatFilter), field("来源域名", ui.hostnameFilter), field("选择状态", ui.selectionFilter), lowQualityLabel, ui.reset);
    filters.appendChild(filterInner);
    workspace.append(results, filters);

    ui.exportProductData = element("button", "导出商品数据");
    ui.exportProductData.type = "button";
    ui.exportProductData.className = "product-data-export";
    ui.exportProductData.setAttribute("aria-label", "导出当前可信商品数据");
    ui.saveProductToLocalSystem = element("button", "保存到本机系统");
    ui.saveProductToLocalSystem.type = "button";
    ui.saveProductToLocalSystem.className = "product-data-export product-data-local-save";
    ui.saveProductToLocalSystem.setAttribute("aria-label", "保存当前淘宝商品数据到本机系统");
    ui.executeMonitoringTask = element("button", "执行监控任务");
    ui.executeMonitoringTask.type = "button";
    ui.executeMonitoringTask.className = "product-data-export product-data-task-execute";
    ui.executeMonitoringTask.setAttribute("aria-label", "执行淘宝商品监控任务");
    ui.productImageImportModeLabel = element("label");
    ui.productImageImportModeLabel.className = "product-image-import-field";
    ui.productImageImportModeText = element("span", "图片导入范围");
    ui.productImageImportMode = element("select");
    ui.productImageImportMode.setAttribute("aria-label", "图片导入范围");
    Object.entries(PRODUCT_IMAGE_IMPORT_MODE_LABELS).forEach(([value, label]) => {
      const item = element("option", label);
      item.value = value;
      ui.productImageImportMode.appendChild(item);
    });
    ui.productImageImportMode.value = PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL;
    ui.productImageImportModeLabel.append(ui.productImageImportModeText, ui.productImageImportMode);
    ui.retryFailedProductImages = element("button", "重试失败图片");
    ui.retryFailedProductImages.type = "button";
    ui.retryFailedProductImages.className = "product-data-export product-data-retry-images";
    ui.exportProductCalibration = element("button", "导出校准证据");
    ui.exportProductCalibration.type = "button";
    ui.exportProductCalibration.className = "product-data-export product-data-calibration-export";
    ui.exportProductCalibration.setAttribute("aria-label", "导出当前页面的匿名商品数据校准证据");
    ui.productDataExportNote = element("p", "暂无可导出的商品数据");
    ui.productDataExportNote.className = "product-data-export-note";
    ui.productDataLocalSystemNote = element("p", "商品数据读取完成后可保存到本机系统");
    ui.productDataLocalSystemNote.className = "product-data-export-note product-data-local-system-note";
    ui.manualTaskNote = element("p", "点击后顺序执行全部待处理的淘宝商品任务");
    ui.manualTaskNote.className = "product-data-export-note product-data-task-note";

    ui.save = element("button", "保存选中图片（0）");
    ui.save.className = "accent";
    const saveBar = element("div");
    saveBar.className = "toolbar save-bar";
    saveBar.append(ui.save);
    ui.particleLayer = element("div");
    ui.particleLayer.className = "particle-layer";
    ui.particleLayer.setAttribute("aria-hidden", "true");
    ui.workbenchRoot.append(header, workspace, saveBar);
    panel.append(ui.notice, assistantRoot, previewOverlay, ui.particleLayer);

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

    function getFilterControls() {
      return [
        ui.categoryFilter,
        ui.minWidth,
        ui.minHeight,
        ui.formatFilter,
        ui.hostnameFilter,
        ui.selectionFilter,
        ui.showSuspicious,
        ui.reset,
        ui.filterClose
      ].filter(Boolean);
    }

    function refreshFilterDrawerPresentation() {
      const activeFilterCount = countActiveFilters(state);
      const open = state.filterDrawerOpen;
      workspace.classList.toggle("is-filter-open", open);
      ui.filterPanel.setAttribute("aria-hidden", String(!open));
      ui.filterToggle.textContent = activeFilterCount > 0 ? "筛选（" + activeFilterCount + "）" : "筛选";
      ui.filterToggle.classList.toggle("is-active", open);
      ui.filterToggle.classList.toggle("has-active-filters", activeFilterCount > 0);
      ui.filterToggle.setAttribute("aria-expanded", String(open));
      ui.filterToggle.setAttribute("aria-label", open
        ? "关闭筛选抽屉"
        : (activeFilterCount > 0 ? "打开筛选抽屉，当前有 " + activeFilterCount + " 个非默认筛选" : "打开筛选抽屉"));
      getFilterControls().forEach((control) => {
        control.tabIndex = open ? 0 : -1;
      });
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

    function isReducedMotion() {
      try {
        return root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
      } catch (_error) {
        return false;
      }
    }

    function removeTransientNode(node) {
      if (!node) {
        return;
      }
      if (typeof node.remove === "function") {
        node.remove();
        return;
      }
      if (node.parentNode && typeof node.parentNode.removeChild === "function") {
        node.parentNode.removeChild(node);
        return;
      }
      if (node.parentNode && Array.isArray(node.parentNode.children)) {
        node.parentNode.children = node.parentNode.children.filter((child) => child !== node);
        node.parentNode = null;
      }
    }

    function playButtonPop(button) {
      if (!button || isReducedMotion()) {
        return;
      }
      button.classList.remove("is-popping");
      root.requestAnimationFrame?.(() => button.classList.add("is-popping"));
      if (typeof root.requestAnimationFrame !== "function") {
        button.classList.add("is-popping");
      }
      root.setTimeout?.(() => button.classList.remove("is-popping"), 260);
    }

    function emitSuccessParticles() {
      if (!ui.particleLayer || isReducedMotion()) {
        return;
      }
      const offsets = [
        [-12, -42],
        [-28, -30],
        [-42, -54],
        [-18, -68],
        [-52, -34],
        [-34, -78]
      ];
      offsets.forEach(([x, y], index) => {
        const particle = element("span");
        state.particleSerial += 1;
        particle.className = "success-particle";
        particle.setAttribute("aria-hidden", "true");
        particle.style.setProperty?.("--particle-x", x + "px");
        particle.style.setProperty?.("--particle-y", y + "px");
        particle.style.animationDelay = String(index * 24) + "ms";
        particle.setAttribute("data-particle-id", String(state.particleSerial));
        particle.addEventListener("animationend", () => removeTransientNode(particle));
        ui.particleLayer.appendChild(particle);
        root.setTimeout?.(() => removeTransientNode(particle), 900);
      });
    }

    function setFilterDrawerOpen(open, restoreFocus = false) {
      state.filterDrawerOpen = Boolean(open);
      refreshFilterDrawerPresentation();
      if (restoreFocus && ui.filterToggle && typeof ui.filterToggle.focus === "function") {
        ui.filterToggle.focus();
      }
    }

    function getViewportWidth() {
      return documentRef.defaultView?.innerWidth || root.innerWidth || state.width || 900;
    }

    function chunkCandidatesForGallery(candidates) {
      const perRow = getGalleryItemsPerRow(getViewportWidth());
      const rows = [];
      for (let index = 0; index < candidates.length; index += perRow) {
        rows.push(candidates.slice(index, index + perRow));
      }
      return { perRow, rows };
    }

    function rememberGalleryActiveKey(category, rowIndex, key) {
      if (!category || !Number.isInteger(rowIndex) || !key) {
        return;
      }
      const categoryKey = String(category);
      if (!state.galleryActiveKeys.has(categoryKey)) {
        state.galleryActiveKeys.set(categoryKey, new Map());
      }
      state.galleryActiveKeys.get(categoryKey).set(rowIndex, key);
    }

    function rememberGalleryActiveFromCard(card) {
      const category = card?.getAttribute?.("data-gallery-category");
      const rowIndex = Number(card?.getAttribute?.("data-row-index"));
      const key = card?.getAttribute?.("data-layout-key");
      if (Number.isInteger(rowIndex)) {
        rememberGalleryActiveKey(category, rowIndex, key);
      }
    }

    function getGalleryActiveKey(category, rowIndex, rowItems) {
      const categoryKey = String(category);
      const remembered = state.galleryActiveKeys.get(categoryKey)?.get(rowIndex);
      if (remembered && rowItems.some((candidate) => candidate.absoluteUrl === remembered)) {
        return remembered;
      }
      return rowItems[0]?.absoluteUrl || "";
    }

    function activateGalleryCard(row, card) {
      if (!row || !card) {
        return;
      }
      Array.from(row.querySelectorAll?.(".gallery-card") || []).forEach((item) => {
        item.classList.remove("is-gallery-active");
      });
      card.classList.add("is-gallery-active");
      row.classList.add("is-row-active");
      rememberGalleryActiveFromCard(card);
    }

    function restoreDefaultGalleryCard(row) {
      if (!row) {
        return;
      }
      const cards = Array.from(row.querySelectorAll?.(".gallery-card") || []);
      cards.forEach((item) => item.classList.remove("is-gallery-active"));
      const defaultCard = cards.find((item) => item.className.split(/\s+/).includes("is-gallery-default")) || cards[0];
      if (defaultCard) {
        defaultCard.classList.add("is-gallery-active");
      }
      row.classList.remove("is-row-active");
    }

    function isNodeInside(parent, child) {
      if (!parent || !child) {
        return false;
      }
      if (typeof parent.contains === "function") {
        return parent.contains(child);
      }
      let current = child;
      while (current) {
        if (current === parent) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    function wireGalleryCard(row, card, isDefault, isActive, rowIndex, itemIndex, rowSize) {
      card.classList.add("gallery-card");
      card.setAttribute("data-gallery-category", row.getAttribute("data-gallery-category") || "");
      card.setAttribute("data-row-index", String(rowIndex));
      card.setAttribute("data-row-item-index", String(itemIndex));
      if (rowSize === 1) {
        card.classList.add("is-row-single");
      } else if (itemIndex === 0) {
        card.classList.add("is-row-first");
      } else if (itemIndex === rowSize - 1) {
        card.classList.add("is-row-last");
      } else {
        card.classList.add("is-row-middle");
      }
      if (isDefault) {
        card.classList.add("is-gallery-default");
      }
      if (isActive) {
        card.classList.add("is-gallery-active");
      }
      card.addEventListener("pointerenter", () => activateGalleryCard(row, card));
      card.addEventListener("focusin", () => activateGalleryCard(row, card));
    }

    function getMasonryColumnCount(width) {
      if (width >= 760) {
        return 4;
      }
      if (width >= 560) {
        return 3;
      }
      if (width >= 380) {
        return 2;
      }
      return 1;
    }

    function clearMasonryHover(grid) {
      Array.from(grid?.querySelectorAll?.(".masonry-card") || []).forEach((card) => {
        card.classList.remove("is-masonry-hover");
      });
    }

    function setMasonryEdgeClass(grid, card, index, columnCount) {
      card.classList.remove("is-masonry-left", "is-masonry-right", "is-masonry-middle");
      const gridRect = typeof grid?.getBoundingClientRect === "function" ? grid.getBoundingClientRect() : null;
      const cardRect = typeof card?.getBoundingClientRect === "function" ? card.getBoundingClientRect() : null;
      if (gridRect && cardRect && Number.isFinite(gridRect.width) && gridRect.width > 0 && Number.isFinite(gridRect.left) && Number.isFinite(cardRect.left) && Number.isFinite(cardRect.width) && cardRect.width > 0) {
        const center = cardRect.left + (cardRect.width / 2) - gridRect.left;
        const ratio = center / gridRect.width;
        if (ratio <= 0.34) {
          card.classList.add("is-masonry-left");
          return;
        }
        if (ratio >= 0.66) {
          card.classList.add("is-masonry-right");
          return;
        }
        card.classList.add("is-masonry-middle");
        return;
      }
      const columnIndex = columnCount <= 1 ? 0 : index % columnCount;
      if (columnIndex === 0) {
        card.classList.add("is-masonry-left");
      } else if (columnIndex === columnCount - 1) {
        card.classList.add("is-masonry-right");
      } else {
        card.classList.add("is-masonry-middle");
      }
    }

    function wireMasonryCard(grid, card, index, columnCount) {
      card.classList.add("masonry-card");
      card.setAttribute("data-masonry-index", String(index));
      setMasonryEdgeClass(grid, card, index, columnCount);
      const activate = () => {
        clearMasonryHover(grid);
        setMasonryEdgeClass(grid, card, index, columnCount);
        card.classList.add("is-masonry-hover");
      };
      const restore = () => {
        card.classList.remove("is-masonry-hover");
      };
      card.addEventListener("pointerenter", activate);
      card.addEventListener("focusin", activate);
      card.addEventListener("pointerleave", restore);
      card.addEventListener("focusout", (event) => {
        if (!isNodeInside(card, event.relatedTarget)) {
          restore();
        }
      });
    }

    function requestFrame(callback) {
      if (typeof root.requestAnimationFrame === "function") {
        root.requestAnimationFrame(callback);
      } else {
        callback();
      }
    }

    function getLayoutRect(node) {
      if (!node || typeof node.getBoundingClientRect !== "function") {
        return null;
      }
      const rect = node.getBoundingClientRect();
      if (!rect || !Number.isFinite(rect.left) || !Number.isFinite(rect.top) || !Number.isFinite(rect.width) || !Number.isFinite(rect.height)) {
        return null;
      }
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      };
    }

    function setStyleValue(node, name, value) {
      if (!node?.style) {
        return;
      }
      if (typeof node.style.setProperty === "function") {
        node.style.setProperty(name, value);
      } else {
        node.style[name] = value;
      }
    }

    function removeStyleValue(node, name) {
      if (!node?.style) {
        return;
      }
      if (typeof node.style.removeProperty === "function") {
        node.style.removeProperty(name);
      } else {
        delete node.style[name];
      }
    }

    function collectLayoutSnapshot() {
      const snapshot = new Map();
      if (!ui.groups || typeof ui.groups.querySelectorAll !== "function") {
        return snapshot;
      }
      Array.from(ui.groups.querySelectorAll("[data-layout-key]") || []).forEach((card) => {
        const key = typeof card.getAttribute === "function" ? card.getAttribute("data-layout-key") : "";
        const rect = getLayoutRect(card);
        if (key && rect && rect.width > 0 && rect.height > 0) {
          snapshot.set(key, rect);
        }
      });
      return snapshot;
    }

    function cleanupLayoutAnimation(card) {
      card.classList?.remove("is-layout-shifting", "is-layout-animating", "is-layout-entering");
      removeStyleValue(card, "--layout-shift-x");
      removeStyleValue(card, "--layout-shift-y");
      removeStyleValue(card, "--layout-start-opacity");
    }

    function playLayoutTransition(previousSnapshot) {
      if (!previousSnapshot || previousSnapshot.size === 0 || !ui.groups || typeof ui.groups.querySelectorAll !== "function") {
        return;
      }
      const animatedCards = [];
      Array.from(ui.groups.querySelectorAll("[data-layout-key]") || []).forEach((card) => {
        const key = typeof card.getAttribute === "function" ? card.getAttribute("data-layout-key") : "";
        const next = getLayoutRect(card);
        if (!key || !next || next.width <= 0 || next.height <= 0) {
          return;
        }
        const previous = previousSnapshot.get(key);
        const entering = !previous;
        const dx = previous ? previous.left - next.left : 0;
        const dy = previous ? previous.top - next.top : 14;
        if (!entering && Math.abs(dx) < 1 && Math.abs(dy) < 1) {
          return;
        }
        setStyleValue(card, "--layout-shift-x", Math.round(dx * 10) / 10 + "px");
        setStyleValue(card, "--layout-shift-y", Math.round(dy * 10) / 10 + "px");
        if (entering) {
          setStyleValue(card, "--layout-start-opacity", "0");
          card.classList?.add("is-layout-entering");
        }
        card.classList?.add("is-layout-shifting");
        animatedCards.push(card);
      });
      if (animatedCards.length === 0) {
        return;
      }
      animatedCards.forEach((card) => getLayoutRect(card));
      requestFrame(() => {
        animatedCards.forEach((card) => {
          card.classList?.remove("is-layout-shifting");
          card.classList?.add("is-layout-animating");
          const finish = (event) => {
            if (!event || event.target === card) {
              cleanupLayoutAnimation(card);
            }
          };
          card.addEventListener?.("transitionend", finish, { once: true });
          root.setTimeout?.(() => cleanupLayoutAnimation(card), 1080);
        });
      });
    }

    function getGroupBodyTargetHeight(body) {
      const scrollHeight = Number(body?.scrollHeight);
      if (Number.isFinite(scrollHeight) && scrollHeight > 0) {
        return Math.ceil(scrollHeight);
      }
      return 1;
    }

    function setGroupBodyInitialState(group, body, category) {
      const collapsed = state.collapsedGroups?.[category] === true;
      group.classList.toggle("is-collapsed", collapsed);
      group.classList.toggle("is-expanded", !collapsed);
      body.setAttribute("aria-hidden", String(collapsed));
      body.style.height = collapsed ? "0px" : "auto";
      body.style.opacity = collapsed ? "0" : "1";
      body.style.overflow = collapsed ? "hidden" : "visible";
    }

    function finishGroupBodyTransition(body, category) {
      const collapsed = state.collapsedGroups?.[category] === true;
      body.style.height = collapsed ? "0px" : "auto";
      body.style.opacity = collapsed ? "0" : "1";
      body.style.overflow = collapsed ? "hidden" : "visible";
    }

    function animateGroupBody(group, body, toggleButton, category, collapsed) {
      group.classList.toggle("is-collapsed", collapsed);
      group.classList.toggle("is-expanded", !collapsed);
      body.setAttribute("aria-hidden", String(collapsed));
      toggleButton.setAttribute("aria-expanded", String(!collapsed));
      body.style.overflow = "hidden";
      if (collapsed) {
        body.style.height = getGroupBodyTargetHeight(body) + "px";
        body.style.opacity = "1";
        requestFrame(() => {
          body.style.height = "0px";
          body.style.opacity = "0";
        });
      } else {
        body.style.height = "0px";
        body.style.opacity = "0";
        requestFrame(() => {
          body.style.height = getGroupBodyTargetHeight(body) + "px";
          body.style.opacity = "1";
        });
      }
    }

    function toggleGroupCollapsed(group, body, toggleButton, category) {
      const collapsed = state.collapsedGroups?.[category] !== true;
      state.collapsedGroups[category] = collapsed;
      animateGroupBody(group, body, toggleButton, category, collapsed);
    }

    function closePreview() {
      const returnFocus = state.previewReturnFocus;
      state.previewCandidate = null;
      state.previewReturnFocus = null;
      previewOverlay.hidden = true;
      previewImage.hidden = true;
      previewFallback.hidden = true;
      previewImage.removeAttribute("src");
      previewInfo.textContent = "";
      if (returnFocus && typeof returnFocus.focus === "function") {
        returnFocus.focus();
      }
    }

    function openPreview(candidate, returnFocus) {
      state.previewCandidate = candidate;
      state.previewReturnFocus = returnFocus || null;
      previewInfo.textContent = getPreviewMetadata(candidate);
      previewFallback.hidden = true;
      previewImage.hidden = true;
      previewImage.removeAttribute("src");
      if (candidate.previewSupported) {
        previewImage.alt = candidate.alt || "图片预览";
        previewImage.hidden = false;
        previewImage.src = candidate.absoluteUrl;
      } else {
        previewFallback.textContent = "当前协议不保证可预览。";
        previewFallback.hidden = false;
      }
      previewOverlay.hidden = false;
      previewClose.focus?.();
    }

    function getFirstMenuButton() {
      return ui.menuItems?.get(ASSISTANT_ROUTE.PRODUCT_WORKBENCH) || null;
    }

    function prefersReducedRouteMotion() {
      return root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    }

    function clearAssistantRouteTimer() {
      if (state.assistant.routeTimer && typeof root.clearTimeout === "function") {
        root.clearTimeout(state.assistant.routeTimer);
      }
      state.assistant.routeTimer = null;
    }

    function isRouteFocusTarget(element, page) {
      return Boolean(
        element &&
        typeof element.focus === "function" &&
        page &&
        typeof page.contains === "function" &&
        page.contains(element) &&
        element.hidden !== true
      );
    }

    function getWorkbenchRouteFocusTarget() {
      return isRouteFocusTarget(ui.backHome, ui.workbenchRoot) ? ui.backHome : null;
    }

    function getHomeRouteFocusTarget() {
      const returnFocus = state.assistant.routeReturnFocus;
      if (isRouteFocusTarget(returnFocus, ui.assistantMenu)) {
        return returnFocus;
      }
      return getFirstMenuButton();
    }

    function focusRouteTarget(target) {
      if (!target || typeof target.focus !== "function") {
        return false;
      }
      try {
        target.focus({ preventScroll: true });
      } catch (_error) {
        target.focus();
      }
      return documentRef.activeElement === target;
    }

    function pageContainsActiveElement(page) {
      const activeElement = documentRef.activeElement;
      return Boolean(
        activeElement &&
        page &&
        typeof page.contains === "function" &&
        page.contains(activeElement)
      );
    }

    function transferRouteFocusBeforeHiding(sourcePage, targetElement) {
      if (!pageContainsActiveElement(sourcePage)) {
        return false;
      }
      return focusRouteTarget(targetElement);
    }

    function finishAssistantRouteTransition(expectedState, finalState, focusTarget) {
      if (state.assistant.routeState !== expectedState) {
        return;
      }
      clearAssistantRouteTimer();
      state.assistant.routeState = finalState;
      state.assistant.routeBusy = false;
      render();
      focusRouteTarget(focusTarget);
      if (finalState === ASSISTANT_ROUTE_STATE.HOME_ACTIVE) {
        state.assistant.routeReturnFocus = null;
      }
    }

    function scheduleAssistantRouteCompletion(expectedState, finalState, focusTarget, overrideDelay = null) {
      clearAssistantRouteTimer();
      const delay = prefersReducedRouteMotion()
        ? 0
        : (Number.isFinite(overrideDelay) ? overrideDelay : ASSISTANT_ROUTE_TRANSITION_MS);
      if (delay <= 0 || typeof root.setTimeout !== "function") {
        finishAssistantRouteTransition(expectedState, finalState, focusTarget);
        return;
      }
      state.assistant.routeTimer = root.setTimeout(
        () => finishAssistantRouteTransition(expectedState, finalState, focusTarget),
        delay
      );
    }

    function startInitialAssistantEnter() {
      state.assistant.route = ASSISTANT_ROUTE.HOME;
      state.assistant.routeState = ASSISTANT_ROUTE_STATE.INITIAL_ENTERING;
      state.assistant.routeBusy = true;
      render();
      scheduleAssistantRouteCompletion(
        ASSISTANT_ROUTE_STATE.INITIAL_ENTERING,
        ASSISTANT_ROUTE_STATE.HOME_ACTIVE,
        null,
        ASSISTANT_INITIAL_REVEAL_MS
      );
    }

    function startAssistantRouteTransition(routeState, finalState, targetRoute, focusTarget, returnFocusTarget) {
      if (state.assistant.routeBusy) {
        return false;
      }
      state.assistant.route = targetRoute;
      state.assistant.routeState = routeState;
      state.assistant.routeBusy = true;
      if (returnFocusTarget) {
        state.assistant.routeReturnFocus = returnFocusTarget;
      }
      render();
      scheduleAssistantRouteCompletion(routeState, finalState, focusTarget || null);
      return true;
    }

    function navigateAssistant(route, sourceElement) {
      if (state.assistant.routeBusy) {
        return false;
      }
      if (route === ASSISTANT_ROUTE.PRODUCT_WORKBENCH) {
        if (state.assistant.routeState === ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE) {
          return false;
        }
        return startAssistantRouteTransition(
          ASSISTANT_ROUTE_STATE.TO_WORKBENCH,
          ASSISTANT_ROUTE_STATE.WORKBENCH_ACTIVE,
          ASSISTANT_ROUTE.PRODUCT_WORKBENCH,
          getWorkbenchRouteFocusTarget(),
          isRouteFocusTarget(sourceElement, ui.assistantMenu) ? sourceElement : getFirstMenuButton()
        );
      }
      if (route === ASSISTANT_ROUTE.STORE_TRACKING_PLANNED || route === ASSISTANT_ROUTE.AI_IMAGE_STUDIO_PLANNED) {
        updateStatus(route === ASSISTANT_ROUTE.STORE_TRACKING_PLANNED ? "店铺追踪规划中。" : "AI 商品图工坊规划中。", "warning");
        ui.plannedNote.textContent = route === ASSISTANT_ROUTE.STORE_TRACKING_PLANNED
          ? "店铺追踪规划中。本轮不进入店铺追踪，也不创建可用空页面。"
          : "AI 商品图工坊规划中。本轮不进入 AI 商品图工坊，也不创建可用空页面。";
        render();
        return true;
      }
      return false;
    }

    function returnToAssistantHome() {
      if (state.assistant.routeBusy || state.assistant.routeState === ASSISTANT_ROUTE_STATE.HOME_ACTIVE) {
        return false;
      }
      return startAssistantRouteTransition(
        ASSISTANT_ROUTE_STATE.TO_HOME,
        ASSISTANT_ROUTE_STATE.HOME_ACTIVE,
        ASSISTANT_ROUTE.HOME,
        getHomeRouteFocusTarget()
      );
    }
    function handleGlobalKeydown(event) {
      if (state.previewCandidate && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closePreview();
        return;
      }
      if (state.filterDrawerOpen && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setFilterDrawerOpen(false, true);
        return;
      }
    }

    previewImage.addEventListener("error", () => {
      if (!state.previewCandidate) {
        return;
      }
      previewImage.hidden = true;
      previewFallback.textContent = "图片预览加载失败。";
      previewFallback.hidden = false;
    });
    previewImage.addEventListener("load", () => {
      if (state.previewCandidate) {
        previewImage.hidden = false;
        previewFallback.hidden = true;
      }
    });
    previewClose.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closePreview();
    });
    previewOverlay.addEventListener("click", (event) => {
      if (event.target === previewOverlay) {
        closePreview();
      }
    });
    documentRef.addEventListener?.("keydown", handleGlobalKeydown);

    function setOpen(isOpen) {
      state.open = Boolean(isOpen);
      shell.classList.toggle("is-collapsed", !state.open);
      if (!state.nativeSidePanel) {
        handle.textContent = state.open ? "" : "展开图片工作台";
        handle.setAttribute("aria-label", state.open ? "收起图片工作台" : "展开图片工作台");
      }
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

    function clearDragState() {
      state.draggingUrl = null;
      state.draggingCategory = null;
      state.dragOverCategory = null;
      ui.groups.classList.remove("is-dragging");
      Array.from(ui.groups.children || []).forEach((group) => {
        group.classList.remove("is-drop-target");
        group.children?.[0]?.classList.remove("is-drop-target");
      });
    }

    function renderCandidate(candidate, groupCategory = candidate.category || CATEGORY.OTHER) {
      const card = element("article");
      const selected = state.selected.has(candidate.absoluteUrl);
      card.className = "card" + (candidate.suspicious ? " is-low-quality" : "") + (selected ? " is-selected" : "");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("data-layout-key", candidate.absoluteUrl || "");
      card.setAttribute("aria-pressed", String(selected));
      card.setAttribute("aria-label", (selected ? "已选，" : "") + "图片候选：" + (CATEGORY_LABELS[candidate.category] || CATEGORY_LABELS.OTHER) + "，" + getPreviewMetadata(candidate));
      card.setAttribute("aria-keyshortcuts", "Enter Space");
      card.draggable = true;
      card.addEventListener("pointerdown", (event) => {
        if (event.button !== undefined && event.button !== 0) {
          return;
        }
        state.pointerGesture = { x: event.clientX, y: event.clientY, dragged: false };
      });
      card.addEventListener("pointermove", (event) => {
        const gesture = state.pointerGesture;
        if (gesture && hasExceededDragThreshold(gesture, { x: event.clientX, y: event.clientY })) {
          gesture.dragged = true;
          state.suppressNextCardClick = true;
        }
      });
      const endPointerGesture = () => {
        const gesture = state.pointerGesture;
        if (gesture?.dragged) {
          state.suppressNextCardClick = true;
          root.setTimeout?.(() => {
            if (!state.draggingUrl) {
              state.suppressNextCardClick = false;
            }
          }, 0);
        }
        state.pointerGesture = null;
      };
      card.addEventListener("pointerup", endPointerGesture);
      card.addEventListener("pointercancel", endPointerGesture);
      card.setAttribute("aria-description", "可拖动到主图、详情图或其他未分类分组");
      card.addEventListener("dragstart", (event) => {
        if (state.pointerGesture && !state.pointerGesture.dragged) {
          event.preventDefault();
          return;
        }
        if (state.pointerGesture) {
          state.pointerGesture.dragged = true;
        }
        state.suppressNextCardClick = true;
        state.draggingUrl = candidate.absoluteUrl;
        state.draggingCategory = candidate.category || CATEGORY.OTHER;
        ui.groups.classList.add("is-dragging");
        card.classList.add("is-dragging");
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", candidate.absoluteUrl);
        }
      });
      card.addEventListener("dragend", () => {
        clearDragState();
        card.classList.remove("is-dragging");
        state.suppressNextCardClick = true;
        root.setTimeout?.(() => { state.suppressNextCardClick = false; }, 0);
      });
      const top = element("div");
      top.className = "card-head";
      const checkbox = documentRef.createElement("input");
      checkbox.className = "card-checkbox";
      checkbox.type = "checkbox";
      checkbox.checked = selected;
      checkbox.setAttribute("aria-label", "选择此图片");
      checkbox.addEventListener("click", (event) => event.stopPropagation());
      checkbox.addEventListener("change", () => {
        rememberGalleryActiveFromCard(card);
        toggleCandidate(state, candidate.absoluteUrl, checkbox.checked);
        render();
      });
      const selectionIndicator = selected ? element("span", "已选") : null;
      if (selectionIndicator) {
        selectionIndicator.className = "selection-indicator";
      }
      const previewButton = element("button", "预览");
      previewButton.className = "preview-button";
      previewButton.type = "button";
      previewButton.setAttribute("aria-label", "预览图片");
      previewButton.title = "预览图片";
      previewButton.addEventListener("pointerdown", (event) => event.stopPropagation());
      previewButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openPreview(candidate, previewButton);
      });
      top.append(checkbox, previewButton);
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
      const info = element("div");
      info.className = "card-info";
      const categoryLabel = element("span", CATEGORY_LABELS[candidate.category] || CATEGORY_LABELS.OTHER);
      categoryLabel.className = "card-category";
      const meta = element("p", getPreviewMetadata(candidate));
      meta.className = "card-meta";
      info.append(categoryLabel, meta);
      if (candidate.suspicious && Array.isArray(candidate.suspiciousReasons) && candidate.suspiciousReasons.length > 0) {
        const reason = element("p", candidate.suspiciousReasons.join("、"));
        reason.className = "card-reason";
        info.appendChild(reason);
      }
      if (selectionIndicator) {
        card.append(top, selectionIndicator, thumb, info);
      } else {
        card.append(top, thumb, info);
      }
      card.addEventListener("click", (event) => {
        if (state.suppressNextCardClick || state.draggingUrl || state.pointerGesture?.dragged) {
          state.suppressNextCardClick = false;
          return;
        }
        if (event.target?.closest?.("button, input, select, a")) {
          return;
        }
        rememberGalleryActiveFromCard(card);
        toggleCandidate(state, candidate.absoluteUrl, !state.selected.has(candidate.absoluteUrl));
        render();
      });
      card.addEventListener("keydown", (event) => {
        if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) {
          return;
        }
        event.preventDefault();
        rememberGalleryActiveFromCard(card);
        toggleCandidate(state, candidate.absoluteUrl, !state.selected.has(candidate.absoluteUrl));
        render();
      });
      return card;
    }

    function renderAnnotationCandidate(candidate, index) {
      const identity = getCandidateAnnotationIdentity(candidate, index);
      const manualLabel = getManualLabel(state, candidate, index);
      const card = element("article");
      card.className = "annotation-card";
      card.tabIndex = 0;
      card.setAttribute("aria-label", identity.displayNumber + " 图片候选");

      const number = element("div", identity.displayNumber);
      number.className = "annotation-number";

      const thumb = element("div");
      thumb.className = "annotation-thumb";
      const fallback = element("span", "预览加载失败");
      fallback.className = "thumb-fallback";
      fallback.hidden = true;
      if (candidate.previewSupported) {
        const image = documentRef.createElement("img");
        image.src = candidate.absoluteUrl;
        image.alt = identity.displayNumber + " 图片候选";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => {
          image.hidden = true;
          fallback.hidden = false;
        });
        thumb.append(image, fallback);
      } else {
        fallback.textContent = "当前协议不保证可预览";
        fallback.hidden = false;
        thumb.appendChild(fallback);
      }

      const details = element("div");
      details.className = "annotation-details";
      const automatic = element("p", "自动分类：" + (CATEGORY_LABELS[candidate.category] || CATEGORY_LABELS.OTHER));
      automatic.className = "annotation-auto";
      const currentManual = element("p", "人工标注：" + MANUAL_LABELS[manualLabel]);
      currentManual.className = "annotation-manual";
      details.append(
        automatic,
        currentManual,
        element("p", "自然尺寸：" + getNaturalSizeText(candidate)),
        element("p", "来源域名：" + getCandidateHostname(candidate)),
        element("p", "发现来源：" + summarizeDiscoverySource(candidate))
      );

      const controls = element("div");
      controls.className = "annotation-controls";
      MANUAL_LABEL_ORDER.forEach((label) => {
        const button = element("button", MANUAL_LABELS[label]);
        button.className = "annotation-label" + (manualLabel === label ? " is-active" : "");
        button.type = "button";
        button.setAttribute("aria-pressed", String(manualLabel === label));
        button.setAttribute("aria-label", identity.displayNumber + " 标记为" + MANUAL_LABELS[label]);
        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          setManualLabel(state, candidate, label, index);
          render();
        });
        controls.appendChild(button);
      });

      card.append(number, thumb, details, controls);
      return card;
    }

    function renderAnnotationMode() {
      const stats = getAnnotationStats(state);
      ui.annotationSummary.hidden = false;
      ui.annotationSummary.textContent = [
        "全部：" + stats.total,
        "主图：" + stats[MANUAL_LABEL.MAIN],
        "详情图：" + stats[MANUAL_LABEL.DETAIL],
        "噪声：" + stats[MANUAL_LABEL.NOISE],
        "暂不确定：" + stats[MANUAL_LABEL.UNKNOWN]
      ].join("　");
      ui.groups.classList.add("is-annotation-mode");
      if (state.candidates.length === 0) {
        const empty = element("p", "尚未扫描当前页面。");
        empty.className = "empty";
        ui.groups.appendChild(empty);
        return;
      }
      const grid = element("div");
      grid.className = "annotation-grid";
      state.candidates.forEach((candidate, index) => {
        grid.appendChild(renderAnnotationCandidate(candidate, index));
      });
      ui.groups.appendChild(grid);
    }

    function renderJdCalibrationPanel() {
      ui.groups.classList.remove("is-annotation-mode");
      const status = state.jdCalibration.pageStatus || {};
      const report = state.jdCalibration.report;
      const counts = report?.image_candidate_counts || {};
      const calibration = report?.calibration || {};
      const panel = element("section");
      panel.className = "jd-calibration-panel";
      panel.setAttribute("aria-label", "京东只读 DOM 校准");
      panel.appendChild(element("h4", "京东只读 DOM 校准"));
      panel.appendChild(element("p", status.userMessage || "当前京东页面等待校准。"));
      const boundary = element("p", "本模式只读取当前页面 DOM 结构证据并导出匿名化样本；不会执行 MAIN / DETAIL / OTHER 正式分类。");
      boundary.className = "jd-warning";
      panel.appendChild(boundary);

      const stats = element("div");
      stats.className = "jd-calibration-stats";
      const stat = (label, value) => {
        const item = element("div");
        item.className = "jd-calibration-stat";
        item.append(element("span", label), element("strong", value));
        return item;
      };
      stats.append(
        stat("权限状态", state.jdCalibration.permissionState || "UNKNOWN"),
        stat("校准状态", state.jdCalibration.calibrationState || "UNKNOWN"),
        stat("有效样本", String(calibration.valid_sample_count || 0) + " / " + String(calibration.target_valid_sample_count || 3)),
        stat("Selector 冻结", calibration.real_selector_frozen === true ? "是" : "否"),
        stat("采样元素", String(counts.sampled_count ?? 0)),
        stat("可见元素", String(counts.visible_count ?? 0))
      );
      panel.appendChild(stats);
      if (report) {
        panel.appendChild(element("p", "报告已生成，可点击“导出京东校准样本”保存 JSON。"));
      } else if (state.jdCalibration.permissionState === "GRANTED") {
        panel.appendChild(element("p", "权限已就绪，请点击“扫描当前京东页面结构”。"));
      } else {
        panel.appendChild(element("p", "请先点击“允许京东只读校准”。"));
      }
      ui.groups.appendChild(panel);
    }

    function getGallerySizeClass(count) {
      if (count <= 1) {
        return "is-single";
      }
      if (count <= 3) {
        return "is-few";
      }
      return "is-many";
    }

    function renderHorizontalGallery(category, candidates) {
      const gallery = element("div");
      const lowerCategory = String(category).toLowerCase();
      const { perRow, rows } = chunkCandidatesForGallery(candidates);
      gallery.className = "grid accordion-grid horizontal-gallery " + lowerCategory + "-gallery " + getGallerySizeClass(candidates.length);
      if (category === CATEGORY.MAIN) {
        gallery.classList.add("main-accordion");
      }
      gallery.setAttribute("data-items-per-row", String(perRow));
      rows.forEach((rowItems, rowIndex) => {
        const row = element("div");
        row.className = "gallery-row";
        row.setAttribute("data-row-index", String(rowIndex));
        row.setAttribute("data-row-size", String(rowItems.length));
        row.setAttribute("data-gallery-category", category);
        const activeKey = getGalleryActiveKey(category, rowIndex, rowItems);
        rowItems.forEach((candidate, itemIndex) => {
          const card = renderCandidate(candidate, category);
          wireGalleryCard(row, card, itemIndex === 0, candidate.absoluteUrl === activeKey, rowIndex, itemIndex, rowItems.length);
          row.appendChild(card);
        });
        gallery.appendChild(row);
      });
      return gallery;
    }

    function renderMasonryGrid(category, candidates) {
      const grid = element("div");
      const lowerCategory = String(category).toLowerCase();
      const columnCount = getMasonryColumnCount(getViewportWidth());
      grid.className = "grid masonry-grid " + lowerCategory + "-masonry";
      grid.setAttribute("data-masonry-columns", String(columnCount));
      candidates.forEach((candidate, index) => {
        const card = renderCandidate(candidate, category);
        wireMasonryCard(grid, card, index, columnCount);
        grid.appendChild(card);
      });
      return grid;
    }

    function renderGroup(category, candidates) {
      const group = element("section");
      group.className = "group group-" + String(category).toLowerCase();
      const bodyId = "project012-group-" + String(category).toLowerCase() + "-body";
      const headingRow = element("div");
      headingRow.className = "group-heading";
      const markDropTarget = (event) => {
        if (!state.draggingUrl) {
          return;
        }
        event.preventDefault();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = "move";
        }
        state.dragOverCategory = category;
        Array.from(ui.groups.children || []).forEach((item) => {
          item.classList.remove("is-drop-target");
          item.children?.[0]?.classList.remove("is-drop-target");
        });
        group.classList.add("is-drop-target");
        headingRow.classList.add("is-drop-target");
      };
      group.addEventListener("dragover", markDropTarget);
      group.addEventListener("dragleave", (event) => {
        if (event.target === group || event.target === headingRow) {
          group.classList.remove("is-drop-target");
          headingRow.classList.remove("is-drop-target");
        }
      });
      group.addEventListener("drop", (event) => {
        event.preventDefault();
        if (!state.draggingUrl) {
          return;
        }
        const absoluteUrl = event.dataTransfer?.getData("text/plain") || state.draggingUrl;
        const moved = moveCandidate(state, absoluteUrl, category);
        clearDragState();
        if (moved) {
          updateStatus("已手动分类为" + CATEGORY_LABELS[category] + "。", "success");
        }
        render();
      });
      const toggle = element("button");
      toggle.className = "group-collapse-toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", String(state.collapsedGroups?.[category] !== true));
      toggle.setAttribute("aria-controls", bodyId);
      toggle.setAttribute("aria-label", (state.collapsedGroups?.[category] === true ? "展开" : "折叠") + CATEGORY_LABELS[category]);
      const arrow = element("span", "›");
      arrow.className = "group-arrow";
      arrow.setAttribute("aria-hidden", "true");
      const title = element("span", CATEGORY_LABELS[category]);
      title.className = "group-title";
      const count = element("span", String(candidates.length) + " 张");
      count.className = "group-count";
      toggle.append(arrow, title, count);
      const label = element("label");
      label.className = "group-select";
      const checkbox = documentRef.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = candidates.length > 0 && candidates.every((candidate) => state.selected.has(candidate.absoluteUrl));
      checkbox.indeterminate = candidates.some((candidate) => state.selected.has(candidate.absoluteUrl)) && !checkbox.checked;
      checkbox.setAttribute("aria-label", "选择" + CATEGORY_LABELS[category]);
      checkbox.addEventListener("click", (event) => event.stopPropagation());
      checkbox.addEventListener("change", () => { selectGroup(state, category, checkbox.checked); render(); });
      label.append(checkbox, element("span", "选择本组"));
      headingRow.append(toggle, label);
      group.appendChild(headingRow);
      const body = element("div");
      body.className = "group-body";
      body.id = bodyId;
      body.setAttribute("id", bodyId);
      body.addEventListener("transitionend", (event) => {
        if (event.target && event.target !== body) {
          return;
        }
        if (!event.propertyName || event.propertyName === "height") {
          finishGroupBodyTransition(body, category);
        }
      });
      toggle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleGroupCollapsed(group, body, toggle, category);
        toggle.setAttribute("aria-label", (state.collapsedGroups?.[category] === true ? "展开" : "折叠") + CATEGORY_LABELS[category]);
      });
      const dropHint = element("p", "释放后移入" + CATEGORY_LABELS[category]);
      dropHint.className = "drop-hint";
      dropHint.setAttribute("aria-hidden", "true");
      body.appendChild(dropHint);
      if (candidates.length === 0) {
        const empty = element("p", "当前筛选没有结果。");
        empty.className = "empty";
        body.appendChild(empty);
      } else {
        if (category === CATEGORY.MAIN) {
          body.appendChild(renderHorizontalGallery(category, candidates));
        } else {
          body.appendChild(renderMasonryGrid(category, candidates));
        }
      }
      group.appendChild(body);
      setGroupBodyInitialState(group, body, category);
      return group;
    }

    function getPrimaryMainCandidate() {
      return state.candidates.find((candidate) => (candidate.category || CATEGORY.OTHER) === CATEGORY.MAIN && candidate.previewSupported) || null;
    }

    function getVisibleProductStatusText() {
      if (state.visibleProductStatus === VISIBLE_PRODUCT_READ_STATUS.READING) {
        return "正在读取商品数据…";
      }
      if (state.visibleProductStatus === VISIBLE_PRODUCT_READ_STATUS.READY && isTaobaoVisibleProductReport(state.visibleProductReport)) {
        return "商品数据已读取";
      }
      if (state.visibleProductErrorCode === "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE") {
        return "当前淘宝页面信息不完整，请从系统打开上次成功采集链接";
      }
      if (state.visibleProductStatus === VISIBLE_PRODUCT_READ_STATUS.UNAVAILABLE || state.visibleProductError) {
        return "当前页面未读取到商品数据";
      }
      return "当前页面未读取到商品数据";
    }

    function setVisibleProductReading() {
      state.visibleProductReport = null;
      state.visibleProductReportTabId = null;
      state.visibleProductError = "正在读取商品数据…";
      state.visibleProductErrorCode = "";
      state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.READING;
      resetLocalSystemSaveState();
    }

    function setVisibleProductUnavailable(message = "当前页面未读取到商品数据", code = "") {
      state.visibleProductReport = null;
      state.visibleProductReportTabId = null;
      state.visibleProductError = message;
      state.visibleProductErrorCode = code;
      state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.UNAVAILABLE;
      resetLocalSystemSaveState();
    }

    function resetLocalSystemSaveState() {
      state.localSystemSaveInFlight = false;
      state.localSystemSaveMessage = "";
      state.localSystemSaveType = "";
      state.localSystemSaveRequestId = "";
      state.localSystemImageProgress = null;
      state.localSystemImageUploadFailures = [];
      state.localSystemImageUploadSummary = null;
    }

    function getLocalSystemSaveNote(visibleReportReady) {
      if (state.localSystemSaveInFlight) {
        if (state.localSystemImageProgress?.total > 0) {
          return "正在上传图片 " + String(state.localSystemImageProgress.completed || 0) + "/" + String(state.localSystemImageProgress.total) + "…";
        }
        return "正在保存商品…";
      }
      if (state.localSystemSaveMessage) {
        return state.localSystemSaveMessage;
      }
      if (visibleReportReady) {
        const selectedCount = buildProductImageUploadQueue(state).length;
        if (selectedCount === 0 && normalizeProductImageImportMode(state.productImageImportMode) === PRODUCT_IMAGE_IMPORT_MODE.MAIN_ONLY) {
          return "未找到可靠主图时只保存商品数据；可切换为手动选择。";
        }
        return selectedCount > 0
          ? "将先保存商品数据，再上传已选图片。"
          : "可将当前页面可见商品数据保存到本机系统";
      }
      if (state.visibleProductStatus === VISIBLE_PRODUCT_READ_STATUS.READING) {
        return "商品数据读取完成后可保存到本机系统";
      }
      return "仅支持已读取的淘宝商品页";
    }

    function getLocalSystemSaveButtonText(selectedImageCount, imageUploadEnabled) {
      if (state.localSystemSaveInFlight) {
        if (state.localSystemImageProgress?.total > 0) {
          return "正在上传图片 " + String(state.localSystemImageProgress.completed || 0) + "/" + String(state.localSystemImageProgress.total) + "…";
        }
        return "正在保存商品…";
      }
      if (!imageUploadEnabled) {
        return "保存到本机系统";
      }
      if (selectedImageCount <= 0) {
        return "保存商品数据";
      }
      return "保存商品与图片（已选 " + String(selectedImageCount) + " 张）";
    }

    function formatLocalSystemImageUploadSummary(response, requestedCount) {
      const upload = response?.imageUpload;
      if (!upload || requestedCount <= 0) {
        return response?.created === false
          ? "数据没有变化，本机系统中已存在"
          : "已保存到本机系统";
      }
      const total = Number.isInteger(upload.total) ? upload.total : requestedCount;
      const created = Number.isInteger(upload.createdCount) ? upload.createdCount : 0;
      const existing = Number.isInteger(upload.existingCount) ? upload.existingCount : 0;
      const failed = Number.isInteger(upload.failedCount) ? upload.failedCount : 0;
      const success = Number.isInteger(upload.successCount) ? upload.successCount : Math.max(0, total - failed);
      if (failed > 0) {
        return "商品已保存，图片 " + String(success) + "/" + String(total) + "，失败 " + String(failed) + " 张";
      }
      if (existing > 0) {
        return "商品已保存，新增图片 " + String(created) + " 张，已有图片 " + String(existing) + " 张";
      }
      return "商品已保存，图片 " + String(success) + "/" + String(total);
    }

    function renderProductSummary() {
      const productData = state.productData || createEmptyProductData();
      const summary = productData.summary || {};
      const mainCandidate = getPrimaryMainCandidate();
      ui.productSummaryThumb.replaceChildren();
      if (mainCandidate?.absoluteUrl) {
        const image = documentRef.createElement("img");
        image.src = mainCandidate.absoluteUrl;
        image.alt = "当前商品主图缩略图";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => {
          ui.productSummaryThumb.replaceChildren(element("span", "主图"));
        });
        ui.productSummaryThumb.appendChild(image);
      } else {
        ui.productSummaryThumb.appendChild(element("span", "主图"));
      }
      const title = safeProductDataText(summary.title);
      ui.productSummaryTitle.textContent = title || getVisibleProductStatusText();
      ui.productSummaryGrid.replaceChildren();
      const statusChip = element("span", getVisibleProductStatusText());
      statusChip.className = "product-summary-chip";
      ui.productSummaryGrid.appendChild(statusChip);
      [
        ["当前价格", summary.currentPrice],
        ["原价", summary.originalPrice],
        ["已售", summary.soldCount],
        ["评论", summary.reviewCount || summary.rating],
        ["店铺", summary.shopName],
        ["SKU", summary.currentSku],
        ["优惠", summary.promotion]
      ].forEach(([label, value]) => {
        const text = safeProductDataText(value);
        if (!text) {
          return;
        }
        const chip = element("span", label + "：" + text);
        chip.className = "product-summary-chip";
        ui.productSummaryGrid.appendChild(chip);
      });
      if (ui.productSummaryGrid.children.length === 0) {
        const chip = element("span", "当前仅展示图片素材；" + getVisibleProductStatusText());
        chip.className = "product-summary-chip";
        ui.productSummaryGrid.appendChild(chip);
      }
    }

  function renderProductDataRows(container, rows, emptyText) {
      container.replaceChildren();
      const validRows = Array.isArray(rows)
        ? rows.map((item) => ({ label: safeProductDataText(item?.label), value: safeProductDataText(item?.value) })).filter((item) => item.label && item.value)
        : [];
      if (validRows.length === 0) {
        const empty = element("p", emptyText);
        empty.className = "product-data-empty";
        container.appendChild(empty);
        return;
      }
      validRows.forEach((item) => {
        const row = element("div");
        row.className = "product-data-row";
        const label = element("span", item.label);
        label.className = "product-data-label";
        const value = element("span", item.value);
        value.className = "product-data-value";
        row.append(label, value);
        container.appendChild(row);
      });
    }

    function getVisibleProductFieldText(value) {
      return safeProductDataText(value) || VISIBLE_PRODUCT_UNAVAILABLE_TEXT;
    }

    function appendVisibleProductPrice(grid, label, value, kind = "") {
      const box = element("div");
      box.className = ["visible-product-price", kind && "visible-product-price-" + kind].filter(Boolean).join(" ");
      box.append(element("span", label), element("span", getVisibleProductFieldText(value)));
      grid.appendChild(box);
    }

    function appendVisibleProductList(container, items, emptyText, variantClass = "") {
      const safeItems = Array.isArray(items)
        ? items.map(safeProductDataText).filter(Boolean)
        : [];
      if (safeItems.length === 0) {
        const empty = element("p", emptyText);
        empty.className = "product-data-empty";
        container.appendChild(empty);
        return;
      }
      const list = element("ul");
      list.className = ["visible-product-list", variantClass].filter(Boolean).join(" ");
      safeItems.forEach((item) => {
        list.appendChild(element("li", item));
      });
      container.appendChild(list);
    }

    function getVisibleReviewStatusLabel(reviews) {
      const stateLabel = safeProductDataText(reviews?.state);
      const visibleCount = Array.isArray(reviews?.visible_contents)
        ? reviews.visible_contents.map(safeProductDataText).filter(Boolean).length
        : 0;
      if (visibleCount > 0) {
        return "页面显示 " + String(visibleCount) + " 条可见评价";
      }
      if (stateLabel === "PRESENT_EMPTY" || stateLabel === "NOT_FOUND" || !stateLabel) {
        return "页面暂无评价";
      }
      if (stateLabel === "AMBIGUOUS") {
        return "页面评价状态不明确";
      }
      return "页面暂无评价";
    }

    function renderVisibleProductReport(container, report, errorText) {
      container.replaceChildren();
      if (!isTaobaoVisibleProductReport(report)) {
        const message = safeProductDataText(errorText) || "当前商品数据不可用：未通过淘宝冻结合同或读取失败。";
        const empty = element("p", message);
        empty.className = "product-data-empty";
        container.appendChild(empty);
        return;
      }

      const product = report.product || {};
      const reviews = report.reviews || {};
      const card = element("article");
      card.className = "visible-product-card";
      const title = element("h3", getVisibleProductFieldText(product.title));
      title.className = "visible-product-title";
      const store = element("p", "店铺：" + getVisibleProductFieldText(product.store_display));
      store.className = "visible-product-store";
      const priceGrid = element("div");
      priceGrid.className = "visible-product-price-grid";
      appendVisibleProductPrice(priceGrid, "当前价", product.current_price_display, "current");
      appendVisibleProductPrice(priceGrid, "原价", product.original_price_display, "original");
      card.append(title, store, priceGrid);

      const statusRow = element("div");
      statusRow.className = "visible-product-status-row";
      [
        ["销量", getVisibleProductFieldText(product.sales_display)],
        ["评论状态", getVisibleReviewStatusLabel(reviews)]
      ].forEach(([label, value]) => {
        const chip = element("span");
        chip.className = "visible-product-status-chip";
        chip.append(element("strong", label), element("span", value));
        statusRow.appendChild(chip);
      });
      card.appendChild(statusRow);

      const promotionTitle = element("p", "优惠信息");
      promotionTitle.className = "product-data-label";
      card.appendChild(promotionTitle);
      appendVisibleProductList(card, product.promotion_texts, VISIBLE_PRODUCT_UNAVAILABLE_TEXT, "visible-product-promotion-list");

      const paramTitle = element("p", "商品参数");
      paramTitle.className = "product-data-label";
      card.appendChild(paramTitle);
      const params = Array.isArray(report.parameters)
        ? report.parameters.map((item) => ({
          name: safeProductDataText(item?.name),
          value: safeProductDataText(item?.value)
        })).filter((item) => item.name && item.value)
        : [];
      if (params.length === 0) {
        const empty = element("p", VISIBLE_PRODUCT_UNAVAILABLE_TEXT);
        empty.className = "product-data-empty";
        card.appendChild(empty);
      } else {
        const grid = element("div");
        grid.className = "visible-product-param-grid";
        params.forEach((item) => {
          const param = element("div");
          param.className = "visible-product-param";
          const name = element("span", item.name + "：");
          name.className = "visible-product-param-name";
          const value = element("span", item.value);
          value.className = "visible-product-param-value";
          param.append(name, value);
          grid.appendChild(param);
        });
        card.appendChild(grid);
      }

      const reviewTitle = element("p", "当前可见评论");
      reviewTitle.className = "product-data-label";
      card.appendChild(reviewTitle);
      appendVisibleProductList(card, reviews.visible_contents, "页面暂无评价");
      container.appendChild(card);
    }

    function getCandidateDiagnosticStatusLabel(status) {
      const labels = {
        SUPPORTED: "已支持",
        PARTIALLY_SUPPORTED: "部分支持",
        AMBIGUOUS: "有歧义",
        REJECTED: "已拒绝",
        INSUFFICIENT_EVIDENCE: "证据不足",
        READY_FOR_REAL_VALIDATION: "等待真实复验",
        NOT_APPLICABLE_FOR_PLATFORM: "不适用"
      };
      return labels[status] || safeProductDataText(status) || "未知";
    }

    function getPriceStructureLabel(type) {
      const labels = {
        SINGLE_CURRENT_PRICE: "单一当前价",
        CURRENT_AND_ORIGINAL_PRICE: "当前价与原价",
        MULTI_PRICE_ROLE_AMBIGUOUS: "多价格有歧义",
        PRICE_STRUCTURE_UNKNOWN: "未识别价格结构",
        NO_PRICE_EVIDENCE: "无价格证据"
      };
      const safeType = safeProductDataText(type);
      return labels[safeType] || safeType || "未识别价格结构";
    }

    function summarizeCandidateDiagnosticRole(role) {
      if (!role || typeof role !== "object") {
        return "未知";
      }
      const parts = [getCandidateDiagnosticStatusLabel(role.status)];
      if (Number.isFinite(Number(role.candidateCount))) {
        parts.push("候选 " + String(Number(role.candidateCount)));
      }
      if (Number.isFinite(Number(role.selectedCount))) {
        parts.push("选中 " + String(Number(role.selectedCount)));
      }
      const reasons = [role.ambiguityReason, ...(Array.isArray(role.negativeRuleHits) ? role.negativeRuleHits : [])]
        .map(safeProductDataText)
        .filter(Boolean)
        .slice(0, 3);
      if (reasons.length > 0) {
        parts.push("原因 " + reasons.join(" / "));
      }
      return parts.join(" · ");
    }

    function renderProductCandidateDiagnostics(container, report, productData, busy, pageReadinessDiagnostic = null) {
      const resolution = report?.candidateResolution || {};
      const calibration = report?.calibration || {};
      const privacy = report?.privacy?.validation || {};
      const selectorContract = report?.selectorContract || {};
      const knownFrozenContract = isKnownTaobaoSelectorContractSummary(selectorContract);
      const selectorFrozen = calibration.real_selector_frozen === true ||
        calibration.product_selector_frozen === true ||
        calibration.params_selector_frozen === true ||
        calibration.reviews_selector_frozen === true;
      const exportReady = isVisibleProductExportReadySummary(report);
      const readinessRows = pageReadinessDiagnostic ? [
        { label: "URL 类型", value: pageReadinessDiagnostic.urlType || "UNKNOWN" },
        { label: "origin 权限", value: pageReadinessDiagnostic.originPermissionState || "UNKNOWN" },
        { label: "bridge ping", value: pageReadinessDiagnostic.bridgePingState || "UNKNOWN" },
        { label: "重新注入", value: pageReadinessDiagnostic.reinjectionAttempted ? "true" : "false" },
        { label: "document.readyState", value: pageReadinessDiagnostic.readyState || "UNKNOWN" },
        { label: "尝试次数", value: String(pageReadinessDiagnostic.attemptCount ?? 0) },
        { label: "generation", value: String(pageReadinessDiagnostic.generation ?? 0) },
        { label: "reason code", value: pageReadinessDiagnostic.reasonCode || "UNKNOWN" }
      ] : [];
      const rows = report ? [
        ...readinessRows,
        { label: "候选方案版本", value: report.candidatePlan?.version || "未知" },
        { label: "冻结合同", value: knownFrozenContract ? "淘宝 v1" : "未适用" },
        { label: "冻结状态", value: knownFrozenContract && selectorFrozen ? "已冻结" : "未冻结" },
        { label: "候选真实审查", value: calibration.candidate_plan_real_validation === "PASS" ? "已通过" : "未完成" },
        { label: "冻结后真实复验", value: calibration.frozen_contract_real_retest === "PASS" ? "已通过" : (calibration.frozen_contract_real_retest === "NOT_RUN" ? "待完成" : (calibration.frozen_contract_real_retest || "不适用")) },
        { label: "当前商品编号", value: report.page?.product_id || "未知" },
        { label: "诊断状态", value: "已完成" },
        { label: "商品主体", value: summarizeCandidateDiagnosticRole(resolution.productRoot) },
        { label: "商品标题", value: summarizeCandidateDiagnosticRole(resolution.productTitle) },
        { label: "商品价格", value: summarizeCandidateDiagnosticRole(resolution.productPrice) },
        { label: "\u5546\u54c1\u539f\u4ef7", value: summarizeCandidateDiagnosticRole(resolution.productOriginalPrice) },
        { label: "价格结构", value: getPriceStructureLabel(resolution.priceStructureType) },
        { label: "参数根", value: summarizeCandidateDiagnosticRole(resolution.paramsRoot) },
        { label: "参数项", value: summarizeCandidateDiagnosticRole(resolution.paramItems) },
        { label: "参数名称", value: summarizeCandidateDiagnosticRole(resolution.paramName) },
        { label: "参数值", value: summarizeCandidateDiagnosticRole(resolution.paramValue) },
        { label: "评论根", value: summarizeCandidateDiagnosticRole(resolution.reviewsRoot) },
        { label: "评论项", value: summarizeCandidateDiagnosticRole(resolution.reviewItems) },
        { label: "评论正文", value: summarizeCandidateDiagnosticRole(resolution.reviewContent) },
        { label: "评论空状态", value: summarizeCandidateDiagnosticRole(resolution.reviewsEmptyState) },
        { label: "隐私检查", value: privacy.ok === true ? "通过" : "未通过" },
        { label: "selector_frozen", value: selectorFrozen ? "true" : "false" },
        { label: "商品数据", value: exportReady ? "可导出" : (knownFrozenContract ? "未开放" : "未校准 / 已关闭") }
      ] : [
        ...readinessRows,
        { label: "候选方案版本", value: "未知" },
        { label: "当前商品编号", value: "未知" },
        {
          label: "诊断状态",
          value: busy || productData?.statusReason === "SCAN_PENDING"
            ? "扫描中"
            : productData?.statusReason === "SCAN_FAILED"
              ? "扫描失败"
              : productData?.availability === PRODUCT_DATA_STATUS.NOT_AVAILABLE
                ? "当前页面不支持商品数据候选诊断"
                : "等待自动扫描生成校准诊断"
        },
        { label: "selector_frozen", value: "false" },
        { label: "可信商品数据", value: "未校准 / 已关闭" }
      ];
      renderProductDataRows(container, rows, "暂无淘宝候选定位诊断");
      const note = element("p", "仅为候选定位诊断，不是正式商品数据");
      note.className = "product-data-empty";
      container.appendChild(note);
    }

    function ensureProductDataSections() {
      if (ui.visibleProductBody) {
        return;
      }
      const makeSection = (parent, title, open = true, className = "product-data-section") => {
        const details = element("details");
        details.className = className;
        details.open = open;
        const summary = element("summary", title);
        const body = element("div");
        body.className = "product-data-body";
        details.append(summary, body);
        parent.appendChild(details);
        return body;
      };
      ui.visibleProductBody = makeSection(ui.productDataPanel, "当前商品数据", true);
      ui.productCandidateDiagnosticsBody = makeSection(ui.advancedActionsBody, "淘宝候选定位诊断", true, "advanced-diagnostics-section");
      const actions = element("div");
      actions.className = "product-data-actions";
      ui.advancedActionsBody.appendChild(ui.exportProductCalibration);
       actions.append(ui.productImageImportModeLabel, ui.exportProductData, ui.saveProductToLocalSystem, ui.retryFailedProductImages, ui.executeMonitoringTask, ui.productDataExportNote, ui.productDataLocalSystemNote, ui.manualTaskNote);
      ui.productDataPanel.appendChild(actions);
    }

    function renderProductDataPanel() {
      ensureProductDataSections();
      const productData = state.productData || createEmptyProductData();
      renderVisibleProductReport(ui.visibleProductBody, state.visibleProductReport, state.visibleProductError);
      renderProductCandidateDiagnostics(ui.productCandidateDiagnosticsBody, state.productDataCalibrationReport, productData, state.busy, state.pageReadinessDiagnostic);
      const legacyExportable = hasTrustedProductData(productData);
      const visibleExportable = hasLocalVisibleProductExportReady(state) && typeof options.productDataVisibleExportProvider === "function";
      const imageUploadEnabled = typeof options.productDataLocalSystemImageSaveProvider === "function";
      const localSaveReady = hasCurrentVisibleProductReport(state) && (typeof options.productDataLocalSystemSaveProvider === "function" || imageUploadEnabled);
      const selectedImageCount = imageUploadEnabled ? buildProductImageUploadQueue(state).length : 0;
      const exportable = legacyExportable || visibleExportable;
      ui.productImageImportMode.value = normalizeProductImageImportMode(state.productImageImportMode);
      ui.productImageImportMode.disabled = state.localSystemSaveInFlight || !imageUploadEnabled;
      ui.productImageImportModeLabel.hidden = !imageUploadEnabled;
      ui.exportProductData.disabled = state.busy || !exportable;
      ui.saveProductToLocalSystem.disabled = state.localSystemSaveInFlight || !localSaveReady;
      ui.saveProductToLocalSystem.textContent = getLocalSystemSaveButtonText(selectedImageCount, imageUploadEnabled);
      ui.executeMonitoringTask.disabled = state.manualTaskExecutionInFlight || typeof options.manualCollectionTaskProvider !== "function";
      ui.executeMonitoringTask.textContent = state.manualTaskExecutionInFlight ? "执行中…" : "执行监控任务";
      ui.manualTaskNote.textContent = state.manualTaskMessage
        ? "最近一次监控任务：" + state.manualTaskMessage
        : "点击后顺序执行全部待处理的淘宝商品任务";
      ui.manualTaskNote.className = [
        "product-data-export-note",
        "product-data-task-note",
        state.manualTaskMessageType === "success" && "is-success",
        state.manualTaskMessageType === "warning" && "is-warning",
        state.manualTaskMessageType === "error" && "is-error"
      ].filter(Boolean).join(" ");
      ui.retryFailedProductImages.hidden = !imageUploadEnabled || state.localSystemImageUploadFailures.length === 0;
      ui.retryFailedProductImages.disabled = state.localSystemSaveInFlight || !localSaveReady || state.localSystemImageUploadFailures.length === 0;
      ui.exportProductCalibration.disabled = state.busy || !options.productDataCalibrationProvider || !options.productDataCalibrationExportProvider;
      ui.productDataExportNote.textContent = visibleExportable
        ? "页面可见商品数据已可本地导出"
        : legacyExportable
          ? "仅导出当前 generation 中已校准的可信字段"
          : productData.statusReason === FROZEN_SELECTOR_REAL_RETEST_PENDING_REASON
            ? "冻结合同已实施；商品数据 JSON 需等待冻结后真实复验，当前仅开放匿名校准证据"
            : "商品数据 JSON 需等待真实 selector 冻结；当前可先导出匿名校准证据";
      ui.productDataLocalSystemNote.textContent = getLocalSystemSaveNote(localSaveReady);
      ui.productDataLocalSystemNote.className = [
        "product-data-export-note",
        "product-data-local-system-note",
        state.localSystemSaveType === "success" && "is-success",
        state.localSystemSaveType === "error" && "is-error"
      ].filter(Boolean).join(" ");
    }

    function setWorkbenchTab(tab) {
      state.assistant.productTab = tab === PRODUCT_WORKBENCH_TAB.DATA ? PRODUCT_WORKBENCH_TAB.DATA : PRODUCT_WORKBENCH_TAB.IMAGES;
      render();
    }

    function applyRoutePageAccessibility(page, interactive) {
      page.classList.toggle("is-route-inactive", !interactive);
      page.setAttribute("aria-hidden", String(!interactive));
      if (interactive) {
        page.removeAttribute("inert");
        page.inert = false;
      } else {
        page.setAttribute("inert", "");
        page.inert = true;
      }
    }

    function syncRoutePageAccessibility(routeLayout) {
      const homeIsTarget = routeLayout.homeInteractive && !routeLayout.workbenchInteractive;
      const workbenchIsTarget = routeLayout.workbenchInteractive && !routeLayout.homeInteractive;
      if (homeIsTarget) {
        applyRoutePageAccessibility(ui.assistantMenu, true);
        transferRouteFocusBeforeHiding(ui.workbenchRoot, getHomeRouteFocusTarget());
        applyRoutePageAccessibility(ui.workbenchRoot, false);
        return;
      }
      if (workbenchIsTarget) {
        applyRoutePageAccessibility(ui.workbenchRoot, true);
        transferRouteFocusBeforeHiding(ui.assistantMenu, getWorkbenchRouteFocusTarget());
        applyRoutePageAccessibility(ui.assistantMenu, false);
        return;
      }
      applyRoutePageAccessibility(ui.assistantMenu, routeLayout.homeInteractive);
      applyRoutePageAccessibility(ui.workbenchRoot, routeLayout.workbenchInteractive);
    }

    function render() {
      const layoutSnapshot = collectLayoutSnapshot();
      const isJdMode = state.mode === JD_CALIBRATION_MODE && isJdCalibrationPageStatus(state.jdCalibration.pageStatus);
      const isJdProduct = isJdMode && state.jdCalibration.pageStatus?.pageType === "JD_PRODUCT";
      const isJdFormalPageStatus = state.jdCalibration.pageStatus?.pageType === "JD_PRODUCT" &&
        state.jdCalibration.pageStatus?.selectorProfileState === "FROZEN";
      const isJdFormalResult = !isJdMode &&
        state.platform.platform === "JD" &&
        (state.mode === JD_IMAGE_ADAPTER_MODE || state.report?.selectorProfile?.selectorProfileState === "FROZEN");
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
      const routeState = state.assistant.routeState || ASSISTANT_ROUTE_STATE.HOME_ACTIVE;
      const routeLayout = getAssistantRouteLayout(routeState);
      ui.assistantRoot.className = "assistant-shell " + getAssistantRouteStateClass(routeState) + (routeLayout.transitioning ? " is-route-transitioning" : "");
      ui.assistantMenu.hidden = false;
      ui.assistantMenu.className = "assistant-route-page assistant-home-page assistant-menu";
      ui.workbenchRoot.className = "assistant-route-page assistant-workbench";
      ui.assistantMenu.style.transform = routeLayout.homeTransform;
      ui.workbenchRoot.style.transform = routeLayout.workbenchTransform;
      syncRoutePageAccessibility(routeLayout);
      ui.silkController?.update?.({
        visible: routeLayout.homeVisible,
        animate: routeLayout.homeVisible && !prefersReducedRouteMotion()
      });
      ui.menuToggle.textContent = "模块 +";
      ui.menuToggle.hidden = !routeLayout.workbenchVisible;
      ui.menuToggle.disabled = state.assistant.routeBusy;
      ui.menuToggle.setAttribute("aria-label", "返回电商智能助手一级目录");
      renderProductSummary();
      renderProductDataPanel();
      const imageTabActive = state.assistant.productTab !== PRODUCT_WORKBENCH_TAB.DATA;
      ui.imageMaterialPanel.hidden = !imageTabActive;
      ui.productDataPanel.hidden = imageTabActive;
      ui.filterPanel.hidden = !imageTabActive;
      ui.save.hidden = !imageTabActive;
      ui.imageTab.textContent = "图片素材 " + state.candidates.length;
      ui.imageTab.setAttribute("aria-selected", String(imageTabActive));
      ui.productDataTab.setAttribute("aria-selected", String(!imageTabActive));
      ui.platform.textContent = "当前平台：" + (state.platform.platform || platformApi.UNKNOWN_PLATFORM);
      ui.mode.textContent = isJdMode
        ? "当前模式：京东只读 DOM 校准"
        : state.report
        ? (isJdFormalResult
          ? "当前模式：京东图片采集"
          : state.mode === core.GENERIC_FALLBACK
          ? "当前模式：通用发现"
          : "当前模式：" + (state.platform.platform === "TMALL" ? "天猫页面适配" : "淘宝页面适配"))
        : "当前模式：等待扫描";
      ui.pageContext.textContent = state.pageContext ? "当前页面：" + state.pageContext : "尚未连接当前页面";
      ui.warning.textContent = state.warnings.join(" ");
      ui.notice.hidden = !state.status || !state.status.trim();
      ui.notice.className = "notice" + (state.statusType ? " " + state.statusType : "") + (state.statusType === "error" ? " is-shaking" : "");
      ui.notice.setAttribute("data-status-type", state.statusType || "neutral");
      ui.noticeText.textContent = state.status;
      ui.noticeClose.hidden = state.statusType !== "error";
      ui.notice.setAttribute("aria-live", state.statusType === "error" ? "assertive" : "polite");
      ui.save.textContent = "保存选中图片（" + state.selected.size + "）";
      ui.annotationToggle.textContent = state.annotationMode ? "返回普通视图" : "全部候选 / 标注模式";
      ui.annotationToggle.classList.toggle("is-active", state.annotationMode);
      ui.annotationToggle.setAttribute("aria-pressed", String(state.annotationMode));
      ui.rescan.disabled = state.busy;
      ui.filterToggle.disabled = state.busy || isJdMode || state.assistant.productTab === PRODUCT_WORKBENCH_TAB.DATA;
      ui.autoScanPermission.hidden = isJdMode || isJdFormalPageStatus;
      ui.autoScanPermission.disabled = state.busy || isJdMode || isJdFormalPageStatus || typeof options.autoScanPermissionProvider !== "function";
      ui.jdPermission.textContent = isJdFormalPageStatus ? "\u5141\u8bb8\u4eac\u4e1c\u5546\u54c1\u9875\u626b\u63cf" : "\u5141\u8bb8\u4eac\u4e1c\u53ea\u8bfb\u6821\u51c6";
      ui.jdPermission.setAttribute("aria-label", isJdFormalPageStatus ? "\u5141\u8bb8\u5f53\u524d\u4eac\u4e1c\u5546\u54c1\u9875\u6b63\u5f0f\u56fe\u7247\u626b\u63cf" : "\u5141\u8bb8\u5f53\u524d\u4eac\u4e1c\u5546\u54c1\u9875\u53ea\u8bfb DOM \u6821\u51c6");
      ui.jdPermission.hidden = !(isJdMode || isJdFormalPageStatus);
      ui.jdPermission.disabled = state.busy || !(isJdProduct || isJdFormalPageStatus) || state.jdCalibration.permissionState === "GRANTED" || typeof options.jdPermissionProvider !== "function";
      ui.jdCalibrate.hidden = !isJdMode;
      ui.jdCalibrate.disabled = state.busy || !isJdProduct || state.jdCalibration.permissionState !== "GRANTED" || typeof options.jdCalibrationProvider !== "function";
      ui.jdExport.hidden = !isJdMode;
      ui.jdExport.disabled = state.busy || !isJdProduct || !state.jdCalibration.report || typeof options.jdCalibrationExportProvider !== "function";
      ui.selectAll.disabled = state.busy || isJdMode || state.annotationMode || getVisibleCandidates(state).length === 0;
      ui.clearAll.disabled = state.busy || state.selected.size === 0;
      ui.save.disabled = state.busy || isJdMode || state.assistant.productTab === PRODUCT_WORKBENCH_TAB.DATA || state.selected.size === 0;
      ui.annotationToggle.disabled = state.busy || isJdMode;
      ui.exportAnnotations.disabled = state.busy || isJdMode || state.candidates.length === 0;
      ui.showSuspicious.checked = state.showSuspicious;
      ui.showSuspicious.disabled = state.busy || isJdMode || state.candidates.length === 0;
      ui.reset.disabled = state.busy || isJdMode;
      refreshFilterDrawerPresentation();
      ui.groups.replaceChildren();
      ui.annotationSummary.hidden = !state.annotationMode || isJdMode;
      if (isJdMode) {
        renderJdCalibrationPanel();
      } else if (state.annotationMode) {
        renderAnnotationMode();
      } else {
        ui.groups.classList.remove("is-annotation-mode");
        const groups = groupCandidates(state);
        if (state.candidates.length === 0) {
          const empty = element("p", "尚未扫描当前页面。");
          empty.className = "empty";
          ui.groups.appendChild(empty);
        } else {
          CATEGORY_ORDER.forEach((category) => ui.groups.appendChild(renderGroup(category, groups.get(category))));
        }
      }
      playLayoutTransition(layoutSnapshot);
    }

    function isValidProductDataCalibrationReport(report) {
      return Boolean(report && report.reportType === "PROJECT_012_PRODUCT_DATA_CALIBRATION_REPORT");
    }

    function applyFrozenProductDataRetestPending(report, scanGeneration) {
      if (!isFrozenTaobaoProductDataCalibrationSummary(state.productDataCalibrationReport)) {
        return;
      }
      const currentProductData = state.productData || createEmptyProductData();
      const exportReady = isVisibleProductExportReadySummary(state.productDataCalibrationReport);
      state.productData = createEmptyProductData({
        platform: currentProductData.platform || state.platform?.platform || report.platform || platformApi.UNKNOWN_PLATFORM,
        pageUrl: currentProductData.pageUrl || state.downloadSource?.pageUrl || report.page?.canonical_url || "",
        canonicalUrl: currentProductData.canonicalUrl || currentProductData.pageUrl || state.downloadSource?.pageUrl || report.page?.canonical_url || "",
        productId: currentProductData.productId || safeProductDataText(report.page?.product_id),
        pageIdentity: currentProductData.pageIdentity || (state.downloadSource?.pageUrl ? "BOUND_TO_SCAN_SOURCE" : ""),
        generation: Number.isInteger(scanGeneration) ? scanGeneration : state.scanGeneration,
        availability: exportReady ? PRODUCT_DATA_STATUS.READY : PRODUCT_DATA_STATUS.NOT_CALIBRATED,
        statusReason: exportReady ? LOCAL_VISIBLE_PRODUCT_EXPORT_READY_REASON : FROZEN_SELECTOR_REAL_RETEST_PENDING_REASON
      });
    }

    function productDataCalibrationReportMatchesCurrentScan(report, response, scanGeneration) {
      if (!isValidProductDataCalibrationReport(report)) {
        return false;
      }
      if (state.scanGeneration !== scanGeneration) {
        return false;
      }
      if (Number.isInteger(response?.tabId) && Number.isInteger(state.activeTabId) && response.tabId !== state.activeTabId) {
        return false;
      }
      const reportPlatform = safeProductDataText(report.platform || report.page?.platform).toUpperCase();
      const statePlatform = safeProductDataText(state.platform?.platform).toUpperCase();
      const unknownPlatform = safeProductDataText(platformApi.UNKNOWN_PLATFORM).toUpperCase();
      if (reportPlatform && statePlatform && statePlatform !== unknownPlatform && reportPlatform !== statePlatform) {
        return false;
      }
      if (report.selectorContract && !isKnownTaobaoSelectorContractSummary(report.selectorContract)) {
        return false;
      }
      if (!report.selectorContract && report.calibration?.real_selector_frozen === true) {
        return false;
      }
      const reportProductId = safeProductDataText(report.page?.product_id || report.productId);
      const stateProductId = safeProductDataText(state.productData?.productId);
      if (reportProductId && stateProductId && reportProductId !== stateProductId) {
        return false;
      }
      return true;
    }

    function visibleProductReportMatchesCurrentScan(report, response, scanGeneration) {
      if (!isTaobaoVisibleProductReport(report)) {
        return false;
      }
      if (state.scanGeneration !== scanGeneration) {
        return false;
      }
      if (Number.isInteger(response?.tabId) && Number.isInteger(state.activeTabId) && response.tabId !== state.activeTabId) {
        return false;
      }
      const reportProductId = safeProductDataText(report.product_id);
      const stateProductId = safeProductDataText(state.productData?.productId || state.productDataCalibrationReport?.page?.product_id);
      if (!reportProductId) {
        return false;
      }
      if (!stateProductId) {
        return true;
      }
      return reportProductId === stateProductId;
    }

    async function refreshProductDataCalibrationDiagnostics(scanGeneration) {
      if (typeof options.productDataCalibrationProvider !== "function") {
        return null;
      }
      try {
        const response = await options.productDataCalibrationProvider({
          tabId: state.activeTabId,
          platform: state.platform?.platform || platformApi.UNKNOWN_PLATFORM,
          productId: state.productData?.productId || "",
          generation: scanGeneration
        });
        const report = response?.report || response;
        if (!productDataCalibrationReportMatchesCurrentScan(report, response, scanGeneration)) {
          return null;
        }
        const reportPlatform = safeProductDataText(report.platform || report.page?.platform).toUpperCase();
        if (reportPlatform) {
          state.platform = {
            platform: reportPlatform,
            hostname: safeProductDataText(report.page?.host || state.platform?.hostname)
          };
        }
        state.productDataCalibrationReport = buildProductDataCalibrationUiSummary(report);
        state.productDataCalibrationTabId = Number.isInteger(response?.tabId) ? response.tabId : null;
        applyFrozenProductDataRetestPending(report, scanGeneration);
        return report;
      } catch (_error) {
        if (state.scanGeneration === scanGeneration) {
          state.productDataCalibrationReport = null;
          state.productDataCalibrationTabId = null;
        }
        return null;
      }
    }

    async function refreshVisibleProductReport(scanGeneration) {
      setVisibleProductReading();
      if (!canReadLocalVisibleProductReport(state)) {
        setVisibleProductUnavailable();
        return null;
      }
      if (typeof options.productDataVisibleExportProvider !== "function") {
        setVisibleProductUnavailable();
        return null;
      }
      try {
        const response = await options.productDataVisibleExportProvider({
          tabId: state.activeTabId,
          productId: state.productData?.productId || state.productDataCalibrationReport?.page?.product_id || "",
          generation: scanGeneration
        });
        const report = response?.report || response;
        if (!visibleProductReportMatchesCurrentScan(report, response, scanGeneration)) {
          return null;
        }
        state.visibleProductReport = report;
        state.visibleProductReportTabId = Number.isInteger(response?.tabId) ? response.tabId : null;
        state.visibleProductError = "";
        state.visibleProductErrorCode = "";
        state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.READY;
        state.productData = createEmptyProductData({
          platform: "TAOBAO",
          pageUrl: safeProductDataText(report.product_url || state.productData?.pageUrl),
          canonicalUrl: safeProductDataText(report.product_url || state.productData?.canonicalUrl || state.productData?.pageUrl),
          productId: safeProductDataText(report.product_id || state.productData?.productId),
          pageIdentity: state.productData?.pageIdentity || "VISIBLE_PRODUCT_REPORT",
          generation: scanGeneration,
          availability: PRODUCT_DATA_STATUS.READY,
          statusReason: LOCAL_VISIBLE_PRODUCT_EXPORT_READY_REASON
        });
        return report;
      } catch (error) {
        if (state.scanGeneration === scanGeneration) {
          const incomplete = error?.code === "TAOBAO_VISIBLE_EXPORT_INCOMPLETE_PAGE";
          setVisibleProductUnavailable(
            incomplete ? error.message : "当前页面未读取到商品数据",
            incomplete ? error.code : ""
          );
        }
        return null;
      }
    }

    async function refreshVisibleProductDataForScan(scanGeneration) {
      if (state.scanGeneration !== scanGeneration) {
        return null;
      }
      setVisibleProductReading();
      render();
      const report = await refreshVisibleProductReport(scanGeneration);
      if (state.scanGeneration === scanGeneration) {
        render();
        refreshProductDataCalibrationDiagnostics(scanGeneration)
          .then(() => {
            if (state.scanGeneration === scanGeneration) {
              render();
            }
          })
          .catch(() => {});
      }
      return report;
    }

    function getScanInFlightKey(scanTabId = state.activeTabId) {
      const pageUrl = getPageUrl();
      const platform = getInitialPlatform(pageUrl);
      const productId = getProductIdFromPageUrl(platform.platform || platformApi.UNKNOWN_PLATFORM, pageUrl);
      const pageIdentity = platformApi.identifyPlatform?.(pageUrl)?.platform === "TAOBAO" &&
        typeof platformApi.getCanonicalProductUrl === "function"
        ? platformApi.getCanonicalProductUrl(pageUrl)
        : pageUrl;
      return [
        Number.isInteger(scanTabId) ? String(scanTabId) : "ACTIVE_TAB_UNKNOWN",
        safeProductDataText(platform.platform || platformApi.UNKNOWN_PLATFORM),
        safeProductDataText(pageIdentity || pageUrl),
        safeProductDataText(productId)
      ].join("|");
    }

    function getScanRequestTabId() {
      if (Number.isInteger(state.activeTabId)) {
        return state.activeTabId;
      }
      if (Number.isInteger(state.imageScanInFlight?.tabId)) {
        return state.imageScanInFlight.tabId;
      }
      if (Number.isInteger(state.visibleProductInFlight?.tabId)) {
        return state.visibleProductInFlight.tabId;
      }
      return null;
    }

    function getMatchingInFlightPromises(requestKey) {
      return [state.imageScanInFlight, state.visibleProductInFlight]
        .filter((task) => task?.key === requestKey && task.promise)
        .map((task) => task.promise);
    }

    function createInFlightHandle() {
      let resolve;
      const promise = new Promise((resolvePromise) => {
        resolve = resolvePromise;
      });
      return { promise, resolve };
    }

    function refreshScanInFlightIdentity(scanGeneration, tabId = state.activeTabId) {
      if (!Number.isInteger(tabId)) {
        return;
      }
      const key = getScanInFlightKey(tabId);
      for (const name of ["imageScanInFlight", "visibleProductInFlight"]) {
        if (state[name]?.generation === scanGeneration) {
          state[name] = {
            ...state[name],
            key,
            tabId
          };
        }
      }
    }

    function applyImageScanCollection(collection, context, scanGeneration) {
      if (!collection || !collection.report || !Array.isArray(collection.report.candidates)) {
        throw new Error("扫描结果格式无效。");
      }
      const report = core.classifyReport(collection.report);
      const normalized = normalizeWorkbenchReport(report, collection);
      const platform = collection.platform && collection.platform.platform
        ? collection.platform
        : context.platform;
      state.platform = platform;
      state.mode = collection.mode || core.GENERIC_FALLBACK;
      state.warnings = Array.isArray(collection.warnings) ? collection.warnings : [];
      state.activeTabId = Number.isInteger(collection.tabId) ? collection.tabId : state.activeTabId;
      refreshScanInFlightIdentity(scanGeneration);
      if (Number.isInteger(state.activeTabId) &&
        Number.isInteger(state.productDataCalibrationTabId) &&
        state.productDataCalibrationTabId !== state.activeTabId) {
        state.productDataCalibrationReport = null;
        state.productDataCalibrationTabId = null;
      }
      if (Number.isInteger(state.activeTabId) &&
        Number.isInteger(state.visibleProductReportTabId) &&
        state.visibleProductReportTabId !== state.activeTabId) {
        setVisibleProductUnavailable();
      }
      state.pageContext = collection.pageTitle || collection.hostname || context.pageTitle || "当前活动页面";
      state.report = normalized;
      state.candidates = normalized.candidates;
      state.downloadSource = createDownloadSource(collection, normalized, platform, scanGeneration);
      const productPageUrl = state.downloadSource?.pageUrl || normalized.pageUrl || normalized.sourcePageUrl || getPageUrl();
      const productId = getProductIdFromPageUrl(platform.platform || platformApi.UNKNOWN_PLATFORM, productPageUrl);
      const calibrationProductId = safeProductDataText(state.productDataCalibrationReport?.page?.product_id);
      if (calibrationProductId && productId && calibrationProductId !== productId) {
        state.productDataCalibrationReport = null;
        state.productDataCalibrationTabId = null;
      }
      const visibleProductId = safeProductDataText(state.visibleProductReport?.product_id);
      if (visibleProductId && productId && visibleProductId !== productId) {
        setVisibleProductUnavailable();
      }
      const currentProductData = state.productData || createEmptyProductData();
      const currentReady = currentProductData.availability === PRODUCT_DATA_STATUS.READY ||
        currentProductData.statusReason === LOCAL_VISIBLE_PRODUCT_EXPORT_READY_REASON;
      const sameProduct = !currentProductData.productId || !productId || currentProductData.productId === productId;
      state.productData = createEmptyProductData({
        platform: platform.platform || platformApi.UNKNOWN_PLATFORM,
        pageUrl: productPageUrl,
        canonicalUrl: currentProductData.canonicalUrl || productPageUrl,
        productId,
        pageIdentity: state.downloadSource?.pageUrl ? "BOUND_TO_SCAN_SOURCE" : currentProductData.pageIdentity,
        generation: scanGeneration,
        availability: currentReady && sameProduct ? PRODUCT_DATA_STATUS.READY : PRODUCT_DATA_STATUS.NOT_CALIBRATED,
        statusReason: currentReady && sameProduct ? currentProductData.statusReason : "PRODUCT_DATA_SELECTOR_NOT_FROZEN"
      });
      state.selected.clear();
      state.galleryActiveKeys.clear();
      refreshFilterOptions();
    }

    function scan(scanOptions = {}) {
      stopNoticeTimer();
      const force = scanOptions?.force === true;
      const requestTabId = getScanRequestTabId();
      const requestKey = getScanInFlightKey(requestTabId);
      if (!force) {
        const matchingPromises = getMatchingInFlightPromises(requestKey);
        if (matchingPromises.length > 0) {
          return Promise.allSettled(matchingPromises).then(() => ({ ignored: false, coalesced: true }));
        }
      }
      const scanGeneration = state.scanGeneration + 1;
      state.scanGeneration = scanGeneration;
      const imageHandle = createInFlightHandle();
      const visibleProductHandle = createInFlightHandle();
      state.imageScanInFlight = { key: requestKey, tabId: requestTabId, generation: scanGeneration, promise: imageHandle.promise };
      state.visibleProductInFlight = { key: requestKey, tabId: requestTabId, generation: scanGeneration, promise: visibleProductHandle.promise };
      return runScan(scanGeneration, requestKey, requestTabId, force, imageHandle, visibleProductHandle);
    }

    function startImageScanTask(context, scanGeneration, requestKey, requestTabId, force, imageHandle = null) {
      const isCurrentScan = () => state.scanGeneration === scanGeneration;
      if (!imageHandle && !force && state.imageScanInFlight?.key === requestKey && state.imageScanInFlight?.promise) {
        return state.imageScanInFlight.promise;
      }
      const promise = (async () => {
        try {
          const collection = typeof options.scanProvider === "function"
            ? await options.scanProvider(context)
            : await adaptersApi.collectWithFallback(
              context,
              registry,
              () => Promise.resolve(core.discoverPageImages()),
              { enrich: true }
            );
          if (!isCurrentScan()) {
            return { ignored: true };
          }
          applyImageScanCollection(collection, context, scanGeneration);
          if (!isCurrentScan()) {
            return { ignored: true };
          }
          updateStatus("扫描完成，已整理图片结果。", state.warnings.length > 0 ? "warning" : "success");
          if (state.statusType === "success" && state.candidates.length > 0) {
            emitSuccessParticles();
          }
          return { ignored: false };
        } catch (error) {
          if (!isCurrentScan()) {
            return { ignored: true };
          }
          rememberPageReadinessFailure(state, error, scanGeneration, "IMAGE_SCAN_FAILED");
          state.report = null;
          state.candidates = [];
          state.downloadSource = null;
          state.selected.clear();
          state.galleryActiveKeys.clear();
          if (!isTaobaoVisibleProductReport(state.visibleProductReport)) {
            state.productData = createEmptyProductData({
              generation: scanGeneration,
              statusReason: "SCAN_FAILED"
            });
          }
          refreshFilterOptions();
          updateStatus(error instanceof Error ? error.message : "图片扫描失败。", "error");
          return { ignored: false, error };
        } finally {
          if (state.imageScanInFlight?.generation === scanGeneration) {
            state.imageScanInFlight = null;
          }
          if (isCurrentScan()) {
            state.busy = false;
            render();
          }
        }
      })();
      if (imageHandle) {
        promise.then(
          (result) => imageHandle.resolve(result),
          (error) => imageHandle.resolve({ ignored: false, error })
        );
      } else {
        state.imageScanInFlight = { key: requestKey, tabId: requestTabId, generation: scanGeneration, promise };
      }
      return promise;
    }

    function startVisibleProductTask(scanGeneration, requestKey, requestTabId, force, visibleProductHandle = null) {
      if (!visibleProductHandle && !force && state.visibleProductInFlight?.key === requestKey && state.visibleProductInFlight?.promise) {
        return state.visibleProductInFlight.promise;
      }
      const promise = (async () => {
        try {
          return await refreshVisibleProductDataForScan(scanGeneration);
        } catch (error) {
          if (state.scanGeneration === scanGeneration) {
            rememberPageReadinessFailure(state, error, scanGeneration, "VISIBLE_PRODUCT_READ_FAILED");
            setVisibleProductUnavailable();
          }
          return null;
        } finally {
          if (state.visibleProductInFlight?.generation === scanGeneration) {
            state.visibleProductInFlight = null;
          }
          if (state.scanGeneration === scanGeneration) {
            render();
          }
        }
      })();
      if (visibleProductHandle) {
        promise.then(
          (result) => visibleProductHandle.resolve(result),
          (error) => visibleProductHandle.resolve({ ignored: false, error })
        );
      } else {
        state.visibleProductInFlight = { key: requestKey, tabId: requestTabId, generation: scanGeneration, promise };
      }
      return promise;
    }

    async function runScan(scanGeneration, requestKey, requestTabId, force, imageHandle = null, visibleProductHandle = null) {
      const isCurrentScan = () => state.scanGeneration === scanGeneration;
      state.busy = true;
      state.warnings = [];
      state.report = null;
      state.candidates = [];
      state.downloadSource = null;
      state.selected.clear();
      state.galleryActiveKeys.clear();
      clearManualLabels(state);
      state.collapsedGroups = getDefaultCollapsedGroups();
      state.activeTabId = null;
      state.pageContext = "";
      state.productDataCalibrationReport = null;
      state.productDataCalibrationTabId = null;
      state.visibleProductReport = null;
      state.visibleProductReportTabId = null;
      state.visibleProductError = "";
      state.visibleProductErrorCode = "";
      state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.READING;
      state.pageReadinessDiagnostic = null;
      resetLocalSystemSaveState();
      state.productImageImportMode = PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL;
      const context = {
        pageTitle: documentRef.title || "",
        pageUrl: getPageUrl(),
        platform: getInitialPlatform(),
        hostname: "",
        document: documentRef
      };
      const initialProductId = getProductIdFromPageUrl(context.platform.platform || platformApi.UNKNOWN_PLATFORM, context.pageUrl);
      state.productData = createEmptyProductData({
        platform: context.platform.platform || platformApi.UNKNOWN_PLATFORM,
        pageUrl: context.pageUrl,
        productId: initialProductId,
        pageIdentity: context.pageUrl ? "CURRENT_PAGE_URL" : "",
        generation: scanGeneration,
        statusReason: "SCAN_PENDING"
      });
      updateStatus("正在扫描当前页面……");
      render();
      try {
        if (typeof options.pageStatusProvider === "function") {
          try {
            const pageStatus = await options.pageStatusProvider(context);
            if (!isCurrentScan()) {
              return { ignored: true };
            }
            if (rememberJdFormalPageStatus(state, pageStatus)) {
              // Frozen JD product pages continue into formal scan; page status is retained so
              // missing permission failures can still show the JD authorization entry.
            } else if (rememberAutoscanProductPageStatus(state, pageStatus, scanGeneration)) {
              refreshScanInFlightIdentity(scanGeneration);
              const permissionState = pageStatus.permissionState || pageStatus.diagnostic?.originPermissionState || "UNKNOWN";
              if (force && permissionState !== "GRANTED" && typeof options.autoScanPermissionProvider === "function") {
                updateStatus("正在请求淘宝/天猫商品页权限……");
                render();
                const permission = await options.autoScanPermissionProvider({
                  reason: "manual-rescan",
                  pageUrl: pageStatus.pageUrl || state.productData?.pageUrl || "",
                  platform: pageStatus.platform || state.platform?.platform || platformApi.UNKNOWN_PLATFORM,
                  tabId: Number.isInteger(pageStatus.tabId) ? pageStatus.tabId : state.activeTabId
                });
                if (!isCurrentScan()) {
                  return { ignored: true };
                }
                const granted = permission?.granted === true || permission?.status === "GRANTED";
                state.pageReadinessDiagnostic = {
                  ...(state.pageReadinessDiagnostic || {}),
                  originPermissionState: granted ? "GRANTED" : (permission?.status || "DENIED"),
                  reasonCode: granted ? "PERMISSION_GRANTED" : "PERMISSION_DENIED"
                };
                if (!granted) {
                  updateStatus("未授予淘宝/天猫商品页权限，无法连接当前页面。", "warning");
                  return { ignored: false, permissionDenied: true };
                }
                updateStatus("已允许淘宝/天猫商品页权限，正在连接当前页面。");
                render();
              }
            } else if (applyJdCalibrationStatus(state, pageStatus)) {
              state.report = null;
              state.candidates = [];
              state.downloadSource = null;
              state.selected.clear();
              state.galleryActiveKeys.clear();
              clearManualLabels(state);
              state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.UNAVAILABLE;
              state.visibleProductError = "当前页面未读取到商品数据";
              state.visibleProductErrorCode = "";
              state.visibleProductReport = null;
              state.visibleProductReportTabId = null;
              state.productData = createEmptyProductData({
                platform: "JD",
                pageIdentity: Number.isInteger(pageStatus.tabId) ? "JD_CALIBRATION_TAB" : "",
                generation: scanGeneration,
                availability: PRODUCT_DATA_STATUS.NOT_AVAILABLE,
                statusReason: "JD_READONLY_DOM_CALIBRATION_ONLY"
              });
              refreshFilterOptions();
              updateStatus(
                pageStatus.userMessage || "当前为京东只读校准页面。",
                pageStatus.pageType === "JD_PRODUCT" && pageStatus.permissionState === "GRANTED" ? "success" : "warning"
              );
              return { ignored: false, calibrationOnly: true };
            }
          } catch (_error) {
            resetJdCalibrationState(state);
          }
        }

        const imageTask = startImageScanTask(context, scanGeneration, requestKey, requestTabId, force, imageHandle);
        const productTask = startVisibleProductTask(scanGeneration, requestKey, requestTabId, force, visibleProductHandle);
        await Promise.allSettled([imageTask, productTask]);
        if (!isCurrentScan()) {
          return { ignored: true };
        }
      } catch (error) {
        if (!isCurrentScan()) {
          return { ignored: true };
        }
        rememberPageReadinessFailure(state, error, scanGeneration, "SCAN_FAILED");
        state.report = null;
        state.candidates = [];
        state.downloadSource = null;
        state.selected.clear();
        state.galleryActiveKeys.clear();
        state.activeTabId = null;
        state.pageContext = "";
        setVisibleProductUnavailable();
        state.productData = createEmptyProductData({
          generation: scanGeneration,
          statusReason: "SCAN_FAILED"
        });
        updateStatus(error instanceof Error ? error.message : "扫描失败。", "error");
      } finally {
        if (state.imageScanInFlight?.generation === scanGeneration) {
          state.imageScanInFlight = null;
        }
        if (state.visibleProductInFlight?.generation === scanGeneration) {
          state.visibleProductInFlight = null;
        }
        if (imageHandle) {
          imageHandle.resolve({ ignored: true });
        }
        if (visibleProductHandle) {
          visibleProductHandle.resolve({ ignored: true });
        }
        if (isCurrentScan()) {
          state.busy = false;
          render();
        }
      }
      return { ignored: false };
    }

    async function requestAutoscanPermission() {
      stopNoticeTimer();
      if (typeof options.autoScanPermissionProvider !== "function") {
        updateStatus("当前扩展上下文不支持请求淘宝/天猫自动扫描权限。", "error");
        render();
        return { status: "UNAVAILABLE", granted: false };
      }
      try {
        const permission = await options.autoScanPermissionProvider();
        if (permission?.granted === true || permission?.status === "GRANTED") {
          updateStatus("已允许淘宝/天猫自动扫描。", "success");
          render();
          await scan();
          return permission;
        }
        if (permission?.status === "DENIED") {
          updateStatus("未授予自动扫描权限，可再次点击按钮授权；也可点击扩展图标临时扫描当前页。", "warning");
        } else if (permission?.status === "PARTIAL") {
          updateStatus("淘宝/天猫自动扫描权限未完整授予，请再次点击按钮完成授权。", "warning");
        } else {
          updateStatus("淘宝/天猫自动扫描权限尚未授予，请点击按钮授权后再扫描。", "warning");
        }
        render();
        return permission || { status: "NONE", granted: false };
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "淘宝/天猫自动扫描权限请求失败。", "error");
        render();
        return { status: "ERROR", granted: false };
      }
    }

    async function requestJdCalibrationPermission() {
      stopNoticeTimer();
      if (typeof options.jdPermissionProvider !== "function") {
        updateStatus("当前扩展上下文不支持请求京东只读校准权限。", "error");
        render();
        return { status: "UNAVAILABLE", granted: false };
      }
      try {
        const permission = await options.jdPermissionProvider();
        state.jdCalibration.permissionState = permission?.status || (permission?.granted ? "GRANTED" : "NONE");
        if (permission?.granted === true || permission?.status === "GRANTED") {
          updateStatus(
            state.jdCalibration.pageStatus?.selectorProfileState === "FROZEN"
              ? "\u5df2\u5141\u8bb8\u4eac\u4e1c\u5546\u54c1\u9875\u626b\u63cf\u3002"
              : "\u5df2\u5141\u8bb8\u4eac\u4e1c\u53ea\u8bfb DOM \u6821\u51c6\u3002",
            "success"
          );
          render();
          await scan();
          return permission;
        }
        if (permission?.status === "DENIED") {
          updateStatus("未授予京东只读校准权限；不会读取或注入当前京东页面。", "warning");
        } else {
          updateStatus("京东只读校准权限尚未授予。", "warning");
        }
        render();
        return permission || { status: "NONE", granted: false };
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "京东只读校准权限请求失败。", "error");
        render();
        return { status: "ERROR", granted: false };
      }
    }

    async function runJdCalibration() {
      stopNoticeTimer();
      if (typeof options.jdCalibrationProvider !== "function") {
        updateStatus("当前扩展上下文不支持京东只读校准。", "error");
        render();
        return null;
      }
      state.busy = true;
      updateStatus("正在只读扫描当前京东页面结构……");
      render();
      try {
        const response = await options.jdCalibrationProvider();
        const report = response?.report;
        if (!report || report.reportType !== "PROJECT_012_JD_DOM_CALIBRATION_REPORT") {
          throw new Error("京东校准结果格式无效。");
        }
        state.mode = JD_CALIBRATION_MODE;
        state.platform = { platform: "JD", hostname: report.page?.host || state.platform.hostname || "item.jd.com" };
        state.jdCalibration.report = report;
        state.jdCalibration.lastReportTabId = Number.isInteger(response.tabId) ? response.tabId : state.activeTabId;
        state.jdCalibration.calibrationState = "READY_FOR_EXPORT";
        state.jdCalibration.permissionState = "GRANTED";
        state.activeTabId = Number.isInteger(response.tabId) ? response.tabId : state.activeTabId;
        state.pageContext = response.pageTitle || state.pageContext || report.page?.host || "当前京东商品页";
        state.report = null;
        state.candidates = [];
        state.downloadSource = null;
        state.productData = createEmptyProductData({
          platform: "JD",
          pageIdentity: Number.isInteger(response.tabId) ? "JD_CALIBRATION_TAB" : "",
          generation: state.scanGeneration,
          availability: PRODUCT_DATA_STATUS.NOT_AVAILABLE,
          statusReason: "JD_READONLY_DOM_CALIBRATION_ONLY"
        });
        state.selected.clear();
        state.galleryActiveKeys.clear();
        clearManualLabels(state);
        refreshFilterOptions();
        updateStatus("京东校准样本已生成，请导出 JSON 后提供给下一轮校准。", "success");
        return response;
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "京东只读校准失败。", "error");
        return null;
      } finally {
        state.busy = false;
        render();
      }
    }

    async function exportJdCalibrationReport() {
      stopNoticeTimer();
      if (!state.jdCalibration.report) {
        updateStatus("请先生成京东校准样本，再导出报告。", "error");
        render();
        return null;
      }
      if (typeof options.jdCalibrationExportProvider !== "function") {
        updateStatus("当前扩展上下文不支持导出京东校准样本。", "error");
        render();
        return null;
      }
      state.busy = true;
      updateStatus("正在导出京东校准样本……");
      render();
      try {
        const response = await options.jdCalibrationExportProvider(state.jdCalibration.report);
        updateStatus("京东校准样本已请求保存。", "success");
        return response;
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "京东校准样本导出失败。", "error");
        return null;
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
          source: state.downloadSource ? { ...state.downloadSource } : null,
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
        if (type === "success" && response.successCount > 0) {
          emitSuccessParticles();
        }
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "保存失败。", "error");
      } finally {
        state.busy = false;
        render();
      }
    }

    async function exportAnnotationReport(now = new Date()) {
      stopNoticeTimer();
      if (state.candidates.length === 0) {
        updateStatus("请先扫描页面，再导出标注报告。", "error");
        render();
        return null;
      }
      if (!chromeApi?.runtime || typeof chromeApi.runtime.sendMessage !== "function") {
        updateStatus("当前扩展上下文不支持导出标注报告。", "error");
        render();
        return null;
      }
      state.busy = true;
      updateStatus("正在导出标注报告……");
      render();
      try {
        const report = buildAnnotationReport(state, {
          now,
          pageUrl: state.report?.pageUrl || state.report?.sourcePageUrl || getPageUrl()
        });
        const filename = buildAnnotationReportFilename(now);
        const response = await chromeApi.runtime.sendMessage({
          type: core.ANNOTATION_EXPORT_MESSAGE_TYPE,
          filename,
          report
        });
        if (!response || response.ok !== true) {
          throw new Error(response?.error || "标注报告导出请求未被确认。");
        }
        updateStatus("标注报告已请求保存：" + filename, "success");
        return { filename, report, response };
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "标注报告导出失败。", "error");
        return null;
      } finally {
        state.busy = false;
        render();
      }
    }

    async function exportProductData(now = new Date()) {
      stopNoticeTimer();
      const canExportVisible = hasLocalVisibleProductExportReady(state) && typeof options.productDataVisibleExportProvider === "function";
      if (canExportVisible) {
        if (typeof options.productDataExportProvider !== "function") {
          updateStatus("商品数据导出协议已准备，但当前无已校准导出通道。", "warning");
          render();
          return { ok: false, code: "PRODUCT_DATA_EXPORT_CHANNEL_MISSING" };
        }
        const exportGeneration = state.scanGeneration;
        state.busy = true;
        updateStatus("正在读取当前页面可见商品数据……");
        render();
        try {
          const productResponse = await options.productDataVisibleExportProvider({
            tabId: state.activeTabId,
            productId: state.productData?.productId || state.productDataCalibrationReport?.page?.product_id || "",
            generation: exportGeneration
          });
          const report = productResponse?.report || productResponse;
          if (!visibleProductReportMatchesCurrentScan(report, productResponse, exportGeneration)) {
            throw new Error("页面已经切换，请等待重新扫描。");
          }
          state.visibleProductReport = report;
          state.visibleProductReportTabId = Number.isInteger(productResponse?.tabId) ? productResponse.tabId : null;
          state.visibleProductError = "";
          state.visibleProductErrorCode = "";
          state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.READY;
          const response = await options.productDataExportProvider(report);
          if (!response || response.ok !== true) {
            throw new Error(response?.error || "商品数据导出请求未被确认。");
          }
          updateStatus("商品数据已请求保存：" + (response.filename || "taobao-product.json"), "success");
          return { ok: true, report, response };
        } catch (error) {
          updateStatus(error instanceof Error ? error.message : "商品数据导出失败。", "error");
          return null;
        } finally {
          state.busy = false;
          render();
        }
      }

      const built = buildProductDataExport(state, { now });
      if (!built.ok) {
        updateStatus(built.message || "暂无可导出的商品数据", "warning");
        render();
        return built;
      }
      if (typeof options.productDataExportProvider !== "function") {
        updateStatus("商品数据导出协议已准备，但当前无已校准导出通道。", "warning");
        render();
        return built;
      }
      state.busy = true;
      updateStatus("正在导出商品数据 JSON……");
      render();
      try {
        const response = await options.productDataExportProvider(built.report);
        if (!response || response.ok !== true) {
          throw new Error(response?.error || "商品数据导出请求未被确认。");
        }
        updateStatus("商品数据已请求保存：" + (response.filename || "product-data.json"), "success");
        return { ...built, response };
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "商品数据导出失败。", "error");
        return null;
      } finally {
        state.busy = false;
        render();
      }
    }

    async function executeMonitoringTask() {
      if (state.manualTaskExecutionInFlight) {
        return { ok: false, code: "MANUAL_TASK_IN_FLIGHT" };
      }
      if (typeof options.manualCollectionTaskProvider !== "function") {
        state.manualTaskMessage = "当前扩展上下文不支持执行监控任务";
        state.manualTaskMessageType = "error";
        render();
        return null;
      }
      state.manualTaskExecutionInFlight = true;
      state.manualTaskMessage = "正在执行监控任务…";
      state.manualTaskMessageType = "";
      updateStatus(state.manualTaskMessage);
      render();
      try {
        const response = await options.manualCollectionTaskProvider();
        if (response?.ok === true) {
          state.manualTaskMessage = response.userMessage || "监控任务已完成";
          state.manualTaskMessageType = response.status === "PARTIAL_IMAGE_FAILURE" ? "warning" : "success";
          updateStatus(state.manualTaskMessage, state.manualTaskMessageType);
          return response;
        }
        state.manualTaskMessage = response?.userMessage || "执行失败，可重试";
        state.manualTaskMessageType = "error";
        updateStatus(state.manualTaskMessage, "error");
        return response || null;
      } catch (error) {
        state.manualTaskMessage = error?.userMessage || error?.message || "执行失败，可重试";
        state.manualTaskMessageType = "error";
        updateStatus(state.manualTaskMessage, "error");
        return null;
      } finally {
        state.manualTaskExecutionInFlight = false;
        render();
      }
    }

    async function saveProductDataToLocalSystem(retryFailedImages = false) {
      stopNoticeTimer();
      if (state.localSystemSaveInFlight) {
        return { ok: false, code: "LOCAL_SYSTEM_SAVE_IN_FLIGHT" };
      }
      const imageUploadEnabled = typeof options.productDataLocalSystemImageSaveProvider === "function";
      const saveProvider = imageUploadEnabled
        ? options.productDataLocalSystemImageSaveProvider
        : options.productDataLocalSystemSaveProvider;
      if (typeof saveProvider !== "function") {
        state.localSystemSaveMessage = "当前扩展上下文不支持保存到本机系统";
        state.localSystemSaveType = "error";
        updateStatus(state.localSystemSaveMessage, "error");
        render();
        return null;
      }
      if (!hasCurrentVisibleProductReport(state)) {
        state.localSystemSaveMessage = "请先等待商品数据读取完成。";
        state.localSystemSaveType = "error";
        updateStatus(state.localSystemSaveMessage, "warning");
        render();
        return null;
      }
      const saveGeneration = state.scanGeneration;
      const retryQueue = retryFailedImages ? state.localSystemImageUploadFailures.slice() : null;
      let imageQueue = imageUploadEnabled
        ? buildProductImageUploadQueue(state, state.productImageImportMode, retryQueue)
        : [];
      const requestId = "local-image-save-" + String(saveGeneration) + "-" + String(Date.now());
      const request = {
        tabId: state.activeTabId,
        productId: state.productData?.productId || state.visibleProductReport?.product_id || "",
        generation: saveGeneration,
        source: state.downloadSource ? { ...state.downloadSource } : null,
        imageImportMode: normalizeProductImageImportMode(state.productImageImportMode),
        clientRequestId: requestId,
        candidates: imageQueue
      };
      let imagePermissionStatus = null;
      state.localSystemSaveInFlight = true;
      state.localSystemSaveRequestId = requestId;
      state.localSystemImageProgress = imageQueue.length > 0 ? { completed: 0, total: imageQueue.length } : null;
      state.localSystemImageUploadSummary = null;
      state.localSystemImageUploadFailures = retryFailedImages ? state.localSystemImageUploadFailures : [];
      state.localSystemSaveMessage = imageQueue.length > 0 ? "正在上传图片 0/" + String(imageQueue.length) + "…" : "正在保存商品…";
      state.localSystemSaveType = "";
      updateStatus(imageQueue.length > 0 ? "正在保存商品并准备上传图片……" : "正在保存商品到本机系统……");
      render();
      try {
        if (imageUploadEnabled && imageQueue.length > 0 && typeof options.productImageCdnPermissionProvider === "function") {
          state.localSystemSaveMessage = "正在请求图片访问权限…";
          updateStatus(state.localSystemSaveMessage);
          render();
          try {
            imagePermissionStatus = await options.productImageCdnPermissionProvider({
              clientRequestId: requestId,
              imageImportMode: request.imageImportMode,
              candidates: imageQueue
            });
          } catch (permissionError) {
            imagePermissionStatus = {
              granted: false,
              code: permissionError?.code || "IMAGE_PERMISSION_REQUEST_FAILED",
              error: permissionError?.userMessage || permissionError?.message || "图片访问权限请求失败。"
            };
          }
          if (state.scanGeneration !== saveGeneration) {
            return null;
          }
          if (!imagePermissionStatus || imagePermissionStatus.granted !== true) {
            imageQueue = [];
            request.candidates = [];
            state.localSystemImageProgress = null;
            state.localSystemSaveMessage = "正在保存商品…";
            updateStatus(state.localSystemSaveMessage);
            render();
          }
        }
        const response = await saveProvider(request);
        const report = response?.report;
        if (!visibleProductReportMatchesCurrentScan(report, response, saveGeneration)) {
          if (state.scanGeneration !== saveGeneration) {
            return null;
          }
          throw new Error("页面已经切换，请等待重新扫描。");
        }
        state.visibleProductReport = report;
        state.visibleProductReportTabId = Number.isInteger(response?.tabId) ? response.tabId : null;
        state.visibleProductError = "";
        state.visibleProductErrorCode = "";
        state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.READY;
        state.productData = createEmptyProductData({
          platform: "TAOBAO",
          pageUrl: safeProductDataText(report.product_url || state.productData?.pageUrl),
          canonicalUrl: safeProductDataText(report.product_url || state.productData?.canonicalUrl || state.productData?.pageUrl),
          productId: safeProductDataText(report.product_id || state.productData?.productId),
          pageIdentity: state.productData?.pageIdentity || "VISIBLE_PRODUCT_REPORT",
          generation: saveGeneration,
          availability: PRODUCT_DATA_STATUS.READY,
          statusReason: LOCAL_VISIBLE_PRODUCT_EXPORT_READY_REASON
        });
        state.localSystemImageUploadSummary = response?.imageUpload || null;
        state.localSystemImageUploadFailures = Array.isArray(response?.imageUpload?.failures)
          ? response.imageUpload.failures
          : [];
        const permissionDenied = imagePermissionStatus && imagePermissionStatus.granted !== true;
        const message = permissionDenied
          ? "商品已保存，图片访问权限未授权"
          : imageUploadEnabled
            ? formatLocalSystemImageUploadSummary(response, imageQueue.length)
            : (response?.created === false ? "数据没有变化，本机系统中已存在" : "已保存到本机系统");
        state.localSystemSaveMessage = message;
        state.localSystemSaveType = permissionDenied ? "warning" : response?.imageUpload?.failedCount > 0 ? "error" : "success";
        updateStatus(message, state.localSystemSaveType);
        return { ok: true, report, response };
      } catch (error) {
        const message = error instanceof Error ? error.message : "保存到本机系统失败。";
        state.localSystemSaveMessage = message;
        state.localSystemSaveType = "error";
        updateStatus(message, "error");
        return null;
      } finally {
        if (state.scanGeneration === saveGeneration) {
          state.localSystemSaveInFlight = false;
          state.localSystemSaveRequestId = "";
          state.localSystemImageProgress = null;
          render();
        }
      }
    }
    function applyProductImageUploadProgress(progress) {
      if (!progress || progress.clientRequestId !== state.localSystemSaveRequestId || !state.localSystemSaveInFlight) {
        return false;
      }
      const total = Math.max(0, Number(progress.total) || 0);
      const completed = Math.max(0, Math.min(total, Number(progress.completed) || 0));
      state.localSystemImageProgress = total > 0 ? { completed, total } : null;
      if (total > 0) {
        state.localSystemSaveMessage = "正在上传图片 " + String(completed) + "/" + String(total) + "…";
        updateStatus(state.localSystemSaveMessage);
      }
      render();
      return true;
    }
    async function exportProductDataCalibrationEvidence() {
      stopNoticeTimer();
      if (typeof options.productDataCalibrationProvider !== "function" ||
        typeof options.productDataCalibrationExportProvider !== "function") {
        updateStatus("当前扩展上下文不支持商品数据校准证据导出。", "error");
        render();
        return null;
      }
      state.busy = true;
      updateStatus("正在生成匿名商品数据校准证据……");
      render();
      try {
        const response = await options.productDataCalibrationProvider();
        const report = response?.report || response;
        if (!isValidProductDataCalibrationReport(report)) {
          throw new Error("商品数据校准证据格式无效。");
        }
        state.productDataCalibrationReport = buildProductDataCalibrationUiSummary(report);
        applyFrozenProductDataRetestPending(report, state.scanGeneration);
        render();
        const exportResponse = await options.productDataCalibrationExportProvider(report);
        if (!exportResponse || exportResponse.ok !== true) {
          throw new Error(exportResponse?.error || "商品数据校准证据导出请求未被确认。");
        }
        updateStatus("商品数据校准证据已请求保存：" + (exportResponse.filename || "product-data-calibration.json"), "success");
        return { report, response: exportResponse };
      } catch (error) {
        updateStatus(error instanceof Error ? error.message : "商品数据校准证据导出失败。", "error");
        return null;
      } finally {
        state.busy = false;
        render();
      }
    }
    function updateFilter(name, value) {
      state.filters[name] = value;
      render();
    }

    function clearResults() {
      stopNoticeTimer();
      state.scanGeneration += 1;
      state.busy = false;
      state.report = null;
      state.candidates = [];
      state.downloadSource = null;
      state.selected.clear();
      state.galleryActiveKeys.clear();
      clearManualLabels(state);
      state.collapsedGroups = getDefaultCollapsedGroups();
      state.activeTabId = null;
      state.pageContext = "";
      state.imageScanInFlight = null;
      state.visibleProductInFlight = null;
      state.warnings = [];
      state.platform = getInitialPlatform();
      state.mode = core.GENERIC_FALLBACK;
      state.productData = createEmptyProductData({
        generation: state.scanGeneration,
        statusReason: "RESULTS_CLEARED"
      });
      state.productDataCalibrationReport = null;
      state.productDataCalibrationTabId = null;
      state.visibleProductReport = null;
      state.visibleProductReportTabId = null;
      state.visibleProductError = "";
      state.visibleProductErrorCode = "";
      state.visibleProductStatus = VISIBLE_PRODUCT_READ_STATUS.IDLE;
      state.pageReadinessDiagnostic = null;
      resetLocalSystemSaveState();
      state.productImageImportMode = PRODUCT_IMAGE_IMPORT_MODE.MAIN_DETAIL;
      resetJdCalibrationState(state);
      state.filters = {
        category: "ALL",
        minWidth: "",
        minHeight: "",
        format: "ALL",
        hostname: "ALL",
        selection: "ALL"
      };
      setStatus(state, "");
      refreshFilterOptions();
      render();
    }

    if (!state.nativeSidePanel) {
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
    }
    ui.menuToggle.addEventListener("click", () => {
      playButtonPop(ui.menuToggle);
      returnToAssistantHome();
    });
    ui.backHome.addEventListener("click", () => { playButtonPop(ui.backHome); returnToAssistantHome(); });
    ui.menuItems.forEach((button, route) => {
      button.addEventListener("click", () => {
        playButtonPop(button);
        navigateAssistant(route, button);
      });
    });
    ui.imageTab.addEventListener("click", () => { playButtonPop(ui.imageTab); setWorkbenchTab(PRODUCT_WORKBENCH_TAB.IMAGES); });
    ui.productDataTab.addEventListener("click", () => { playButtonPop(ui.productDataTab); setWorkbenchTab(PRODUCT_WORKBENCH_TAB.DATA); });
    ui.noticeClose.addEventListener("click", () => { playButtonPop(ui.noticeClose); stopNoticeTimer(); setStatus(state, ""); render(); });
    ui.autoScanPermission.addEventListener("click", () => { playButtonPop(ui.autoScanPermission); requestAutoscanPermission(); });
    ui.jdPermission.addEventListener("click", () => { playButtonPop(ui.jdPermission); requestJdCalibrationPermission(); });
    ui.jdCalibrate.addEventListener("click", () => { playButtonPop(ui.jdCalibrate); runJdCalibration(); });
    ui.jdExport.addEventListener("click", () => { playButtonPop(ui.jdExport); exportJdCalibrationReport(); });
    ui.rescan.addEventListener("click", () => { playButtonPop(ui.rescan); scan({ force: true }); });
    ui.annotationToggle.addEventListener("click", () => { playButtonPop(ui.annotationToggle); state.annotationMode = !state.annotationMode; render(); });
    ui.exportAnnotations.addEventListener("click", () => { playButtonPop(ui.exportAnnotations); exportAnnotationReport(); });
    ui.exportProductCalibration.addEventListener("click", () => { playButtonPop(ui.exportProductCalibration); exportProductDataCalibrationEvidence(); });
    ui.exportProductData.addEventListener("click", () => { playButtonPop(ui.exportProductData); exportProductData(); });
    ui.productImageImportMode.addEventListener("change", () => {
      state.productImageImportMode = normalizeProductImageImportMode(ui.productImageImportMode.value);
      state.localSystemImageUploadSummary = null;
      state.localSystemImageUploadFailures = [];
      state.localSystemSaveMessage = "";
      state.localSystemSaveType = "";
      render();
    });
    ui.saveProductToLocalSystem.addEventListener("click", () => { playButtonPop(ui.saveProductToLocalSystem); saveProductDataToLocalSystem(); });
    ui.retryFailedProductImages.addEventListener("click", () => { playButtonPop(ui.retryFailedProductImages); saveProductDataToLocalSystem(true); });
    ui.executeMonitoringTask.addEventListener("click", () => { playButtonPop(ui.executeMonitoringTask); executeMonitoringTask(); });
    ui.filterToggle.addEventListener("click", () => {
      playButtonPop(ui.filterToggle);
      const nextOpen = !state.filterDrawerOpen;
      setFilterDrawerOpen(nextOpen, !nextOpen);
    });
    ui.filterClose.addEventListener("click", () => { playButtonPop(ui.filterClose); setFilterDrawerOpen(false, true); });
    ui.selectAll.addEventListener("click", () => { playButtonPop(ui.selectAll); selectAllVisible(state); render(); });
    ui.clearAll.addEventListener("click", () => { playButtonPop(ui.clearAll); clearSelection(state); render(); });
    ui.showSuspicious.addEventListener("change", () => { state.showSuspicious = ui.showSuspicious.checked; render(); });
    ui.reset.addEventListener("click", () => { playButtonPop(ui.reset); resetFilters(state); refreshFilterOptions(); render(); });
    ui.categoryFilter.addEventListener("change", () => updateFilter("category", ui.categoryFilter.value));
    ui.formatFilter.addEventListener("change", () => updateFilter("format", ui.formatFilter.value));
    ui.hostnameFilter.addEventListener("change", () => updateFilter("hostname", ui.hostnameFilter.value));
    ui.selectionFilter.addEventListener("change", () => updateFilter("selection", ui.selectionFilter.value));
    ui.minWidth.addEventListener("input", () => updateFilter("minWidth", ui.minWidth.value));
    ui.minHeight.addEventListener("input", () => updateFilter("minHeight", ui.minHeight.value));
    ui.save.addEventListener("click", () => { playButtonPop(ui.save); save(); });
    applyWidth(state.width);
    refreshFilterOptions();
    setOpen(true);
    startInitialAssistantEnter();

    return {
      close: () => setOpen(false),
      clearResults,
      getState: () => state,
      mount: (hostRoot) => hostRoot.append(style, shell),
      open: () => setOpen(true),
      requestScan: () => {
        const promise = Promise.resolve().then(scan).catch((error) => {
          updateStatus(error instanceof Error ? error.message : "扫描失败。", "error");
          render();
        });
        return { accepted: true, promise };
      },
      setWidth: applyWidth,
      render,
      exportAnnotationReport,
      exportProductDataCalibrationEvidence,
      exportJdCalibrationReport,
      exportProductData,
      saveProductDataToLocalSystem,
      executeMonitoringTask,
      applyProductImageUploadProgress,
      getSilkMetrics: () => ui.silkController?.getMetrics?.() || null,
      requestAutoscanPermission,
      requestJdCalibrationPermission,
      runJdCalibration,
      scan,
      state
    };
  }

  return {
    ASSISTANT_ROUTE_STATE,
    ASSISTANT_HOVER_TRANSITION_MS,
    ASSISTANT_INITIAL_REVEAL_MS,
    ASSISTANT_MODULE_REVEAL_TIMING,
    ASSISTANT_REVEAL_LAYER_TIMING,
    ASSISTANT_ROUTE_TRANSITION_EASE,
    ASSISTANT_ROUTE_TRANSITION_MS,
    ASSISTANT_ROUTE,
    ASSISTANT_SILK_COLORS,
    ASSISTANT_SILK_FRAGMENT_SHADER,
    ASSISTANT_SILK_RENDERING,
    ASSISTANT_SILK_VERTEX_SHADER,
    MANUAL_LABEL,
    MANUAL_LABELS,
    MANUAL_LABEL_ORDER,
    JD_CALIBRATION_MODE,
    JD_IMAGE_ADAPTER_MODE,
    PRODUCT_DATA_STATUS,
    PRODUCT_REVIEW_LIMIT,
    PRODUCT_WORKBENCH_TAB,
    PRODUCT_IMAGE_IMPORT_MODE,
    PRODUCT_IMAGE_IMPORT_MODE_LABELS,
    TOP_LEVEL_MODULES,
    createDownloadSource,
    createAssistantSilkController,
    CATEGORY_LABELS,
    CATEGORY_ORDER,
    WORKBENCH_MAX_WIDTH,
    WORKBENCH_MIN_WIDTH,
    buildAnnotationReport,
    buildAnnotationReportFilename,
    buildDomEvidence,
    buildProductDataExport,
    buildProductImageUploadQueue,
    clampWorkbenchWidth,
    createEmptyProductData,
    DRAG_MOVE_THRESHOLD,
    clearManualLabels,
    clearSelection,
    countActiveFilters,
    createSidebar,
    createSidebarState,
    filterCandidates: getVisibleCandidates,
    getAnnotationStats,
    getCandidateAnnotationIdentity,
    getVisibleCandidates,
    getInitialPlatform,
    getClassificationPriority,
    getAssistantRouteLayout,
    getAssistantRouteStateClass,
    isJdCalibrationPageStatus,
    hasTrustedProductData,
    getDefaultCollapsedGroups,
    getDefaultWorkbenchWidth,
    getGalleryItemsPerRow,
    getManualLabel,
    getNaturalSizeText,
    getPreviewMetadata,
    groupCandidates,
    hasExceededDragThreshold,
    moveCandidate,
    normalizeWorkbenchReport,
    redactReviewNickname,
    resetFilters,
    safeUrlForReport,
    sanitizeEvidenceText,
    selectAllVisible,
    selectGroup,
    selectNonSuspicious,
    setManualLabel,
    summarizeDiscoverySource,
    setStatus,
    toggleCandidate
  };
});
