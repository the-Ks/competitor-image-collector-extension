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

  const taobaoFamily = typeof module !== "undefined" && module.exports
    ? require("./taobao-adapter.js")
    : globalThis.Project012TaobaoAdapter;

  const result = structured.createStructuredAdapter({
    adapterId: "TMALL_IMAGE_ADAPTER",
    supportedPlatform: "TMALL",
    hostname: "detail.tmall.com",
    warningLabel: "天猫",
    mainSelectors: [],
    detailSelectors: [],
    evidenceResolver: taobaoFamily.classifyTaobaoFamilyElement
  });

  return {
    ...result,
    ADAPTER_ID: result.adapter.adapterId,
    adapter: result.adapter,
    classifyTmallElement: taobaoFamily.classifyTaobaoFamilyElement,
    DETAIL_SELECTORS: result.detailSelectors,
    MAIN_SELECTORS: result.mainSelectors
  };
});
