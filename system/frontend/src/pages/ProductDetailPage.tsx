import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  createBackendProductCollectionTask,
  createBackendProductMonitoring,
  getBackendProduct,
  listBackendProductChanges,
  listBackendProductImages,
  listBackendProductSnapshots,
  updateBackendProductMonitoring,
  type BackendChangeType,
  type BackendCollectionTaskSummary,
  type BackendMonitoringStatus,
  type BackendProduct,
  type BackendProductChangeEvent,
  type BackendProductImage,
  type BackendProductImageCategory,
  type BackendProductMonitoring,
  type BackendProductSnapshot,
} from '../api/products';
import { EmptyState } from '../components/EmptyState';
import { ImageChangePreview } from '../components/ImageChangePreview';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import type { Tone } from '../types/ui';
import { formatLocalDateTime } from '../utils/dateTime';
import { backendAssetUrl } from '../api/backendOrigin';
import {
  FALLBACK_PRODUCT_LIGHT_THEME,
  extractLightThemeFromImage,
  productLightThemeStyle,
  type ProductLightTheme,
} from '../utils/productAccent';

type LoadState = 'loading' | 'success' | 'error';
type ProductDetailTab = 'overview' | 'parameters' | 'images' | 'snapshots' | 'changes';

const categoryLabels: Record<BackendProductImageCategory, string> = {
  main: '主图',
  sku: 'SKU',
  detail: '详情图',
  other: '其他',
};

const categoryOrder: BackendProductImageCategory[] = ['main', 'sku', 'detail', 'other'];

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

function collectionTaskStatusLabel(task: BackendCollectionTaskSummary) {
  if (task.status === 'PENDING') return '检查队列中';
  if (task.status === 'LEASED') return '正在执行';
  if (task.status === 'SUCCEEDED') {
    return `已完成（最后日期：${formatLocalDateTime(task.completed_at ?? task.updated_at, '未记录')}）`;
  }
  if (task.status === 'RETRYABLE_FAILED') return '暂时失败，可重新入队';
  if (task.status === 'BLOCKED') {
    if (task.last_error_code === 'LOGIN_REQUIRED') return '需要登录淘宝后重试';
    if (task.last_error_code === 'RISK_CONTROL') return '需要完成页面验证';
    if (task.last_error_code === 'PERMISSION_DENIED') return '需要授予淘宝页面权限';
    if (task.last_error_code === 'UNSUPPORTED_PAGE') return '需要打开完整淘宝商品页后重新入队';
    if (task.last_error_code === 'INCOMPLETE_PAGE') return '页面信息不完整，请打开完整商品页后重新入队';
    return '需要处理后重新入队';
  }
  return '已取消';
}

function collectionTaskBadgeLabel(task: BackendCollectionTaskSummary) {
  if (task.status === 'PENDING') return '检查队列中';
  if (task.status === 'LEASED') return '正在执行';
  if (task.status === 'SUCCEEDED') return '已完成';
  if (task.status === 'RETRYABLE_FAILED') return '暂时失败';
  if (task.status === 'BLOCKED') return '需要处理';
  return '已取消';
}

function collectionTaskTone(task: BackendCollectionTaskSummary): Tone {
  if (task.status === 'PENDING') return 'blue';
  if (task.status === 'LEASED') return 'orange';
  if (task.status === 'SUCCEEDED') return 'green';
  if (task.status === 'RETRYABLE_FAILED' || task.status === 'BLOCKED') return 'red';
  return 'gray';
}

function productStatusLabel(product: BackendProduct) {
  return product.collection_task
    ? collectionTaskStatusLabel(product.collection_task)
    : monitoringLabel(product.monitoring.status);
}

function productStatusBadgeLabel(product: BackendProduct) {
  return product.collection_task
    ? collectionTaskBadgeLabel(product.collection_task)
    : monitoringLabel(product.monitoring.status);
}

function productStatusTone(product: BackendProduct): Tone {
  return product.collection_task
    ? collectionTaskTone(product.collection_task)
    : monitoringTone(product.monitoring.status);
}

