import { render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { defaultDemoUser } from '../src/auth/DemoAuthContext';

const productPageSource = readFileSync(resolve(process.cwd(), 'src/pages/ProductDetailPage.tsx'), 'utf8');
const productsApiSource = readFileSync(resolve(process.cwd(), 'src/api/products.ts'), 'utf8');

const snapshot = {
  id: 1,
  schema_version: 'taobao-visible-product.v1',
  selector_contract_version: 'taobao-selector-contract.v1',
  source_captured_at: '2026-08-14T01:02:03+08:00',
  server_received_at: '2026-08-14T01:03:00+08:00',
  payload_sha256: 'abc123def4567890abc123def4567890abc123def4567890abc123def4567890',
  title: 'ANON_LOCAL_RECEIVER_SAMPLE 商品标题',
  store: 'ANON 示例店铺',
  current_price_text: '¥99.00',
  original_price_text: '¥129.00',
  sales_text: '已售 100+',
  inventory_text: '库存 88 件',
  promotion_texts: ['ANON 满100减10'],
  parameters: [{ name: 'ANON_PARAM_MATERIAL', value: 'ANON_VALUE_COTTON' }],
  reviews: { state: 'PRESENT_WITH_ITEMS', summary_display: '共 10 条匿名评价', visible_contents: ['ANON_REVIEW_BODY_ALPHA'] },
};

const product = {
  id: 1,
  platform: 'TAOBAO',
  external_product_id: '12345678901',
  canonical_url: 'https://item.taobao.com/item.htm?id=12345678901',
  first_seen_at: '2026-08-14T01:03:00+08:00',
  last_seen_at: '2026-08-14T01:03:00+08:00',
  snapshot_count: 1,
  latest_snapshot: snapshot,
};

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

function mockFetchWithProduct(overrides: Partial<typeof snapshot> = {}) {
  const latest = { ...snapshot, ...overrides };
  const currentProduct = { ...product, latest_snapshot: latest };
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/products/1/snapshots')) {
      return response({ product_id: 1, items: [latest], total: 1 });
    }
    if (url.includes('/api/v1/products/1')) {
      return response(currentProduct);
    }
    if (url.includes('/api/v1/products')) {
      return response({ items: [currentProduct], page: 1, page_size: 100, total: 1 });
    }
    return response({}, 404);
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('local backend product display', () => {
  it('covers product list loading, empty, error, and success states', async () => {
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
    expect(screen.getByText('ANON 示例店铺')).toBeInTheDocument();
    expect(screen.getByText('¥99.00')).toBeInTheDocument();
    expect(screen.getByText('¥129.00')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('1')).toBeInTheDocument();
  });

  it('renders local product detail fields, history, and safe long text without HTML injection', async () => {
    const injectedTitle = '<img src=x onerror=alert(1)> ANON very long visible product title '.repeat(4);
    mockFetchWithProduct({ title: injectedTitle });
    renderAt('/products/1');

    expect(await screen.findByText(/当前可见商品字段/)).toBeInTheDocument();
    expect(screen.getAllByText((content) => content.includes('<img src=x onerror=alert(1)> ANON very long')).length).toBeGreaterThan(0);
    expect(screen.getByText('ANON 满100减10')).toBeInTheDocument();
    expect(screen.getByText('ANON_PARAM_MATERIAL')).toBeInTheDocument();
    expect(screen.getByText('ANON_VALUE_COTTON')).toBeInTheDocument();
    expect(screen.getByText('ANON_REVIEW_BODY_ALPHA')).toBeInTheDocument();
    expect(screen.getByText(/#1 ·/)).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(productPageSource).not.toContain('dangerouslySetInnerHTML');
    expect(productsApiSource).not.toMatch(/taobao\.com|jd\.com|tmall\.com/);
  });

  it('keeps demo product trend ranges available while backend product routes use numeric ids', async () => {
    renderAt('/products/demo-001');

    expect(screen.getByText('纵轴：价格（元）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 价格 129元/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: '近3天' })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '近7天' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '近30天' })).toBeInTheDocument();
  });
});
