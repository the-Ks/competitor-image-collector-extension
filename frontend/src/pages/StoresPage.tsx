import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AddStoreDialog } from '../components/AddStoreDialog';
import { DataTable, type DataColumn } from '../components/DataTable';
import { FilterPopover } from '../components/FilterPopover';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { demoStores, platforms, storeScanResults, storeStatuses } from '../mocks/demoData';
import type { DemoPlatform, DemoStoreScanResult, DemoStoreStatus, StoreComparisonMetric, StoreComparisonMode, Tone, UiDemoStore } from '../types/ui';
import { aggregateStoreScans, calculateComparison, comparisonOptions, formatBaseline, storeMetricLabels } from '../utils/comparison';

type StoreFilters = {
  platform: '全部' | DemoPlatform;
  status: '全部' | DemoStoreStatus;
  scanResult: '全部' | DemoStoreScanResult;
  pendingOnly: '全部' | '存在待确认变化' | '无待确认变化';
};

const defaultFilters: StoreFilters = {
  platform: '全部',
  status: '全部',
  scanResult: '全部',
  pendingOnly: '全部',
};

const summaryMetrics: { key: StoreComparisonMetric; tone: Tone }[] = [
  { key: 'newProducts', tone: 'blue' },
  { key: 'suspectedRemoved', tone: 'orange' },
  { key: 'confirmedRemoved', tone: 'gray' },
  { key: 'outOfStock', tone: 'red' },
  { key: 'restocked', tone: 'purple' },
];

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

function ComparisonCard({ metric, mode, scans, tone }: { metric: StoreComparisonMetric; mode: StoreComparisonMode; scans: UiDemoStore['scans']; tone: Tone }) {
  const result = calculateComparison(scans, metric, mode);
  return (
    <article className={`comparison-card kpi-${tone}`} aria-label={`${storeMetricLabels[metric]} ${result.today ?? '未生成结论'}`}>
      <span>{storeMetricLabels[metric]}</span>
      <strong>{result.today ?? '未生成结论'}</strong>
      <small>{result.message}</small>
      <em>
        {result.baselineLabel} {formatBaseline(result.baseline)}
      </em>
    </article>
  );
}

export function StoresPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [statusHelpOpen, setStatusHelpOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [mode, setMode] = useState<StoreComparisonMode>('avg3');
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<StoreFilters>(defaultFilters);
  const [filters, setFilters] = useState<StoreFilters>(defaultFilters);
  const aggregateScans = useMemo(() => aggregateStoreScans(demoStores), []);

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
        filters.scanResult !== '全部' ? { key: 'scanResult', label: `扫描结果：${filters.scanResult}` } : null,
        filters.pendingOnly !== '全部' ? { key: 'pendingOnly', label: filters.pendingOnly } : null,
      ].filter(Boolean) as { key: keyof StoreFilters; label: string }[],
    [filters],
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
          (filters.pendingOnly === '存在待确认变化' ? store.hasPendingChanges : !store.hasPendingChanges);
        return matchesKeyword && matchesPlatform && matchesStatus && matchesScan && matchesPending;
      }),
    [filters, keyword],
  );

  const columns = useMemo<DataColumn<UiDemoStore>[]>(
    () => [
      {
        key: 'store',
        header: '店铺',
        render: (row) => (
          <div className="product-cell">
            <strong>{row.name}</strong>
            <span>{row.demoLink}</span>
          </div>
        ),
      },
      { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
      { key: 'activeProducts', header: '在售商品', render: (row) => row.activeProducts },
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
            <Link className="secondary-button small-button" to={`/stores/${row.id}`}>
              查看详情
            </Link>
            <button type="button" className="ghost-button small-button" disabled title="演示模式，不执行真实操作">
              立即扫描
            </button>
          </div>
        ),
      },
    ],
    [mode],
  );

  const removeTag = (key: keyof StoreFilters) => {
    setFilters((current) => ({ ...current, [key]: '全部' }));
    setDraftFilters((current) => ({ ...current, [key]: '全部' }));
  };

  return (
    <section className="page-stack">
      <PageHeader title="店铺监控" description="演示数据：当前尚未接入真实店铺扫描。" />
      <section className="panel warning-panel">
        <strong>演示数据</strong>
        <span>当前尚未接入真实店铺扫描，所有店铺目录、上下架和库存变化均为本地模拟。</span>
      </section>
      <section className="insight-strip" aria-label="店铺今日数据对比">
        <div className="comparison-toolbar">
          <div>
            <h2>今天发生了什么</h2>
            <p>默认只展示当前选择口径；扫描不完整、验证码或风控日期不进入平均值。</p>
          </div>
          <div className="segmented-control" aria-label="店铺对比口径">
            {comparisonOptions.map((option) => (
              <button key={option.id} type="button" className={mode === option.id ? 'active' : ''} onClick={() => setMode(option.id)}>
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="comparison-grid">
          {summaryMetrics.map((item) => (
            <ComparisonCard key={item.key} metric={item.key} mode={mode} scans={aggregateScans} tone={item.tone} />
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="toolbar-row">
          <label className="inline-search">
            <span>搜索店铺名称或链接</span>
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索店铺名称或链接" />
          </label>
          <FilterPopover label="筛选" count={appliedCount(filters)} open={filterOpen} onToggle={() => setFilterOpen((value) => !value)} onClose={() => setFilterOpen(false)}>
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
                是否有待确认事项
                <select value={draftFilters.pendingOnly} onChange={(event) => setDraftFilters((current) => ({ ...current, pendingOnly: event.target.value as StoreFilters['pendingOnly'] }))}>
                  <option>全部</option>
                  <option>存在待确认变化</option>
                  <option>无待确认变化</option>
                </select>
              </label>
            </div>
            <div className="dialog-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setDraftFilters(defaultFilters);
                  setFilters(defaultFilters);
                }}
              >
                重置
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  setFilters(draftFilters);
                  setFilterOpen(false);
                }}
              >
                应用筛选
              </button>
            </div>
          </FilterPopover>
          <button type="button" className="ghost-button" onClick={() => setStatusHelpOpen(true)}>
            状态说明
          </button>
          <button type="button" className="primary-button" onClick={() => setDialogOpen(true)}>
            添加监控店铺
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
            <p>共 {filtered.length} 条演示店铺；新发现不等于平台真实首次上架。</p>
          </div>
        </div>
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
      </section>
      {statusHelpOpen ? (
        <div className="drawer-backdrop" role="presentation" onClick={() => setStatusHelpOpen(false)}>
          <aside className="side-drawer" role="dialog" aria-label="状态说明" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.key === 'Escape' && setStatusHelpOpen(false)}>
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
                <p>商品状态待确认表示系统证据不足，不代表等待用户处理。</p>
              </section>
              <section>
                <h3>空结果</h3>
                <p>暂无缺货商品、暂无补货商品只是当前结果为空。</p>
              </section>
            </div>
          </aside>
        </div>
      ) : null}
      <AddStoreDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
