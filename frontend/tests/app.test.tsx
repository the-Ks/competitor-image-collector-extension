import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { defaultDemoUser } from '../src/auth/DemoAuthContext';
import { demoStores } from '../src/mocks/demoData';
import type { UiDemoStoreScan } from '../src/types/ui';
import { calculateComparison } from '../src/utils/comparison';

const cssText = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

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

describe('M1 UI R3 monochrome client shell', () => {
  it('redirects unauthenticated users to the demo login page', () => {
    renderAt('/', { authed: false });

    expect(screen.getByRole('main', { name: '演示登录页面' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '登录' })).toBeInTheDocument();
    expect(screen.getByText(/当前为演示登录，不验证真实账户/)).toBeInTheDocument();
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

  it('renders monochrome shell variables, menu rail, and stable application surfaces', () => {
    renderAt('/');

    expect(screen.getByRole('main', { name: '主内容区' })).toBeInTheDocument();
    expect(screen.getByLabelText('后台菜单入口')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '菜单' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '已浏览模块导航' })).toBeInTheDocument();
    expect(cssText).toContain('--black: #000000');
    expect(cssText).toContain('--paper: #ffffff');
    expect(cssText).toContain('--motion-fast: 160ms');
  });

  it('defines dashboard KPI grid contracts for desktop, tablet, small screen, and phone', () => {
    expect(cssText).toContain('.store-dashboard-grid');
    expect(cssText).toContain('grid-template-columns: repeat(6, minmax(0, 1fr));');
    expect(cssText).toMatch(/@media \(max-width: 1180px\)[\s\S]*\.store-dashboard-grid[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(cssText).toMatch(/@media \(max-width: 760px\)[\s\S]*\.store-dashboard-grid[\s\S]*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(cssText).toMatch(/@media \(max-width: 520px\)[\s\S]*\.store-dashboard-grid[\s\S]*grid-template-columns: 1fr/);
  });

  it('keeps the current editorial menu route visually identifiable', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    await user.click(screen.getByRole('button', { name: '菜单' }));
    const active = screen.getByRole('button', { name: /变化中心\s*04/ });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveClass('active');
  });

  it('defines drawer, hover, motion, and reduced-motion rules without layout width animation', () => {
    expect(cssText).toContain('drawer-in');
    expect(cssText).toContain('prefers-reduced-motion: reduce');
    expect(cssText).toContain('transition: none !important');
    expect(cssText).toContain('transition-duration: 0s !important');
    expect(cssText).toContain('transform: translateX(4px)');
    expect(cssText).toContain('width: clamp(360px, 32vw, 480px);');
    expect(cssText).not.toContain('width: 270px');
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
    expect(screen.getByRole('heading', { name: '每日变化趋势' })).toBeInTheDocument();
    expect(screen.queryByText(/蓝海数码配件旗舰店 · 每日变化事件数量/)).not.toBeInTheDocument();
    expect(screen.getByText('纵坐标：变化事件数（条/日）')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 新发现/)).toBeInTheDocument();
  });

  it('product search, filter, and sort stay local and URL-backed', async () => {
    const user = userEvent.setup();
    renderAt('/products');

    const search = screen.getByLabelText('搜索商品名称或链接');
    expect(search).toHaveValue('');
    await user.type(search, 'air-fryer');
    expect(screen.getByText('家用空气炸锅 5L')).toBeInTheDocument();
    expect(screen.queryByText('无线静音蓝牙键盘')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '筛选' }));
    expect(screen.getByRole('dialog', { name: '筛选面板' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
  });

  it('product detail return preserves list query state when reached from list state', async () => {
    const user = userEvent.setup();
    renderAt('/products?q=light&field=销量&sort=商品名称');

    await user.click(screen.getAllByRole('link', { name: '查看详情' })[0]);
    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回监控商品' })).toHaveAttribute('href', '/products?q=light&field=销量&sort=商品名称');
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
    expect(screen.getByText('纵坐标：价格（元）')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '销量' }));
    expect(screen.getByText('纵坐标：平台展示销量（件）')).toBeInTheDocument();
    expect(screen.getAllByText(/展示销量不等于真实销量、真实成交量或订单量/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: '每日增量' }));
    expect(screen.getByText('纵坐标：销量增量（件/有效周期）')).toBeInTheDocument();
    expect(screen.getAllByText(/平均对比基于相邻有效快照增量/).length).toBeGreaterThan(0);
    expect(screen.getByText(/口径变化或数据重置，未计算增量/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '库存' }));
    expect(screen.getByText('纵坐标：库存（件）')).toBeInTheDocument();
    expect(screen.getByText(/未知库存不会当作 0/)).toBeInTheDocument();
  });

  it('product detail promotion and image/status tabs do not render meaningless line charts', async () => {
    const user = userEvent.setup();
    renderAt('/products/demo-001');

    await user.click(screen.getByRole('tab', { name: '优惠' }));
    expect(screen.getAllByText(/满 120 减 15/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/纵坐标：优惠/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '图片/状态' }));
    expect(screen.getByText(/旧图/)).toBeInTheDocument();
    expect(screen.getByText(/新图/)).toBeInTheDocument();
    expect(screen.queryByText(/纵坐标：图片/)).not.toBeInTheDocument();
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
    expect(screen.queryByText('纵坐标：价格（元）')).not.toBeInTheDocument();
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
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(priceRow);
    expect(screen.queryByLabelText('价格趋势关键指标摘要')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /无线静音蓝牙键盘.*库存减少/ }));
    expect(screen.getByRole('heading', { name: '库存趋势｜京东｜蓝海数码配件旗舰店' })).toBeInTheDocument();
    expect(screen.getByLabelText('库存趋势关键指标摘要')).toBeInTheDocument();
    expect(screen.queryByText('纵坐标：库存（件）')).not.toBeInTheDocument();
  });

  it('defines sticky header scroll offsets and change-center split layout contracts', () => {
    expect(cssText).toContain('--topbar-height: 82px');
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
    expect(screen.queryByText(/纵坐标：图片/)).not.toBeInTheDocument();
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

  it('opens and closes the editorial menu with close, Esc, overlay, and route selection', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: '菜单' }));
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    await user.click(screen.getByRole('button', { name: /关闭/ }));
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '菜单' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: '菜单' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '菜单' }));
    await user.click(document.querySelector('.editorial-menu-overlay') as HTMLElement);
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '菜单' }));
    await user.click(screen.getByRole('button', { name: /通知中心\s*06/ }));
    await waitFor(() => expect(screen.getByRole('heading', { name: '通知中心' })).toBeInTheDocument());
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument();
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

    const badgeRule = cssRule('.badge,\n.status-badge,\n.platform-tag,\n.collector-pill,\n.pagination-look');
    expect(badgeRule).toContain('display: inline-flex');
    expect(badgeRule).toContain('align-items: center');
    expect(badgeRule).toContain('justify-content: center');
    expect(badgeRule).toContain('min-height: 28px');
    expect(badgeRule).not.toContain('translateY');
    expect(badgeRule).not.toContain('margin-top: -');
    expect(screen.getAllByText(/重要程度：高/).length).toBeGreaterThan(0);
  });

  it('accumulates and removes SectionTrail items based only on passed modules', async () => {
    const tops = new Map<string, number>([
      ['dashboard-overview', 80],
      ['dashboard-store-dynamic', 520],
      ['dashboard-priority', 820],
    ]);
    const rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function mockRect(this: HTMLElement) {
      const top = tops.get(this.id) ?? 900;
      return { x: 0, y: top, top, bottom: top + 100, left: 0, right: 100, width: 100, height: 100, toJSON: () => ({}) } as DOMRect;
    });

    renderAt('/');
    await waitFor(() => expect(screen.getByRole('button', { name: '概览' })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: '店铺动态' })).not.toBeInTheDocument();

    tops.set('dashboard-store-dynamic', 90);
    fireEvent.scroll(window);
    await waitFor(() => expect(screen.getByRole('button', { name: '店铺动态' })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '店铺动态' })).toHaveAttribute('aria-current', 'true');

    tops.set('dashboard-store-dynamic', 520);
    fireEvent.scroll(window);
    await waitFor(() => expect(screen.queryByRole('button', { name: '店铺动态' })).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: '概览' })).toBeInTheDocument();
    rectSpy.mockRestore();
  });
});
