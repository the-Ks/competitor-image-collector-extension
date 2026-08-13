import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { KpiCard } from '../components/KpiCard';
import { StackedEventChart } from '../components/StackedEventChart';
import { StatusBadge } from '../components/StatusBadge';
import { dashboardTrendDays, demoChanges, demoCollectors, demoStoreEvents, demoStoreSummary, demoStores, kpis, trendRanges } from '../mocks/demoData';
import type { UiDemoChange, UiDemoStoreEvent, UiTrendRange } from '../types/ui';

const latestColumns: DataColumn<UiDemoChange>[] = [
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  {
    key: 'product',
    header: '商品',
    render: (row) => (
      <div className="product-cell rich-product-cell">
        <span className="mock-thumb small-thumb" aria-hidden="true">{row.thumbnailLabel ?? row.objectType}</span>
        <Link className="table-link" to={`/products/${row.productId}`}>
          {row.productName}
        </Link>
      </div>
    ),
  },
  { key: 'content', header: '变化内容', render: (row) => row.changeContent },
  { key: 'before', header: '变更前', render: (row) => row.before },
  { key: 'after', header: '变更后', render: (row) => row.after },
  { key: 'time', header: '发现时间', render: (row) => row.foundAt },
  { key: 'status', header: '系统判断', render: (row) => <StatusBadge tone={row.systemTone}>{row.systemJudgement}</StatusBadge> },
];

const storeDynamicCards = [
  { label: '监控店铺', value: demoStoreSummary.monitoredStores, delta: '本地模拟范围', tone: 'blue' },
  { label: '今日新发现商品', value: demoStoreSummary.newProducts, delta: '不等于真实上架时间', tone: 'blue' },
  { label: '疑似下架', value: demoStoreSummary.suspectedRemoved, delta: '单次缺失不确认下架', tone: 'orange' },
  { label: '缺货', value: demoStoreSummary.outOfStock, delta: '固定地区/SKU/账号口径', tone: 'red' },
  { label: '补货', value: demoStoreSummary.restocked, delta: '固定口径下模拟', tone: 'purple' },
  { label: '异常扫描', value: demoStoreSummary.abnormalScans, delta: '不完整不生成结论', tone: 'red' },
] as const;

const storeEventColumns: DataColumn<UiDemoStoreEvent>[] = [
  {
    key: 'store',
    header: '店铺',
    render: (row) => {
      const store = demoStores.find((item) => item.id === row.storeId);
      return store ? (
        <Link className="table-link" to={`/stores/${store.id}`}>
          {store.name}
        </Link>
      ) : (
        '模拟店铺'
      );
    },
  },
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  { key: 'type', header: '变化类型', render: (row) => row.type },
  { key: 'product', header: '涉及商品', render: (row) => row.productName },
  { key: 'time', header: '发现时间', render: (row) => row.foundAt },
  { key: 'status', header: '确认状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
];

const dashboardStoreEvents = demoStoreEvents.filter((event) => event.type !== '扫描不完整' && event.type !== '遇到风控');

export function DashboardPage() {
  const [range, setRange] = useState<UiTrendRange>('近7天');

  return (
    <section className="page-stack">
      <div className="kpi-grid">
        {kpis.map((item) => (
          <KpiCard key={item.label} label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
        ))}
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>店铺动态</h2>
            <p>店铺监控使用独立模拟数据；扫描不完整时不生成上下架或库存结论。</p>
          </div>
          <Link className="secondary-button" to="/stores">
            查看店铺监控
          </Link>
        </div>
        <div className="store-dashboard-grid">
          {storeDynamicCards.map((item) => (
            <KpiCard key={item.label} label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
          ))}
        </div>
      </section>
      <div className="two-column-grid">
        <section className="panel large-panel">
          <div className="panel-header">
            <div>
              <h2>全部监控商品 · 每日变化事件趋势</h2>
              <p>统计范围：4家监控店铺｜128件商品｜仅统计有效采集产生的业务变化。</p>
            </div>
            <div className="segmented-control compact-segmented" aria-label="总览趋势时间范围">
              {trendRanges.map((item) => (
                <button key={item} type="button" className={range === item ? 'active' : ''} onClick={() => setRange(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <StackedEventChart days={dashboardTrendDays} range={range} />
        </section>
        <section className="panel compact-status-panel">
          <div className="panel-header">
            <div>
              <h2>采集端状态</h2>
              <p>紧凑展示在线情况；插件离线不进入变化中心。</p>
            </div>
          </div>
          <div className="collector-list">
            {demoCollectors.map((collector) => (
              <article key={collector.id} className="collector-card">
                <div>
                  <strong>{collector.name}</strong>
                  <span>最近模拟同步：{collector.lastSync}</span>
                </div>
                <StatusBadge tone={collector.statusTone}>{collector.status}</StatusBadge>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>最新变化</h2>
            <p>点击商品名称进入模拟商品详情页。</p>
          </div>
        </div>
        <DataTable columns={latestColumns} rows={demoChanges} rowKey={(row) => row.id} />
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>最近店铺变化</h2>
            <p>新发现不等于真实首次上架，单次目录缺失只显示疑似下架。</p>
          </div>
        </div>
        <DataTable columns={storeEventColumns} rows={dashboardStoreEvents.slice(0, 5)} rowKey={(row) => row.id} />
      </section>
    </section>
  );
}
