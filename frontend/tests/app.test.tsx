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
    for (const label of ['数据总览', '监控商品', '变化记录', '采集任务', '通知中心', '系统设置']) {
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
