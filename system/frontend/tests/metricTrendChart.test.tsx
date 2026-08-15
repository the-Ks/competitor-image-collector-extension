import { fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MetricTrendChart, type TrendLine } from '../src/components/MetricTrendChart';
import type { UiDemoTrendPoint, UiTrendRange } from '../src/types/ui';
import { sliceTrend } from '../src/utils/comparison';

const cssText = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8').replace(/\r\n/g, '\n');

const samplePoints: UiDemoTrendPoint[] = [
  { date: '07-15', value: 159, reliable: true },
  { date: '08-07', value: 132, reliable: true },
  { date: '08-08', value: 136, reliable: true },
  { date: '08-09', value: 135, reliable: true },
  { date: '08-10', value: 138, reliable: true },
  { date: '08-11', value: 139, reliable: true },
  { date: '08-12', value: 139, reliable: true },
  { date: '08-13', value: 129, reliable: true },
];

const sampleLines: TrendLine[] = [
  {
    label: '价格',
    tone: 'blue',
    points: samplePoints.slice(-3),
  },
];

function cssRule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return cssText.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
}

function renderChart(lines = sampleLines, unit = '元', yLabel = '价格') {
  return render(
    <MetricTrendChart
      title={`${yLabel}趋势`}
      yLabel={yLabel}
      unit={unit}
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
    expect(tooltip).toHaveTextContent('08-11 价格 139元');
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
    expect(['above', 'below']).toContain(tooltip.getAttribute('data-y-edge'));

    fireEvent.mouseEnter(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-x-edge', 'center');
    expect(tooltip).toHaveAttribute('data-y-edge', 'below');

    fireEvent.mouseEnter(hitAreas[2]);
    expect(tooltip).toHaveAttribute('data-x-edge', 'right');

    fireEvent.focus(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('08-12 价格 139元');

    fireEvent.blur(hitAreas[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'false');
  });

  it('renders price, displayed sales, sales delta, and inventory metric content directly', () => {
    const cases: Array<{ label: string; yLabel: string; unit: string; value: number }> = [
      { label: '价格', yLabel: '价格', unit: '元', value: 129 },
      { label: '平台展示销量', yLabel: '平台展示销量', unit: '件', value: 1206 },
      { label: '每日增量', yLabel: '销量增量', unit: '件/有效周期', value: 18 },
      { label: '库存', yLabel: '库存', unit: '件', value: 31 },
    ];

    for (const item of cases) {
      const { unmount, getByRole, getByLabelText } = renderChart([
        { label: item.label, tone: 'blue', points: [{ date: '08-13', value: item.value, reliable: true }] },
      ], item.unit, item.yLabel);
      expect(getByRole('img', { name: `${item.yLabel}趋势，单位 ${item.unit}` })).toBeInTheDocument();
      expect(getByLabelText(new RegExp(`08-13 ${item.label} ${item.value}${item.unit}`))).toBeInTheDocument();
      unmount();
    }
  });

  it('keeps 3/7/30 day slicing contracts available for callers', () => {
    const ranges: Record<UiTrendRange, string[]> = {
      近3天: ['08-11', '08-12', '08-13'],
      近7天: ['08-07', '08-08', '08-09', '08-10', '08-11', '08-12', '08-13'],
      近30天: ['07-15', '08-07', '08-08', '08-09', '08-10', '08-11', '08-12', '08-13'],
    };

    for (const [range, expectedDates] of Object.entries(ranges) as Array<[UiTrendRange, string[]]>) {
      expect(sliceTrend(samplePoints, range).map((point) => point.date)).toEqual(expectedDates);
    }
  });
});
