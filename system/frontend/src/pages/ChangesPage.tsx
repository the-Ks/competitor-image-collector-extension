import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listBackendChanges,
  type BackendChangeType,
  type BackendProductChangeEvent,
} from '../api/products';
import { EmptyState } from '../components/EmptyState';
import { ImageChangePreview } from '../components/ImageChangePreview';
import { StatusBadge } from '../components/StatusBadge';
import { formatLocalDateTime } from '../utils/dateTime';

type LoadState = 'loading' | 'success' | 'error';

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

const typeOptions: Array<{ value: '' | BackendChangeType; label: string }> = [
  { value: '', label: '全部类型' },
  ...Object.entries(changeLabels).map(([value, label]) => ({ value: value as BackendChangeType, label })),
];

const timeOptions = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今天' },
  { value: '7d', label: '近 7 天' },
];

function eventValue(event: BackendProductChangeEvent) {
  if (event.change_type === 'IMAGE_ADDED') return '新增图片';
  if (event.change_type === 'CONTEXT_CHANGED') return '商品展示上下文发生变化，未判断涨跌';
  if (event.change_type === 'VISIBLE_TEXT_CHANGED') {
    return '页面展示发生变化，但上下文不足，未判断涨跌';
  }
  const oldValue = event.old_value ?? '页面未显示';
  const newValue = event.new_value ?? '页面未显示';
  return `${oldValue} → ${newValue}`;
}

function searchText(event: BackendProductChangeEvent) {
  return [
    event.product.title,
    event.product.store,
    event.product.external_product_id,
    event.old_value,
    event.new_value,
    changeLabels[event.change_type],
  ].filter(Boolean).join(' ').toLowerCase();
}

export function ChangesPage() {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [changes, setChanges] = useState<BackendProductChangeEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [changeType, setChangeType] = useState<'' | BackendChangeType>('');
  const [timeRange, setTimeRange] = useState('all');

  useEffect(() => {
    const controller = new AbortController();
    listBackendChanges({
      changeType: changeType || undefined,
      timeRange,
      page: 1,
      pageSize: 100,
      signal: controller.signal,
    })
      .then((response) => {
        setChanges(response.items);
        setTotal(response.total);
        setLoadState('success');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setChanges([]);
        setTotal(0);
        setLoadState('error');
        setError(reason instanceof Error ? reason.message : '变化数据读取失败');
      });
    return () => controller.abort();
  }, [changeType, timeRange]);

  const visibleChanges = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return changes;
    return changes.filter((event) => searchText(event).includes(keyword));
  }, [changes, search]);

  return (
    <section className="page-stack changes-page">
      <section className="workspace-section module-intro">
        <div><span className="section-eyebrow">监控记录</span><h2>变化中心</h2><p>只展示本机 SQLite 中的真实变化事件；没有真实事件时保持空状态。</p></div>
        <span className="pagination-look">{loadState === 'success' ? `${total} 条真实变化` : '读取中'}</span>
      </section>

      <section className="workspace-section change-toolbar filter-grid" aria-label="变化筛选">
        <label>搜索商品<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="标题、店铺或商品 ID" /></label>
        <label>变化类型<select value={changeType} onChange={(event) => { setLoadState('loading'); setError(null); setChangeType(event.target.value as '' | BackendChangeType); }}>{typeOptions.map((item) => <option key={item.value || 'all'} value={item.value}>{item.label}</option>)}</select></label>
        <label>时间范围<select value={timeRange} onChange={(event) => { setLoadState('loading'); setError(null); setTimeRange(event.target.value); }}>{timeOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      </section>

      <section className="workspace-section change-results-section">
        {loadState === 'loading' ? <EmptyState title="正在读取真实变化" description="正在请求 /api/v1/changes。" /> : null}
        {loadState === 'error' ? <EmptyState title="变化数据读取失败" description={error ?? '请确认本机服务正在运行。'} /> : null}
        {loadState === 'success' && total === 0 ? <EmptyState title="暂无真实变化" description="首次加入监控只建立基线；相同快照、重复图片和未监控商品不会生成变化事件。" /> : null}
        {loadState === 'success' && total > 0 && visibleChanges.length === 0 ? <EmptyState title="当前筛选无结果" description="请调整商品搜索、变化类型或时间范围。" /> : null}
        {loadState === 'success' && visibleChanges.length > 0 ? (
          <div className="table-wrap change-table-wrap" id="real-change-list">
            <table className="data-table changes-table">
              <thead><tr><th>时间</th><th>商品 / 店铺</th><th>变化类型</th><th>变化内容</th><th>来源</th><th>状态</th></tr></thead>
              <tbody>
                {visibleChanges.map((event) => (
                  <tr className="change-card change-row" key={event.id}>
                    <td>{formatLocalDateTime(event.detected_at)}</td>
                    <td><Link className="table-link safe-wrap-text" to={`/products/${event.product_id}`}>{event.product.title ?? `淘宝商品 ${event.product.external_product_id}`}</Link><span className="table-subtext safe-wrap-text">{event.product.store ?? '店铺未显示'}</span></td>
                    <td><StatusBadge tone="blue">{changeLabels[event.change_type]}</StatusBadge></td>
                    <td className="safe-wrap-text">{event.change_type === 'IMAGE_ADDED' ? <div className="change-table-image"><ImageChangePreview event={event} productId={event.product_id} /><span>新增图片</span></div> : eventValue(event)}</td>
                    <td><StatusBadge tone={event.source === 'IMAGE_UPLOAD' ? 'purple' : 'green'}>{event.source}</StatusBadge></td>
                    <td><span className="status-text">已记录</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className="workspace-section changes-data-note" aria-label="变化中心数据说明">
        <span>来源：/api/v1/changes</span>
        <span>库存、上下架：当前合同未提供，暂不展示</span>
      </section>
    </section>
  );
}
