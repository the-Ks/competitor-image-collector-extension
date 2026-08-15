import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  getBackendProduct,
  listBackendProductImages,
  listBackendProductSnapshots,
  type BackendProduct,
  type BackendProductImage,
  type BackendProductImageCategory,
  type BackendProductSnapshot,
} from '../api/products';
import { EmptyState } from '../components/EmptyState';
import { FlowSection } from '../components/FlowSection';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import type { Tone } from '../types/ui';
import {
  FALLBACK_PRODUCT_LIGHT_THEME,
  extractLightThemeFromImage,
  productLightThemeStyle,
  type ProductLightTheme,
} from '../utils/productAccent';

type LoadState = 'loading' | 'success' | 'error';

const categoryLabels: Record<BackendProductImageCategory, string> = {
  main: '主图',
  sku: 'SKU',
  detail: '详情图',
  other: '其他',
};

const categoryOrder: BackendProductImageCategory[] = ['main', 'sku', 'detail', 'other'];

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

function formatBytes(value: number) {
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

function reviewTone(state: BackendProductSnapshot['reviews']['state']): Tone {
  if (state === 'PRESENT_WITH_ITEMS') return 'green';
  if (state === 'PRESENT_EMPTY') return 'blue';
  if (state === 'AMBIGUOUS') return 'orange';
  return 'gray';
}

function ProductImageThumb({
  image,
  label,
  onClick,
  onThemeReady,
  large = false,
}: {
  image: BackendProductImage | null;
  label: string;
  onClick?: () => void;
  onThemeReady?: (theme: ProductLightTheme) => void;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const className = large ? 'product-gallery-thumb product-gallery-thumb-large' : 'product-gallery-thumb';
  if (!image || failed) {
    return <span className={`${className} product-image-fallback`} aria-hidden="true">{label}</span>;
  }
  return (
    <button type="button" className={`${className} image-button-reset`} onClick={onClick} aria-label={`预览${label}`}>
      <img
        src={image.content_url}
        alt={label}
        loading="lazy"
        onLoad={(event) => onThemeReady?.(extractLightThemeFromImage(event.currentTarget, image.content_url))}
        onError={() => {
          setFailed(true);
          onThemeReady?.(FALLBACK_PRODUCT_LIGHT_THEME);
        }}
      />
    </button>
  );
}

export function ProductDetailPage() {
  const { productId } = useParams();
  const numericId = Number(productId);
  const invalidProductId = !Number.isInteger(numericId) || numericId <= 0;
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [product, setProduct] = useState<BackendProduct | null>(null);
  const [history, setHistory] = useState<BackendProductSnapshot[]>([]);
  const [images, setImages] = useState<BackendProductImage[]>([]);
  const [preview, setPreview] = useState<BackendProductImage | null>(null);
  const [heroThemeState, setHeroThemeState] = useState<{ coverUrl: string | null; theme: ProductLightTheme }>({
    coverUrl: null,
    theme: FALLBACK_PRODUCT_LIGHT_THEME,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (invalidProductId) return undefined;

    const controller = new AbortController();
    Promise.all([
      getBackendProduct(numericId, controller.signal),
      listBackendProductSnapshots(numericId, controller.signal),
      listBackendProductImages(numericId, controller.signal),
    ])
      .then(([productResponse, historyResponse, imageResponse]) => {
        setProduct(productResponse);
        setHistory(historyResponse.items);
        setImages(imageResponse.items);
        setLoadState('success');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setProduct(null);
        setHistory([]);
        setImages([]);
        setLoadState('error');
        setError(reason instanceof Error ? reason.message : '本机 API 请求失败');
      });
    return () => controller.abort();
  }, [invalidProductId, numericId]);

  const groupedImages = useMemo(() => {
    const groups = new Map<BackendProductImageCategory, BackendProductImage[]>();
    for (const category of categoryOrder) {
      groups.set(category, images.filter((image) => image.category === category));
    }
    return groups;
  }, [images]);

  if (!productId) {
    return <EmptyState title="未找到商品" description="当前地址缺少商品 ID。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (invalidProductId) {
    return <EmptyState title="商品 ID 无效" description="本机接收商品详情使用后端内部数字 ID。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (loadState === 'loading') {
    return <EmptyState title="正在读取本机商品详情" description="正在请求当前系统 API，不连接淘宝或外部网络。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (loadState === 'error') {
    return <EmptyState title="本机商品详情读取失败" description={error ?? '请确认后端本机服务正在运行。'} actionLabel="返回监控商品" actionTo="/products" />;
  }

  const latest = product?.latest_snapshot;
  if (!product || !latest) {
    return <EmptyState title="未找到本机商品快照" description="该商品没有可展示的安全快照字段。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  const cover = images.find((image) => image.content_url === product.cover_image_url) ?? images.find((image) => image.category === 'main') ?? images[0] ?? null;
  const coverThemeKey = cover?.content_url ?? product.cover_image_url ?? null;
  const heroTheme = heroThemeState.coverUrl === coverThemeKey ? heroThemeState.theme : FALLBACK_PRODUCT_LIGHT_THEME;
  const handleHeroThemeReady = (nextTheme: ProductLightTheme) => {
    setHeroThemeState({ coverUrl: coverThemeKey, theme: nextTheme });
  };

  return (
    <div className="page-stack flow-sections" data-testid="content-flow-sections">
      <div className="context-layout product-detail-context-layout">
        <div className="context-layout-main">
          <FlowSection
            id="product-detail-overview"
            title="商品概览"
            summary={latest.store ?? '淘宝商品'}
            index={0}
            className="product-detail-hero-section product-theme-surface"
            contentClassName="product-hero ecommerce-hero"
            style={productLightThemeStyle(heroTheme)}
          >
            <ProductImageThumb image={cover} label="淘宝商品主图" large onClick={() => cover && setPreview(cover)} onThemeReady={handleHeroThemeReady} />
            <div>
              <div className="row-actions">
                <span className="platform-tag">淘宝</span>
                <StatusBadge tone="blue">本机接收</StatusBadge>
                <StatusBadge tone="gray">{latest.schema_version}</StatusBadge>
              </div>
              <h2 className="safe-wrap-text">{latest.title}</h2>
              <p className="domain-link safe-wrap-text">{product.canonical_url}</p>
              <div className="detail-meta">
                <span>商品 ID：{product.external_product_id}</span>
                <span>店铺：{latest.store ?? '未显示'}</span>
                <span>快照数：{product.snapshot_count}</span>
                <span>本地图片：{product.image_count}</span>
                <span>最后接收：{formatDateTime(product.last_seen_at)}</span>
              </div>
            </div>
          </FlowSection>

          <FlowSection id="product-detail-current-fields" title="当前可见字段" summary="价格、销量、库存、优惠" index={1}>
            <div className="panel-header">
              <div>
                <h2>当前可见商品字段</h2>
                <p>字段按插件可见商品合同原样展示，不进行价格换算、销量推断或库存推断。</p>
              </div>
              <span className="pagination-look">采集 {formatDateTime(latest.source_captured_at)}</span>
            </div>
            <div className="metric-summary-grid">
              <article><span>当前价</span><strong className="safe-wrap-text">{latest.current_price_text}</strong></article>
              <article><span>原价</span><strong className="safe-wrap-text">{latest.original_price_text ?? '未显示'}</strong></article>
              <article><span>平台展示销量</span><strong className="safe-wrap-text">{latest.sales_text ?? '未显示'}</strong></article>
              <article><span>库存展示</span><strong className="safe-wrap-text">{latest.inventory_text ?? '未显示'}</strong></article>
            </div>
            {latest.promotion_texts.length > 0 ? (
              <div className="event-timeline">
                {latest.promotion_texts.map((text) => (
                  <article key={text}>
                    <strong>优惠展示文本</strong>
                    <span className="safe-wrap-text">{text}</span>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="暂无优惠文本" description="当前最新快照没有可见优惠文本。" />
            )}
          </FlowSection>

          <FlowSection id="product-detail-images" title="商品图片库" summary={`${images.length} 张`} index={2}>
            <div className="panel-header">
              <div>
                <h2>商品图片库</h2>
                <p>图片来自本机保存文件，不直接依赖淘宝远程外链。</p>
              </div>
              <span className="pagination-look">共 {images.length} 张</span>
            </div>
            {images.length === 0 ? (
              <EmptyState title="暂无商品图片" description="暂无商品图片，请在插件中选择图片并保存到本机系统" />
            ) : (
              <div className="product-gallery-groups">
                {categoryOrder.map((category) => {
                  const items = groupedImages.get(category) ?? [];
                  if (items.length === 0) return null;
                  return (
                    <section key={category} className="product-gallery-group">
                      <div className="gallery-group-heading">
                        <h3>{categoryLabels[category]}</h3>
                        <span>{items.length} 张</span>
                      </div>
                      <div className="product-gallery-grid">
                        {items.map((image) => (
                          <article key={image.id} className="product-gallery-card">
                            <ProductImageThumb image={image} label={`${categoryLabels[category]} #${image.sort_order}`} onClick={() => setPreview(image)} />
                            <div>
                              <strong>{image.mime_type.replace('image/', '').toUpperCase()} · {formatBytes(image.file_size)}</strong>
                              <span>hash {image.sha256.slice(0, 12)}</span>
                              <span>{image.width && image.height ? `${image.width}x${image.height}` : '尺寸未记录'}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </FlowSection>

          <FlowSection id="product-detail-parameters" title="参数" summary={`${latest.parameters.length} 条`} index={3}>
            <h2>商品参数</h2>
            {latest.parameters.length > 0 ? (
              <div className="parameter-list">
                {latest.parameters.map((parameter) => (
                  <article key={`${parameter.name}-${parameter.value}`}>
                    <strong className="safe-wrap-text">{parameter.name}</strong>
                    <span className="safe-wrap-text">{parameter.value}</span>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="暂无参数" description="当前最新快照没有可见参数。" />
            )}
          </FlowSection>
        </div>

        <aside className="context-layout-aside" aria-label="商品详情辅助信息">
          <FlowSection id="product-detail-reviews" title="评价" summary={latest.reviews.state} index={4}>
            <div className="panel-header">
              <div>
                <h2>评价状态与可见评论</h2>
                <p>只显示插件合同允许的匿名可见评论文本，不保存头像、昵称、用户标识或 DOM 证据。</p>
              </div>
              <StatusBadge tone={reviewTone(latest.reviews.state)}>{latest.reviews.state}</StatusBadge>
            </div>
            <p className="form-note safe-wrap-text">评价摘要：{latest.reviews.summary_display ?? '未显示'}</p>
            {latest.reviews.visible_contents.length > 0 ? (
              <div className="event-timeline">
                {latest.reviews.visible_contents.map((comment) => (
                  <article key={comment}>
                    <strong>可见评论</strong>
                    <span className="safe-wrap-text">{comment}</span>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="暂无可见评论" description="当前快照没有可展示的可见评论内容。" />
            )}
          </FlowSection>

          <FlowSection id="product-detail-history" title="快照历史" summary={`${history.length} 条`} index={5}>
            <h2>快照历史</h2>
            <div className="timeline">
              {history.map((snapshot) => (
                <article key={snapshot.id}>
                  <strong className="safe-wrap-text">#{snapshot.id} · {formatDateTime(snapshot.server_received_at)} · {snapshot.current_price_text}</strong>
                  <span className="safe-wrap-text">采集 {formatDateTime(snapshot.source_captured_at)} · hash {snapshot.payload_sha256.slice(0, 12)}</span>
                </article>
              ))}
            </div>
          </FlowSection>
        </aside>
      </div>

      <Modal open={preview !== null} title="商品图片预览" onClose={() => setPreview(null)}>
        {preview ? (
          <div className="product-image-preview">
            <img src={preview.content_url} alt={`${categoryLabels[preview.category]}预览`} />
            <p>{categoryLabels[preview.category]} · {formatBytes(preview.file_size)} · hash {preview.sha256}</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
