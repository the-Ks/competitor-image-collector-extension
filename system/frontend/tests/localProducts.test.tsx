import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { defaultDemoUser } from '../src/auth/DemoAuthContext';
import {
  FALLBACK_PRODUCT_LIGHT_THEME,
  clearProductAccentCacheForTests,
  contrastRatio,
  createLightProductTheme,
  extractLightThemeFromImage,
} from '../src/utils/productAccent';

const productPageSource = readFileSync(resolve(process.cwd(), 'src/pages/ProductDetailPage.tsx'), 'utf8');
const productsApiSource = readFileSync(resolve(process.cwd(), 'src/api/products.ts'), 'utf8');

const snapshot = {
  id: 1,
  schema_version: 'taobao-visible-product.v1',
  selector_contract_version: 'taobao-selector-contract.v1',
  source_captured_at: '2026-08-14T01:02:03+08:00',
  server_received_at: '2026-08-14T01:03:00+08:00',
  status_formed_at: '2026-08-14T01:02:03Z',
  last_received_at: '2026-08-14T01:03:00Z',
  payload_sha256: 'abc123def4567890abc123def4567890abc123def4567890abc123def4567890',
  semantic_sha256: 'def456abc123def456abc123def456abc123def456abc123def456abc123def456',
  title: 'ANON_LOCAL_RECEIVER_SAMPLE 商品标题',
  store: 'ANON 示例店铺',
  current_price_text: '¥99.00',
  original_price_text: '¥129.00',
  sales_text: '已售 100+',
  inventory_text: '库存 88 件',
  promotion_texts: ['ANON 满100减10'],
  parameters: [{ name: 'ANON_PARAM_MATERIAL', value: 'ANON_VALUE_COTTON' }],
  reviews: { state: 'PRESENT_WITH_ITEMS', summary_display: '共 10 条匿名评价', visible_contents: ['ANON_REVIEW_BODY_ALPHA'] },
  comparison_context: { contract_version: 'taobao-snapshot-context.v1', status: 'UNKNOWN' },
};

const images = [
  {
    id: 10,
    product_id: 1,
    category: 'main',
    sort_order: 1,
    source_url: 'https://img.alicdn.com/imgextra/source.jpg',
    sha256: 'a'.repeat(64),
    mime_type: 'image/png',
    file_size: 2048,
    width: 1,
    height: 1,
    first_snapshot_id: 1,
    content_url: '/api/v1/products/1/images/10/content',
    created_at: '2026-08-14T01:04:00+08:00',
    updated_at: '2026-08-14T01:04:00+08:00',
  },
  {
    id: 11,
    product_id: 1,
    category: 'sku',
    sort_order: 2,
    source_url: null,
    sha256: 'b'.repeat(64),
    mime_type: 'image/webp',
    file_size: 4096,
    width: null,
    height: null,
    first_snapshot_id: 1,
    content_url: '/api/v1/products/1/images/11/content',
    created_at: '2026-08-14T01:05:00+08:00',
    updated_at: '2026-08-14T01:05:00+08:00',
  },
] as const;

const imageAddedImage = {
  id: 12,
  product_id: 1,
  category: 'detail',
  sort_order: 1,
  source_url: null,
  sha256: 'c'.repeat(64),
  mime_type: 'image/jpeg',
  file_size: 8192,
  width: 1200,
  height: 900,
  first_snapshot_id: 2,
  content_url: '/api/v1/products/1/images/12/content',
  created_at: '2026-08-14T02:04:00+08:00',
  updated_at: '2026-08-14T02:04:00+08:00',
} as const;

const imageAddedImageSecond = {
  ...imageAddedImage,
  id: 13,
  sort_order: 2,
  content_url: '/api/v1/products/1/images/13/content',
  sha256: 'd'.repeat(64),
} as const;

const monitoring = {
  product_id: 1,
  status: 'NOT_MONITORED',
  target_id: null,
  baseline_snapshot_id: null,
  last_compared_snapshot_id: null,
  image_baseline_max_id: null,
  started_at: null,
  paused_at: null,
  updated_at: null,
  last_error_code: null,
};