function eventValue(event: BackendProductChangeEvent) {
  if (event.change_type === 'IMAGE_ADDED') return '新增图片';
  if (event.change_type === 'CONTEXT_CHANGED') return '商品展示上下文发生变化，未判断涨跌';
  if (event.change_type === 'VISIBLE_TEXT_CHANGED') {
    return '检测到页面变化，暂无法判断价格涨跌';
  }
  const oldValue = event.old_value ?? '页面未显示';
  const newValue = event.new_value ?? '页面未显示';
  return `${oldValue} → ${newValue}`;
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
        src={backendAssetUrl(image.content_url) ?? undefined}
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
  const [changes, setChanges] = useState<BackendProductChangeEvent[]>([]);
  const [preview, setPreview] = useState<BackendProductImage | null>(null);
  const [monitoringBusy, setMonitoringBusy] = useState(false);
  const [monitoringError, setMonitoringError] = useState<string | null>(null);
  const [collectionTaskBusy, setCollectionTaskBusy] = useState(false);
  const [collectionTaskMessage, setCollectionTaskMessage] = useState<string | null>(null);
  const [collectionTaskError, setCollectionTaskError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [activeTab, setActiveTab] = useState<ProductDetailTab>('overview');
  const refreshGeneration = useRef(0);
  const refreshInFlight = useRef<Promise<void> | null>(null);
  const refreshController = useRef<AbortController | null>(null);
  const [heroThemeState, setHeroThemeState] = useState<{ coverUrl: string | null; theme: ProductLightTheme }>({
    coverUrl: null,
    theme: FALLBACK_PRODUCT_LIGHT_THEME,
  });
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback((kind: 'initial' | 'background' | 'manual' = 'background') => {
    if (invalidProductId) return Promise.resolve();
    if (refreshInFlight.current) return refreshInFlight.current;

    const generation = refreshGeneration.current + 1;
    refreshGeneration.current = generation;
    const controller = new AbortController();
    refreshController.current = controller;
    if (kind === 'initial') setLoadState('loading');
    if (kind === 'manual') setRefreshing(true);

    const task: Promise<void> = Promise.all([
      getBackendProduct(numericId, controller.signal),
      listBackendProductSnapshots(numericId, controller.signal),
      listBackendProductImages(numericId, controller.signal),
      listBackendProductChanges(numericId, controller.signal),
    ])
      .then(([productResponse, historyResponse, imageResponse, changeResponse]) => {
        if (controller.signal.aborted || refreshGeneration.current !== generation) return;
        setProduct(productResponse);
        setHistory(historyResponse.items);
        setImages(imageResponse.items);
        setChanges(changeResponse.items);
        setLoadState('success');
        setError(null);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted || refreshGeneration.current !== generation) return;
        if (kind === 'initial') {
          setProduct(null);
          setHistory([]);
          setImages([]);
          setChanges([]);
          setLoadState('error');
          setError(reason instanceof Error ? reason.message : '商品详情读取失败');
        }
      })
      .finally(() => {
        if (refreshInFlight.current === task) refreshInFlight.current = null;
        if (refreshController.current === controller) refreshController.current = null;
        if (kind === 'manual') setRefreshing(false);
      });
    refreshInFlight.current = task;
    return task;
  }, [invalidProductId, numericId]);

  useEffect(() => {
    if (invalidProductId) return undefined;
    let active = true;
    queueMicrotask(() => {
      if (active) void refreshData('initial');
    });
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNext = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      if (document.visibilityState === 'hidden') return;
      timer = setTimeout(() => {
        timer = null;
        void refreshData('background');
        scheduleNext();
      }, 5000);
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'hidden') {
        scheduleNext();
        return;
      }
      void refreshData('background');
      scheduleNext();
    };
    scheduleNext();
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);
    return () => {
      active = false;
      if (timer !== null) clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenVisible);
      refreshGeneration.current += 1;
      refreshController.current?.abort();
      refreshController.current = null;
      refreshInFlight.current = null;
    };
  }, [invalidProductId, refreshData]);

  const sourcePageUrl = product?.last_successful_page_url ?? product?.canonical_url ?? '';
  const sourcePageUrlIsFallback = Boolean(product?.canonical_url && !product?.last_successful_page_url);

  const copySourcePageUrl = async () => {
    const value = sourcePageUrl;
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const input = document.createElement('textarea');
        input.value = value;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand?.('copy') === true;
        input.remove();
        if (!copied) throw new Error('clipboard_unavailable');
      }
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  const groupedImages = useMemo(() => {
    const groups = new Map<BackendProductImageCategory, BackendProductImage[]>();
    for (const category of categoryOrder) {
      groups.set(category, images.filter((image) => image.category === category));
    }
    return groups;
  }, [images]);

  const updateMonitoring = async () => {
    if (!product) return;
    setMonitoringBusy(true);
    setMonitoringError(null);
    try {
      const monitoring: BackendProductMonitoring = product.monitoring.status === 'NOT_MONITORED'
        ? await createBackendProductMonitoring(product.id)
        : await updateBackendProductMonitoring(product.id, product.monitoring.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE');
      setProduct({ ...product, monitoring });
    } catch (reason) {
      setMonitoringError(reason instanceof Error ? reason.message : '监控状态更新失败');
    } finally {
      setMonitoringBusy(false);
    }
  };

  const createCollectionTask = async () => {
    if (!product || product.monitoring.status !== 'ACTIVE' || !product.last_successful_page_url) return;
    setCollectionTaskBusy(true);
    setCollectionTaskMessage(null);
    setCollectionTaskError(null);
    try {
      const response = await createBackendProductCollectionTask(product.id);
      setProduct((current) => current ? {
        ...current,
        collection_task: {
          id: response.task.id,
          status: response.task.status,
          scheduled_for: response.task.scheduled_for,
          created_at: response.task.created_at,
          updated_at: response.task.updated_at,
          completed_at: response.task.completed_at,
          last_error_code: response.task.last_error_code,
        },
      } : current);
      setCollectionTaskMessage(response.created ? '已加入检查队列，稍后处理' : '该商品已在检查队列中，无需重复添加');
    } catch (reason) {
      setCollectionTaskError(reason instanceof Error ? reason.message : '创建采集任务失败');
    } finally {
      setCollectionTaskBusy(false);
    }
  };

  if (!productId) {
    return <EmptyState title="未找到商品" description="当前地址缺少商品 ID。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (invalidProductId) {
    return <EmptyState title="商品 ID 无效" description="请从商品列表进入详情。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (loadState === 'loading') {
    return <EmptyState title="正在读取商品详情" description="正在准备当前商品信息。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  if (loadState === 'error') {
    return <EmptyState title="商品详情读取失败" description={error ?? '请确认工作台服务正在运行。'} actionLabel="返回监控商品" actionTo="/products" />;
  }

  const latest = product?.latest_snapshot;
  if (!product || !latest) {
    return <EmptyState title="未找到商品记录" description="当前商品暂时没有可展示的记录。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  const cover = images.find((image) => image.content_url === product.cover_image_url) ?? images.find((image) => image.category === 'main') ?? images[0] ?? null;
  const coverThemeKey = cover?.content_url ?? product.cover_image_url ?? null;
  const heroTheme = heroThemeState.coverUrl === coverThemeKey ? heroThemeState.theme : FALLBACK_PRODUCT_LIGHT_THEME;
  const handleHeroThemeReady = (nextTheme: ProductLightTheme) => {
    setHeroThemeState({ coverUrl: coverThemeKey, theme: nextTheme });
  };
  const monitoringActionLabel = product.monitoring.status === 'ACTIVE'
    ? '暂停监控'
    : product.monitoring.status === 'PAUSED'
      ? '恢复监控'
      : '加入监控';

  return (
    <div className="page-stack product-detail-page" data-testid="product-detail-page">
      <section className="product-summary-panel product-detail-hero-section product-theme-surface" style={productLightThemeStyle(heroTheme)}>
        <div className="product-summary-cover">
          <ProductImageThumb image={cover} label="淘宝商品主图" large onClick={() => cover && setPreview(cover)} onThemeReady={handleHeroThemeReady} />
        </div>
        <div className="product-summary-main">
          <div className="row-actions">
            <span className="platform-tag">淘宝</span>
            <StatusBadge tone={productStatusTone(product)}>{productStatusBadgeLabel(product)}</StatusBadge>
          </div>
          <h2 className="safe-wrap-text">{latest.title}</h2>
          <p className="product-summary-store">店铺：{latest.store ?? '未显示'}</p>
          <div className="product-source-url-row">
            <span className="domain-link source-url-value" title={sourcePageUrl}>{sourcePageUrl}</span>
            <button
              type="button"
              className="secondary-button"
              onClick={copySourcePageUrl}
              aria-label={copyState === 'copied' ? '已复制' : copyState === 'failed' ? '复制失败' : '复制链接'}
            >
              {copyState === 'copied' ? '已复制' : copyState === 'failed' ? '复制失败' : '复制链接'}
            </button>
            <a className="secondary-button product-source-url-open" href={sourcePageUrl} target="_blank" rel="noopener noreferrer" aria-label="打开链接">打开链接</a>
            {sourcePageUrlIsFallback ? <span className="muted-text">历史回退链接</span> : null}
          </div>
          <div className="product-summary-prices" aria-label="商品价格">
            <article className="current-price-block"><span>当前价</span><strong className="safe-wrap-text">{latest.current_price_text}</strong></article>
            <article className="original-price-block"><span>原价</span><strong className="safe-wrap-text">{latest.original_price_text ?? '未显示'}</strong></article>
          </div>
          <div className="detail-meta">
            <span>商品 ID：{product.external_product_id}</span>
            <span>历史记录数：{product.snapshot_count}</span>
            <span>图片数：{product.image_count}</span>
          </div>
          <div className="product-monitor-actions detail-monitor-actions">
            <button type="button" className="primary-button" onClick={updateMonitoring} disabled={monitoringBusy}>
              {monitoringBusy ? '处理中…' : monitoringActionLabel}
            </button>
            <button type="button" className="secondary-button" onClick={() => void refreshData('manual')} disabled={refreshing}>
              {refreshing ? '刷新中…' : '刷新数据'}
            </button>
            {product.monitoring.status === 'ACTIVE' && product.last_successful_page_url ? (
              <button type="button" className="primary-button" onClick={() => void createCollectionTask()} disabled={collectionTaskBusy}>
                {collectionTaskBusy ? '加入中…' : '立即检查'}
              </button>
            ) : null}
            <span className="safe-wrap-text">当前状态：{productStatusLabel(product)}</span>
            {monitoringError ? <span className="form-error safe-wrap-text">{monitoringError}</span> : null}
            {product.monitoring.status === 'ACTIVE' && !product.last_successful_page_url ? <span className="form-error safe-wrap-text">缺少完整采集链接，请先通过插件成功保存一次商品</span> : null}
            {collectionTaskMessage ? <span className="form-success safe-wrap-text">{collectionTaskMessage}</span> : null}
            {collectionTaskError ? <span className="form-error safe-wrap-text">{collectionTaskError}</span> : null}
          </div>
        </div>
      </section>

      <nav className="product-detail-tabs" role="tablist" aria-label="商品详情标签">
        {([
          ['overview', '概览'],
          ['parameters', '参数'],
          ['images', '图片'],
          ['snapshots', '历史'],
          ['changes', '近期调整'],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </nav>

      <section className="workspace-section product-detail-tab-panel" role="tabpanel" aria-label={`${activeTab} 内容`}>
        {activeTab === 'overview' ? (
          <div className="product-detail-overview">
            <section id="product-detail-current-fields" className="detail-workspace-section">
              <div className="panel-header">
                <div>
                  <h2>当前可见商品字段</h2>
                  <p>价格、销量、优惠等信息按商品页面展示保留。</p>
                </div>
                <span className="pagination-look">页面更新时间 {formatLocalDateTime(latest.source_captured_at)}</span>
              </div>
              <div className="metric-summary-grid">
                <article><span>当前价</span><strong className="safe-wrap-text current-price-text">{latest.current_price_text}</strong></article>
                <article><span>原价</span><strong className="safe-wrap-text">{latest.original_price_text ?? '未显示'}</strong></article>
                <article><span>平台展示销量</span><strong className="safe-wrap-text">{latest.sales_text ?? '未显示'}</strong></article>
                <article><span>库存展示</span><strong className="safe-wrap-text">{latest.inventory_text ?? '未显示'}</strong></article>
              </div>
              {latest.promotion_texts.length > 0 ? (
                <div className="event-timeline">
                  {latest.promotion_texts.map((text) => <article key={text}><strong>优惠展示文本</strong><span className="safe-wrap-text">{text}</span></article>)}
                </div>
              ) : <EmptyState title="暂无优惠文本" description="当前商品记录没有可见优惠文本。" />}
            </section>

            <section id="product-detail-reviews" className="detail-workspace-section">
              <div className="panel-header">
                <div>
                  <h2>评价状态与可见评论</h2>
                  <p>仅展示当前商品页面可见的匿名评价内容。</p>
                </div>
                <StatusBadge tone={reviewTone(latest.reviews.state)}>{latest.reviews.state}</StatusBadge>
              </div>
              <p className="form-note safe-wrap-text">评价摘要：{latest.reviews.summary_display ?? '未显示'}</p>
              {latest.reviews.visible_contents.length > 0 ? (
                <div className="event-timeline">
                  {latest.reviews.visible_contents.map((comment) => <article key={comment}><strong>可见评论</strong><span className="safe-wrap-text">{comment}</span></article>)}
                </div>
              ) : <EmptyState title="暂无可见评论" description="当前商品记录没有可展示的可见评论内容。" />}
            </section>
          </div>
        ) : null}

        {activeTab === 'parameters' ? (
          <section id="product-detail-parameters" className="detail-workspace-section">
            <div className="panel-header"><div><h2>商品参数</h2><p>参数按商品页面顺序展示。</p></div><span className="pagination-look">{latest.parameters.length} 条</span></div>
            {latest.parameters.length > 0 ? <div className="parameter-list">{latest.parameters.map((parameter) => <article key={`${parameter.name}-${parameter.value}`}><strong className="safe-wrap-text">{parameter.name}</strong><span className="safe-wrap-text">{parameter.value}</span></article>)}</div> : <EmptyState title="暂无参数" description="当前商品记录没有可见参数。" />}
          </section>
        ) : null}

        {activeTab === 'images' ? (
          <section id="product-detail-images" className="detail-workspace-section">
            <div className="panel-header"><div><h2>商品图片库</h2><p>展示已保存的商品图片。</p></div><span className="pagination-look">共 {images.length} 张</span></div>
            {images.length === 0 ? <EmptyState title="暂无商品图片" description="请在商品页选择图片后保存到工作台。" /> : (
              <div className="product-gallery-groups">
                {categoryOrder.map((category) => {
                  const items = groupedImages.get(category) ?? [];
                  if (items.length === 0) return null;
                  return <section key={category} className="product-gallery-group"><div className="gallery-group-heading"><h3>{categoryLabels[category]}</h3><span>{items.length} 张</span></div><div className="product-gallery-grid">{items.map((image) => <article key={image.id} className="product-gallery-card"><ProductImageThumb image={image} label={`${categoryLabels[category]} #${image.sort_order}`} onClick={() => setPreview(image)} /><div><strong>{image.mime_type.replace('image/', '').toUpperCase()} · {formatBytes(image.file_size)}</strong><span>{image.width && image.height ? `${image.width}x${image.height}` : '尺寸未记录'}</span></div></article>)}</div></section>;
                })}
              </div>
            )}
          </section>
        ) : null}

        {activeTab === 'snapshots' ? (
          <section id="product-detail-history" className="detail-workspace-section">
            <div className="panel-header"><div><h2>历史记录</h2><p>保留每次商品记录的价格与形成时间。</p></div><span className="pagination-look">{history.length} 条</span></div>
            <div className="timeline">{history.map((snapshot, index) => <article key={`${snapshot.semantic_sha256 ?? snapshot.id}-${index}`}><strong className="safe-wrap-text">历史记录 {history.length - index} · {snapshot.current_price_text}</strong><span className="safe-wrap-text">形成于 {formatLocalDateTime(snapshot.status_formed_at ?? snapshot.server_received_at)} · 最近更新 {formatLocalDateTime(snapshot.last_received_at ?? snapshot.server_received_at)}</span><small className="safe-wrap-text">页面时间 {formatLocalDateTime(snapshot.source_captured_at)}</small></article>)}</div>
          </section>
        ) : null}

        {activeTab === 'changes' ? (
          <section id="product-detail-changes" className="detail-workspace-section">
            <div className="panel-header"><div><h2>近期调整</h2><p>记录商品价格、标题、参数与图片等调整。</p></div><span className="pagination-look">{changes.length} 条记录</span></div>
            {changes.length === 0 ? <EmptyState title="暂无调整记录" description="当前还没有商品调整。" /> : <div className="event-timeline change-event-list">{changes.map((event) => {
              if (event.change_type === 'IMAGE_ADDED') {
                const image = images.find((candidate) => candidate.product_id === product.id && candidate.content_url === event.new_value) ?? null;
                return <article key={event.id} className="image-change-event"><div className="image-change-event-content"><ImageChangePreview event={event} productId={product.id} image={image} onPreview={image ? () => setPreview(image) : undefined} /><div className="image-change-event-copy"><strong>新增图片</strong><span>{image ? categoryLabels[image.category] : '图片'} · {formatLocalDateTime(event.detected_at)}</span></div></div></article>;
              }
              return <article key={event.id}><strong>{changeLabels[event.change_type]}</strong><span className="safe-wrap-text">{eventValue(event)}</span><small>{formatLocalDateTime(event.detected_at)}</small></article>;
            })}</div>}
          </section>
        ) : null}
      </section>

      <Modal open={preview !== null} title="商品图片预览" onClose={() => setPreview(null)}>
        {preview ? (
          <div className="product-image-preview">
            <img src={backendAssetUrl(preview.content_url) ?? undefined} alt={`${categoryLabels[preview.category]}预览`} />
            <p>{categoryLabels[preview.category]} · {formatBytes(preview.file_size)}</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
