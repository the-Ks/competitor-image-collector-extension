(function attachProject012TaobaoAdapter(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Project012TaobaoAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const structured = typeof module !== "undefined" && module.exports
    ? require("./structured-adapter.js")
    : globalThis.Project012StructuredAdapter;

  const result = structured.createStructuredAdapter({
    adapterId: "TAOBAO_IMAGE_ADAPTER",
    supportedPlatform: "TAOBAO",
    hostname: "item.taobao.com",
    warningLabel: "淘宝",
    mainSelectors: [
      "#J_ImgBooth",
      "#J_UlThumb img",
      "[data-project012-role=\"main\"]",
      "[data-project012-region=\"gallery\"] img",
      "[data-testid=\"product-gallery\"] img",
      "[data-testid=\"main-image\"]"
    ],
    detailSelectors: [
      "#description img",
      "#detail img",
      "#J_DivItemDesc img",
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
