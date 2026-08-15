import { Info, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { FilterPopover } from '../components/FilterPopover';
import { StatusBadge } from '../components/StatusBadge';
import { demoStoreSummary, demoStores, platforms, storeScanResults, storeStatuses } from '../mocks/demoData';
import type { DemoPlatform, DemoStoreScanResult, DemoStoreStatus, StoreComparisonMetric, StoreComparisonMode, Tone, UiDemoStore, UiDemoStoreProduct } from '../types/ui';
import { aggregateStoreScans, calculateComparison, comparisonOptions, formatBaseline } from '../utils/comparison';

type StoreFilters = {
  platform: '全部' | DemoPlatform;
  status: '全部' | DemoStoreStatus;
  scanResult: '全部' | DemoStoreScanResult;
  pendingOnly: '全部' | '存在复核或观察变化' | '无复核或观察变化';
};

const defaultFilters: StoreFilters = {
  platform: '全部',
  status: '全部',
  scanResult: '全部',
  pendingOnly: '全部',
};

const summaryMetrics: { key: StoreComparisonMetric; tone: Tone; label: string }[] = [
  { key: 'newProducts', tone: 'blue', label: '新发现商品' },
  { key: 'suspectedRemoved', tone: 'orange', label: '疑似下架商品' },
  { key: 'confirmedRemoved', tone: 'gray', label: '确认下架商品' },
  { key: 'outOfStock', tone: 'red', label: '缺货商品' },
  { key: 'restocked', tone: 'purple', label: '补货商品' },
];

const metricParamValues = summaryMetrics.map((item) => item.key);

function validOrDefault<T extends string>(value: string | null, options: readonly T[], fallback: T): T {
  return value && options.includes(value as T) ? (value as T) : fallback;
}

function countLabel(value: number | null) {
  return value === null ? '未生成结论' : String(value);
}

function appliedCount(filters: StoreFilters) {
  return Object.values(filters).filter((value) => value !== '全部').length;
}

function comparisonDelta(store: UiDemoStore, metric: StoreComparisonMetric, mode: StoreComparisonMode) {
  const result = calculateComparison(store.scans, metric, mode);
  if (result.status === 'insufficient') return '对比不足';
  if (result.status === 'no-conclusion') return '无结论';
  if (result.status === 'zero-baseline') return result.message;
  return result.message.split(' ')[0] === '→' ? '持平' : result.message.split(' ')[0] + result.message.split(' ')[1];
}

function metricProducts(store: UiDemoStore, metric: StoreComparisonMetric): UiDemoStoreProduct[] {
  if (metric === 'newProducts') return store.products.filter((product) => product.directoryStatus === '新发现');
  if (metric === 'suspectedRemoved') return store.products.filter((product) => product.directoryStatus === '疑似下架');
  if (metric === 'confirmedRemoved') return store.products.filter((product) => product.directoryStatus === '确认下架');
  if (metric === 'outOfStock') return store.products.filter((product) => product.stockStatus === '缺货');
  return store.products.filter((product) => product.stockStatus === '补货');
}

function metricSummary(metric: StoreComparisonMetric, product: UiDemoStoreProduct) {
  if (metric === 'newProducts') return '本系统首次发现，不等于平台真实首次上架';
  if (metric === 'suspectedRemoved') return '单次完整目录缺失，只能疑似下架';
  if (metric === 'confirmedRemoved') return '模拟确认下架，正式规则尚未冻结';
  if (metric === 'outOfStock') return '固定地区/SKU/账号口径下显示缺货';
  if (product.stockStatus === '补货') return '固定地区/SKU/账号口径下恢复可售';
  return product.latestChange;
}

function StoreDynamicCell({ store, mode }: { store: UiDemoStore; mode: StoreComparisonMode }) {
  const metrics: { label: string; key: StoreComparisonMetric }[] = [
    { label: '新发现', key: 'newProducts' },
    { label: '疑似下架', key: 'suspectedRemoved' },
    { label: '缺货', key: 'outOfStock' },
    { label: '补货', key: 'restocked' },
  ];

  return (
    <div className="store-dynamic-cell">
      {metrics.map((metric) => (
        <span key={metric.key}>
          <strong>{metric.label}</strong>
          {countLabel(store[metric.key])}
          <small>{comparisonDelta(store, metric.key, mode)}</small>
        </span>
      ))}
      {store.scanIssue ? <em>{store.scanIssue}</em> : null}
    </div>
  );
}

function StoreSummaryCard({
  metric,
  mode,
  scans,
  tone,
  label,
  active,
  involvedStores,
  onClick,
}: {
  metric: StoreComparisonMetric;
  mode: StoreComparisonMode;
  scans: UiDemoStore['scans'];
  tone: Tone;
  label: string;
  active: boolean;
  involvedStores: number;
  onClick: () => void;
}) {
  const result = calculateComparison(scans, metric, mode);
  return (
    <button
      type="button"
      className={`comparison-card summary-drill-card kpi-${tone}${active ? ' active' : ''}`}
      aria-pressed={active}
      aria-label={`${label} ${result.today ?? '未生成结论'}件 涉及${involvedStores}家店铺`}
      onClick={onClick}
    >
      <span>{label}</span>
      <strong>{result.today ?? '未生成结论'}{result.today === null ? '' : '件'}</strong>
      <small>涉及{involvedStores}家店铺</small>
      <em>{result.baselineLabel} {formatBaseline(result.baseline)}｜{result.message}</em>
    </button>
  );
}

export function StoresPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusHelpOpen, setStatusHelpOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<StoreFilters>(defaultFilters);

  const keyword = searchParams.get('q') ?? '';
  const mode = validOrDefault(searchParams.get('compare'), comparisonOptions.map((item) => item.id), 'avg3');
  const dynamicParam = searchParams.get('dynamic');
  const activeMetric = metricParamValues.includes(dynamicParam as StoreComparisonMetric) ? (dynamicParam as StoreComparisonMetric) : null;
  const filters = useMemo<StoreFilters>(
    () => ({
      platform: validOrDefault(searchParams.get('platform'), ['全部', ...platforms], '全部'),
      status: validOrDefault(searchParams.get('status'), ['全部', ...storeStatuses], '全部'),
      scanResult: validOrDefault(searchParams.get('scan'), ['全部', ...storeScanResults], '全部'),
      pendingOnly: validOrDefault(searchParams.get('pending'), ['全部', '存在复核或观察变化', '无复核或观察变化'], '全部'),
    }),
    [searchParams],
  );
  const aggregateScans = useMemo(() => aggregateStoreScans(demoStores), []);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === '全部') next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next);
  };

  useEffect(() => {
    if (!statusHelpOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStatusHelpOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [statusHelpOpen]);

  const activeFilterTags = useMemo(
    () =>
      [
        filters.platform !== '全部' ? { key: 'platform', label: `平台：${filters.platform}` } : null,
        filters.status !== '全部' ? { key: 'status', label: `监控状态：${filters.status}` } : null,
        filters.scanResult !== '全部' ? { key: 'scan', label: `扫描结果：${filters.scanResult}` } : null,
        filters.pendingOnly !== '全部' ? { key: 'pending', label: filters.pendingOnly } : null,
      ].filter(Boolean) as { key: string; label: string }[],
    [filters.platform, filters.status, filters.scanResult, filters.pendingOnly],
  );

  const filtered = useMemo(
    () =>
      demoStores.filter((store) => {
        const term = keyword.trim();
        const matchesKeyword = term.length === 0 || store.name.includes(term) || store.demoLink.includes(term);
        const matchesPlatform = filters.platform === '全部' || store.platform === filters.platform;
        const matchesStatus = filters.status === '全部' || store.status === filters.status;
        const matchesScan = filters.scanResult === '全部' || store.scanResult === filters.scanResult;
        const matchesPending =
          filters.pendingOnly === '全部' ||
          (filters.pendingOnly === '存在复核或观察变化' ? store.hasPendingChanges : !store.hasPendingChanges);
        const matchesDynamic = !activeMetric || (store[activeMetric] ?? 0) > 0;
        return matchesKeyword && matchesPlatform && matchesStatus && matchesScan && matchesPending && matchesDynamic;
      }),
    [activeMetric, filters, keyword],
  );

  const columns = useMemo<DataColumn<UiDemoStore>[]>(
    () => [
      {
        key: 'store',
        header: '店铺',
        render: (row) => (
          <div className="product-cell store-name-cell">
            <span className="store-avatar" aria-hidden="true">{row.name.slice(0, 2)}</span>
            <div>
              <strong>{row.name}</strong>
              <span className="domain-link">demo.local · <Link to={`/stores/${row.id}${location.search}`}>打开店铺</Link></span>
            </div>
          </div>
        ),
      },
      { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
      { key: 'activeProducts', header: '在售商品', render: (row) => `${row.activeProducts} 件` },
      { key: 'dynamic', header: '今日动态', render: (row) => <StoreDynamicCell store={row} mode={mode} /> },
      { key: 'lastScanAt', header: '最近扫描', render: (row) => row.lastScanAt },
      { key: 'nextScanAt', header: '下次计划', render: (row) => row.nextScanAt },
      {
        key: 'scanResult',
        header: '扫描状态',
        render: (row) => (
          <div className="status-stack">
            <StatusBadge tone={row.scanTone}>{row.scanResult}</StatusBadge>
            <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge>
          </div>
        ),
      },
      {
        key: 'actions',
        header: '操作',
        render: (row) => (
          <div className="row-actions">
            <Link className="secondary-button small-button" to={`/stores/${row.id}${location.search}`}>
              查看详情
            </Link>
            <button type="button" className="ghost-button small-button" disabled title="本地模拟模式，不执行真实操作">
              立即扫描
            </button>
          </div>
        ),
      },
    ],
    [location.search, mode],
  );

  const removeTag = (key: string) => updateParams({ [key]: null });
  const activeMetricMeta = summaryMetrics.find((item) => item.key === activeMetric);
  const involvedStores = (metric: StoreComparisonMetric) => demoStores.filter((store) => (store[metric] ?? 0) > 0).length;
  const drilldownStores = activeMetric ? demoStores.filter((store) => (store[activeMetric] ?? 0) > 0) : [];
  const abnormalStores = demoStores.filter((store) => store.scanResult === '不完整' || store.status === '扫描异常');
  const pendingStores = demoStores.filter((store) => store.hasPendingChanges);
  const activeProductTotal = demoStores.reduce((sum, store) => sum + store.activeProducts, 0);

  return (
    <section className="page-stack">
      <div className="context-layout stores-context-layout">
        <div className="context-layout-main">
          <section className="insight-strip" aria-label="店铺今日数据对比">
            <div className="comparison-toolbar">
              <div>
                <h2>全部监控店铺 · 今日动态</h2>
                <p>统计范围：4家监控店铺｜今日完成有效扫描3家｜截至11:36；不完整扫描只记录原因，不进入可靠结论。</p>
              </div>
              <div className="segmented-control" aria-label="店铺对比口径">
                {comparisonOptions.map((option) => (
                  <button key={option.id} type="button" className={mode === option.id ? 'active' : ''} onClick={() => updateParams({ compare: option.id })}>
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="comparison-grid">
              {summaryMetrics.map((item) => (
                <StoreSummaryCard
                  key={item.key}
                  metric={item.key}
                  mode={mode}
                  scans={aggregateScans}
                  tone={item.tone}
                  label={item.label}
                  involvedStores={involvedStores(item.key)}
                  active={activeMetric === item.key}
                  onClick={() => updateParams({ dynamic: activeMetric === item.key ? null : item.key })}
                />
              ))}
            </div>
            {activeMetric && activeMetricMeta ? (
              <section className="drilldown-panel" aria-label={`${activeMetricMeta.label}明细`}>
                <div className="panel-header">
                  <div>
                    <h2>今日{activeMetricMeta.label}明细</h2>
                    <p>点击汇总卡再次取消快捷筛选；以下只展示本地 Mock 商品。</p>
                  </div>
                  <button type="button" className="ghost-button small-button" onClick={() => updateParams({ dynamic: null })}>
                    取消下钻
                  </button>
                </div>
                <div className="drilldown-grid">
                  {drilldownStores.map((store) => (
                    <article key={store.id} className="drilldown-store-card">
                      <div>
                        <strong>{store.name}</strong>
                        <span>{store[activeMetric]}件 · {store.platform}</span>
                      </div>
                      <div className="drilldown-product-list">
                        {metricProducts(store, activeMetric).map((product) => (
                          <div key={product.id} className="drilldown-product-row">
                            <span>{product.name}</span>
                            <small>{metricSummary(activeMetric, product)}</small>
                            {product.productId ? (
                              <Link className="secondary-button small-button" to={`/products/${product.productId}`}>
                                查看商品
                              </Link>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </section>

          <section className="panel compact-toolbar-panel">
            <div className="toolbar-row compact-toolbar">
              <label className="inline-search icon-search">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">搜索店铺名称或链接</span>
                <input value={keyword} onChange={(event) => updateParams({ q: event.target.value })} placeholder="搜索店铺名称或链接" />
              </label>
              <FilterPopover
                label="筛选"
                count={appliedCount(filters)}
                open={filterOpen}
                onToggle={() => {
                  if (!filterOpen) setDraftFilters(filters);
                  setFilterOpen((value) => !value);
                }}
                onClose={() => setFilterOpen(false)}
              >
                <div className="filter-grid">
                  <label>
                    平台
                    <select value={draftFilters.platform} onChange={(event) => setDraftFilters((current) => ({ ...current, platform: event.target.value as StoreFilters['platform'] }))}>
                      <option>全部</option>
                      {platforms.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    监控状态
                    <select value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value as StoreFilters['status'] }))}>
                      <option>全部</option>
                      {storeStatuses.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    扫描结果
                    <select value={draftFilters.scanResult} onChange={(event) => setDraftFilters((current) => ({ ...current, scanResult: event.target.value as StoreFilters['scanResult'] }))}>
                      <option>全部</option>
                      {storeScanResults.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    是否有复核或观察事项
                    <select value={draftFilters.pendingOnly} onChange={(event) => setDraftFilters((current) => ({ ...current, pendingOnly: event.target.value as StoreFilters['pendingOnly'] }))}>
                      <option>全部</option>
                      <option>存在复核或观察变化</option>
                      <option>无复核或观察变化</option>
                    </select>
                  </label>
                </div>
                <div className="dialog-actions">
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      setDraftFilters(defaultFilters);
                      updateParams({ platform: null, status: null, scan: null, pending: null });
                    }}
                  >
                    重置
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      updateParams({
                        platform: draftFilters.platform,
                        status: draftFilters.status,
                        scan: draftFilters.scanResult,
                        pending: draftFilters.pendingOnly,
                      });
                      setFilterOpen(false);
                    }}
                  >
                    应用筛选
                  </button>
                </div>
              </FilterPopover>
              <button type="button" className="ghost-button status-help-button" onClick={() => setStatusHelpOpen(true)}>
                <Info size={16} aria-hidden="true" />
                状态说明
              </button>
            </div>
            {activeFilterTags.length > 0 ? (
              <div className="filter-tags" aria-label="已应用店铺筛选">
                {activeFilterTags.map((tag) => (
                  <button key={tag.key} type="button" onClick={() => removeTag(tag.key)}>
                    {tag.label} ×
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>店铺列表</h2>
                <p>
                  共 {filtered.length} 条演示店铺；{activeMetricMeta ? `当前只看${activeMetricMeta.label}相关店铺。` : '新发现不等于平台真实首次上架。'}
                </p>
              </div>
            </div>
            <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
          </section>
        </div>
        <aside className="context-layout-aside" aria-label="店铺监控辅助信息">
          <section className="panel context-panel">
            <h2>扫描状态摘要</h2>
            <div className="context-stat-list">
              <article><span>监控店铺</span><strong>{demoStoreSummary.monitoredStores}</strong></article>
              <article><span>有效扫描</span><strong>{demoStoreSummary.completedScansToday}</strong></article>
              <article><span>异常扫描</span><strong>{abnormalStores.length}</strong></article>
              <article><span>当前商品记录</span><strong>{activeProductTotal}</strong></article>
            </div>
          </section>
          <section className="panel context-panel">
            <h2>需要查看</h2>
            <div className="context-list">
              <span>复核或观察店铺：{pendingStores.length} 家</span>
              <span>扫描异常店铺：{abnormalStores.map((store) => store.name).join('、') || '暂无'}</span>
              <span>不完整扫描不会生成上下架或库存结论。</span>
            </div>
          </section>
        </aside>
      </div>

      {statusHelpOpen ? (
        <div className="drawer-backdrop" role="presentation" onClick={() => setStatusHelpOpen(false)}>
          <aside className="side-drawer" role="dialog" aria-label="状态说明" onClick={(event) => event.stopPropagation()}>
            <div className="panel-header">
              <h2>状态说明</h2>
              <button type="button" className="icon-button" onClick={() => setStatusHelpOpen(false)} aria-label="关闭状态说明">
                ×
              </button>
            </div>
            <div className="status-help-groups">
              <section>
                <h3>初始化</h3>
                <p>尚未添加店铺、等待首次扫描。</p>
              </section>
              <section>
                <h3>扫描结果</h3>
                <p>扫描完整、扫描不完整。扫描不完整不生成上下架、缺货和补货结论。</p>
              </section>
              <section>
                <h3>采集异常</h3>
                <p>验证码/风控、插件离线只解释采集状态，不进入变化中心。</p>
              </section>
              <section>
                <h3>判断状态</h3>
                <p>系统观察中表示证据不足由后续完整扫描验证；待人工复核才需要用户查看依据。</p>
              </section>
              <section>
                <h3>空结果</h3>
                <p>暂无缺货商品、暂无补货商品只是当前结果为空。</p>
              </section>
            </div>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
