import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AddStoreDialog } from '../components/AddStoreDialog';
import { DataTable, type DataColumn } from '../components/DataTable';
import { KpiCard } from '../components/KpiCard';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { demoStoreSummary, demoStores, platforms, storeScanResults, storeStatuses } from '../mocks/demoData';
import type { DemoPlatform, DemoStoreScanResult, DemoStoreStatus, UiDemoStore } from '../types/ui';

function countLabel(value: number | null) {
  return value === null ? '未生成结论' : String(value);
}

const summaryCards = [
  { label: '监控店铺', value: demoStoreSummary.monitoredStores, delta: '模拟数据', tone: 'blue' },
  { label: '今日完整扫描', value: demoStoreSummary.completedScansToday, delta: '模拟数据', tone: 'green' },
  { label: '新发现商品', value: demoStoreSummary.newProducts, delta: '新发现不等于真实上架', tone: 'blue' },
  { label: '疑似下架', value: demoStoreSummary.suspectedRemoved, delta: '单次缺失不确认下架', tone: 'orange' },
  { label: '缺货商品', value: demoStoreSummary.outOfStock, delta: '受地区/SKU/账号影响', tone: 'red' },
  { label: '补货商品', value: demoStoreSummary.restocked, delta: '固定口径下模拟', tone: 'purple' },
  { label: '异常扫描', value: demoStoreSummary.abnormalScans, delta: '扫描不完整不出结论', tone: 'red' },
] as const;

const columns: DataColumn<UiDemoStore>[] = [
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
  { key: 'newProducts', header: '本次新发现', render: (row) => countLabel(row.newProducts) },
  { key: 'suspectedRemoved', header: '疑似下架', render: (row) => countLabel(row.suspectedRemoved) },
  { key: 'confirmedRemoved', header: '确认下架', render: (row) => countLabel(row.confirmedRemoved) },
  { key: 'outOfStock', header: '缺货', render: (row) => countLabel(row.outOfStock) },
  { key: 'restocked', header: '补货', render: (row) => countLabel(row.restocked) },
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
];

export function StoresPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [platform, setPlatform] = useState<'全部' | DemoPlatform>('全部');
  const [status, setStatus] = useState<'全部' | DemoStoreStatus>('全部');
  const [scanResult, setScanResult] = useState<'全部' | DemoStoreScanResult>('全部');
  const [pendingOnly, setPendingOnly] = useState('全部');

  const filtered = useMemo(
    () =>
      demoStores.filter((store) => {
        const matchesKeyword = store.name.includes(keyword.trim());
        const matchesPlatform = platform === '全部' || store.platform === platform;
        const matchesStatus = status === '全部' || store.status === status;
        const matchesScan = scanResult === '全部' || store.scanResult === scanResult;
        const matchesPending =
          pendingOnly === '全部' || (pendingOnly === '存在待确认变化' ? store.hasPendingChanges : !store.hasPendingChanges);
        return matchesKeyword && matchesPlatform && matchesStatus && matchesScan && matchesPending;
      }),
    [keyword, pendingOnly, platform, scanResult, status],
  );

  return (
    <section className="page-stack">
      <PageHeader title="店铺监控" description="演示数据：当前尚未接入真实店铺扫描。" />
      <section className="panel warning-panel">
        <strong>演示数据</strong>
        <span>当前尚未接入真实店铺扫描，所有店铺目录、上下架和库存变化均为本地模拟。</span>
      </section>
      <div className="store-summary-grid">
        {summaryCards.map((item) => (
          <KpiCard key={item.label} label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
        ))}
      </div>
      <section className="panel semantic-note">
        <h2>状态语义</h2>
        <div className="semantic-grid">
          <span>尚未添加店铺</span>
          <span>等待首次扫描</span>
          <span>扫描完整且没有变化</span>
          <span>扫描不完整</span>
          <span>遇到验证码或风控</span>
          <span>插件离线</span>
          <span>暂无缺货商品</span>
          <span>暂无补货商品</span>
          <span>商品状态待确认</span>
        </div>
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>店铺筛选</h2>
            <p>筛选只处理本地模拟数据，不请求店铺 URL、不调用插件、不写入数据库。</p>
          </div>
          <button type="button" className="primary-button" onClick={() => setDialogOpen(true)}>
            添加监控店铺
          </button>
        </div>
        <div className="filter-grid">
          <label>
            店铺名称
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="输入店铺名称" />
          </label>
          <label>
            平台
            <select value={platform} onChange={(event) => setPlatform(event.target.value as '全部' | DemoPlatform)}>
              <option>全部</option>
              {platforms.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            监控状态
            <select value={status} onChange={(event) => setStatus(event.target.value as '全部' | DemoStoreStatus)}>
              <option>全部</option>
              {storeStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            最近扫描结果
            <select value={scanResult} onChange={(event) => setScanResult(event.target.value as '全部' | DemoStoreScanResult)}>
              <option>全部</option>
              {storeScanResults.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            是否存在待确认变化
            <select value={pendingOnly} onChange={(event) => setPendingOnly(event.target.value)}>
              <option>全部</option>
              <option>存在待确认变化</option>
              <option>无待确认变化</option>
            </select>
          </label>
        </div>
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>店铺列表</h2>
            <p>共 {filtered.length} 条演示店铺；扫描不完整时变化数量不生成确定结论。</p>
          </div>
        </div>
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
      </section>
      <AddStoreDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
