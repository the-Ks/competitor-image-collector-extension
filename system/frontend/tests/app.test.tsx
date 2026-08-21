import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import type {
  BackendCollectionTaskSummary,
  BackendProduct,
  BackendProductChangeEvent,
  BackendProductMonitoring,
  BackendProductSnapshot,
} from '../src/api/products';

const cssText = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8').replace(/\r\n/g, '\n');
const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const topbarSource = readFileSync(resolve(process.cwd(), 'src/layouts/Topbar.tsx'), 'utf8');
const dashboardSource = readFileSync(resolve(process.cwd(), 'src/pages/DashboardPage.tsx'), 'utf8');
const changesSource = readFileSync(resolve(process.cwd(), 'src/pages/ChangesPage.tsx'), 'utf8');
const tasksSource = readFileSync(resolve(process.cwd(), 'src/pages/TasksPage.tsx'), 'utf8');
const productDetailSource = readFileSync(resolve(process.cwd(), 'src/pages/ProductDetailPage.tsx'), 'utf8');
const productsApiSource = readFileSync(resolve(process.cwd(), 'src/api/products.ts'), 'utf8');
const packageSource = readFileSync(resolve(process.cwd(), 'package.json'), 'utf8');
const dateTimeSource = readFileSync(resolve(process.cwd(), 'src/utils/dateTime.ts'), 'utf8');

const apiSnapshot: BackendProductSnapshot = {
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

const apiMonitoring: BackendProductMonitoring = {
  product_id: 1,
  status: 'ACTIVE',
  target_id: 8,
  baseline_snapshot_id: 1,
  last_compared_snapshot_id: 1,
  image_baseline_max_id: 10,
  started_at: '2026-08-14T01:04:00+08:00',
  paused_at: null,
  updated_at: '2026-08-14T01:04:00+08:00',
  last_error_code: null,
};

const pendingCollectionTask: BackendCollectionTaskSummary = {
  id: 32,
  status: 'PENDING' as const,
  scheduled_for: '2026-08-19T06:37:00Z',
  created_at: '2026-08-19T06:37:00Z',
  updated_at: '2026-08-19T06:37:00Z',
  completed_at: null,
  last_error_code: null,
};

const completedCollectionTask: BackendCollectionTaskSummary = {
  id: 33,
  status: 'SUCCEEDED' as const,
  scheduled_for: '2026-08-19T06:37:00Z',
  created_at: '2026-08-19T06:37:00Z',
  updated_at: '2026-08-19T06:39:00Z',
  completed_at: '2026-08-19T06:39:00Z',
  last_error_code: null,
};

const leasedCollectionTask: BackendCollectionTaskSummary = {
  ...pendingCollectionTask,
  id: 35,
  status: 'LEASED' as const,
  updated_at: '2026-08-19T06:38:00Z',
};

const blockedLoginCollectionTask: BackendCollectionTaskSummary = {
  ...pendingCollectionTask,
  id: 34,
  status: 'BLOCKED' as const,
  updated_at: '2026-08-19T06:40:00Z',
  last_error_code: 'LOGIN_REQUIRED',
};

const apiProduct: BackendProduct = {
  id: 1,
  platform: 'TAOBAO',
  external_product_id: '12345678901',
  canonical_url: 'https://item.taobao.com/item.htm?id=12345678901',
  last_successful_page_url: 'https://item.taobao.com/item.htm?id=12345678901&skuId=9001&abbucket=16',
  first_seen_at: '2026-08-14T01:03:00+08:00',
  last_seen_at: '2026-08-14T01:03:00+08:00',
  snapshot_count: 1,
  cover_image_url: '/api/v1/products/1/images/10/content',
  image_count: 2,
  image_categories: { main: 1, sku: 1, detail: 0, other: 0 },
  monitoring: apiMonitoring,
  latest_snapshot: apiSnapshot,
  collection_task: null,
};

const apiChange: BackendProductChangeEvent = {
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
    external_product_id: apiProduct.external_product_id,
    canonical_url: apiProduct.canonical_url,
    title: apiSnapshot.title,
    store: apiSnapshot.store,
    cover_image_url: apiProduct.cover_image_url,
  },
};

