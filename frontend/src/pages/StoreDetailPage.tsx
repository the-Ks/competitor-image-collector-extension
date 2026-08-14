import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { MetricTrendChart, type TrendLine } from '../components/MetricTrendChart';
import { Modal } from '../components/Modal';
import { ScrollStack, ScrollStackItem } from '../components/ScrollStack';
import { StatusBadge } from '../components/StatusBadge';
import { demoProducts, demoStores } from '../mocks/demoData';
import type { UiDemoStoreEvent, UiDemoStoreProduct, UiTrendRange } from '../types/ui';
import { sliceTrend } from '../utils/comparison';
import { productAccentStyle } from '../utils/productAccent';

const demoProductById = new Map(demoProducts.map((product) => [product.id, product]));

function productVisual(productId: string | null) {
  return productId ? demoProductById.get(productId)?.visual : undefined;
}

function conclusionLabel(value: number | null) {
  return value === null ? '未生成结论' : String(value);
}

function toTrendLine(label: string, scans: NonNullable<(typeof demoStores)[number]['scans']>, metric: 'newProducts' | 'suspectedRemoved' | 'confirmedRemoved' | 'outOfStock' | 'restocked', tone: TrendLine['tone']): TrendLine {
  return {
    label,
    tone,
    points: scans.map((scan) => ({
      date: scan.scannedAt,
      value: scan.completeness === '完整' ? scan[metric] : null,
      reliable: scan.completeness === '完整',
      note: scan.completeness === '完整' ? undefined : '当日无可靠结论',
    })),
  };
}

function totalChangeNote(scans: NonNullable<(typeof demoStores)[number]['scans']>) {
  const reliable = scans
    .filter((scan) => scan.completeness === '完整')
    .map((scan) => (scan.newProducts ?? 0) + (scan.suspectedRemoved ?? 0) + (scan.confirmedRemoved ?? 0) + (scan.outOfStock ?? 0) + (scan.restocked ?? 0));
  const today = reliable.at(-1);
  const yesterday = reliable.at(-2);
  if (today === undefined || yesterday === undefined) return '当日总变化量：对比数据不足';
  const avg = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const last3 = reliable.slice(-4, -1);
  const last7 = reliable.slice(-8, -1);
  const fmt = (value: number | null) => (value === null ? '不足' : `${value > 0 ? '+' : ''}${Number(value.toFixed(1))}`);
  return `当日总变化量 ${today} 件；相比昨日 ${fmt(today - yesterday)}；相比前3日平均 ${fmt(last3.length === 3 ? today - avg(last3) : null)}；相比前7日平均 ${fmt(last7.length === 7 ? today - avg(last7) : null)}`;
}

