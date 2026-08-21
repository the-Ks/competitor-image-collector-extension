import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listBackendChanges,
  listBackendProducts,
  type BackendChangeType,
  type BackendProduct,
  type BackendProductChangeEvent,
} from '../api/products';
import { DataTable, type DataColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { KpiCard } from '../components/KpiCard';
import { StatusBadge } from '../components/StatusBadge';
import { formatLocalDateTime } from '../utils/dateTime';
import { backendAssetUrl } from '../api/backendOrigin';

const changeLabels: Record<BackendChangeType, string> = {
  CONTEXT_CHANGED: '商品展示上下文发生变化',
  VISIBLE_TEXT_CHANGED: '可见文本变化',
  CURRENT_PRICE_CHANGED: '当前价变化',
  ORIGINAL_PRICE_CHANGED: '原价变化',
  PROMOTION_CHANGED: '优惠变化',
  SALES_CHANGED: '销量变化',
  TITLE_CHANGED: '标题变化',
  PARAMETER_ADDED: '参数新增',
  PARAMETER_REMOVED: '参数删除',
  PARAMETER_CHANGED: '参数变化',
  REVIEW_STATE_CHANGED: '评价状态变化',
  IMAGE_ADDED: '新增图片',
};

type LoadState = 'loading' | 'success' | 'error';

function eventValue(event: BackendProductChangeEvent) {
  if (event.change_type === 'IMAGE_ADDED') return '新增图片';
  if (event.change_type === 'CONTEXT_CHANGED') return '商品展示上下文发生变化，未判断涨跌';
  if (event.change_type === 'VISIBLE_TEXT_CHANGED') return '检测到页面变化，暂无法判断价格涨跌';
  const oldValue = event.old_value ?? '页面未显示';
  const newValue = event.new_value ?? '页面未显示';
  return `${oldValue} → ${newValue}`;
}

const productColumns: DataColumn<BackendProduct>[] = [
  {
    key: 'title',
    header: '商品',
    render: (row) => (
      <Link className="table-link safe-wrap-text" to={`/products/${row.id}`}>
        {row.latest_snapshot?.title ?? `淘宝商品 ${row.external_product_id}`}
      </Link>
    ),
  },
  { key: 'store', header: '店铺', render: (row) => <span className="safe-wrap-text">{row.latest_snapshot?.store ?? '未显示'}</span> },
  { key: 'price', header: '当前价', render: (row) => row.latest_snapshot?.current_price_text ?? '未显示' },
  { key: 'snapshots', header: '历史记录', render: (row) => row.snapshot_count },
  { key: 'images', header: '图片', render: (row) => row.image_count },
  { key: 'received', header: '最后接收', render: (row) => formatLocalDateTime(row.last_seen_at) },
];

export function DashboardPage() {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [changeLoadState, setChangeLoadState] = useState<LoadState>('loading');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [changes, setChanges] = useState<BackendProductChangeEvent[]>([]);
  const [todayChangeTotal, setTodayChangeTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [changeError, setChangeError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listBackendProducts(controller.signal)
      .then((response) => {
        setProducts(response.items);
        setLoadState('success');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setProducts([]);
        setLoadState('error');
        setError(reason instanceof Error ? reason.message : '商品读取失败');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listBackendChanges({ timeRange: 'today', page: 1, pageSize: 5, signal: controller.signal })
      .then((response) => {
        setChanges(response.items);
        setTodayChangeTotal(response.total);
        setChangeLoadState('success');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setChanges([]);
        setTodayChangeTotal(0);
        setChangeLoadState('error');
        setChangeError(reason instanceof Error ? reason.message : '变化 API 请求失败');
      });
    return () => controller.abort();
  }, []);

  const summary = useMemo(() => {
    const snapshots = products.reduce((sum, product) => sum + product.snapshot_count, 0);
    const images = products.reduce((sum, product) => sum + product.image_count, 0);
    return {
      products: products.length,
      snapshots,
      images,
      latest: products[0]?.last_seen_at,
      monitored: products.filter((product) => product.monitoring.status === 'ACTIVE').length,
    };
  }, [products]);

  return (
    <div className="page-stack dashboard-layout" data-testid="content-flow-sections">
      <section id="dashboard-overview" className="workspace-section dashboard-overview-section">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">工作台概览</span><h2>概览</h2><p>商品、历史记录与图片状态</p></div><span className="pagination-look">工作台数据</span></div>
        <div className="kpi-grid">
          <KpiCard label="商品总数" value={String(summary.products)} delta="已保存商品" tone="blue" />
          <KpiCard label="历史记录" value={String(summary.snapshots)} delta="商品历史记录" tone="green" />
          <KpiCard label="图片总数" value={String(summary.images)} delta="商品图片库" tone="purple" />
          <KpiCard label="近期调整" value={String(todayChangeTotal)} delta="最近商品调整" tone="orange" />
          <KpiCard label="监控中商品" value={String(summary.monitored)} delta="正在监控" tone="gray" />
        </div>
      </section>

      <section id="dashboard-priority" className="workspace-section">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">近期调整</span><h2>今日焦点变化</h2><p>{todayChangeTotal} 条近期调整</p></div><Link className="text-link" to="/changes">查看全部调整</Link></div>
        {changeLoadState === 'loading' ? <EmptyState title="正在读取近期调整" description="正在整理最近的商品调整。" /> : null}
        {changeLoadState === 'error' ? <EmptyState title="近期调整读取失败" description={changeError ?? '请稍后重试。'} /> : null}
        {changeLoadState === 'success' && changes.length === 0 ? <EmptyState title="暂无调整记录" description="当前还没有新的商品调整。" /> : null}
        {changeLoadState === 'success' && changes.length > 0 ? (
          <div className="priority-change-list">
            {changes.map((event) => {
              const coverUrl = backendAssetUrl(event.product.cover_image_url);
              return (
                <Link className="priority-change-item product-accent-surface" to={`/products/${event.product_id}`} key={event.id}>
                  <div className="priority-change-cover product-image-fallback" aria-label="变化商品封面">{coverUrl ? <img src={coverUrl} alt={`${event.product.title ?? '淘宝商品'} 封面`} /> : <span>淘宝</span>}</div>
                  <div><strong className="safe-wrap-text">{event.product.title ?? `淘宝商品 ${event.product.external_product_id}`}</strong><span className="safe-wrap-text">{event.product.store ?? '店铺未显示'}</span><em className="safe-wrap-text">{eventValue(event)}</em></div>
                  <div className="priority-change-actions"><StatusBadge tone="blue">{changeLabels[event.change_type]}</StatusBadge><small>{formatLocalDateTime(event.detected_at)}</small></div>
                </Link>
              );
            })}
          </div>
        ) : null}
      </section>

      <section id="dashboard-attention" className="workspace-section">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">工作台状态</span><h2>需要关注</h2><p>商品与图片更新状态</p></div></div>
        <div className="context-list dashboard-status-list"><span>商品更新：已启用</span><span>图片资料：已启用</span><span>通知与任务：按需查看</span></div>
      </section>

      <section id="dashboard-collectors" className="workspace-section">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">采集状态</span><h2>采集状态</h2><p>等待新的商品更新</p></div></div>
        <EmptyState title="暂无采集状态" description="当前没有可展示的采集状态。" />
      </section>

      <section id="dashboard-latest" className="workspace-section">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">最近更新</span><h2>最新商品</h2><p>{formatLocalDateTime(summary.latest)}</p></div><Link className="text-link" to="/products">打开商品列表</Link></div>
        {loadState === 'loading' ? <EmptyState title="正在读取商品" description="正在整理已保存的商品信息。" /> : null}
        {loadState === 'error' ? <EmptyState title="商品读取失败" description={error ?? '请确认工作台服务正在运行。'} /> : null}
        {loadState === 'success' && products.length === 0 ? <EmptyState title="暂无商品" description="当前还没有可展示的商品记录。" /> : null}
        {loadState === 'success' && products.length > 0 ? <DataTable columns={productColumns} rows={products.slice(0, 8)} rowKey={(row) => String(row.id)} emptyText="暂无商品" /> : null}
      </section>

    </div>
  );
}