const apiVisibleTextChange: BackendProductChangeEvent = {
  ...apiChange,
  id: 21,
  change_type: 'VISIBLE_TEXT_CHANGED',
  field_path: 'product.context_sensitive_display',
  old_value: '当前价=¥99.00',
  new_value: '当前价=¥95.00',
  reliable_numeric_delta: null,
  numeric_delta_kind: null,
};

const apiImageChange: BackendProductChangeEvent = {
  ...apiChange,
  id: 22,
  source: 'IMAGE_UPLOAD',
  change_type: 'IMAGE_ADDED',
  field_path: 'images.detail',
  old_value: null,
  new_value: '/api/v1/products/1/images/12/content',
  reliable_numeric_delta: null,
  numeric_delta_kind: null,
  comparison_batch: 'image:12',
};

const apiTask = {
  id: 31,
  task_type: 'TAOBAO_PRODUCT_SNAPSHOT',
  platform: 'TAOBAO',
  product_id: '12345678901',
  product_internal_id: 1,
  product: { id: 1, external_product_id: '12345678901', title: apiSnapshot.title, store: apiSnapshot.store },
  monitoring_target_id: 8,
  target_url: 'https://item.taobao.com/item.htm?id=12345678901&skuId=9001&abbucket=16',
  collection_scope: { product_data: true, image_categories: ['MAIN', 'DETAIL'] },
  status: 'RETRYABLE_FAILED',
  scheduled_for: '2026-08-18T04:00:00Z',
  available_at: '2026-08-18T04:00:00Z',
  lease_token: null,
  lease_expires_at: null,
  attempt_count: 1,
  max_attempts: 3,
  last_error_code: 'NETWORK_ERROR',
  last_error_message: '网络暂时不可用',
  result_snapshot_id: null,
  result: null,
  created_at: '2026-08-18T03:55:00Z',
  updated_at: '2026-08-18T04:00:00Z',
  completed_at: null,
};

function cssRule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return cssText.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
}

