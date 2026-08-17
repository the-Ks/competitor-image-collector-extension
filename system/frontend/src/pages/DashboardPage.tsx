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
import { FlowSection } from '../components/FlowSection';
import { KpiCard } from '../components/KpiCard';
import { StatusBadge } from '../components/StatusBadge';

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

function formatDateTime(value: string | undefined) {
  if (!value) return '暂无';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function eventValue(event: BackendProductChangeEvent) {
  if (event.change_type === 'IMAGE_ADDED') return event.new_value ?? '新增图片';
  if (event.change_type === 'CONTEXT_CHANGED') return '商品展示上下文发生变化，未判断涨跌';
  if (event.change_type === 'VISIBLE_TEXT_CHANGED') return '页面展示发生变化，但上下文不足，未判断涨跌';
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
  { key: 'snapshots', header: '快照', render: (row) => row.snapshot_count },
  { key: 'images', header: '图片', render: (row) => row.image_count },
  { key: 'received', header: '最后接收', render: (row) => formatDateTime(row.last_seen_at) },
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
        setError(reason instanceof Error ? reason.message : '本机 API 请求失败');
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
    <div className="page-stack flow-sections dashboard-layout" data-testid="content-flow-sections">
      <div className="context-layout dashboard-context-layout">
        <div className="context-layout-main">
          <FlowSection id="dashboard-overview" title="概览" summary="本机接收与存储状态" index={0} contentClassName="kpi-grid">
            <KpiCard label="本机商品" value={String(summary.products)} delta="来自 /api/v1/products" tone="blue" />
            <KpiCard label="商品快照" value={String(summary.snapshots)} delta="不可变快照记录" tone="green" />
            <KpiCard label="本地图片" value={String(summary.images)} delta="商品级图片库" tone="purple" />
            <KpiCard label="今日变化" value={String(todayChangeTotal)} delta="来自 /api/v1/changes" tone="orange" />
            <KpiCard label="监控中商品" value={String(summary.monitored)} delta="ACTIVE 监控目标" tone="gray" />
          </FlowSection>

          <FlowSection id="dashboard-store-dynamic" title="商场动态" summary="等待真实店铺数据接入" index={1}>
            <EmptyState title="暂无店铺监控数据" description="店铺目录、扫描状态和店铺变化接口尚未实现；当前不展示假店铺、假扫描或假统计。" />
          </FlowSection>
        </div>

        <aside className="context-layout-aside" aria-label="数据总览辅助信息">
          <FlowSection id="dashboard-priority" title="今日焦点变化" summary={`${todayChangeTotal} 条真实事件`} index={2}>
            {changeLoadState === 'loading' ? <EmptyState title="正在读取真实变化" description="正在请求今日变化 API。" /> : null}
            {changeLoadState === 'error' ? <EmptyState title="今日变化读取失败" description={changeError ?? '变化 API 暂不可用。'} /> : null}
            {changeLoadState === 'success' && changes.length === 0 ? (
              <EmptyState title="暂无真实变化" description="当前没有今日变化事件；不展示硬编码价格、库存、图片或上下架变化。" />
            ) : null}
            {changeLoadState === 'success' && changes.length > 0 ? (
              <div className="priority-change-list">
                {changes.map((event) => (
                  <Link className="priority-change-item product-accent-surface" to={`/products/${event.product_id}`} key={event.id}>
                    <div className="product-image-fallback" aria-label="变化商品封面">
                      {event.product.cover_image_url ? (
                        <img src={event.product.cover_image_url} alt={`${event.product.title ?? '淘宝商品'} 封面`} />
                      ) : (
                        <span>淘宝</span>
                      )}
                    </div>
                    <div>
                      <strong className="safe-wrap-text">{event.product.title ?? `淘宝商品 ${event.product.external_product_id}`}</strong>
                      <span className="safe-wrap-text">{event.product.store ?? '店铺未显示'}</span>
                      <em className="safe-wrap-text">{eventValue(event)}</em>
                    </div>
                    <div className="priority-change-actions">
                      <StatusBadge tone="blue">{changeLabels[event.change_type]}</StatusBadge>
                      <small>{formatDateTime(event.detected_at)}</small>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </FlowSection>
          <FlowSection id="dashboard-attention" title="需要关注" summary="本机模式状态" index={3}>
            <div className="context-list">
              <span>本机商品接收：已启用</span>
              <span>插件图片上传：已启用</span>
              <span>通知与任务：等待真实接口接入</span>
            </div>
          </FlowSection>
          <FlowSection id="dashboard-collectors" title="采集端状态" summary="等待插件心跳接入" index={4}>
            <EmptyState title="暂无采集端状态" description="本轮不实现插件在线状态、任务领取或自动同步，因此不展示虚假的在线数量。" />
          </FlowSection>
        </aside>
      </div>

      <FlowSection id="dashboard-latest" title="最新接收商品" summary={formatDateTime(summary.latest)} index={5}>
        {loadState === 'loading' ? <EmptyState title="正在读取本机商品" description="正在请求当前系统 API。" /> : null}
        {loadState === 'error' ? <EmptyState title="本机商品读取失败" description={error ?? '请确认本机服务正在运行。'} /> : null}
        {loadState === 'success' && products.length === 0 ? (
          <EmptyState title="暂无本机商品" description="当前数据库没有可展示的商品快照。" />
        ) : null}
        {loadState === 'success' && products.length > 0 ? (
          <DataTable columns={productColumns} rows={products.slice(0, 8)} rowKey={(row) => String(row.id)} emptyText="暂无本机商品" />
        ) : null}
      </FlowSection>

      <FlowSection id="dashboard-store-events" title="最新店铺变化" summary="等待真实店铺合同" index={6}>
        <EmptyState title="暂无店铺变化" description="店铺变化合同尚未冻结，当前不展示模拟上下架、缺货或补货事件。" />
      </FlowSection>
    </div>
  );
}
