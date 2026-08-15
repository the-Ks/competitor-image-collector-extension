import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { listBackendProducts, type BackendProduct } from '../api/products';
import { DataTable, type DataColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';

type LoadState = 'loading' | 'success' | 'error';

function platformLabel(platform: BackendProduct['platform']) {
  return platform === 'TAOBAO' ? '淘宝' : platform;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ProductCover({ url, label }: { url: string | null; label: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return <span className="mock-thumb small-thumb product-image-fallback" aria-hidden="true">{label}</span>;
  }
  return (
    <img
      className="product-cover-thumb"
      src={url}
      alt={`${label} 本地主图`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function searchableText(product: BackendProduct) {
  const latest = product.latest_snapshot;
  return [
    product.external_product_id,
    product.canonical_url,
    latest?.title,
    latest?.store,
    latest?.current_price_text,
    latest?.original_price_text,
  ].filter(Boolean).join(' ');
}

export function ProductsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [error, setError] = useState<string | null>(null);

  const keyword = searchParams.get('q') ?? '';
  const sort = searchParams.get('sort') ?? '最后接收';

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

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || (key === 'sort' && value === '最后接收')) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next);
  };

  const filtered = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    const rows = term.length === 0
      ? products
      : products.filter((product) => searchableText(product).toLowerCase().includes(term));
    return [...rows].sort((a, b) => {
      if (sort === '商品标题') {
        return (a.latest_snapshot?.title ?? '').localeCompare(b.latest_snapshot?.title ?? '', 'zh-CN');
      }
      if (sort === '快照数量') {
        return b.snapshot_count - a.snapshot_count;
      }
      return b.last_seen_at.localeCompare(a.last_seen_at);
    });
  }, [keyword, products, sort]);

  const columns = useMemo<DataColumn<BackendProduct>[]>(
    () => [
      {
        key: 'product',
        header: '商品',
        render: (row) => {
          const latest = row.latest_snapshot;
          return (
            <div className="product-cell rich-product-cell">
              <ProductCover url={row.cover_image_url} label="淘宝" />
              <div>
                <strong className="safe-wrap-text">{latest?.title ?? `淘宝商品 ${row.external_product_id}`}</strong>
                <span className="domain-link safe-wrap-text">
                  {row.canonical_url} · <Link to={`/products/${row.id}${location.search}`}>打开商品</Link>
                </span>
              </div>
            </div>
          );
        },
      },
      { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{platformLabel(row.platform)}</span> },
      { key: 'store', header: '店铺', render: (row) => <span className="safe-wrap-text">{row.latest_snapshot?.store ?? '未显示'}</span> },
      { key: 'price', header: '当前价', render: (row) => row.latest_snapshot?.current_price_text ?? '未显示' },
      { key: 'original', header: '原价', render: (row) => row.latest_snapshot?.original_price_text ?? '未显示' },
      { key: 'captured', header: '最后采集', render: (row) => row.latest_snapshot ? formatDateTime(row.latest_snapshot.source_captured_at) : '未显示' },
      { key: 'received', header: '最后接收', render: (row) => formatDateTime(row.last_seen_at) },
      { key: 'snapshots', header: '快照数', render: (row) => row.snapshot_count },
      {
        key: 'actions',
        header: '操作',
        render: (row) => (
          <Link className="secondary-button small-button" to={`/products/${row.id}${location.search}`}>
            查看详情
          </Link>
        ),
      },
    ],
    [location.search],
  );

  const emptyTitle = products.length === 0 ? '尚未收到淘宝商品快照' : '没有符合搜索条件的商品';
  const emptyDescription = products.length === 0
    ? '本页只展示本机接收 API 已保存的匿名或真实可见商品快照；当前数据库为空。'
    : '请调整搜索关键词，或等待新的本机快照接收。';
  const totalSnapshots = products.reduce((sum, product) => sum + product.snapshot_count, 0);
  const totalImages = products.reduce((sum, product) => sum + product.image_count, 0);
  const uniqueStores = new Set(products.map((product) => product.latest_snapshot?.store).filter(Boolean)).size;
  const latestReceived = products[0]?.last_seen_at;

  return (
    <section className="page-stack">
      <div className="context-layout products-context-layout">
        <div className="context-layout-main">
          <section className="panel compact-toolbar-panel">
            <div className="toolbar-row compact-toolbar product-toolbar">
              <label className="inline-search icon-search">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">搜索商品名称、店铺或商品 ID</span>
                <input value={keyword} onChange={(event) => updateParams({ q: event.target.value })} placeholder="搜索商品名称、店铺或商品 ID" />
              </label>
              <label className="compact-select sort-select">
                <span>排序：</span>
                <select value={sort} onChange={(event) => updateParams({ sort: event.target.value })} aria-label="本机商品排序">
                  <option>最后接收</option>
                  <option>商品标题</option>
                  <option>快照数量</option>
                </select>
              </label>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>本机接收商品</h2>
                <p>仅展示 `/api/v1/local-connector/taobao/products` 已接收并保存的淘宝可见商品快照。</p>
              </div>
              <span className="pagination-look">第 1 页 / 共 1 页</span>
            </div>
            {loadState === 'loading' ? <EmptyState title="正在读取本机接收数据" description="正在请求当前系统 API，不连接淘宝或外部网络。" /> : null}
            {loadState === 'error' ? <EmptyState title="本机商品读取失败" description={error ?? '请确认后端本机服务正在 127.0.0.1:18012 运行。'} /> : null}
            {loadState === 'success' && filtered.length === 0 ? <EmptyState title={emptyTitle} description={emptyDescription} /> : null}
            {loadState === 'success' && filtered.length > 0 ? <DataTable columns={columns} rows={filtered} rowKey={(row) => String(row.id)} /> : null}
          </section>
        </div>
        <aside className="context-layout-aside" aria-label="监控商品辅助信息">
          <section className="panel context-panel">
            <h2>本机接收摘要</h2>
            <div className="context-stat-list">
              <article>
                <span>已保存商品</span>
                <strong>{products.length}</strong>
              </article>
              <article>
                <span>当前筛选结果</span>
                <strong>{filtered.length}</strong>
              </article>
              <article>
                <span>快照总数</span>
                <strong>{totalSnapshots}</strong>
              </article>
              <article>
                <span>本地图片</span>
                <strong>{totalImages}</strong>
              </article>
              <article>
                <span>涉及店铺</span>
                <strong>{uniqueStores}</strong>
              </article>
            </div>
          </section>
          <section className="panel context-panel">
            <h2>最近接收</h2>
            <div className="context-list">
              <span>{latestReceived ? formatDateTime(latestReceived) : '暂无本机快照'}</span>
              <span>只读取当前系统 API，不连接淘宝或外部网络。</span>
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
