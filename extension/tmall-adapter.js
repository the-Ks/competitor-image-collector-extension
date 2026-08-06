(function attachProject012TmallAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012TmallAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const structured = typeof module !== "undefined" && module.exports
    ? require("./structured-adapter.js")
    : globalThis.Project012StructuredAdapter;

  const result = structured.createStructuredAdapter({
    adapterId: "TMALL_IMAGE_ADAPTER",
    supportedPlatform: "TMALL",
    hostname: "detail.tmall.com",
    warningLabel: "天猫",
    mainSelectors: [
      "#J_ImgBooth",
      "#J_UlThumb img",
      ".tb-gallery img",
      "[data-project012-role=\"main\"]",
      "[data-project012-region=\"gallery\"] img",
      "[data-testid=\"product-gallery\"] img",
      "[data-testid=\"main-image\"]"
    ],
    detailSelectors: [
      "#description img",
      "#detail img",
      "#J_DivItemDesc img",
      ".detail-content img",
      "[data-project012-role=\"detail\"]",
      "[data-project012-region=\"description\"] img",
      "[data-testid=\"product-description\"] img"
    ]
  });

  return {
    ...result,
    ADAPTER_ID: result.adapter.adapterId,
    adapter: result.adapter,
    DETAIL_SELECTORS: result.detailSelectors,
    MAIN_SELECTORS: result.mainSelectors
  };
});
