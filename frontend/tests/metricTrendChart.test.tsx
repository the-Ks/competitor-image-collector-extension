import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { defaultDemoUser } from '../src/auth/DemoAuthContext';
import { MetricTrendChart, type TrendLine } from '../src/components/MetricTrendChart';

const cssText = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8').replace(/\r\n/g, '\n');

const sampleLines: TrendLine[] = [
  {
    label: '价格',
    tone: 'blue',
    points: [
      { date: '08-11', value: 100, reliable: true },
      { date: '08-12', value: 200, reliable: true },
      { date: '08-13', value: 50, reliable: true },
    ],
  },
];

function cssRule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return cssText.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
}

function renderChart(lines = sampleLines) {
  return render(
    <MetricTrendChart
      title="价格趋势"
      yLabel="价格"
      unit="元"
      lines={lines}
      hideTitle
      hideAxisCopy
      hideLegend
      hideStats
    />,
  );
}

function childSignature(element: Element) {
  return Array.from(element.children).map((child) => child.tagName.toLowerCase());
}

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App initialUser={defaultDemoUser} />
    </MemoryRouter>,
  );
}

describe('MetricTrendChart tooltip stability', () => {
  it('keeps the tooltip in a floating plot layer instead of normal chart flow', () => {
    const { container } = renderChart();

    const chart = container.querySelector('.readable-chart') as HTMLElement;
    const plot = container.querySelector('.chart-plot') as HTMLElement;
    const tooltip = plot.querySelector('.chart-tooltip') as HTMLElement;

    expect(tooltip.parentElement).toBe(plot);
    expect(childSignature(plot)).toEqual(['svg', 'div']);
    expect(chart.lastElementChild).toBe(plot);
    expect(cssRule('.chart-plot')).toContain('position: relative');
    expect(cssRule('.chart-plot')).toContain('overflow: visible');
    expect(cssRule('.chart-tooltip')).toContain('position: absolute');
    expect(cssRule('.chart-tooltip')).toContain('pointer-events: none');
    expect(cssRule('.chart-hit-area')).toContain('pointer-events: all');
    expect(cssText).not.toContain('.readable-chart svg');
  });

  it('shows and hides the tooltip without changing the SVG or plot structure', () => {
    const { container } = renderChart();
    const plot = container.querySelector('.chart-plot') as HTMLElement;
    const svg = plot.querySelector('svg') as SVGElement;
    const tooltip = plot.querySelector('.chart-tooltip') as HTMLElement;
    const hitArea = plot.querySelector('.chart-hit-area') as SVGElement;
    const plotChildrenBefore = childSignature(plot);
    const svgMarkupBefore = svg.innerHTML;
    const viewBoxBefore = svg.getAttribute('viewBox');

    expect(tooltip).toHaveAttribute('data-visible', 'false');

    fireEvent.mouseEnter(hitArea);

    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('08-11 价格 100元');
    expect(childSignature(plot)).toEqual(plotChildrenBefore);
    expect(svg.innerHTML).toBe(svgMarkupBefore);
    expect(svg.getAttribute('viewBox')).toBe(viewBoxBefore);

    fireEvent.mouseLeave(hitArea);

    expect(tooltip).toHaveAttribute('data-visible', 'false');
    expect(childSignature(plot)).toEqual(plotChildrenBefore);
    expect(svg.innerHTML).toBe(svgMarkupBefore);
  });

  it('adjusts edge placement and supports keyboard focus on data points', () => {
    const { container } = renderChart();
    const tooltip = container.querySelector('.chart-tooltip') as HTMLElement;
    const hitAreas = Array.from(container.querySelectorAll('.chart-hit-area')) as SVGElement[];

    fireEvent.mouseEnter(hitAreas[0]);
    expect(tooltip).toHaveAttribute('data-x-edge', 'left');
    expect(tooltip).toHaveAttribute('data-y-edge', 'above');

    fireEvent.mouseEnter(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-x-edge', 'center');
    expect(tooltip).toHaveAttribute('data-y-edge', 'below');

    fireEvent.mouseEnter(hitAreas[2]);
    expect(tooltip).toHaveAttribute('data-x-edge', 'right');

    fireEvent.focus(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('08-12 价格 200元');

    fireEvent.blur(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'false');
  });

  it('keeps product price, displayed sales, sales delta, and inventory charts working across 3/7/30 day ranges', async () => {
    const user = userEvent.setup();
    renderAt('/products/demo-001');

    expect(screen.getByText('纵轴：价格（元）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 价格 129元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近3天' }));
    expect(screen.queryByLabelText(/08-07 价格/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近7天' }));
    expect(screen.getByLabelText(/08-07 价格 132元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '销量' }));
    expect(screen.getByText('纵轴：平台展示销量（件）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 平台展示销量 1206件/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '每日增量' }));
    expect(screen.getByText('纵轴：销量增量（件/有效周期）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 每日增量 18件\/有效周期/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '库存' }));
    expect(screen.getByText('纵轴：库存（件）')).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 库存 31件/)).toBeInTheDocument();
  });

  it('keeps change-center price, inventory, and store-dynamic trend content through range switches', async () => {
    const user = userEvent.setup();
    renderAt('/changes');

    await user.click(screen.getByRole('button', { name: /便携式直播补光灯套餐.*降价/ }));
    expect(screen.getByRole('img', { name: '价格趋势，单位 元' })).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 价格 129元/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近3天' }));
    expect(screen.queryByLabelText(/08-07 价格/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '近30天' }));
    expect(screen.getByLabelText(/07-15 价格 159元/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /无线静音蓝牙键盘.*库存减少/ }));
    expect(screen.getByRole('img', { name: '库存趋势，单位 件' })).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 库存 28件/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /蓝海数码配件旗舰店.*今日新发现 6 件/ }));
    expect(screen.getByRole('img', { name: '商品动态趋势，单位 件/日' })).toBeInTheDocument();
    expect(screen.getByLabelText(/08-13 新发现 6件\/日/)).toBeInTheDocument();
  });
});
