import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { demoStores } from '../src/mocks/demoData';
import type { UiDemoStoreScan } from '../src/types/ui';
import { calculateComparison } from '../src/utils/comparison';

function renderAt(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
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

describe('M1 UI R1 client-readable monitoring', () => {
  it('renders the application shell and renamed change center navigation', () => {
    renderAt('/');

    expect(screen.getByRole('main')).toBeInTheDocument();
    for (const label of ['数据总览', '店铺监控', '监控商品', '变化中心', '采集任务', '通知中心', '系统设置']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it('shows overview KPIs and demo-data notice without unsupported platform copy', () => {
    renderAt('/');

    expect(screen.getByLabelText('演示数据提示')).toBeInTheDocument();
    expect(screen.getByLabelText('监控商品 124')).toBeInTheDocument();
    expect(screen.getByLabelText('今日变化 10')).toBeInTheDocument();
    expect(screen.getByLabelText('待采集任务 7')).toBeInTheDocument();
    expect(screen.getByLabelText('异常任务 2')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('拼' + '多' + '多');
  });

  it('routes to each main page with current headings', () => {
    const routes = [
      ['/', '数据总览'],
      ['/stores', '店铺监控'],
      ['/products', '监控商品'],
      ['/changes', '今日变化概览'],
      ['/tasks', '采集任务'],
      ['/notifications', '通知中心'],
      ['/settings', '系统设置'],
    ] as const;

    for (const [route, title] of routes) {
      const { unmount } = renderAt(route);
      expect(screen.getAllByRole('heading', { name: title })[0]).toBeInTheDocument();
      expect(document.body.textContent).not.toContain('拼' + '多' + '多');
      unmount();
    }
  });

  it('calculates yesterday, average windows, zero baselines, and insufficient data correctly', () => {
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

  it('keeps store filters closed by default and supports open, outside click, and Esc close', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '筛选 0' }));
    expect(screen.getByRole('dialog', { name: '筛选面板' })).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '筛选 0' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
  });

  it('keeps applied store filters after the panel closes and allows tags to remove them', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getByRole('button', { name: '筛选 0' }));
    const panel = screen.getByRole('dialog', { name: '筛选面板' });
    await user.selectOptions(within(panel).getByLabelText('平台'), '京东');
    await user.click(within(panel).getByRole('button', { name: '应用筛选' }));

    expect(screen.getByText('平台：京东 ×')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '筛选 1' }));
    await user.keyboard('{Escape}');
    expect(screen.getByText('平台：京东 ×')).toBeInTheDocument();
    await user.click(screen.getByText('平台：京东 ×'));
    expect(screen.queryByText('平台：京东 ×')).not.toBeInTheDocument();
  });

  it('switches the store comparison baseline and shows readable summary cards', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.getByLabelText('店铺今日数据对比')).toBeInTheDocument();
    expect(screen.getByLabelText('今日新发现 6')).toBeInTheDocument();
    expect(screen.getAllByText(/前3日平均/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: '较昨日' }));
    expect(screen.getAllByText(/昨日/).length).toBeGreaterThan(0);
  });

  it('moves status help out of the main page and closes the drawer', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    expect(screen.queryByRole('dialog', { name: '状态说明' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '状态说明' }));
    expect(screen.getByRole('dialog', { name: '状态说明' })).toBeInTheDocument();
    expect(screen.getByText('初始化')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '状态说明' })).not.toBeInTheDocument();
  });

  it('filters stores with local mock search only', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.type(screen.getByLabelText('搜索店铺名称或链接'), '晨光');

    expect(screen.getByText('晨光家电专营店')).toBeInTheDocument();
    expect(screen.queryByText('蓝海数码配件旗舰店')).not.toBeInTheDocument();
  });

  it('keeps product search independent from the collapsed filter panel', async () => {
    const user = userEvent.setup();
    renderAt('/products');

    const search = screen.getByLabelText('搜索商品名称或链接');
    expect(search).toHaveValue('');
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();

    await user.type(search, 'air-fryer');
    expect(screen.getByText('家用空气炸锅 5L')).toBeInTheDocument();
    expect(screen.queryByText('无线静音蓝牙键盘')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '筛选 0' }));
    expect(screen.getByRole('dialog', { name: '筛选面板' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '筛选面板' })).not.toBeInTheDocument();
  });

  it('opens product and store details from list pages', async () => {
    const user = userEvent.setup();
    renderAt('/products');
    await user.click(screen.getAllByRole('link', { name: '查看详情' })[0]);
    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();

    const { unmount } = renderAt('/stores');
    await user.click(screen.getAllByRole('link', { name: '查看详情' })[0]);
    expect(screen.getByRole('heading', { name: '店铺详情' })).toBeInTheDocument();
    unmount();
  });

  it('renders store detail trend with named store, axis, unit, and range switching', async () => {
    const user = userEvent.setup();
    renderAt('/stores/demo-store-001');

    expect(screen.getAllByText(/蓝海数码配件旗舰店 · 每日变化事件数量/).length).toBeGreaterThan(0);
    expect(screen.getByText('纵坐标：变化数量（件/日）')).toBeInTheDocument();
    expect(screen.getByText(/当日总变化量/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 新发现/)).toBeInTheDocument();
  });

  it('shows change center as business changes only with separated system and user states', () => {
    renderAt('/changes');

    expect(screen.queryByRole('heading', { name: '变化中心' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '今日变化概览' })).toBeInTheDocument();
    const list = screen.getByLabelText(/变化中心列表/);
    expect(within(list).queryByText(/插件离线|验证码|采集失败/)).not.toBeInTheDocument();
    expect(within(list).getAllByText(/系统：/).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(/用户：/).length).toBeGreaterThan(0);
  });

  it('expands one change row inline, toggles ranges, and switches the expanded object', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    const priceRow = screen.getByRole('button', { name: /便携式直播补光灯套餐.*降价/ });
    await user.click(priceRow);
    expect(screen.getAllByText(/便携式直播补光灯套餐 · 价格趋势/).length).toBeGreaterThan(0);
    expect(screen.getByText('纵坐标：价格（元）')).toBeInTheDocument();
    expect(screen.queryByLabelText(/07-15 价格/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(priceRow);
    expect(screen.queryByText('纵坐标：价格（元）')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /无线静音蓝牙键盘.*库存减少/ }));
    expect(screen.getByText('纵坐标：库存（件）')).toBeInTheDocument();
    expect(screen.getAllByText('横坐标：日期')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /主图版本发生变化/ }));
    expect(screen.getByText(/图片版本对比/)).toBeInTheDocument();
    expect(screen.queryByText('纵坐标：库存（件）')).not.toBeInTheDocument();
  });

  it('keeps fetch unused while rendering the mock shell', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    renderAt('/changes');

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps accessibility landmarks and add dialogs available', async () => {
    const user = userEvent.setup();
    renderAt('/settings');

    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: '主内容区' })).toBeInTheDocument();
    expect(screen.getByLabelText('本地模拟搜索')).toBeInTheDocument();
    expect(screen.getByLabelText('时间范围')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /添加监控商品/ }));
    expect(screen.getByRole('dialog', { name: '添加监控商品' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '等待接口接入' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '添加监控商品' })).not.toBeInTheDocument();
  });
});