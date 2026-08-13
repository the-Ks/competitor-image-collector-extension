import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';

function renderAt(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

describe('M1 dashboard shell', () => {
  it('renders the application shell and primary navigation', () => {
    renderAt('/');

    expect(screen.getByRole('main')).toBeInTheDocument();
    for (const label of ['数据总览', '店铺监控', '监控商品', '变化记录', '采集任务', '通知中心', '系统设置']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it('shows overview KPIs and demo-data notice', () => {
    renderAt('/');

    expect(screen.getByLabelText('演示数据提示')).toBeInTheDocument();
    expect(screen.getByLabelText('监控商品 128')).toBeInTheDocument();
    expect(screen.getByLabelText('今日变化 16')).toBeInTheDocument();
    expect(screen.getByLabelText('待采集任务 8')).toBeInTheDocument();
    expect(screen.getByLabelText('异常任务 3')).toBeInTheDocument();
  });

  it('marks collector state as simulated', () => {
    renderAt('/');

    expect(screen.getAllByText(/模拟状态：插件在线 2\/3/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Chrome-主账号').length).toBeGreaterThan(0);
    expect(screen.getAllByText('备用采集端').length).toBeGreaterThan(0);
  });

  it('can route to every main page', () => {
    const routes = [
      ['/', '数据总览'],
      ['/stores', '店铺监控'],
      ['/products', '监控商品'],
      ['/changes', '变化记录'],
      ['/tasks', '采集任务'],
      ['/notifications', '通知中心'],
      ['/settings', '系统设置'],
    ] as const;

    for (const [route, title] of routes) {
      const { unmount } = renderAt(route);
      expect(screen.getAllByRole('heading', { name: title })[0]).toBeInTheDocument();
      unmount();
    }
  });

  it('opens product details from the product list', async () => {
    const user = userEvent.setup();
    renderAt('/products');

    await user.click(screen.getAllByRole('link', { name: '查看详情' })[0]);

    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();
    expect(screen.getByText('当前内容为界面演示，尚未接入真实商品快照。')).toBeInTheDocument();
  });

  it('renders the store monitoring list with demo boundary copy', () => {
    renderAt('/stores');

    expect(screen.getAllByRole('heading', { name: '店铺监控' })[0]).toBeInTheDocument();
    expect(screen.getAllByText(/当前尚未接入真实店铺扫描/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('监控店铺 12')).toBeInTheDocument();
    expect(screen.getByLabelText('新发现商品 24')).toBeInTheDocument();
    expect(screen.getByText(/新发现不等于真实上架/)).toBeInTheDocument();
  });

  it('distinguishes store status and scan results', () => {
    renderAt('/stores');

    expect(screen.getAllByText('监控中').length).toBeGreaterThan(0);
    expect(screen.getAllByText('等待首次扫描').length).toBeGreaterThan(0);
    expect(screen.getAllByText('扫描异常').length).toBeGreaterThan(0);
    expect(screen.getAllByText('完整').length).toBeGreaterThan(0);
    expect(screen.getAllByText('不完整').length).toBeGreaterThan(0);
    expect(screen.getAllByText('遇到风控').length).toBeGreaterThan(0);
  });

  it('opens store details from the store list', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getAllByRole('link', { name: '查看详情' })[0]);

    expect(screen.getByRole('heading', { name: '店铺详情' })).toBeInTheDocument();
    expect(screen.getByText('当前内容为界面演示，尚未接入真实店铺目录数据。')).toBeInTheDocument();
  });

  it('renders store details with discovery, removal, stock-out, and restock states', () => {
    renderAt('/stores/demo-store-001');

    expect(screen.getAllByText('新发现商品').length).toBeGreaterThan(0);
    expect(screen.getAllByText('疑似下架').length).toBeGreaterThan(0);
    expect(screen.getAllByText('缺货商品').length).toBeGreaterThan(0);
    expect(screen.getAllByText('补货商品').length).toBeGreaterThan(0);
    expect(screen.getByText(/单次缺失不得确认下架/)).toBeInTheDocument();
    expect(screen.getAllByText(/库存结果可能受地区、SKU、账号状态影响/).length).toBeGreaterThan(0);
  });

  it('does not show determined change conclusions for incomplete scans', () => {
    renderAt('/stores/demo-store-002');

    expect(screen.getAllByText('本次扫描不完整，未生成上下架和库存变化结论。').length).toBeGreaterThan(0);
    expect(screen.getAllByText('未生成结论').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('扫描不完整导致未判定')).toBeInTheDocument();
  });

  it('opens and closes the add store dialog', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.click(screen.getByRole('button', { name: '添加监控店铺' }));
    expect(screen.getByRole('dialog', { name: '添加监控店铺' })).toBeInTheDocument();
    expect(screen.getByText('店铺扫描能力尚未接入插件，当前不能创建真实监控任务。')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '等待插件能力接入' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '添加监控店铺' })).not.toBeInTheDocument();
  });

  it('filters stores with local mock state only', async () => {
    const user = userEvent.setup();
    renderAt('/stores');

    await user.type(screen.getByLabelText('店铺名称'), '晨光');

    expect(screen.getByText('晨光家电专营店')).toBeInTheDocument();
    expect(screen.queryByText('蓝海数码配件旗舰店')).not.toBeInTheDocument();
  });

  it('shows an empty state for an unknown store id', () => {
    renderAt('/stores/not-found');

    expect(screen.getByRole('heading', { name: '未找到模拟店铺' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回店铺监控' })).toBeInTheDocument();
  });

  it('opens product details from the store product directory', async () => {
    const user = userEvent.setup();
    renderAt('/stores/demo-store-001');

    await user.click(screen.getAllByRole('link', { name: '商品详情' })[0]);

    expect(screen.getByRole('heading', { name: '商品详情' })).toBeInTheDocument();
    expect(screen.getByText('当前内容为界面演示，尚未接入真实商品快照。')).toBeInTheDocument();
  });

  it('does not call fetch while rendering store pages', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    renderAt('/stores/demo-store-001');

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('filters products with local mock state only', async () => {
    const user = userEvent.setup();
    renderAt('/products');

    await user.type(screen.getByLabelText('搜索商品名称'), '空气炸锅');

    expect(screen.getByText('家用空气炸锅 5L')).toBeInTheDocument();
    expect(screen.queryByText('无线静音蓝牙键盘')).not.toBeInTheDocument();
  });

  it('opens and closes the add product dialog', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: /添加监控商品/ }));
    expect(screen.getByRole('dialog', { name: '添加监控商品' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '等待接口接入' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '添加监控商品' })).not.toBeInTheDocument();
  });

  it('lets the 404 page return to overview', async () => {
    const user = userEvent.setup();
    renderAt('/missing-page');

    expect(screen.getByRole('heading', { name: '页面未找到' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '返回数据总览' }));
    expect(screen.getByRole('heading', { name: '数据总览' })).toBeInTheDocument();
  });

  it('does not call fetch while rendering', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    renderAt('/');

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps key accessibility landmarks and labels available', () => {
    renderAt('/settings');

    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: '主内容区' })).toBeInTheDocument();
    expect(screen.getByLabelText('本地模拟搜索')).toBeInTheDocument();
    expect(screen.getByLabelText('时间范围')).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
  });

  it('changes detail status only in the current demo session', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    await user.click(screen.getAllByRole('button', { name: '查看' })[0]);
    const dialog = screen.getByRole('dialog', { name: '变化详情' });
    expect(within(dialog).getByText('仅本次演示有效，刷新后恢复。')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '演示标记已处理' }));
    expect(within(dialog).getByText('已处理')).toBeInTheDocument();
  });
});
