import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { MetricTrendChart, type TrendLine } from '../components/MetricTrendChart';
import { ScrollStack, ScrollStackItem } from '../components/ScrollStack';
import { StatusBadge } from '../components/StatusBadge';
import { demoChanges, demoProducts, demoTasks } from '../mocks/demoData';
import type { Tone, UiDemoTrendPoint, UiTrendRange } from '../types/ui';
import { sliceTrend } from '../utils/comparison';
import { productAccentStyle } from '../utils/productAccent';

type MetricTab = 'price' | 'sales' | 'inventory' | 'promotion' | 'image-status';
type SalesView = 'displayed' | 'delta';

const metricTabs: { id: MetricTab; label: string }[] = [
  { id: 'price', label: '价格' },
  { id: 'sales', label: '销量' },
  { id: 'inventory', label: '库存' },
  { id: 'promotion', label: '优惠' },
  { id: 'image-status', label: '图片/状态' },
];

const rangeButtons: UiTrendRange[] = ['近3天', '近7天', '近30天'];

function values(points: UiDemoTrendPoint[]) {
  return points.filter((point) => point.reliable && point.value !== null).map((point) => point.value as number);
}

function latestValue(points: UiDemoTrendPoint[]) {
  return values(points).at(-1) ?? null;
}

function comparisonNote(points: UiDemoTrendPoint[], label: string) {
  const reliable = values(points);
  const latest = reliable.at(-1);
  const yesterday = reliable.at(-2);
  if (latest === undefined || yesterday === undefined) return `${label}：对比数据不足`;
  const avg = (items: number[]) => items.reduce((sum, value) => sum + value, 0) / items.length;
  const last3 = reliable.slice(-4, -1);
  const last7 = reliable.slice(-8, -1);
  const fmt = (value: number | null) => (value === null ? '不足' : `${value > 0 ? '+' : ''}${Number(value.toFixed(1))}`);
  return `${label}：相比昨日 ${fmt(latest - yesterday)}；相比前3日平均 ${fmt(last3.length === 3 ? latest - avg(last3) : null)}；相比前7日平均 ${fmt(last7.length === 7 ? latest - avg(last7) : null)}`;
}

function line(label: string, points: UiDemoTrendPoint[], range: UiTrendRange, tone: Tone): TrendLine {
  return { label, tone, points: sliceTrend(points, range) };
}

