import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { defaultDemoUser } from '../src/auth/DemoAuthContext';
import { demoProducts, demoStoreEvents, demoStores } from '../src/mocks/demoData';
import type { UiDemoStoreScan } from '../src/types/ui';
import { calculateComparison } from '../src/utils/comparison';
import {
  FALLBACK_PRODUCT_ACCENT,
  clearProductAccentCacheForTests,
  extractDominantColorFromImage,
  normalizeProductAccent,
  productAccentStyle,
  productAccentCacheSizeForTests,
} from '../src/utils/productAccent';

const cssText = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8').replace(/\r\n/g, '\n');
const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const silkSource = readFileSync(resolve(process.cwd(), 'src/components/Silk.tsx'), 'utf8');
const silkBackgroundSource = readFileSync(resolve(process.cwd(), 'src/components/SilkBackground.tsx'), 'utf8');
const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

function cssRule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return cssText.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
}

function renderAt(route = '/', options: { authed?: boolean } = {}) {
  const { authed = true } = options;
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App initialUser={authed ? defaultDemoUser : null} />
    </MemoryRouter>,
  );
}

const apiSnapshot = {
  id: 1,
  schema_version: 'taobao-visible-product.v1',
  selector_contract_version: 'taobao-selector-contract.v1',
  source_captured_at: '2026-08-14T01:02:03+08:00',
  server_received_at: '2026-08-14T01:03:00+08:00',
  payload_sha256: 'abc123def4567890',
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

const apiProduct = {
  id: 1,
  platform: 'TAOBAO',
  external_product_id: '12345678901',
  canonical_url: 'https://item.taobao.com/item.htm?id=12345678901',
  first_seen_at: '2026-08-14T01:03:00+08:00',
  last_seen_at: '2026-08-14T01:03:00+08:00',
  snapshot_count: 1,
  latest_snapshot: apiSnapshot,
};

function jsonResponse(payload: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

function mockProductApi(items = [apiProduct]) {
  const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/products/1/snapshots')) {
      return jsonResponse({ product_id: 1, items: [apiSnapshot], total: 1 });
    }
    if (url.includes('/api/v1/products/1')) {
      return jsonResponse(apiProduct);
    }
    if (url.includes('/api/v1/products')) {
      return jsonResponse({ items, page: 1, page_size: 100, total: items.length });
    }
    return jsonResponse({ detail: 'not found' }, 404);
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

function scan(id: string, completeness: UiDemoStoreScan['completeness'], newProducts: number | null): UiDemoStoreScan {
  return {
    id,
    scannedAt: id,
    completeness,
    totalProducts: 10,
    newProducts,
    suspectedRemoved: 0,
    confirmedRemoved: 0,
    outOfStock: 0,
    restocked: 0,
    note: completeness === '完整' ? '完整目录扫描' : '当日无可靠结论',
  };
}

describe('M4 C1R application color client shell', () => {
  it('redirects unauthenticated users to the demo login page', () => {
    renderAt('/', { authed: false });

    expect(screen.getByRole('main', { name: '演示登录页面' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '登录' })).toBeInTheDocument();
    expect(screen.getByText(/本机后台演示入口/)).toBeInTheDocument();
    expect(screen.getByText(/不发送网络请求，不保存浏览器登录态/)).toBeInTheDocument();
  });

  it('enters the demo system directly with prefilled credentials', async () => {
    const user = userEvent.setup();
    renderAt('/', { authed: false });

    await user.click(screen.getByRole('button', { name: '进入演示系统' }));

    expect(screen.getByRole('heading', { name: '数据总览' })).toBeInTheDocument();
  });
  it('prefills demo credentials, validates when cleared, toggles password display, and returns to deep links after login', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    const cookieGetter = vi.spyOn(Document.prototype, 'cookie', 'get');
    const cookieSetter = vi.spyOn(Document.prototype, 'cookie', 'set');
    vi.stubGlobal('fetch', fetchSpy);
    renderAt('/products/demo-001', { authed: false });

    expect(screen.getByLabelText('账号')).toHaveValue('demo-user@012.local');
    expect(screen.getByLabelText('密码')).toHaveValue('demo-pass');
    await user.clear(screen.getByLabelText('账号'));
    await user.clear(screen.getByLabelText('密码'));
    await user.click(screen.getByRole('button', { name: '进入演示系统' }));
    expect(screen.getByText('请输入演示账号。')).toBeInTheDocument();
    expect(screen.getByText('请输入演示密码。')).toBeInTheDocument();

    await user.type(screen.getByLabelText('账号'), 'reviewer@012.local');
    const password = screen.getByLabelText('密码') as HTMLInputElement;
    expect(password.type).toBe('password');
    await user.click(screen.getByRole('button', { name: '显示密码' }));
    expect(password.type).toBe('text');
    await user.type(password, 'demo-pass');
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(cookieGetter).not.toHaveBeenCalled();
    expect(cookieSetter).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    cookieGetter.mockRestore();
    cookieSetter.mockRestore();
  });

  it('renders the persistent editorial sidebar, normal content flow, and silk background', () => {
    renderAt('/');

    expect(screen.getByRole('main', { name: '主内容区' })).toBeInTheDocument();
    expect(screen.getByLabelText('后台常驻菜单')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '已浏览模块导航' })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('已浏览模块');
    expect(screen.queryByRole('button', { name: '菜单' })).not.toBeInTheDocument();
    const silk = screen.getByTestId('silk-background');
    expect(silk).toHaveAttribute('aria-hidden', 'true');
    expect(cssRule('.silk-background')).toContain('position: fixed');
    expect(cssRule('.silk-background')).toContain('pointer-events: none');
    const flow = screen.getByTestId('content-flow-sections');
    expect(flow).toBeInTheDocument();
    const sections = Array.from(flow.querySelectorAll('.flow-section')) as HTMLElement[];
    expect(sections.map((item) => item.id)).toEqual([
      'dashboard-overview',
      'dashboard-store-dynamic',
      'dashboard-priority',
      'dashboard-attention',
      'dashboard-collectors',
      'dashboard-latest',
      'dashboard-store-events',
    ]);
    expect(sections[0].querySelector('.kpi-grid')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-stack-item="true"]')).toHaveLength(0);
    expect(cssText).toContain('--primary: #4F6BED');
    expect(cssText).toContain('--secondary: #7557D9');
    expect(cssText).not.toContain('--black: #000000');
    expect(cssText).toContain('--paper: #ffffff');
    expect(cssText).toContain('--sidebar-width: 292px');
    expect(cssText).not.toContain('--section-stack-width');
    expect(cssText).toContain('--motion-fast: 160ms');
  });

  it('keeps desktop navigation persistent and opens the drawer only in mobile mode', async () => {
    const user = userEvent.setup();
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 760px)',
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { unmount } = renderAt('/');
    const menuButton = await screen.findByRole('button', { name: '菜单' });
    expect(screen.queryByLabelText('后台常驻菜单')).not.toBeInTheDocument();
    await user.click(menuButton);
    expect(screen.getByLabelText('移动端菜单')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '关闭菜单' }));
    expect(screen.queryByLabelText('移动端菜单')).not.toBeInTheDocument();

    unmount();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  });

  it('defines dashboard KPI grid contracts for desktop, tablet, small screen, and phone', () => {
    expect(cssText).toContain('.store-dashboard-grid');
    expect(cssRule('.store-dashboard-grid')).toContain('grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));');
    expect(cssText).toMatch(/@media \(max-width: 1180px\)[\s\S]*\.store-dashboard-grid[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(cssText).toMatch(/@media \(max-width: 760px\)[\s\S]*\.store-dashboard-grid[\s\S]*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(cssText).toMatch(/@media \(max-width: 520px\)[\s\S]*\.store-dashboard-grid[\s\S]*grid-template-columns: 1fr/);
  });

  it('keeps the current persistent menu route visually identifiable', () => {
    renderAt('/changes');

    const active = screen.getByRole('button', { name: /变化中心\s*04/ });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveClass('active');
  });

  it('defines persistent sidebar, flow sections, motion, and reduced-motion rules without drawer width animation', () => {
    expect(cssText).toContain('.editorial-sidebar');
    expect(cssText).toContain('.flow-sections');
    expect(cssText).toContain('.flow-section');
    expect(cssText).not.toContain('.scroll-stack');
    expect(cssText).not.toContain('.scroll-stack-item');
    expect(cssText).not.toContain('.scroll-stack-handle');
    expect(cssText).toContain('.silk-background');
    expect(cssText).toContain('prefers-reduced-motion: reduce');
    expect(cssText).toContain('transition: none !important');
    expect(cssText).toContain('transition-duration: 0s !important');
    expect(cssText).not.toContain('transform: translateX(5px)');
    expect(cssRule('.editorial-nav-list')).toContain('overflow-x: clip');
    expect(cssRule('.flow-section')).not.toContain('position: sticky');
    expect(cssRule('.flow-section')).not.toContain('transform-origin');
    expect(cssRule('.flow-section')).toContain('scroll-margin-top: var(--sticky-scroll-offset)');
    expect(cssText).not.toContain('.section-stack-trail');
    expect(cssText).not.toContain('.section-stack-card');
    expect(cssText).not.toContain('.sidebar-current-card');
    expect(cssText).not.toContain('width: 270px');
    expect(cssText).not.toContain('editorial-menu-overlay');
  });

  it('keeps app colors and horizontal overflow boundaries application-safe', () => {
    expect(cssText).toContain('--primary: #4F6BED');
    expect(cssText).toContain('--secondary: #7557D9');
    expect(cssText).toContain('--bg: #F5F7FF');
    expect(cssText).not.toContain('#000000');
    expect(cssText).not.toContain('100vw');
    expect(cssRule('body')).toContain('overflow-x: clip');
    expect(cssRule('.app-shell')).toContain('grid-template-columns: var(--sidebar-width) minmax(0, 1fr)');
    expect(cssRule('.app-main')).toContain('width: min(100%, var(--app-max-width))');
    expect(cssRule('.app-main')).toContain('max-width: var(--app-max-width)');
    expect(cssRule('.content-area')).toContain('max-width: none');
    expect(cssRule('.primary-button')).toContain('linear-gradient(135deg, var(--primary), var(--secondary))');
    expect(cssRule('.primary-button')).not.toContain('#000000');
    expect(cssRule('.table-wrap')).toContain('overflow-x: auto');
    expect(cssText).toContain('--app-max-width: 1680px');
    expect(cssText).toMatch(/@media \(min-width: 1440px\)[\s\S]*\.context-layout[\s\S]*minmax\(0, 1fr\) minmax\(300px, 360px\)/);
  });

  it('keeps the ReactBits Silk shader local, route-configured, inaccessible, and fallback-safe', () => {
    renderAt('/');

    expect(packageJson.dependencies.three).toBeDefined();
    expect(packageJson.dependencies['@react-three/fiber']).toBeDefined();
    expect(packageJson.devDependencies['@types/three']).toBeDefined();
    expect(silkSource).toContain('float pattern = 0.6 +');
    expect(silkSource).toContain('noise(gl_FragCoord.xy)');
    expect(silkSource).toContain('dpr={[1, 1.5]}');
    expect(silkSource).toContain("frameloop={paused ? 'demand' : 'always'}");
    expect(silkSource).toContain('speed = 0.35');
    expect(silkSource).toContain('scale = 1');
    expect(silkSource).toContain("color = '#D8DFFF'");
    expect(silkSource).toContain('noiseIntensity = 0.2');
    expect(silkSource).toContain('SILK_UNIFORM_SMOOTHING');
    expect(silkSource).toContain('Math.exp');
    expect(silkSource).toContain('.lerp(');
    expect(silkSource).toContain('SILK_TIME_FACTOR * delta');
    expect(silkSource).not.toContain('0.68 * delta');
    expect(silkSource).not.toContain('#5227FF');
    expect(silkSource).not.toContain('speed = 0.8');
    expect(silkSource).not.toContain("color = '#E8E8E4'");
    expect(silkSource).not.toContain('speed = 5');
    expect(silkSource).not.toContain('noiseIntensity = 1.5');
    expect(silkBackgroundSource).toContain("export type SilkPresentationMode = 'login' | 'app'");
    expect(silkBackgroundSource).toContain('SILK_PRESENTATION_CONFIGS');
    expect(silkBackgroundSource).toContain('speed: 0.35');
    expect(silkBackgroundSource).toContain('speed: 0.18');
    expect(silkBackgroundSource).toContain('rotation: 0');
    expect(silkBackgroundSource).not.toContain('speed={3}');
    expect(silkBackgroundSource).toContain('prefers-reduced-motion: reduce');
    expect(silkBackgroundSource).toContain('visibilitychange');
    expect(silkBackgroundSource).toContain('silk-static-fallback');
    expect(document.querySelectorAll('.silk-background')).toHaveLength(1);
    expect(cssRule('.silk-background')).toContain('pointer-events: none');
    expect(cssRule('.silk-background::after')).toContain('pointer-events: none');
  });

  it('mounts one route-aware Silk background on login and authenticated routes', () => {
    const login = renderAt('/login', { authed: false });
    const loginSilk = screen.getByTestId('silk-background');
    expect(loginSilk).toBeInTheDocument();
    expect(loginSilk).toHaveAttribute('data-mode', 'login');
    expect(loginSilk).toHaveAttribute('data-speed', '0.35');
    expect(document.querySelectorAll('.silk-background')).toHaveLength(1);
    expect(document.querySelectorAll('.silk-canvas-layer')).toHaveLength(1);
    expect(cssRule('.silk-background')).toContain('position: fixed');
    expect(cssRule('.silk-background')).toContain('inset: 0');
    expect(cssRule('.silk-background')).toContain('pointer-events: none');
    expect(cssRule(".silk-background[data-mode='login'] .silk-canvas-layer")).toContain('filter: none');
    expect(cssRule(".silk-background[data-mode='app'] .silk-canvas-layer")).toContain('filter: none');
    expect(cssRule(".silk-background[data-mode='login']::after")).toContain('rgba(255, 255, 255, 0.18)');
    expect(cssRule(".silk-background[data-mode='app']::after")).toContain('rgba(245, 247, 255, 0.3)');
    expect(cssRule('.login-screen')).toContain('place-items: center');
    expect(cssRule('.login-panel')).toContain('width: min(100%, 448px)');
    expect(cssRule('.login-panel')).toContain('background: var(--paper)');
    expect(cssRule('.login-panel')).not.toMatch(/backdrop-filter|rgba\(255, 255, 255, 0\.[0-9]+\)/);
    expect(document.querySelector('.login-brand')).toBeNull();
    expect(screen.queryByText('电商情报看板')).not.toBeInTheDocument();
    login.unmount();

    renderAt('/');
    const appSilk = screen.getByTestId('silk-background');
    expect(appSilk).toHaveAttribute('data-mode', 'app');
    expect(appSilk).toHaveAttribute('data-speed', '0.18');
    expect(document.querySelectorAll('.silk-background')).toHaveLength(1);
    expect(screen.getByLabelText('演示数据提示')).toHaveTextContent('演示数据');
  });

  it('keeps Silk mounted outside routes and switches modes through auth state', async () => {
    const user = userEvent.setup();
    renderAt('/products/demo-001', { authed: false });

    const loginSilk = screen.getByTestId('silk-background');
    expect(loginSilk).toHaveAttribute('data-mode', 'login');
    expect(appSource).toContain('<RoutedSilkBackground />');
    expect(appSource.indexOf('<RoutedSilkBackground />')).toBeLessThan(appSource.indexOf('<Routes>'));
    expect(appSource).not.toContain('<SilkBackground key=');
    expect(appSource).not.toContain('<SilkBackground />');

    await user.click(screen.getByRole('button', { name: '进入演示系统' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument());
    expect(screen.getByTestId('silk-background')).toBe(loginSilk);
    expect(loginSilk).toHaveAttribute('data-mode', 'app');

    await user.click(screen.getByRole('button', { name: /林亦然/ }));
    await user.click(screen.getByRole('menuitem', { name: '退出演示登录' }));
    expect(screen.getByRole('main', { name: '演示登录页面' })).toBeInTheDocument();
    expect(screen.getByTestId('silk-background')).toBe(loginSilk);
    expect(loginSilk).toHaveAttribute('data-mode', 'login');
  });

  it('keeps foreground layout containers sharp while app mode softens only the Silk layer', () => {
    expect(cssRule('.app-shell')).not.toMatch(/filter:\s*blur/i);
    expect(cssRule('.app-main')).not.toMatch(/filter:\s*blur/i);
    expect(cssRule('.content-area')).not.toMatch(/filter:\s*blur/i);
    expect(cssRule('.login-screen')).not.toMatch(/filter:\s*blur|backdrop-filter:\s*blur/i);
    expect(cssRule('.flow-section')).not.toMatch(/filter:\s*blur|backdrop-filter:\s*blur/i);
    expect(cssRule('.chart-plot')).not.toMatch(/filter:\s*blur|backdrop-filter:\s*blur/i);
    expect(cssRule('.silk-canvas-layer')).toContain('pointer-events: none');
    expect(cssRule('.silk-canvas-layer')).toContain('transition:');
    expect(cssRule(".silk-background[data-mode='app'] .silk-canvas-layer")).toMatch(/filter:\s*none/);
  });

  it('applies per-product accent variables only to product-owned UI surfaces', () => {
    const accentStyles = demoProducts.map((product) => productAccentStyle(product.visual) as Record<string, string>);
    expect(new Set(accentStyles.map((style) => style['--product-accent'])).size).toBeGreaterThanOrEqual(5);
    expect(accentStyles[0]['--product-accent-rgb']).toMatch(/^\d+ \d+ \d+$/);
    expect(productAccentStyle(undefined) as Record<string, string>).toMatchObject({ '--product-accent': FALLBACK_PRODUCT_ACCENT });

    renderAt('/products/demo-001');
    const productHero = document.querySelector('.product-accent-surface') as HTMLElement;
    expect(productHero).toBeInTheDocument();
    expect(productHero.style.getPropertyValue('--product-accent')).toBeTruthy();
    expect(document.querySelector('.store-name-cell[data-product-accent-id]')).toBeNull();
    expect(cssRule('.status-badge-red')).not.toContain('product-accent');
  });

  it('normalizes extreme product colors and caches safe canvas fallback results in memory', () => {
    clearProductAccentCacheForTests();
    expect(normalizeProductAccent('#FFFFFF')).not.toBe('#FFFFFF');
    expect(normalizeProductAccent('#000000')).not.toBe('#000000');
    expect(normalizeProductAccent('#FF0000')).not.toBe('#FF0000');

    const canvas = document.createElement('canvas');
    expect(extractDominantColorFromImage(canvas, 'empty-canvas')).toBe(FALLBACK_PRODUCT_ACCENT);
    expect(productAccentCacheSizeForTests()).toBe(1);
    expect(extractDominantColorFromImage(canvas, 'empty-canvas')).toBe(FALLBACK_PRODUCT_ACCENT);
    expect(productAccentCacheSizeForTests()).toBe(1);
    expect(readFileSync(resolve(process.cwd(), 'src/utils/productAccent.ts'), 'utf8')).not.toMatch(/localStorage|sessionStorage|fetch\(/);
  });

  it('keeps store detail sections 01-08 as direct normal-flow cards without stack runway', () => {
    renderAt('/stores/demo-store-001');

    const flow = screen.getByTestId('content-flow-sections');
    const sections = Array.from(flow.querySelectorAll('.flow-section')) as HTMLElement[];
    expect(sections.map((item) => item.id)).toEqual([
      'store-detail-overview',
      'store-detail-scan',
      'store-detail-metrics',
      'store-detail-trends',
      'store-detail-summary',
      'store-detail-timeline',
      'store-detail-directory',
      'store-detail-pending',
    ]);
    expect(flow.querySelector('[data-stack-runway="true"]')).toBeNull();
    expect(existsSync(resolve(process.cwd(), 'src/components/ScrollStack.tsx'))).toBe(false);
    expect(cssText).not.toMatch(/20vh|30vh|--stack-start-offset: 150px|top: min\(/);
  });
  it('shows each route title once and removes the M1-UI label', () => {
    const routes = [
      ['/', '数据总览'],
      ['/stores', '店铺监控'],
      ['/stores/demo-store-001', '店铺详情'],
      ['/products', '监控商品'],
      ['/products/demo-001', '商品详情'],
      ['/changes', '变化中心'],
      ['/tasks', '采集任务'],
      ['/notifications', '通知中心'],
      ['/settings', '系统设置'],
      ['/account', '演示账户'],
      ['/unknown', '页面未找到'],
    ] as const;

    for (const [route, title] of routes) {
      const { unmount } = renderAt(route);
      expect(screen.getAllByRole('heading', { name: title })).toHaveLength(1);
      expect(document.body.textContent).not.toContain('M1-UI');
      unmount();
    }
  });

  it('keeps one global demo-data notice on each route', () => {
    for (const route of ['/', '/stores', '/products', '/changes', '/tasks', '/notifications', '/settings']) {
      const { unmount } = renderAt(route);
      expect(screen.getAllByLabelText('演示数据提示')).toHaveLength(1);
      unmount();
    }
  });

  it('uses context-specific topbar actions', () => {
    const stores = renderAt('/stores');
    expect(screen.getByRole('button', { name: '添加监控店铺' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '添加监控商品' })).not.toBeInTheDocument();
    stores.unmount();

    const products = renderAt('/products');
    expect(screen.getByRole('button', { name: '添加监控商品' })).toBeInTheDocument();
    products.unmount();

    const settings = renderAt('/settings');
    expect(screen.queryByRole('button', { name: /添加监控/ })).not.toBeInTheDocument();
    settings.unmount();
  });

  it('does not show unsupported platform copy anywhere in the mock shell', () => {
    for (const route of ['/', '/stores', '/products', '/changes']) {
      const { unmount } = renderAt(route);
      expect(document.body.textContent).not.toContain('拼' + '多' + '多');
      unmount();
    }
  });

  it('calculates store comparison windows, incomplete exclusions, zero baselines, and insufficient data', () => {
    const yesterday = calculateComparison(demoStores[0].scans, 'newProducts', 'yesterday');
    expect(yesterday.baselineLabel).toBe('昨日');
    expect(yesterday.status).toBe('ok');

    const avg3 = calculateComparison(demoStores[0].scans, 'newProducts', 'avg3');
    expect(avg3.baselineLabel).toBe('前3日平均');
    expect(avg3.status).toBe('ok');

    const incompleteWindow = [scan('D-3', '完整', 2), scan('D-2', '不完整', null), scan('D-1', '完整', 4), scan('D', '完整', 8)];
    expect(calculateComparison(incompleteWindow, 'newProducts', 'avg3').message).toBe('对比数据不足');

    const zeroBaseline = [scan('D-1', '完整', 0), scan('D', '完整', 4)];
    expect(calculateComparison(zeroBaseline, 'newProducts', 'yesterday').message).toBe('较基准新增 4');
    expect(calculateComparison(zeroBaseline, 'newProducts', 'yesterday').percent).toBeNull();

    const insufficient = [scan('D', '完整', 1)];
    expect(calculateComparison(insufficient, 'newProducts', 'yesterday').message).toBe('对比数据不足');
  });

  it('keeps store filters closed by default and opens with label without zero count', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '筛选' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '筛选 0' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '筛选' }));
    expect(screen.getByRole('dialog', { name: '筛选面板' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
  });

  it('closes store filters on outside click without clearing applied tags', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getByRole('button', { name: '筛选' }));
    const panel = screen.getByRole('dialog', { name: '筛选面板' });
    await user.selectOptions(within(panel).getByLabelText('平台'), '京东');
    await user.click(within(panel).getByRole('button', { name: '应用筛选' }));

    expect(screen.getByText('平台：京东 ×')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '筛选 1' }));
    await user.click(document.body);
    expect(screen.getByText('平台：京东 ×')).toBeInTheDocument();
  });

  it('filters stores with local URL-backed search', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.type(screen.getByLabelText('搜索店铺名称或链接'), '晨光');

    expect(screen.getByText('晨光家电专营店')).toBeInTheDocument();
    expect(screen.queryByText('蓝海数码配件旗舰店')).not.toBeInTheDocument();
  });

  it('shows store summary scope, units, involved-store counts, and baseline switching', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.getByText('全部监控店铺 · 今日动态')).toBeInTheDocument();
    expect(screen.getByText(/统计范围：4家监控店铺｜今日完成有效扫描3家｜截至11:36/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /新发现商品 6件 涉及1家店铺/ })).toBeInTheDocument();
    expect(screen.getAllByText(/前3日平均/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: '较昨日' }));
    expect(screen.getAllByText(/昨日/).length).toBeGreaterThan(0);
  });

  it('drills into a store summary card and can cancel the shortcut filter', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getByRole('button', { name: /新发现商品 6件 涉及1家店铺/ }));
    expect(screen.getByLabelText('新发现商品明细')).toBeInTheDocument();
    expect(screen.getByText('今日新发现商品明细')).toBeInTheDocument();
    expect(screen.getByText('便携式直播补光灯套餐')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '查看商品' })).toHaveAttribute('href', '/products/demo-001');

    await user.click(screen.getByRole('button', { name: /新发现商品 6件 涉及1家店铺/ }));
    expect(screen.queryByLabelText('新发现商品明细')).not.toBeInTheDocument();
  });

  it('opens status help as a secondary drawer', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.queryByRole('dialog', { name: '状态说明' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '状态说明' }));
    expect(screen.getByRole('dialog', { name: '状态说明' })).toBeInTheDocument();
    expect(screen.getByText('扫描结果')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '状态说明' })).not.toBeInTheDocument();
  });

  it('store detail has a return link and non-duplicated trend title', async () => {
    const user = userEvent.setup();
    renderAt('/stores/demo-store-001?q=晨光&compare=avg7');

    expect(screen.getByRole('link', { name: '返回店铺列表' })).toHaveAttribute('href', '/stores?q=晨光&compare=avg7');
    expect(screen.getByRole('heading', { name: '店铺详情' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '蓝海数码配件旗舰店 · 每日变化趋势' })).toBeInTheDocument();
    expect(screen.queryByText(/蓝海数码配件旗舰店 · 每日变化事件数量/)).not.toBeInTheDocument();
    expect(screen.getByText('纵轴：变化事件数（条/日）')).toBeInTheDocument();
    expect(document.querySelector('.chart-plot')).toHaveAttribute('data-zero-baseline', 'true');
    const tickValues = Array.from(document.querySelectorAll('.chart-tick'))
      .map((item) => item.textContent ?? '')
      .filter((text) => /^-?\d+$/.test(text));
    expect(tickValues.some((text) => text.startsWith('-'))).toBe(false);
    expect(cssText).toMatch(/\.segmented-control,\s*\.metric-tab-row[\s\S]*white-space: nowrap/);

    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 新发现/)).toBeInTheDocument();
  });

  it('store trend legend keeps one visible series, changes summaries, and marks incomplete scans as null', async () => {
    const user = userEvent.setup();
    renderAt('/stores/demo-store-001');

    expect(screen.getByText('当日事件记录数：14条/日')).toBeInTheDocument();
    expect(screen.getAllByText('新发现 6条/日').length).toBeGreaterThan(0);
    const legend = screen.getByLabelText('趋势图图例');
    const buttons = within(legend).getAllByRole('button');
    expect(buttons).toHaveLength(5);
    for (const button of buttons.slice(1)) {
      await user.click(button);
    }
    expect(within(legend).getByRole('button', { name: '新发现' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('新发现最高值：6条/日')).toBeInTheDocument();
    expect(screen.getByText('新发现今日值：6条/日')).toBeInTheDocument();
    await user.click(within(legend).getByRole('button', { name: '新发现' }));
    expect(within(legend).getByRole('button', { name: '新发现' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-26 扫描不完整，当日不生成业务结论/)).toBeInTheDocument();
    expect(screen.getByText(/扫描不完整的日期使用断线和浅灰日期标记/)).toBeInTheDocument();
  });

  it('store timeline separates business conclusion from process status and keeps review local-only', async () => {
    const user = userEvent.setup();
    renderAt('/stores/demo-store-001');

    expect(document.body.textContent).not.toContain('待确认');
    expect(document.body.textContent).not.toContain('无需处理');
    for (const [type, status] of [
      ['新发现商品', '已记录'],
      ['疑似下架', '系统观察中 1/3'],
      ['商品缺货', '待人工复核'],
      ['商品补货', '已记录'],
      ['确认下架', '已确认'],
    ] as const) {
      const event = demoStoreEvents.find((item) => item.type === type && item.storeId === 'demo-store-001');
      expect(event?.status).toBe(status);
    }
    expect(screen.getAllByRole('button', { name: '查看并复核' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: '查看依据' }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: '查看并复核' }));
    expect(screen.getByRole('dialog', { name: '查看依据' })).toBeInTheDocument();
    expect(screen.getByText(/演示复核只改变当前标签页内存状态，刷新后不会保存/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '标记为已复核' }));
    expect(screen.queryByRole('button', { name: '查看并复核' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: '查看依据' }).length).toBeGreaterThan(0);
  });

  it('product search and sort stay local to the received backend list and URL-backed', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockProductApi();
    renderAt('/products');

    expect(screen.getByText('正在读取本机接收数据')).toBeInTheDocument();
    expect(await screen.findByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/v1/products?platform=TAOBAO'), expect.any(Object));
    const search = screen.getByLabelText('搜索商品名称、店铺或商品 ID');
    expect(search).toHaveValue('');
    await user.type(search, '示例店铺');
    expect(screen.getByText('ANON_LOCAL_RECEIVER_SAMPLE 商品标题')).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, 'missing-item');
    expect(screen.getByText('没有符合搜索条件的商品')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('本机商品排序'), '快照数量');
    expect(screen.getByLabelText('本机商品排序')).toHaveValue('快照数量');
    vi.unstubAllGlobals();
  });

  it('product detail return preserves list query state when reached from list state', async () => {
    const user = userEvent.setup();
    mockProductApi();
    renderAt('/products?q=ANON&sort=商品标题');

    await user.click(await screen.findByRole('link', { name: '查看详情' }));
    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();
    expect(await screen.findByText('当前可见商品字段')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回监控商品' })).toHaveAttribute('href', '/products?q=ANON&sort=商品标题');
    vi.unstubAllGlobals();
  });

  it('direct product detail opens with default return list', () => {
    renderAt('/products/demo-001');

    expect(screen.getByRole('link', { name: '返回监控商品' })).toHaveAttribute('href', '/products');
  });

  it('dashboard replaces the global mixed trend with actionable summaries', () => {
    renderAt('/');

    expect(screen.queryByText('全部监控商品 · 每日变化事件趋势')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /全部监控商品每日变化事件趋势/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '今日重点变化' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '需要关注' })).toBeInTheDocument();
    const priorityPanel = screen.getByRole('heading', { name: '今日重点变化' }).closest('section') as HTMLElement;
    expect(within(priorityPanel).getByText('便携式直播补光灯套餐')).toBeInTheDocument();
    expect(within(priorityPanel).getByText('蓝海数码配件旗舰店｜淘宝')).toBeInTheDocument();
    expect(within(priorityPanel).getByText('降价 ¥10（-7.2%）｜11:28')).toBeInTheDocument();
    expect(screen.getByText('业务变化')).toBeInTheDocument();
    expect(screen.getByText('运行状态')).toBeInTheDocument();
    expect(screen.getByText('扫描异常店铺：1 家')).toBeInTheDocument();
    expect(screen.getByText('尚未查看的重要变化：2 条')).toBeInTheDocument();
  });

  it('removes the unused global stacked chart surface after deleting the mixed dashboard trend', () => {
    renderAt('/');

    expect(existsSync(resolve(process.cwd(), 'src/components/StackedEventChart.tsx'))).toBe(false);
    expect(cssText).not.toContain('stacked-event-chart');
    expect(cssText).not.toContain('event-stack-segment');
    expect(document.body.textContent).not.toContain('平台展示销量变化');
  });

  it('product detail supports price, displayed sales, sales delta, and inventory metrics', async () => {
    const user = userEvent.setup();
    renderAt('/products/demo-001');

    expect(screen.getByText('同一商品多指标分析')).toBeInTheDocument();
    expect(screen.getByText('纵轴：价格（元）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-07 价格 132元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近3天' }));
    expect(screen.getByLabelText(/08-11 价格 139元/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/08-07 价格 132元/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '销量' }));
    expect(screen.getByText('纵轴：平台展示销量（件）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 平台展示销量 1206件/)).toBeInTheDocument();
    expect(screen.getAllByText(/展示销量不等于真实销量、真实成交量或订单量/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: '每日增量' }));
    expect(screen.getByText('纵轴：销量增量（件/有效周期）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 每日增量 18件\/有效周期/)).toBeInTheDocument();
    expect(screen.getAllByText(/平均对比基于相邻有效快照增量/).length).toBeGreaterThan(0);
    expect(screen.getByText(/口径变化或数据重置，未计算增量/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '库存' }));
    expect(screen.getByText('纵轴：库存（件）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 库存 31件/)).toBeInTheDocument();
    expect(screen.getByText(/未知库存不会当作 0/)).toBeInTheDocument();
  });

  it('product detail promotion and image/status tabs do not render meaningless line charts', async () => {
    const user = userEvent.setup();
    renderAt('/products/demo-001');

    await user.click(screen.getByRole('tab', { name: '优惠' }));
    expect(screen.getAllByText(/满 120 减 15/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/纵轴：优惠/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '图片/状态' }));
    expect(screen.getByText(/旧图/)).toBeInTheDocument();
    expect(screen.getByText(/新图/)).toBeInTheDocument();
    expect(screen.queryByText(/纵轴：图片/)).not.toBeInTheDocument();
  });

  it('change center only includes business changes and separated system/user states', () => {
    renderAt('/changes');

    expect(screen.getByRole('heading', { name: '变化中心' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '今日变化概览' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: '变化中心' })).toHaveLength(1);
    const list = screen.getByLabelText(/变化中心列表/);
    expect(within(list).queryByText(/插件离线|验证码|采集失败/)).not.toBeInTheDocument();
    expect(within(list).getAllByText(/系统：/).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(/用户：/).length).toBeGreaterThan(0);
  });

  it('change rows expand inline, switch range, collapse, and switch object', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    const priceRow = screen.getByRole('button', { name: /便携式直播补光灯套餐.*降价/ });
    await user.click(priceRow);
    expect(screen.getByRole('heading', { name: '价格趋势｜淘宝｜蓝海数码配件旗舰店' })).toBeInTheDocument();
    expect(screen.queryByText(/便携式直播补光灯套餐 · 价格趋势/)).not.toBeInTheDocument();
    expect(screen.queryByText('纵轴：价格（元）')).not.toBeInTheDocument();
    expect(screen.queryByText('悬停或聚焦数据点查看精确数值')).not.toBeInTheDocument();
    expect(document.querySelector('.chart-legend')).not.toBeInTheDocument();
    const priceSummary = screen.getByLabelText('价格趋势关键指标摘要');
    expect(within(priceSummary).getByText('当前价格')).toBeInTheDocument();
    expect(within(priceSummary).getByText('本次变化')).toBeInTheDocument();
    expect(within(priceSummary).getByText('¥139 → ¥129，-7.2%')).toBeInTheDocument();
    expect(within(priceSummary).getByText('最高价格')).toBeInTheDocument();
    expect(within(priceSummary).getByText('最低价格')).toBeInTheDocument();
    expect(within(priceSummary).getByText('平均价格')).toBeInTheDocument();
    expect(within(priceSummary).getByText('较昨日')).toBeInTheDocument();
    expect(within(priceSummary).getByText('较前3日平均')).toBeInTheDocument();
    expect(within(priceSummary).getByText('较前7日平均')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-07 价格 132元/)).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 价格 129元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近3天' }));
    expect(screen.getByLabelText(/08-11 价格 139元/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/08-07 价格 132元/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近7天' }));
    expect(screen.getByLabelText(/08-07 价格 132元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(priceRow);
    expect(screen.queryByLabelText('价格趋势关键指标摘要')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /无线静音蓝牙键盘.*库存减少/ }));
    expect(screen.getByRole('heading', { name: '库存趋势｜京东｜蓝海数码配件旗舰店' })).toBeInTheDocument();
    expect(screen.getByLabelText('库存趋势关键指标摘要')).toBeInTheDocument();
    expect(screen.queryByText('纵轴：库存（件）')).not.toBeInTheDocument();
  });

  it('defines sticky header scroll offsets and change-center split layout contracts', () => {
    expect(cssText).toContain('--topbar-height: 88px');
    expect(cssText).toContain('scroll-padding-top: var(--sticky-scroll-offset)');
    expect(cssText).toContain('scroll-margin-top: var(--sticky-scroll-offset)');
    expect(cssText).toContain('grid-template-columns: minmax(0, 7fr) minmax(250px, 3fr);');
    expect(cssText).toMatch(/@media \(max-width: 1180px\)[\s\S]*\.trend-detail-grid[\s\S]*minmax\(0, 1\.8fr\) minmax\(240px, 1fr\)/);
    expect(cssText).toMatch(/@media \(max-width: 760px\)[\s\S]*\.trend-detail-grid[\s\S]*grid-template-columns: 1fr/);
  });

  it('change image records use image comparison instead of a numeric line chart', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    await user.click(screen.getByRole('button', { name: /主图版本发生变化/ }));
    expect(screen.getByText(/图片版本对比/)).toBeInTheDocument();
    expect(screen.queryByText(/纵轴：图片/)).not.toBeInTheDocument();
  });

  it('keeps fetch unused while rendering the mock shell', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    renderAt('/changes');

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('opens the product add dialog only where the topbar offers it', async () => {
    const user = userEvent.setup();
    renderAt('/products');

    await user.click(screen.getByRole('button', { name: /添加监控商品/ }));
    expect(screen.getByRole('dialog', { name: '添加监控商品' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '等待接口接入' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '添加监控商品' })).not.toBeInTheDocument();
  });

  it('opens the store add dialog only where the topbar offers it', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getByRole('button', { name: /添加监控店铺/ }));
    expect(screen.getByRole('dialog', { name: '添加监控店铺' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '等待插件能力接入' })).toBeDisabled();
  });

  it('uses the persistent editorial menu for direct route selection without drawer state', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(document.querySelector('.editorial-menu-overlay')).toBeNull();
    await user.click(screen.getByRole('button', { name: /通知中心\s*06/ }));
    await waitFor(() => expect(screen.getByRole('heading', { name: '通知中心' })).toBeInTheDocument());
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
  });

  it('updates account fields in memory and logs out to the demo login page', async () => {
    const user = userEvent.setup();
    renderAt('/account');

    const nameInput = screen.getByLabelText('姓名');
    await user.clear(nameInput);
    await user.type(nameInput, '陈墨');
    await user.click(screen.getByRole('button', { name: '更新演示字段' }));
    expect(screen.getByText(/已更新当前内存中的演示账户字段/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /陈墨/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /陈墨/ }));
    await user.click(screen.getByRole('menuitem', { name: '退出演示登录' }));
    expect(screen.getByRole('main', { name: '演示登录页面' })).toBeInTheDocument();
  });

  it('keeps card detail popovers as fixed overlays outside normal card flow', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const firstKpi = screen.getByLabelText('监控商品 124');
    const grid = document.querySelector('.kpi-grid') as HTMLElement;
    const heightBefore = grid.getBoundingClientRect().height;
    await user.click(firstKpi);

    const popover = screen.getByRole('dialog', { name: '监控商品详情' });
    expect(popover).toHaveClass('card-detail-popover');
    expect(popover.parentElement).toBe(document.body);
    expect(cssRule('.card-detail-popover')).toContain('position: fixed');
    expect(cssText).toContain('transform: translateY(-4px) scale(1.005)');
    expect(grid.getBoundingClientRect().height).toBe(heightBefore);
    expect(screen.getByText('淘宝 2 / 天猫 2 / 京东 1')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '监控商品详情' })).not.toBeInTheDocument();
  });

  it('centers all shared badges without individual offset hacks', () => {
    renderAt('/changes');

    const badgeRule = cssText.match(/\.badge,\s*\.status-badge,\s*\.platform-tag,\s*\.collector-pill,\s*\.pagination-look\s*\{([\s\S]*?)\}/)?.[1] ?? '';
    expect(badgeRule).toContain('display: inline-flex');
    expect(badgeRule).toContain('align-items: center');
    expect(badgeRule).toContain('justify-content: center');
    expect(badgeRule).toContain('min-height: 28px');
    expect(badgeRule).not.toContain('translateY');
    expect(badgeRule).not.toContain('margin-top: -');
    expect(screen.getAllByText(/重要程度：高/).length).toBeGreaterThan(0);
  });

  it('uses original dashboard business sections as ordinary cards without stacking table rows', () => {
    renderAt('/');

    expect(screen.queryByText('已浏览模块')).not.toBeInTheDocument();
    expect(document.querySelector('.section-stack-trail')).toBeNull();
    const sections = Array.from(document.querySelectorAll('.flow-section')) as HTMLElement[];
    expect(sections.map((section) => section.id)).toEqual([
      'dashboard-overview',
      'dashboard-store-dynamic',
      'dashboard-priority',
      'dashboard-attention',
      'dashboard-collectors',
      'dashboard-latest',
      'dashboard-store-events',
    ]);
    expect(cssRule('.flow-section')).not.toContain('position: sticky');
    expect(cssRule('.flow-section')).not.toContain('scale');
    expect(cssText).not.toContain('data-stack-item');
    expect(document.querySelectorAll('tr[data-stack-item="true"]')).toHaveLength(0);
    expect(document.querySelectorAll('.priority-change-item[data-stack-item="true"]')).toHaveLength(0);
    expect(screen.getByRole('heading', { name: '概览' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '店铺动态' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '今日重点变化' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '需要关注' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '采集端状态' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '最新变化' })).toBeInTheDocument();
  });
});