export function StoreDetailPage() {
  const { storeId } = useParams();
  const store = demoStores.find((item) => item.id === storeId);
  const [selectedEvent, setSelectedEvent] = useState<UiDemoStoreEvent | null>(null);
  const [reviewedEventIds, setReviewedEventIds] = useState<string[]>([]);
  const [trendRange, setTrendRange] = useState<UiTrendRange>('近7天');

  const productColumns = useMemo<DataColumn<UiDemoStoreProduct>[]>(
    () => [
      {
        key: 'product',
        header: '商品',
        render: (row) => (
          <div
            className={row.productId ? 'store-product-cell product-accent-surface' : 'store-product-cell'}
            style={productAccentStyle(productVisual(row.productId))}
            data-product-accent-id={row.productId ?? undefined}
          >
            <span className="image-placeholder product-accent-thumb" aria-hidden="true">
              {row.productId ? demoProductById.get(row.productId)?.thumbnailLabel : null}
            </span>
            <div>
              <strong>{row.name}</strong>
              <span>{row.displayCode}</span>
            </div>
          </div>
        ),
      },
      { key: 'code', header: '商品标识', render: (row) => row.displayCode },
      { key: 'directoryStatus', header: '当前目录状态', render: (row) => <StatusBadge tone={row.directoryTone}>{row.directoryStatus}</StatusBadge> },
      { key: 'stockStatus', header: '库存状态', render: (row) => <StatusBadge tone={row.stockTone}>{row.stockStatus}</StatusBadge> },
      { key: 'firstSeenAt', header: '首次发现', render: (row) => row.firstSeenAt },
      { key: 'lastSeenAt', header: '最近发现', render: (row) => row.lastSeenAt },
      { key: 'missingCount', header: '连续缺失次数', render: (row) => `${row.missingCount} 次` },
      { key: 'latestChange', header: '最近变化', render: (row) => row.latestChange },
      {
        key: 'action',
        header: '操作',
        render: (row) =>
          row.productId ? (
            <Link className="secondary-button small-button" to={`/products/${row.productId}`}>
              商品详情
            </Link>
          ) : (
            <button type="button" className="ghost-button small-button" disabled>
              商品状态未判定
            </button>
          ),
      },
    ],
    [],
  );

  if (!store) {
    return (
      <EmptyState
        title="未找到模拟店铺"
        description="该店铺 ID 不在当前演示数据中，未产生 JavaScript 错误或真实请求。"
        actionLabel="返回店铺监控"
        actionTo="/stores"
      />
    );
  }

  const incompleteScan = store.scanResult !== '完整' && store.scanResult !== '等待扫描';
  const pendingEvents = store.events.filter((event) => event.status === '待人工复核' || event.status.startsWith('系统观察中'));
  const suspectedProducts = store.products.filter((product) => product.directoryStatus === '疑似下架');
  const uncertainStockProducts = store.products.filter((product) => product.stockStatus === '库存不确定');
  const outOfStockProducts = store.products.filter((product) => product.stockStatus === '缺货');
  const restockedProducts = store.products.filter((product) => product.stockStatus === '补货');
  const trendLines = store.scans.length > 0 ? [
    toTrendLine('新发现', store.scans, 'newProducts', 'blue'),
    toTrendLine('疑似下架', store.scans, 'suspectedRemoved', 'orange'),
    toTrendLine('确认下架', store.scans, 'confirmedRemoved', 'gray'),
    toTrendLine('缺货', store.scans, 'outOfStock', 'red'),
    toTrendLine('补货', store.scans, 'restocked', 'purple'),
  ].map((line) => ({ ...line, points: sliceTrend(line.points, trendRange) })) : [];

  const statusForEvent = (event: UiDemoStoreEvent) => {
    if (event.status === '待人工复核' && reviewedEventIds.includes(event.id)) {
      return { label: '已确认', tone: 'green' as const };
    }
    return { label: event.status, tone: event.statusTone };
  };

  return (
    <>
    <ScrollStack>
      <ScrollStackItem id="store-detail-overview" title="店铺概览" summary={store.name} index={0} contentClassName="product-hero">
        <div>
          <span className="platform-tag">{store.platform}</span>
          <h2>{store.name}</h2>
          <p className="domain-link">demo.local · 打开店铺</p>
          <p className="form-note compact-demo-note">演示数据：店铺详情仅用于确认页面结构、Scroll Stack 和 Mock 变化口径，未接入真实插件或业务 API。</p>
          <div className="detail-meta">
            <span>最近扫描：{store.lastScanAt}</span>
            <span>下次计划：{store.nextScanAt}</span>
            <span>当前记录商品数量：{store.currentRecordedProducts}</span>
          </div>
        </div>
        <div className="status-stack">
          <StatusBadge tone={store.statusTone}>{store.status}</StatusBadge>
          <StatusBadge tone={store.scanTone}>{store.scanResult}</StatusBadge>
          <StatusBadge tone="blue">Mock-only</StatusBadge>
        </div>
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-scan" title="扫描口径" summary="完整性决定是否生成结论" index={1} contentClassName={incompleteScan ? 'warning-panel' : ''}>
        <strong>{store.scanCompletenessText}</strong>
        <span>库存结果可能受地区、SKU、账号状态影响；店铺列表中的暂时缺失不得直接当作缺货。</span>
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-metrics" title="今日指标" summary="店铺目录事件数" index={2} contentClassName="store-metric-grid">
        {[
          ['本次发现商品', String(store.activeProducts)],
          ['新发现商品', conclusionLabel(store.newProducts)],
          ['疑似下架', conclusionLabel(store.suspectedRemoved)],
          ['确认下架', conclusionLabel(store.confirmedRemoved)],
          ['缺货商品', conclusionLabel(store.outOfStock)],
          ['补货商品', conclusionLabel(store.restocked)],
        ].map(([label, value]) => (
          <article key={label} className="panel metric-tile">
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-trends" title="每日趋势" summary="零基线多指标事件图" index={3}>
          <div className="panel-header">
            <div>
              <h2>{store.name} · 每日变化趋势</h2>
              <p>每日新发现、疑似下架、确认下架、缺货和补货事件；扫描不完整日期标为无可靠结论。</p>
            </div>
            <div className="segmented-control compact-segmented" aria-label="店铺详情趋势时间范围">
              {(['近3天', '近7天', '近30天'] as const).map((item) => (
                <button key={item} type="button" className={trendRange === item ? 'active' : ''} onClick={() => setTrendRange(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <MetricTrendChart
            title={`${store.name} · 每日变化趋势`}
            subtitle="扫描不完整的日期不生成业务变化数值，并标注为当日无可靠结论。"
            yLabel="变化事件数"
            unit="条/日"
            lines={trendLines}
            markerDate={store.scans.at(-1)?.scannedAt}
            comparisonNote={totalChangeNote(store.scans)}
            zeroBaseline
            interactiveLegend
            hideTitle
          />
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-summary" title="店铺动态汇总" summary="库存、补货与下架摘要" index={4}>
          <h2>店铺动态汇总</h2>
          <div className="split-list">
            <span>缺货商品：{outOfStockProducts.length > 0 ? `${outOfStockProducts.length} 个` : '暂无缺货商品'}</span>
            <span>补货商品：{restockedProducts.length > 0 ? `${restockedProducts.length} 个` : '暂无补货商品'}</span>
            <span>疑似下架商品：{suspectedProducts.length} 个，单次缺失不得确认下架。</span>
            <span>库存状态不确定商品：{uncertainStockProducts.length} 个。</span>
          </div>
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-timeline" title="变化时间线" summary="结论与流程状态分离" index={5}>
        <div className="panel-header">
          <div>
            <h2>变化时间线</h2>
            <p>事件依据只用于模拟判断过程，不写入数据库。</p>
          </div>
        </div>
        <div className="timeline">
          {store.events.length > 0 ? (
            store.events.map((event) => {
              const status = statusForEvent(event);
              return (
                <article key={event.id}>
                  <strong>{event.type}：{event.productName}</strong>
                  <span>{event.foundAt}，{event.basis}</span>
                  <div className="row-actions">
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    <button type="button" className="secondary-button small-button" onClick={() => setSelectedEvent(event)}>
                      {event.status === '待人工复核' && !reviewedEventIds.includes(event.id) ? '查看并复核' : '查看依据'}
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <span className="muted-text">扫描完整且没有变化，暂无变化时间线。</span>
          )}
        </div>
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-directory" title="店铺商品目录" summary="商品目录当前状态" index={6}>
        <div className="panel-header">
          <div>
            <h2>店铺商品目录</h2>
            <p>连续缺失次数仅为 UI 演示字段，不是正式数据契约。</p>
          </div>
        </div>
        <DataTable columns={productColumns} rows={store.products} rowKey={(row) => row.id} emptyText="尚未添加店铺目录商品" />
      </ScrollStackItem>
      <ScrollStackItem id="store-detail-pending" title="需复核或观察变化" summary="人工复核与系统观察分开" index={7}>
        <div className="panel-header">
          <div>
            <h2>需复核或观察变化</h2>
            <p>包含系统继续观察和库存口径需要人工复核的事件。</p>
          </div>
        </div>
        {incompleteScan ? <p className="form-note">本次扫描不完整，未生成上下架和库存变化结论。</p> : null}
        <div className="pending-grid">
          <article>
            <strong>疑似下架商品</strong>
            <span>{suspectedProducts.length > 0 ? suspectedProducts.map((item) => item.name).join('、') : '暂无疑似下架商品'}</span>
          </article>
          <article>
            <strong>库存状态不确定商品</strong>
            <span>{uncertainStockProducts.length > 0 ? uncertainStockProducts.map((item) => item.name).join('、') : '暂无库存状态不确定商品'}</span>
          </article>
          <article>
            <strong>需查看依据事件</strong>
            <span>{pendingEvents.length > 0 ? `${pendingEvents.length} 条需查看依据` : '暂无需查看依据事件'}</span>
          </article>
        </div>
      </ScrollStackItem>
    </ScrollStack>
      <Modal open={selectedEvent !== null} title="查看依据" onClose={() => setSelectedEvent(null)}>
        {selectedEvent ? (
          <div className="detail-dialog">
            <p className="form-note">当前仅展示模拟判断过程；演示复核只改变当前标签页内存状态，刷新后不会保存。</p>
            <dl>
              <dt>事件类型</dt>
              <dd>{selectedEvent.type}</dd>
              <dt>涉及商品</dt>
              <dd>{selectedEvent.productName}</dd>
              <dt>发现时间</dt>
              <dd>{selectedEvent.foundAt}</dd>
              <dt>判断依据</dt>
              <dd>{selectedEvent.basis}</dd>
              <dt>确认状态</dt>
              <dd>
                <StatusBadge tone={statusForEvent(selectedEvent).tone}>{statusForEvent(selectedEvent).label}</StatusBadge>
              </dd>
            </dl>
            {selectedEvent.status === '待人工复核' && !reviewedEventIds.includes(selectedEvent.id) ? (
              <div className="dialog-actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    setReviewedEventIds((current) => [...current, selectedEvent.id]);
                    setSelectedEvent(null);
                  }}
                >
                  标记为已复核
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