function renderAt(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

function jsonResponse(payload: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

function mockProductApi(items: BackendProduct[] = [apiProduct], imageItems: unknown[] = [], changeItems: BackendProductChangeEvent[] = [], taskItems: Array<Record<string, unknown>> = [], collectionTaskCreated = true) {
  const currentTasks = [...taskItems];
  const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/api/v1/collection-tasks')) {
      const taskMatch = url.match(/\/collection-tasks\/(\d+)\/(cancel|retry)$/);
      if (taskMatch && init?.method === 'POST') {
        const task = currentTasks.find((candidate) => candidate.id === Number(taskMatch[1]));
        if (task) task.status = taskMatch[2] === 'cancel' ? 'CANCELLED' : 'PENDING';
        return jsonResponse({ status: task?.status ?? 'PENDING', task });
      }
      return jsonResponse({ items: currentTasks, page: 1, page_size: 50, total: currentTasks.length });
    }
    if (url.includes('/api/v1/products/monitoring-links') && init?.method === 'POST') {
      return jsonResponse({ created: true, task: apiTask });
    }
    if (url.includes('/api/v1/products/1/collection-tasks') && init?.method === 'POST') {
      return jsonResponse({ created: collectionTaskCreated, task: apiTask });
    }
    if (url.includes('/api/v1/changes')) {
      return jsonResponse({ items: changeItems, page: 1, page_size: 100, total: changeItems.length, change_types: [] });
    }
    if (url.includes('/api/v1/products/1/snapshots')) {
      return jsonResponse({ product_id: 1, items: [apiSnapshot], total: 1 });
    }
    if (url.includes('/api/v1/products/1/images')) {
      return jsonResponse({ product_id: 1, items: imageItems, total: imageItems.length, categories: { main: 1, sku: 1, detail: 0, other: 0 } });
    }
    if (url.includes('/api/v1/products/1/changes')) {
      return jsonResponse({ items: changeItems, page: 1, page_size: 100, total: changeItems.length, change_types: [] });
    }
    if (url.includes('/api/v1/products/1')) {
      return jsonResponse(items[0]);
    }
    if (url.includes('/api/v1/products')) {
      return jsonResponse({ items, page: 1, page_size: 100, total: items.length });
    }
    return jsonResponse({ detail: 'not found' }, 404);
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('M6 Release R1 first-launch surface', () => {
  it('opens the customer workspace directly without demo authentication', async () => {
    const fetchSpy = mockProductApi([]);
    renderAt('/');

    expect(await screen.findByRole('heading', { name: '数据总览', level: 1 })).toBeInTheDocument();
    expect(screen.getAllByText('商海观澜').length).toBeGreaterThan(0);
    expect(screen.getAllByText('电商情报工作台').length).toBeGreaterThan(0);
    expect(document.querySelector('img.brand-mark-image')).toHaveAttribute('src', expect.stringContaining('guanlan-logo.png'));
    expect(screen.queryByText(/012后台系统|012系统|后台系统|Mock-only/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('账号')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('密码')).not.toBeInTheDocument();
    expect(screen.queryByText('演示登录')).not.toBeInTheDocument();
    expect(screen.queryByText('演示账户')).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/v1/products?platform=TAOBAO'), expect.any(Object));
  });

  it('keeps a persistent sidebar, continuous workspace sections, and no Silk canvas', async () => {
    mockProductApi([]);
    renderAt('/');

    expect(screen.queryByTestId('silk-background')).not.toBeInTheDocument();
    expect(document.querySelector('canvas')).not.toBeInTheDocument();
    expect(screen.getByLabelText('工作台导航')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '已浏览模块导航' })).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-stack-item="true"]')).toHaveLength(0);
    await screen.findByText('暂无商品');
    const flow = screen.getByTestId('content-flow-sections');
    const ids = Array.from(flow.querySelectorAll('.workspace-section')).map((section) => section.id);
    expect(ids).toEqual([
      'dashboard-overview',
      'dashboard-priority',
      'dashboard-attention',
      'dashboard-collectors',
      'dashboard-latest',
    ]);
  });

  it('shows customer-facing workspace status instead of technical mode labels', () => {
    mockProductApi([]);
    renderAt('/');

    expect(screen.getByLabelText('工作台状态')).toHaveTextContent('商品监控工作台');
    expect(document.body.textContent).not.toContain('本机模式 · 插件发送待接入');
    expect(document.body.textContent).not.toContain('本机工作台运行中');
    expect(topbarSource).not.toContain('插件在线 {');
    expect(topbarSource).not.toContain('demoCollectors');
  });

  it('keeps customer surfaces free of internal contracts and source labels', async () => {
    mockProductApi([]);
    const changes = renderAt('/changes');
    await screen.findByText('暂无调整记录');
    expect(document.body.textContent).not.toMatch(/SQLite|\/api\/v1|IMAGE_UPLOAD|raw payload|DOM|XPath|schema_version|hash/);
    changes.unmount();

    mockProductApi([apiProduct]);
    const detail = renderAt('/products/1');
    await screen.findByText(/当前可见商品字段/);
    expect(document.body.textContent).not.toMatch(/taobao-visible-product\.v1|SQLite|\/api\/v1|IMAGE_UPLOAD|raw payload|DOM|XPath|schema_version|hash/);
    detail.unmount();
  });

  it('uses app color, wide layout, gallery, and no-scroll-stack CSS contracts', () => {
    expect(cssText).toContain('--primary: #4F6BED');
    expect(cssText).toContain('--secondary: #7557D9');
    expect(cssText).toContain('--app-bg: #F3F6FB');
    expect(cssText).toContain('--surface: #FFFFFF');
    expect(cssText).not.toContain('#000000');
    expect(cssText).not.toContain('100vw');
    expect(cssRule('body')).toContain('overflow-x: clip');
    expect(cssRule('.app-shell')).toContain('grid-template-columns: var(--sidebar-width) minmax(0, 1fr)');
    expect(cssRule('.app-main')).toContain('width: min(100%, var(--app-max-width))');
    expect(cssText).toContain('--app-max-width: 1800px');
    expect(cssText).not.toContain('.scroll-stack');
    expect(cssText).not.toContain('.silk-background');
    expect(cssText).toContain('.product-gallery-grid');
    expect(cssText).toContain('.product-row');
    expect(cssText).toContain('.product-detail-tabs');
    expect(cssText).toContain('.source-url-value');
    expect(cssText).toContain('grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr))');
    expect(cssText).not.toContain('grid-template-columns: repeat(5, minmax(0, 1fr))');
    expect(cssText).toContain('aspect-ratio: 1 / 1');
    expect(cssText).toContain('overflow: hidden');
    expect(cssText).toContain('object-fit: cover');
  });

  it('removes the Silk runtime and its rendering dependencies', () => {
    expect(appSource).not.toContain('Silk');
    expect(cssText).not.toContain('silk-background');
    expect(packageSource).not.toContain('@react-three/fiber');
    expect(packageSource).not.toContain('"three"');
  });

  it('normalizes legacy naive API timestamps as UTC and formats them in browser local time', () => {
    expect(dateTimeSource).toContain("`${raw}Z`");
    expect(dateTimeSource).toContain("toLocaleString('zh-CN'");
    expect(dateTimeSource).toContain('hour12: false');
    expect(productDetailSource).not.toContain("formatLocalDateTime(product.last_seen_at)");
    expect(dashboardSource).toContain('formatLocalDateTime(');
    expect(changesSource).toContain('formatLocalDateTime(');
  });

  it('renders dashboard from real product API and no longer includes fake business names', async () => {
    mockProductApi([apiProduct]);
    renderAt('/');

    expect(await screen.findByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    expect(screen.getByLabelText('商品总数 1')).toBeInTheDocument();
    expect(screen.getByLabelText('历史记录 1')).toBeInTheDocument();
    expect(screen.getByLabelText('图片总数 2')).toBeInTheDocument();
    expect(screen.getByText('暂无调整记录')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('便携式直播补光灯套餐');
    expect(document.body.textContent).not.toContain('蓝海数码配件旗舰店');
  });

  it('keeps dashboard change covers inside a fixed thumbnail frame', async () => {
    mockProductApi([apiProduct], [], [apiChange]);
    renderAt('/');

    const cover = await screen.findByRole('img', { name: /封面/ });
    expect(cover).toHaveAttribute('src', apiProduct.cover_image_url);
    expect(cover.closest('.priority-change-cover')).toBeInTheDocument();
    expect(cssRule('.priority-change-cover')).toContain('width: 42px');
    expect(cssRule('.priority-change-cover')).toContain('height: 42px');
    expect(cssRule('.priority-change-cover')).toContain('overflow: hidden');
    expect(cssRule('.priority-change-cover img')).toContain('object-fit: cover');
    expect(cssRule('.priority-change-cover img')).toContain('min-height: 0');
    expect(cssRule('.priority-change-cover img')).toContain('max-height: 100%');
  });

  it('renders dashboard API errors as empty-safe error state', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ detail: 'offline' }, 503)));
    renderAt('/');

    expect(await screen.findByText('商品读取失败')).toBeInTheDocument();
    expect(screen.getAllByText(/工作台数据读取失败/).length).toBeGreaterThan(0);
  });

  it('shows only the four v0.1 modules in navigation', async () => {
    mockProductApi([]);
    renderAt('/');

    await screen.findByText('暂无商品');
    const navigation = screen.getByRole('navigation', { name: '主导航' });
    expect(navigation).toHaveTextContent('数据总览');
    expect(navigation).toHaveTextContent('监控商品');
    expect(navigation).toHaveTextContent('近期调整');
    expect(navigation).toHaveTextContent('采集任务');
    expect(navigation).not.toHaveTextContent('店铺监控');
    expect(navigation).not.toHaveTextContent('通知中心');
    expect(navigation).not.toHaveTextContent('系统设置');
    expect(screen.queryByText('演示账户')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '添加监控店铺' })).not.toBeInTheDocument();
  });

  it('keeps changes and tasks as real first-release empty states without fake business data', async () => {
    mockProductApi([]);
    const changes = renderAt('/changes');
    expect(await screen.findByText('暂无调整记录')).toBeInTheDocument();
    expect(screen.queryByText(/价格趋势|库存趋势|主图版本发生变化/)).not.toBeInTheDocument();
    changes.unmount();

    const tasks = renderAt('/tasks');
    expect(await screen.findByText('暂无采集任务')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('TASK-');
    tasks.unmount();
  });

  it('renders the real task queue with safe fields and requeue action', async () => {
    const user = userEvent.setup();
    mockProductApi([], [], [], [apiTask]);
    renderAt('/tasks');

    expect(await screen.findByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    expect(screen.getAllByText('暂时失败，可重新入队').length).toBeGreaterThan(0);
    expect(screen.getByText('淘宝商品检查')).toBeInTheDocument();
    expect(screen.getByText('商品数据 + 主图、详情图')).toBeInTheDocument();
    expect(screen.getByText(/网络暂时不可用/)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('lease-token');
    expect(document.body.textContent).not.toContain('opaque-local-lease');

    await user.click(screen.getByRole('button', { name: '重新入队' }));
    expect((await screen.findAllByText('待执行')).length).toBeGreaterThan(0);
  });

  it('distinguishes temporary task failures from customer action requirements', async () => {
    const blockedTask = {
      ...apiTask,
      id: 32,
      status: 'BLOCKED',
      last_error_code: 'LOGIN_REQUIRED',
      last_error_message: '需要登录淘宝后重试',
    };
    mockProductApi([], [], [], [{ ...apiTask, status: 'RETRYABLE_FAILED' }, blockedTask]);
    renderAt('/tasks');

    expect((await screen.findAllByText('暂时失败，可重新入队')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('需要登录淘宝后重试').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: '重新入队' })).toHaveLength(2);
  });

  it('creates a manual collection task from a monitored product without opening the source page', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockProductApi();
    renderAt('/products/1');
    await screen.findByText(/当前可见商品字段/);

    await user.click(screen.getByRole('button', { name: '立即检查' }));

    expect(await screen.findByText('已加入检查队列，稍后处理')).toBeInTheDocument();
    expect(fetchSpy.mock.calls.some(([input, init]) => String(input).includes('/collection-tasks') && init?.method === 'POST')).toBe(true);
  });

  it('shows queue state before monitoring state and removes redundant receipt metadata', async () => {
    mockProductApi([{ ...apiProduct, collection_task: pendingCollectionTask }]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    expect(screen.getAllByText('检查队列中').length).toBeGreaterThan(0);
    expect(screen.queryByText('当前状态：监控中')).not.toBeInTheDocument();
    expect(screen.queryByText(/最近接收：/)).not.toBeInTheDocument();
    expect(screen.queryByText(/当前状态形成于：/)).not.toBeInTheDocument();
  });

  it('distinguishes a queued task from a task currently being executed', async () => {
    mockProductApi([{ ...apiProduct, collection_task: leasedCollectionTask }]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    expect(screen.getAllByText('正在执行').length).toBeGreaterThan(0);
    expect(screen.queryByText('当前状态：检查队列中')).not.toBeInTheDocument();
  });

  it('shows the latest completed collection date', async () => {
    mockProductApi([{ ...apiProduct, collection_task: completedCollectionTask }]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    expect(screen.getAllByText(/已完成（最后日期：/).length).toBeGreaterThan(0);
  });

  it('shows the blocked login action on product detail instead of a generic retry failure', async () => {
    mockProductApi([{ ...apiProduct, collection_task: blockedLoginCollectionTask }]);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    expect(screen.getByText('当前状态：需要登录淘宝后重试')).toBeInTheDocument();
    expect(screen.queryByText('当前状态：检查失败，可重试')).not.toBeInTheDocument();
  });

  it('does not add a duplicate task while the product is already queued', async () => {
    const user = userEvent.setup();
    mockProductApi([{ ...apiProduct, collection_task: pendingCollectionTask }], [], [], [], false);
    renderAt('/products/1');

    await screen.findByText(/当前可见商品字段/);
    await user.click(screen.getByRole('button', { name: '立即检查' }));
    expect(await screen.findByText('该商品已在检查队列中，无需重复添加')).toBeInTheDocument();
  });

  it('renders real change center events from the backend API and links to product detail', async () => {
    mockProductApi([apiProduct], [], [apiChange]);
    renderAt('/changes');

    expect(await screen.findByText('当前价变化')).toBeInTheDocument();
    expect(screen.getByText('¥99.00 → ¥95.00')).toBeInTheDocument();
    expect(screen.getByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ANON_LOCAL_RECEIVER_SAMPLE 商品标题/ })).toHaveAttribute('href', '/products/1');
    expect(screen.queryByText(/价格趋势|库存趋势|主图版本发生变化/)).not.toBeInTheDocument();
  });

  it('renders image-added change center events as local thumbnails without exposing the content path', async () => {
    mockProductApi([apiProduct], [], [apiImageChange]);
    renderAt('/changes');

    const imagePreview = await screen.findByRole('img', { name: '新增图片缩略图' });
    expect(imagePreview.querySelector('img')).toHaveAttribute('src', apiImageChange.new_value);
    expect(document.querySelector('.change-table-image')).toHaveTextContent('新增图片');
    expect(screen.queryByText(apiImageChange.new_value as string)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain(apiImageChange.new_value as string);
  });

  it('renders unknown-context changes without presenting them as price movement', async () => {
    mockProductApi([apiProduct], [], [apiVisibleTextChange]);
    renderAt('/changes');

    expect(await screen.findByText('可见文本变化')).toBeInTheDocument();
    expect(screen.getByText('检测到页面变化，暂无法判断价格涨跌')).toBeInTheDocument();
    const changeCard = document.querySelector('.change-card');
    expect(changeCard?.textContent).not.toContain('当前价变化');
    expect(changeCard?.textContent).not.toMatch(/涨价|降价/);
  });

  it('creates a manual Taobao monitoring task from the add dialog', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockProductApi([]);
    renderAt('/products');

    await user.click(screen.getByRole('button', { name: /添加监控商品/ }));
    expect(screen.getByRole('dialog', { name: '添加监控商品' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '添加并创建任务' })).toBeEnabled();
    const targetUrl = 'https://item.taobao.com/item.htm?id=12345678901&skuId=9001#detail';
    await user.type(screen.getByLabelText('商品链接'), targetUrl);
    await user.click(screen.getByRole('button', { name: '添加并创建任务' }));
    expect(await screen.findByRole('heading', { name: '采集任务', level: 1 })).toBeInTheDocument();
    const request = fetchSpy.mock.calls.find(([input, init]) => String(input).includes('/products/monitoring-links') && init?.method === 'POST');
    expect(request?.[1]?.body).toBe(JSON.stringify({ target_url: targetUrl }));
  });

  it('redirects retired customer routes to the supported workspace', async () => {
    const hiddenRoutes = [
      '/login',
      '/login/legacy',
      '/stores',
      '/stores/demo-store-001',
      '/notifications',
      '/notifications/legacy',
      '/settings',
      '/settings/legacy',
      '/account',
      '/account/legacy',
    ];

    for (const route of hiddenRoutes) {
      mockProductApi([]);
      const view = renderAt(route);
      expect(await screen.findByRole('heading', { name: '数据总览', level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole('main', { name: '演示登录页面' })).not.toBeInTheDocument();
      expect(screen.queryByText('店铺详情正在准备中')).not.toBeInTheDocument();
      expect(screen.queryByText('暂无通知')).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it('removes production mock imports while keeping test fixtures separate', () => {
    for (const source of [dashboardSource, changesSource, tasksSource, topbarSource, productDetailSource]) {
      expect(source).not.toContain('mocks/demoData');
      expect(source).not.toContain('demoProducts');
      expect(source).not.toContain('demoChanges');
      expect(source).not.toContain('demoStores');
      expect(source).not.toContain('demoTasks');
      expect(source).not.toContain('demoNotifications');
      expect(source).not.toContain('demoCollectors');
    }
    expect(productDetailSource).not.toContain("startsWith('demo-')");
    expect(productsApiSource).not.toMatch(/img\.alicdn\.com|taobao\.com\/img|jd\.com\/img|tmall\.com\/img/);
    expect(appSource).not.toMatch(/LoginPage|AccountPage|StoresPage|StoreDetailPage|NotificationsPage|SettingsPage|DemoAuthProvider|RequireDemoAuth/);
  });

  it('treats demo product routes as invalid backend ids instead of rendering mock product pages', () => {
    renderAt('/products/demo-001');

    expect(screen.getByText('商品 ID 无效')).toBeInTheDocument();
    expect(screen.queryByText('纵轴：价格（元）')).not.toBeInTheDocument();
  });

  it('keeps mobile menu behavior without desktop drawer regression', async () => {
    const user = userEvent.setup();
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    mockProductApi([]);
    renderAt('/');
    const menuButton = await screen.findByRole('button', { name: '菜单' });
    await user.click(menuButton);
    expect(screen.getByLabelText('移动端菜单')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '关闭菜单' }));
    expect(screen.queryByLabelText('移动端菜单')).not.toBeInTheDocument();

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  });
});