export function ProductDetailPage() {
  const { productId } = useParams();
  const product = demoProducts.find((item) => item.id === productId);
  const [activeTab, setActiveTab] = useState<MetricTab>('price');
  const [range, setRange] = useState<UiTrendRange>('近7天');
  const [salesView, setSalesView] = useState<SalesView>('displayed');

  if (!product) {
    return <EmptyState title="未找到模拟商品" description="该商品 ID 不在当前演示数据中。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  const relatedChanges = demoChanges.filter((item) => item.productId === product.id);
  const relatedTasks = demoTasks.filter((item) => item.productId === product.id);

  const priceNow = latestValue(product.priceHistory);
  const salesNow = latestValue(product.displayedSalesHistory);
  const salesDeltaNow = latestValue(product.salesDeltaHistory);
  const inventoryNow = latestValue(product.inventoryHistory);
  const salesResetNote = product.salesDeltaHistory.find((point) => !point.reliable && point.note)?.note;

  const salesSource = salesView === 'displayed' ? product.displayedSalesHistory : product.salesDeltaHistory;
  const chart =
    activeTab === 'price'
      ? {
          title: '价格',
          yLabel: '价格',
          unit: '元',
          lines: [line('价格', product.priceHistory, range, 'blue')],
          note: comparisonNote(product.priceHistory, '价格对比'),
        }
      : activeTab === 'sales'
        ? {
            title: salesView === 'displayed' ? '平台展示销量' : '销量增量',
            yLabel: salesView === 'displayed' ? '平台展示销量' : '销量增量',
            unit: salesView === 'displayed' ? '件' : '件/有效周期',
            lines: [line(salesView === 'displayed' ? '平台展示销量' : '每日增量', salesSource, range, 'green')],
            note:
              salesView === 'displayed'
                ? `${comparisonNote(salesSource, '展示销量对比')}；展示销量不等于真实销量、真实成交量或订单量。`
                : `${comparisonNote(salesSource, '销量增量对比')}；平均对比基于相邻有效快照增量，不使用累计展示销量直接平均。`,
          }
        : activeTab === 'inventory'
          ? {
              title: '库存',
              yLabel: '库存',
              unit: '件',
              lines: [line('库存', product.inventoryHistory, range, 'orange')],
              note: `${comparisonNote(product.inventoryHistory, '库存对比')}；未知库存不会当作 0，库存受地区、SKU、账号口径影响。`,
            }
          : null;

  return (
    <ScrollStack>
      <ScrollStackItem
        id="product-detail-overview"
        title="商品概览"
        summary={product.storeName}
        index={0}
        className="product-accent-surface"
        contentClassName="product-hero ecommerce-hero"
        style={productAccentStyle(product.visual)}
      >
        <span className="mock-thumb hero-thumb" aria-hidden="true">{product.thumbnailLabel}</span>
        <div>
          <div className="row-actions">
            <span className="platform-tag">{product.platform}</span>
            <StatusBadge tone={product.statusTone}>{product.status}</StatusBadge>
            <StatusBadge tone="blue">Mock-only</StatusBadge>
          </div>
          <h2>{product.title}</h2>
          <p className="domain-link">demo.local · 打开商品｜所属店铺：{product.storeName}</p>
          <div className="detail-meta">
            <span>当前价格：{product.currentPrice}</span>
            <span>平台展示销量：{salesNow ?? '口径变化'} 件</span>
            <span>上次采集：{product.lastCollectedAt}</span>
            <span>下次计划：{product.nextRunAt}</span>
          </div>
        </div>
      </ScrollStackItem>

      <ScrollStackItem id="product-detail-analysis" title="多指标分析" summary="价格、销量、库存、优惠、图片" index={1} contentClassName="metric-analysis-panel">
        <div className="panel-header">
          <div>
            <h2>同一商品多指标分析</h2>
            <p>价格、平台展示销量、库存、优惠和图片/状态均来自本地 Mock；展示销量不代表真实成交量。</p>
          </div>
          <div className="segmented-control compact-segmented" aria-label="商品详情趋势时间范围">
            {rangeButtons.map((item) => (
              <button key={item} type="button" className={range === item ? 'active' : ''} onClick={() => setRange(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="metric-tab-row" role="tablist" aria-label="商品指标切换">
          {metricTabs.map((tab) => (
            <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? 'active' : ''} onClick={() => setActiveTab(tab.id)}>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'sales' ? (
          <div className="segmented-control compact-segmented sales-toggle" aria-label="销量展示口径">
            <button type="button" className={salesView === 'displayed' ? 'active' : ''} onClick={() => setSalesView('displayed')}>
              展示销量
            </button>
            <button type="button" className={salesView === 'delta' ? 'active' : ''} onClick={() => setSalesView('delta')}>
              每日增量
            </button>
          </div>
        ) : null}

        {chart ? (
          <div className="metric-chart-grid">
            <div className="metric-summary-grid">
              {activeTab === 'price' ? (
                <>
                  <article><span>当前价格</span><strong>{priceNow ?? '无'}元</strong></article>
                  <article><span>历史最高</span><strong>{Math.max(...values(product.priceHistory))}元</strong></article>
                  <article><span>历史最低</span><strong>{Math.min(...values(product.priceHistory))}元</strong></article>
                </>
              ) : null}
              {activeTab === 'sales' ? (
                <>
                  <article><span>平台展示销量</span><strong>{salesNow ?? '无'}件</strong></article>
                  <article><span>当前有效周期新增</span><strong>{salesDeltaNow ?? '不计算'}件</strong></article>
                  <article><span>销量语义</span><strong>非真实成交</strong></article>
                </>
              ) : null}
              {activeTab === 'inventory' ? (
                <>
                  <article><span>当前库存</span><strong>{inventoryNow ?? '未知'}件</strong></article>
                  <article><span>库存节点</span><strong>{product.stockText}</strong></article>
                  <article><span>口径提示</span><strong>SKU/地区/账号</strong></article>
                </>
              ) : null}
            </div>
            <MetricTrendChart
              title={chart.title}
              yLabel={chart.yLabel}
              unit={chart.unit}
              lines={chart.lines}
              markerDate={chart.lines[0].points.at(-1)?.date}
              comparisonNote={chart.note}
              hideTitle
            />
            {activeTab === 'sales' ? (
              <p className="form-note">平台展示销量来自页面展示值；遇到 `100+`、`1万+`、区间值、口径变化或数据重置时不得伪造精确值。{salesResetNote ? ` ${salesResetNote}。` : ''}</p>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'promotion' ? (
          <div className="event-timeline">
            {product.promotionTimeline.map((item) => (
              <article key={item.date}>
                <strong>{item.date}：{item.text}</strong>
                <span>{item.note}；门槛 {item.threshold ?? '不可统一'}，优惠金额 {item.discount ?? '不可统一'}。</span>
              </article>
            ))}
          </div>
        ) : null}

        {activeTab === 'image-status' ? (
          <div className="image-status-grid">
            <div className="image-version old-version">旧图：{product.imageVersions[0]?.label ?? '无旧图'}</div>
            <div className="image-version new-version">新图：{product.imageVersions.at(-1)?.label ?? '无新图'}</div>
            <div className="event-timeline">
              {product.statusTimeline.map((item) => (
                <article key={`${item.date}-${item.label}`}>
                  <StatusBadge tone={item.tone}>{item.label}</StatusBadge>
                  <span>{item.date}：{item.description}</span>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </ScrollStackItem>

      <ScrollStackItem id="product-detail-recent" title="最近变化" summary="商品变化时间线" index={2}>
          <h2>最近变化时间线</h2>
          <div className="timeline">
            {relatedChanges.map((change) => (
              <article key={change.id}>
                <strong>{change.changeContent}</strong>
                <span>{change.before} 到 {change.after}，{change.foundAt}</span>
              </article>
            ))}
          </div>
      </ScrollStackItem>
      <ScrollStackItem id="product-detail-tasks" title="采集摘要" summary="近期模拟任务" index={3}>
          <h2>最近采集任务摘要</h2>
          <div className="timeline">
            {relatedTasks.map((task) => (
              <article key={task.id}>
                <strong>{task.id}</strong>
                <span>{task.summary}</span>
              </article>
            ))}
          </div>
          <Link className="secondary-button" to="/tasks">
            查看全部任务
          </Link>
      </ScrollStackItem>
    </ScrollStack>
  );
}
