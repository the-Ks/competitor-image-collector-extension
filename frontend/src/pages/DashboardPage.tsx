import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { KpiCard } from '../components/KpiCard';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { TrendChart } from '../components/TrendChart';
import { demoChanges, demoCollectors, kpis, trendRanges, trendSeries } from '../mocks/demoData';
import type { UiDemoChange, UiTrendRange } from '../types/ui';

const latestColumns: DataColumn<UiDemoChange>[] = [
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  {
    key: 'product',
    header: '商品',
    render: (row) => (
      <Link className="table-link" to={`/products/${row.productId}`}>
        {row.productName}
      </Link>
    ),
  },
  { key: 'content', header: '变化内容', render: (row) => row.changeContent },
  { key: 'before', header: '变更前', render: (row) => row.before },
  { key: 'after', header: '变更后', render: (row) => row.after },
  { key: 'time', header: '发现时间', render: (row) => row.foundAt },
  { key: 'status', header: '状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
];

export function DashboardPage() {
  const [range, setRange] = useState<UiTrendRange>('近 7 天');

  return (
    <section className="page-stack">
      <PageHeader title="数据总览" description="用演示数据确认监控后台的信息层级、趋势展示和插件在线状态。" />
      <div className="kpi-grid">
        {kpis.map((item) => (
          <KpiCard key={item.label} label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
        ))}
      </div>
      <div className="two-column-grid">
        <section className="panel large-panel">
          <div className="panel-header">
            <div>
              <h2>商品变化趋势</h2>
              <p>价格、优惠、库存、图片变化均为演示数据。</p>
            </div>
            <select value={range} onChange={(event) => setRange(event.target.value as UiTrendRange)} aria-label="趋势时间范围">
              {trendRanges.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <TrendChart series={trendSeries[range]} />
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>采集端状态</h2>
              <p>模拟状态：插件在线 2/3</p>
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
    </section>
  );
}
