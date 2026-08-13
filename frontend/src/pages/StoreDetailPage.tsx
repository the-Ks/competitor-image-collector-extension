import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { TrendChart } from '../components/TrendChart';
import { demoStores } from '../mocks/demoData';
import type { UiDemoStoreEvent, UiDemoStoreProduct } from '../types/ui';

function conclusionLabel(value: number | null) {
  return value === null ? '未生成结论' : String(value);
}

function buildStoreTrend(storeScans: NonNullable<(typeof demoStores)[number]['scans']>) {
  return {
    目录商品总数: storeScans.map((scan) => scan.totalProducts),
    新发现数量: storeScans.map((scan) => scan.newProducts ?? 0),
    疑似下架数量: storeScans.map((scan) => scan.suspectedRemoved ?? 0),
    缺货数量: storeScans.map((scan) => scan.outOfStock ?? 0),
    补货数量: storeScans.map((scan) => scan.restocked ?? 0),
  };
}

export function StoreDetailPage() {
  const { storeId } = useParams();
  const store = demoStores.find((item) => item.id === storeId);
  const [selectedEvent, setSelectedEvent] = useState<UiDemoStoreEvent | null>(null);

  const productColumns = useMemo<DataColumn<UiDemoStoreProduct>[]>(
    () => [
      {
        key: 'product',
        header: '商品',
        render: (row) => (
          <div className="store-product-cell">
            <span className="image-placeholder" aria-hidden="true" />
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
              商品状态待确认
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
  const pendingEvents = store.events.filter((event) => event.status === '待确认' || event.status === '未判定');
  const suspectedProducts = store.products.filter((product) => product.directoryStatus === '疑似下架');
  const uncertainStockProducts = store.products.filter((product) => product.stockStatus === '库存不确定');
  const outOfStockProducts = store.products.filter((product) => product.stockStatus === '缺货');
  const restockedProducts = store.products.filter((product) => product.stockStatus === '补货');
  const trendData = store.scans.length > 0 ? buildStoreTrend(store.scans) : { 目录商品总数: [0], 新发现数量: [0], 疑似下架数量: [0], 缺货数量: [0], 补货数量: [0] };

  return (
    <section className="page-stack">
      <PageHeader title="店铺详情" description="当前内容为界面演示，尚未接入真实店铺目录数据。" />
      <section className="panel product-hero">
        <div>
          <span className="platform-tag">{store.platform}</span>
          <h2>{store.name}</h2>
          <p>{store.demoLink}</p>
          <div className="detail-meta">
            <span>最近扫描：{store.lastScanAt}</span>
            <span>下次计划：{store.nextScanAt}</span>
            <span>当前记录商品数量：{store.currentRecordedProducts}</span>
          </div>
        </div>
        <div className="status-stack">
          <StatusBadge tone={store.statusTone}>{store.status}</StatusBadge>
          <StatusBadge tone={store.scanTone}>{store.scanResult}</StatusBadge>
          <StatusBadge tone="blue">演示数据</StatusBadge>
        </div>
      </section>
      <section className={incompleteScan ? 'panel warning-panel' : 'panel'}>
        <strong>{store.scanCompletenessText}</strong>
        <span>库存结果可能受地区、SKU、账号状态影响；店铺列表中的暂时缺失不得直接当作缺货。</span>
      </section>
      <div className="store-metric-grid">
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
      </div>
      <div className="two-column-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>目录数量趋势</h2>
              <p>最近若干次模拟扫描，未冻结正式扫描字段。</p>
            </div>
          </div>
          <TrendChart series={trendData} />
        </section>
        <section className="panel">
          <h2>店铺动态汇总</h2>
          <div className="split-list">
            <span>缺货商品：{outOfStockProducts.length > 0 ? `${outOfStockProducts.length} 个` : '暂无缺货商品'}</span>
            <span>补货商品：{restockedProducts.length > 0 ? `${restockedProducts.length} 个` : '暂无补货商品'}</span>
            <span>疑似下架商品：{suspectedProducts.length} 个，单次缺失不得确认下架。</span>
            <span>库存状态不确定商品：{uncertainStockProducts.length} 个。</span>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>变化时间线</h2>
            <p>事件依据只用于模拟判断过程，不写入数据库。</p>
          </div>
        </div>
        <div className="timeline">
          {store.events.length > 0 ? (
            store.events.map((event) => (
              <article key={event.id}>
                <strong>{event.type}：{event.productName}</strong>
                <span>{event.foundAt}，{event.basis}</span>
                <div className="row-actions">
                  <StatusBadge tone={event.statusTone}>{event.status}</StatusBadge>
                  <button type="button" className="secondary-button small-button" onClick={() => setSelectedEvent(event)}>
                    查看依据
                  </button>
                </div>
              </article>
            ))
          ) : (
            <span className="muted-text">扫描完整且没有变化，暂无变化时间线。</span>
          )}
        </div>
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>店铺商品目录</h2>
            <p>连续缺失次数仅为 UI 演示字段，不是正式数据契约。</p>
          </div>
        </div>
        <DataTable columns={productColumns} rows={store.products} rowKey={(row) => row.id} emptyText="尚未添加店铺目录商品" />
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>待确认变化</h2>
            <p>包含疑似下架、库存状态不确定和扫描不完整导致的未判定事件。</p>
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
            <strong>未判定事件</strong>
            <span>{pendingEvents.length > 0 ? `${pendingEvents.length} 条待查看依据` : '暂无未判定事件'}</span>
          </article>
        </div>
      </section>
      <Modal open={selectedEvent !== null} title="查看依据" onClose={() => setSelectedEvent(null)}>
        {selectedEvent ? (
          <div className="detail-dialog">
            <p className="form-note">当前仅展示模拟判断过程，不允许真正确认、修改数据库或创建任务。</p>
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
                <StatusBadge tone={selectedEvent.statusTone}>{selectedEvent.status}</StatusBadge>
              </dd>
            </dl>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