const activeMonitoring = {
  ...monitoring,
  status: 'ACTIVE',
  target_id: 8,
  baseline_snapshot_id: 1,
  last_compared_snapshot_id: 1,
  image_baseline_max_id: 11,
  started_at: '2026-08-14T01:04:00+08:00',
  updated_at: '2026-08-14T01:04:00+08:00',
};

const pausedMonitoring = {
  ...activeMonitoring,
  status: 'PAUSED',
  paused_at: '2026-08-14T01:05:00+08:00',
  updated_at: '2026-08-14T01:05:00+08:00',
};

const product = {
  id: 1,
  platform: 'TAOBAO',
  external_product_id: '12345678901',
  canonical_url: 'https://item.taobao.com/item.htm?id=12345678901',
  last_successful_page_url: 'https://item.taobao.com/item.htm?skuId=9001&abbucket=16&id=12345678901&spm=anon-long-tracking',
  first_seen_at: '2026-08-14T01:03:00+08:00',
  last_seen_at: '2026-08-14T01:03:00+08:00',
  snapshot_count: 1,
  cover_image_url: images[0].content_url,
  image_count: 2,
  image_categories: { main: 1, sku: 1, detail: 0, other: 0 },
  monitoring,
  latest_snapshot: snapshot,
};

const priceChange = {
  id: 20,
  product_id: 1,
  source: 'SNAPSHOT',
  previous_snapshot_id: 1,
  current_snapshot_id: 2,
  change_type: 'CURRENT_PRICE_CHANGED',
  field_path: 'product.current_price_display',
  old_value: '¥99.00',
  new_value: '¥95.00',
  reliable_numeric_delta: '-4',
  numeric_delta_kind: 'CNY',
  detected_at: '2026-08-14T02:04:00+08:00',
  comparison_batch: 'snapshot:1:2',
  product: {
    id: 1,
    platform: 'TAOBAO',
    external_product_id: product.external_product_id,
    canonical_url: product.canonical_url,
    title: snapshot.title,
    store: snapshot.store,
    cover_image_url: images[0].content_url,
  },
};

const imageAddedChange = {
  id: 21,
  product_id: 1,
  source: 'IMAGE_UPLOAD',
  previous_snapshot_id: null,
  current_snapshot_id: 2,
  change_type: 'IMAGE_ADDED',
  field_path: 'images.detail',
  old_value: null,
  new_value: imageAddedImage.content_url,
  reliable_numeric_delta: null,
  numeric_delta_kind: null,
  detected_at: '2026-08-14T02:04:00+08:00',
  comparison_batch: 'image:12',
  product: {
    id: 1,
    platform: 'TAOBAO',
    external_product_id: product.external_product_id,
    canonical_url: product.canonical_url,
    title: snapshot.title,
    store: snapshot.store,
    cover_image_url: images[0].content_url,
  },
} as const;

const imageAddedChangeSecond = {
  ...imageAddedChange,
  id: 23,
  new_value: imageAddedImageSecond.content_url,
  comparison_batch: 'image:13',
} as const;

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App initialUser={defaultDemoUser} />
    </MemoryRouter>,
  );
}

function response(payload: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

function mockFetchWithProduct(
  overrides: Partial<typeof snapshot> = {},
  imageItems: unknown[] = [...images],
  changeItems: unknown[] = [],
  productOverrides: Partial<typeof product> = {},
) {
  const latest = { ...snapshot, ...overrides };
  let currentMonitoring = product.monitoring;
  const currentProduct = () => ({
    ...product,
    ...productOverrides,
    monitoring: currentMonitoring,
    image_count: imageItems.length,
    cover_image_url: imageItems.length > 0 ? images[0].content_url : null,
    latest_snapshot: latest,
  });
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/api/v1/products/1/snapshots')) {
      return response({ product_id: 1, items: [latest], total: 1 });
    }
    if (url.includes('/api/v1/products/1/images')) {
      return response({ product_id: 1, items: imageItems, total: imageItems.length, categories: { main: imageItems.length > 0 ? 1 : 0, sku: imageItems.length > 1 ? 1 : 0, detail: 0, other: 0 } });
    }
    if (url.includes('/api/v1/products/1/changes')) {
      return response({ items: changeItems, page: 1, page_size: 100, total: changeItems.length, change_types: [] });
    }
    if (url.includes('/api/v1/products/1/monitoring')) {
      if (init?.method === 'POST') {
        currentMonitoring = activeMonitoring;
        return response(activeMonitoring);
      }
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
      currentMonitoring = body.status === 'PAUSED' ? pausedMonitoring : activeMonitoring;
      return response(currentMonitoring);
    }
    if (url.includes('/api/v1/products/1')) {
      return response(currentProduct());
    }
    if (url.includes('/api/v1/products')) {
      return response({ items: [currentProduct()], page: 1, page_size: 100, total: 1 });
    }
    return response({}, 404);
  }));
}

