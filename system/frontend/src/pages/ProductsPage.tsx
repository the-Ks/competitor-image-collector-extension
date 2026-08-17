import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  createBackendProductMonitoring,
  listBackendProducts,
  updateBackendProductMonitoring,
  type BackendMonitoringStatus,
  type BackendProduct,
  type BackendProductMonitoring,
} from '../api/products';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import type { Tone } from '../types/ui';
import {
  FALLBACK_PRODUCT_LIGHT_THEME,
  extractLightThemeFromImage,
  productLightThemeStyle,
  type ProductLightTheme,
} from '../utils/productAccent';

type LoadState = 'loading' | 'success' | 'error';

function platformLabel(platform: BackendProduct['platform']) {
  return platform === 'TAOBAO' ? '淘宝' : platform;
}

function monitoringLabel(status: BackendMonitoringStatus) {
  if (status === 'ACTIVE') return '监控中';
  if (status === 'PAUSED') return '已暂停';
  return '未监控';
}

function monitoringTone(status: BackendMonitoringStatus): Tone {
  if (status === 'ACTIVE') return 'green';
  if (status === 'PAUSED') return 'orange';
  return 'gray';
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

function ProductCover({
  url,
  label,
  onThemeReady,
}: {
  url: string | null;
  label: string;
  onThemeReady: (theme: ProductLightTheme) => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasFailed = Boolean(url && failedUrl === url);

  if (!url || hasFailed) {
    return <span className="product-card-cover product-image-fallback" aria-hidden="true">淘宝</span>;
  }

  return (
    <img
      className="product-card-cover"
      src={url}
      alt={`${label} 本地主图`}
      loading="lazy"
      onLoad={(event) => onThemeReady(extractLightThemeFromImage(event.currentTarget, url))}
      onError={() => {
        setFailedUrl(url);
        onThemeReady(FALLBACK_PRODUCT_LIGHT_THEME);
      }}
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
    product.monitoring.status,
  ].filter(Boolean).join(' ');
}

function ProductCard({
  product,
  detailPath,
  onMonitoringChange,
}: {
  product: BackendProduct;
  detailPath: string;
  onMonitoringChange: (productId: number, monitoring: BackendProductMonitoring) => void;
}) {
  const navigate = useNavigate();
  const latest = product.latest_snapshot;
  const title = latest?.title ?? `淘宝商品 ${product.external_product_id}`;
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [themeState, setThemeState] = useState<{ coverUrl: string | null; theme: ProductLightTheme }>({
    coverUrl: product.cover_image_url,
    theme: FALLBACK_PRODUCT_LIGHT_THEME,
  });
  const theme = themeState.coverUrl === product.cover_image_url ? themeState.theme : FALLBACK_PRODUCT_LIGHT_THEME;
  const handleThemeReady = (nextTheme: ProductLightTheme) => {
    setThemeState({ coverUrl: product.cover_image_url, theme: nextTheme });
  };

  const handleMonitoringAction = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const monitoring = product.monitoring.status === 'NOT_MONITORED'
        ? await createBackendProductMonitoring(product.id)
        : await updateBackendProductMonitoring(product.id, product.monitoring.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE');
      onMonitoringChange(product.id, monitoring);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : '监控状态更新失败');
    } finally {
      setBusy(false);
    }
  };

  const actionLabel = product.monitoring.status === 'ACTIVE'
    ? '暂停监控'
    : product.monitoring.status === 'PAUSED'
      ? '恢复监控'
      : '加入监控';

  return (
    <article
      className="product-card product-theme-surface"
      style={productLightThemeStyle(theme)}
    >
      <Link
        className="product-card-hit-area"
        to={detailPath}
        aria-label={`进入系统商品页：${title}`}
        onKeyDown={(event) => {
          if (event.key !== ' ') return;
          event.preventDefault();
          navigate(detailPath);
        }}
      />
      <div className="product-card-band" aria-hidden="true" />
      <div className="product-card-main">
        <ProductCover url={product.cover_image_url} label={title} onThemeReady={handleThemeReady} />
        <div className="product-card-copy">
          <div className="product-card-tags">
            <span className="platform-tag product-theme-tag">{platformLabel(product.platform)}</span>
            <StatusBadge tone={monitoringTone(product.monitoring.status)}>{monitoringLabel(product.monitoring.status)}</StatusBadge>
            <span className="product-image-count">{product.image_count > 0 ? `${product.image_count} 张本机图片` : '暂无本机图片'}</span>
          </div>
          <h3 className="safe-wrap-text">{title}</h3>
          <p className="safe-wrap-text">店铺：{latest?.store ?? '未显示店铺'}</p>
        </div>
      </div>

      <dl className="product-card-facts">
        <div>
          <dt>当前价</dt>
          <dd className="safe-wrap-text">{latest?.current_price_text ?? '未显示'}</dd>
        </div>
        <div>
          <dt>原价</dt>
          <dd className="safe-wrap-text">{latest?.original_price_text ?? '未显示'}</dd>
        </div>
        <div>
          <dt>最后采集</dt>
          <dd>{latest ? formatDateTime(latest.source_captured_at) : '未显示'}</dd>
        </div>
        <div>
          <dt>最后接收</dt>
          <dd>{formatDateTime(product.last_seen_at)}</dd>
        </div>
      </dl>

      <div className="product-card-footer">
        <span>快照 {product.snapshot_count} 条</span>
        <a
          className="taobao-source-link"
          href={product.canonical_url}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          淘宝原页 ↗
        </a>
      </div>
      <div className="product-monitor-actions">
        <button type="button" className="secondary-button" onClick={handleMonitoringAction} disabled={busy || !latest}>
          {busy ? '处理中…' : actionLabel}
        </button>
        {actionError ? <span className="form-error safe-wrap-text">{actionError}</span> : null}
      </div>
    </article>
  );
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

  const updateMonitoring = (productId: number, monitoring: BackendProductMonitoring) => {
    setProducts((current) => current.map((product) => (
      product.id === productId ? { ...product, monitoring } : product
    )));
  };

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

  const emptyTitle = products.length === 0 ? '尚未收到淘宝商品快照' : '没有符合搜索条件的商品';
  const emptyDescription = products.length === 0
    ? '本页只展示本机接收 API 已保存的匿名或真实可见商品快照；当前数据库为空。'
    : '请调整搜索关键词，或等待新的本机快照接收。';
  const totalSnapshots = products.reduce((sum, product) => sum + product.snapshot_count, 0);
  const totalImages = products.reduce((sum, product) => sum + product.image_count, 0);
  const monitoredCount = products.filter((product) => product.monitoring.status === 'ACTIVE').length;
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
            {loadState === 'success' && filtered.length > 0 ? (
              <div className="product-card-list" aria-label="本机商品列表">
                {filtered.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    detailPath={`/products/${product.id}${location.search}`}
                    onMonitoringChange={updateMonitoring}
                  />
                ))}
              </div>
            ) : null}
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
                <span>监控中商品</span>
                <strong>{monitoredCount}</strong>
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