function mockCanvasDominantColor(red: number, green: number, blue: number, alpha = 255) {
  const data = new Uint8ClampedArray(32 * 32 * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = red;
    data[index + 1] = green;
    data[index + 2] = blue;
    data[index + 3] = alpha;
  }

  return vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data })),
  } as unknown as CanvasRenderingContext2D);
}

afterEach(() => {
  clearProductAccentCacheForTests();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('local backend product display', () => {
  it('covers product list loading, empty, error, success, and local cover image states', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    const loading = renderAt('/products');
    expect(screen.getByText('正在读取本机接收数据')).toBeInTheDocument();
    loading.unmount();
    vi.unstubAllGlobals();

    vi.stubGlobal('fetch', vi.fn(async () => response({ items: [], page: 1, page_size: 100, total: 0 })));
    const empty = renderAt('/products');
    expect(await screen.findByText('尚未收到淘宝商品快照')).toBeInTheDocument();
    empty.unmount();
    vi.unstubAllGlobals();

    vi.stubGlobal('fetch', vi.fn(async () => response({ detail: 'offline' }, 503)));
    const failed = renderAt('/products');
    expect(await screen.findByText('本机商品读取失败')).toBeInTheDocument();
    failed.unmount();
    vi.unstubAllGlobals();

    mockFetchWithProduct();
    renderAt('/products');
    expect(await screen.findByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ANON_LOCAL_RECEIVER_SAMPLE 商品标题 本地主图' })).toHaveAttribute('src', images[0].content_url);
    expect(screen.getByText('店铺：ANON 示例店铺')).toBeInTheDocument();
    expect(screen.getByText('¥99.00')).toBeInTheDocument();
    expect(screen.getByText('¥129.00')).toBeInTheDocument();
    expect(screen.getByText('2 张本机图片')).toBeInTheDocument();
    expect(screen.getByText('快照 1 条')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '淘宝原页 ↗' })).toHaveAttribute('href', product.canonical_url);
    expect(screen.getByRole('link', { name: /进入系统商品页/ })).toHaveAttribute('href', '/products/1');
    expect(document.querySelectorAll('.product-row')).toHaveLength(1);
    expect(screen.queryByText('查看详情')).not.toBeInTheDocument();
    expect(screen.queryByText('打开商品')).not.toBeInTheDocument();
    expect(screen.queryByText(product.canonical_url)).not.toBeInTheDocument();
  });

  it('falls back to the placeholder when a local cover image fails to load', async () => {
    mockFetchWithProduct();
    renderAt('/products');

    const cover = await screen.findByRole('img', { name: 'ANON_LOCAL_RECEIVER_SAMPLE 商品标题 本地主图' });
    fireEvent.error(cover);
    expect(screen.getAllByText('淘宝').length).toBeGreaterThan(0);
    expect(document.querySelector('.product-image-fallback')).toBeInTheDocument();
  });

  it('supports join, pause, and resume monitoring from product cards', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct();
    renderAt('/products');

    await user.click(await screen.findByRole('button', { name: '加入监控' }));
    expect(await screen.findByText('监控中')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '暂停监控' }));
    expect(await screen.findByText('已暂停')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '恢复监控' }));
    expect(await screen.findByText('监控中')).toBeInTheDocument();
  });

  it('opens internal detail from the product card link with mouse, Enter, and Space', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct();
    const clickRender = renderAt('/products?sort=recent');
    await user.click(await screen.findByRole('link', { name: /进入系统商品页/ }));
    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    clickRender.unmount();

    mockFetchWithProduct();
    const enterRender = renderAt('/products');
    const enterLink = await screen.findByRole('link', { name: /进入系统商品页/ });
    enterLink.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    enterRender.unmount();

    mockFetchWithProduct();
    renderAt('/products');
    const spaceLink = await screen.findByRole('link', { name: /进入系统商品页/ });
    spaceLink.focus();
    await user.keyboard(' ');
    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
  });

  it('keeps the Taobao source link separate from internal detail navigation', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct();
    renderAt('/products');

    const sourceLink = await screen.findByRole('link', { name: '淘宝原页 ↗' });
    expect(sourceLink).toHaveAttribute('href', product.canonical_url);
    expect(sourceLink).toHaveAttribute('target', '_blank');
    await user.click(sourceLink);

    expect(screen.queryByText(/当前可见商品字段/)).not.toBeInTheDocument();
    expect(await screen.findByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
  });

  it('derives a readable light product theme from the local cover image', async () => {
    mockCanvasDominantColor(202, 92, 40);
    mockFetchWithProduct();
    renderAt('/products');

    const cover = await screen.findByRole('img', { name: 'ANON_LOCAL_RECEIVER_SAMPLE 商品标题 本地主图' });
    const card = screen.getByRole('link', { name: /进入系统商品页/ }).closest('.product-card') as HTMLElement;
    const expected = createLightProductTheme('#CA5C28');
    fireEvent.load(cover);

    await waitFor(() => expect(card.style.getPropertyValue('--product-theme-bg')).toBe(expected.background));
    expect(contrastRatio(expected.text, expected.background)).toBeGreaterThanOrEqual(7);
  });

  it('uses the fallback product theme when image color extraction has no usable pixels', () => {
    mockCanvasDominantColor(0, 0, 0, 0);
    const canvas = document.createElement('canvas');
    const theme = extractLightThemeFromImage(canvas, 'transparent-test-image');

    expect(theme).toEqual(FALLBACK_PRODUCT_LIGHT_THEME);
    expect(contrastRatio(theme.text, theme.background)).toBeGreaterThanOrEqual(7);
  });

  it('renders local product detail fields, classified gallery, preview, and safe long text without HTML injection', async () => {
    const user = userEvent.setup();
    mockCanvasDominantColor(77, 120, 157);
    const injectedTitle = '<img src=x onerror=alert(1)> ANON very long visible product title '.repeat(4);
    mockFetchWithProduct({ title: injectedTitle });
    renderAt('/products/1');

    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    const detailTheme = createLightProductTheme('#4D789D');
    const hero = document.querySelector('.product-detail-hero-section') as HTMLElement;
    fireEvent.load(screen.getByRole('img', { name: '淘宝商品主图' }));
    await waitFor(() => expect(hero.style.getPropertyValue('--product-theme-bg')).toBe(detailTheme.background));
    expect(screen.getAllByText((content) => content.includes('<img src=x onerror=alert(1)> ANON very long')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('tab', { name: '图片' }));
    expect(screen.getAllByText('商品图片库').length).toBeGreaterThan(0);
    expect(screen.getByText('主图')).toBeInTheDocument();
    expect(screen.getByText('SKU')).toBeInTheDocument();
    expect(screen.queryByText('详情图')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '预览主图 #1' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '预览主图 #1' }));
    expect(screen.getByRole('dialog', { name: '商品图片预览' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '商品图片预览' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '概览' }));
    expect(screen.getByText('ANON 满100减10')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '参数' }));
    expect(screen.getByText('ANON_PARAM_MATERIAL')).toBeInTheDocument();
    expect(screen.getByText('ANON_VALUE_COTTON')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '概览' }));
    expect(screen.getByText('ANON_REVIEW_BODY_ALPHA')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '快照' }));
    expect(screen.getByText(/状态版本 1 ·/)).toBeInTheDocument();
    expect(screen.queryByText(/#1 ·/)).not.toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(productPageSource).not.toContain('dangerouslySetInnerHTML');
    expect(productsApiSource).not.toMatch(/img\.alicdn\.com|taobao\.com\/img|jd\.com\/img|tmall\.com\/img/);
  });

  it('renders real product change events on the product detail timeline', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct({}, [...images], [priceChange]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '变化' }));
    expect((await screen.findAllByText('变化记录')).length).toBeGreaterThan(0);
    expect(screen.getByText('当前价变化')).toBeInTheDocument();
    expect(screen.getByText('¥99.00 → ¥95.00')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('canonical_payload');
  });

  it('renders added image events as safe thumbnails and reuses the existing preview', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct({}, [...images, imageAddedImage], [imageAddedChange]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '变化' }));

    const previewButton = await screen.findByRole('button', { name: '预览新增图片' });
    expect(previewButton.querySelector('img')).toHaveAttribute('src', imageAddedImage.content_url);
    expect(screen.getByText(/详情图 ·/)).toBeInTheDocument();
    expect(screen.queryByText(imageAddedImage.content_url)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('/api/v1/products/1/images/12/content');

    await user.click(previewButton);
    expect(screen.getByRole('dialog', { name: '商品图片预览' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '关闭对话框' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '商品图片预览' })).not.toBeInTheDocument();
  });

  it('shows a stable unavailable placeholder for invalid or failed image changes', async () => {
    const user = userEvent.setup();
    const invalidImageChange = { ...imageAddedChange, id: 22, new_value: 'https://example.com/not-allowed.jpg' };
    mockFetchWithProduct({}, [...images, imageAddedImage], [invalidImageChange]);
    const invalidRender = renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '变化' }));
    expect(screen.getByRole('img', { name: '图片暂不可用' })).toBeInTheDocument();
    expect(screen.queryByText('https://example.com/not-allowed.jpg')).not.toBeInTheDocument();
    invalidRender.unmount();

    mockFetchWithProduct({}, [...images, imageAddedImage], [imageAddedChange]);
    const rerender = renderAt('/products/1');
    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '变化' }));
    const image = (await screen.findByRole('button', { name: '预览新增图片' })).querySelector('img');
    expect(image).not.toBeNull();
    fireEvent.error(image as HTMLImageElement);
    expect(screen.getByRole('img', { name: '图片暂不可用' })).toBeInTheDocument();
    rerender.unmount();
  });

  it('keeps multiple added image events in a compact preview list', async () => {
    const user = userEvent.setup();
    mockFetchWithProduct({}, [...images, imageAddedImage, imageAddedImageSecond], [imageAddedChange, imageAddedChangeSecond]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '变化' }));
    expect(document.querySelectorAll('.image-change-event')).toHaveLength(2);
    expect(document.querySelectorAll('.image-change-preview')).toHaveLength(2);
    expect(screen.getAllByText(/详情图 ·/)).toHaveLength(2);
  });

  it('copies and opens the latest successful full source URL while keeping receipt refresh behavior bounded', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    mockFetchWithProduct();
    renderAt('/products/1');

    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    const sourceUrl = product.last_successful_page_url;
    const copyButton = screen.getByRole('button', { name: '复制链接' });
    const openLink = screen.getByRole('link', { name: '打开链接' });
    expect(openLink).toHaveAttribute('href', sourceUrl);
    expect(openLink).toHaveAttribute('target', '_blank');
    expect(openLink).toHaveAttribute('rel', 'noopener noreferrer');
    await user.click(copyButton);

    expect(writeText).toHaveBeenCalledWith(sourceUrl);
    expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument();
    expect(productPageSource).toContain('document.visibilityState');
    expect(productPageSource).toContain('}, 5000);');
    expect(productPageSource).toContain('刷新数据');
    expect(productPageSource).not.toContain('hash {snapshot.payload_sha256');
  });

  it('marks canonical URLs as historical fallbacks when no full source URL was stored', async () => {
    mockFetchWithProduct({}, [...images], [], { last_successful_page_url: null });
    renderAt('/products/1');

    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    expect(screen.getByText('历史回退链接')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '打开链接' })).toHaveAttribute('href', product.canonical_url);
  });

  it('shows the exact product image empty state when no images exist', async () => {
    mockFetchWithProduct({}, []);
    renderAt('/products/1');

    const user = userEvent.setup();
    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('tab', { name: '图片' }));
    expect(await screen.findByText('暂无商品图片')).toBeInTheDocument();
    expect(screen.getByText('暂无商品图片，请在插件中选择图片并保存到本机系统')).toBeInTheDocument();
  });

  it('does not render demo product trend routes in production product detail', () => {
    renderAt('/products/demo-001');

    expect(screen.getByText('商品 ID 无效')).toBeInTheDocument();
    expect(screen.queryByText('纵轴：价格（元）')).not.toBeInTheDocument();
  });
});
