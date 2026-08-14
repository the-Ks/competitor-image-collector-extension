import { useMemo, useState } from 'react';
import type { Tone, UiDemoTrendPoint } from '../types/ui';

export type TrendLine = {
  label: string;
  points: UiDemoTrendPoint[];
  tone?: Tone;
};

type MetricTrendChartProps = {
  title: string;
  subtitle?: string;
  yLabel: string;
  unit: string;
  lines: TrendLine[];
  markerDate?: string;
  comparisonNote?: string;
  hideTitle?: boolean;
  compact?: boolean;
  hideAxisCopy?: boolean;
  hideLegend?: boolean;
  hideStats?: boolean;
  zeroBaseline?: boolean;
  interactiveLegend?: boolean;
};

type TooltipState = {
  label: string;
  x: number;
  y: number;
  xEdge: 'left' | 'center' | 'right';
  yEdge: 'above' | 'below';
};

const palette: Record<Tone, string> = {
  blue: '#111111',
  green: '#3a3a3a',
  orange: '#666666',
  red: '#000000',
  purple: '#8a8a8a',
  gray: '#b1b1b1',
};

const lineStyles = [
  { width: 3.6, dash: '', marker: 'circle' },
  { width: 3.1, dash: '8 5', marker: 'square' },
  { width: 2.7, dash: '2 5', marker: 'diamond' },
  { width: 4.1, dash: '10 4 2 4', marker: 'triangle' },
  { width: 2.3, dash: '14 5', marker: 'cross' },
] as const;

const plot = {
  left: 48,
  top: 48,
  right: 400,
  bottom: 168,
  width: 352,
  height: 120,
};

function numericValues(lines: TrendLine[]) {
  return lines.flatMap((line) => line.points.map((point) => point.value).filter((value): value is number => value !== null));
}

function xFor(index: number, count: number) {
  return plot.left + index * (plot.width / Math.max(count - 1, 1));
}

function yFor(value: number, min: number, max: number) {
  return plot.bottom - ((value - min) / Math.max(max - min, 1)) * plot.height;
}

function linePath(points: UiDemoTrendPoint[], min: number, max: number) {
  let started = false;
  return points
    .map((point, index) => {
      if (!point.reliable || point.value === null) {
        started = false;
        return '';
      }
      const x = xFor(index, points.length);
      const y = yFor(point.value, min, max);
      const command = started ? 'L' : 'M';
      started = true;
      return `${command} ${x} ${y}`;
    })
    .filter(Boolean)
    .join(' ');
}

function chartDomain(values: number[], zeroBaseline: boolean) {
  if (values.length === 0) {
    return { min: 0, max: 1 };
  }

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  if (zeroBaseline) {
    return { min: 0, max: Math.max(1, Math.ceil(rawMax * 1.15)) };
  }
  if (rawMin === rawMax) {
    const padding = Math.max(Math.abs(rawMin) * 0.05, 1);
    return { min: rawMin - padding, max: rawMax + padding };
  }

  const padding = Math.max((rawMax - rawMin) * 0.08, 1);
  return { min: rawMin - padding, max: rawMax + padding };
}

function chartTicks(min: number, max: number, zeroBaseline: boolean) {
  if (!zeroBaseline) {
    return [0, 0.5, 1].map((ratio) => min + (max - min) * ratio);
  }
  const top = Math.max(1, Math.ceil(max));
  const middle = Math.ceil(top / 2);
  return Array.from(new Set([0, middle, top]));
}

function stat(values: number[]) {
  if (values.length === 0) {
    return { max: null, min: null, avg: null, latest: null };
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    max,
    min,
    latest: values.at(-1) ?? null,
    avg: Number.isInteger(avg) ? avg : Number(avg.toFixed(1)),
  };
}

function formatTick(value: number, integerOnly: boolean) {
  if (integerOnly) return String(Math.max(0, Math.round(value)));
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function tooltipState(label: string, x: number, y: number): TooltipState {
  return {
    label,
    x,
    y,
    xEdge: x < 112 ? 'left' : x > 318 ? 'right' : 'center',
    yEdge: y < 82 ? 'below' : 'above',
  };
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatDelta(value: number | null, unit: string) {
  if (value === null) return '不足';
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(1));
  return `${value > 0 ? '+' : ''}${rounded}${unit}`;
}

function summaryValues(lines: TrendLine[], unit: string) {
  const valuesByDate = new Map<string, number>();
  lines.forEach((line) => {
    line.points.forEach((point) => {
      if (!point.reliable || point.value === null) return;
      valuesByDate.set(point.date, (valuesByDate.get(point.date) ?? 0) + point.value);
    });
  });
  const totals = Array.from(valuesByDate.values());
  const today = totals.at(-1) ?? null;
  const yesterday = totals.at(-2) ?? null;
  const prev3 = totals.slice(-4, -1);
  const prev7 = totals.slice(-8, -1);
  const latestByLine = lines.map((line) => {
    const latest = [...line.points].reverse().find((point) => point.reliable && point.value !== null);
    return `${line.label} ${latest?.value ?? '无'}${unit}`;
  });

  return [
    `当日事件记录数：${today ?? '无'}${today === null ? '' : unit}`,
    ...latestByLine,
    `较昨日：${today === null || yesterday === null ? '不足' : formatDelta(today - yesterday, unit)}`,
    `较前3个有效日平均：${today === null || prev3.length !== 3 ? '不足' : formatDelta(today - average(prev3), unit)}`,
    `较前7个有效日平均：${today === null || prev7.length !== 7 ? '不足' : formatDelta(today - average(prev7), unit)}`,
  ];
}

function singleLineSummary(line: TrendLine, unit: string) {
  const values = line.points.filter((point) => point.reliable && point.value !== null).map((point) => point.value as number);
  const stats = stat(values);
  const yesterday = values.at(-2) ?? null;
  const prev3 = values.slice(-4, -1);
  const prev7 = values.slice(-8, -1);
  return [
    `${line.label}最高值：${stats.max ?? '无'}${stats.max === null ? '' : unit}`,
    `${line.label}最低值：${stats.min ?? '无'}${stats.min === null ? '' : unit}`,
    `${line.label}平均值：${stats.avg ?? '无'}${stats.avg === null ? '' : unit}`,
    `${line.label}今日值：${stats.latest ?? '无'}${stats.latest === null ? '' : unit}`,
    `较昨日：${stats.latest === null || yesterday === null ? '不足' : formatDelta(stats.latest - yesterday, unit)}`,
    `较前3个有效日平均：${stats.latest === null || prev3.length !== 3 ? '不足' : formatDelta(stats.latest - average(prev3), unit)}`,
    `较前7个有效日平均：${stats.latest === null || prev7.length !== 7 ? '不足' : formatDelta(stats.latest - average(prev7), unit)}`,
  ];
}

function markerShape(kind: (typeof lineStyles)[number]['marker'], x: number, y: number, isMarker: boolean, color: string) {
  const size = isMarker ? 12 : 9;
  if (kind === 'square') {
    return <rect x={x - size / 2} y={y - size / 2} width={size} height={size} fill={isMarker ? '#f5f5f5' : color} stroke={color} strokeWidth={isMarker ? 3 : 0} aria-hidden="true" />;
  }
  if (kind === 'diamond') {
    return <path d={`M ${x} ${y - size / 1.7} L ${x + size / 1.7} ${y} L ${x} ${y + size / 1.7} L ${x - size / 1.7} ${y} Z`} fill={isMarker ? '#f5f5f5' : color} stroke={color} strokeWidth={isMarker ? 3 : 0} aria-hidden="true" />;
  }
  if (kind === 'triangle') {
    return <path d={`M ${x} ${y - size / 1.5} L ${x + size / 1.5} ${y + size / 1.8} L ${x - size / 1.5} ${y + size / 1.8} Z`} fill={isMarker ? '#f5f5f5' : color} stroke={color} strokeWidth={isMarker ? 3 : 0} aria-hidden="true" />;
  }
  if (kind === 'cross') {
    return (
      <g aria-hidden="true">
        <line x1={x - size / 2} y1={y} x2={x + size / 2} y2={y} stroke={color} strokeWidth={isMarker ? 3 : 2} />
        <line x1={x} y1={y - size / 2} x2={x} y2={y + size / 2} stroke={color} strokeWidth={isMarker ? 3 : 2} />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={isMarker ? 6 : 4} fill={isMarker ? '#f5f5f5' : color} stroke={color} strokeWidth={isMarker ? 3 : 0} aria-hidden="true" />;
}

export function MetricTrendChart({
  title,
  subtitle,
  yLabel,
  unit,
  lines,
  markerDate,
  comparisonNote,
  hideTitle = false,
  compact = false,
  hideAxisCopy = false,
  hideLegend = false,
  hideStats = false,
  zeroBaseline = false,
  interactiveLegend = false,
}: MetricTrendChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hiddenLabels, setHiddenLabels] = useState<string[]>([]);
  const [highlightLabel, setHighlightLabel] = useState<string | null>(null);
  const visibleLines = useMemo(() => lines.filter((line) => !hiddenLabels.includes(line.label)), [hiddenLabels, lines]);
  const values = useMemo(() => numericValues(visibleLines), [visibleLines]);
  const { min, max } = useMemo(() => chartDomain(values, zeroBaseline), [values, zeroBaseline]);
  const dates = lines[0]?.points.map((point) => point.date) ?? [];
  const unreliableDates = dates.filter((date) => lines.some((line) => line.points.find((point) => point.date === date && !point.reliable)));

  const toggleLine = (label: string) => {
    if (!interactiveLegend) return;
    setHiddenLabels((current) => {
      const hidden = current.includes(label);
      if (!hidden && current.length === lines.length - 1) return current;
      return hidden ? current.filter((item) => item !== label) : [...current, label];
    });
  };

  if (values.length === 0) {
    return (
      <div className="readable-chart empty-chart">
        {hideTitle ? null : <h3>{title}</h3>}
        <p>{subtitle ?? '当前范围内没有可靠数据。'}</p>
        <strong>空数据：当日无可靠结论</strong>
      </div>
    );
  }

  const summary = visibleLines.length === 1 ? singleLineSummary(visibleLines[0], unit) : summaryValues(visibleLines, unit);

  return (
    <div className={`readable-chart ${compact ? 'compact-chart' : ''}`}>
      <div className="chart-heading">
        <div>
          {hideTitle ? null : <h3>{title}</h3>}
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {hideAxisCopy ? null : <div className="chart-axis-copy">
          <span>横轴：日期</span>
          <span>
            纵轴：{yLabel}（{unit}）
          </span>
        </div>}
      </div>
      <div className="chart-plot" data-zero-baseline={zeroBaseline ? 'true' : 'false'}>
        <svg viewBox="0 0 430 230" role="img" aria-label={`${title}，单位 ${unit}`}>
          <line x1={plot.left} y1={plot.bottom} x2={plot.right} y2={plot.bottom} className="chart-axis" />
          <line x1={plot.left} y1={plot.top} x2={plot.left} y2={plot.bottom} className="chart-axis" />
          {unreliableDates.map((date) => {
            const index = dates.indexOf(date);
            const x = xFor(index, dates.length);
            const label = `${date} 扫描不完整，当日不生成业务结论`;
            return (
              <g key={date}>
                <rect x={x - 8} y={plot.top} width="16" height={plot.height} className="chart-incomplete-band" aria-hidden="true" />
                <rect
                  className="chart-hit-area"
                  x={x - 12}
                  y={plot.top}
                  width="24"
                  height={plot.height}
                  tabIndex={0}
                  role="img"
                  aria-label={label}
                  onMouseEnter={() => setTooltip(tooltipState(label, x, plot.top + 18))}
                  onFocus={() => setTooltip(tooltipState(label, x, plot.top + 18))}
                  onMouseLeave={() => setTooltip(null)}
                  onBlur={() => setTooltip(null)}
                >
                  <title>{label}</title>
                </rect>
              </g>
            );
          })}
          {chartTicks(min, max, zeroBaseline).map((value) => {
            const y = yFor(value, min, max);
            return (
              <g key={value}>
                <line x1={plot.left} y1={y} x2={plot.right} y2={y} className="chart-grid" />
                <text x="8" y={y + 4} className="chart-tick">
                  {formatTick(value, zeroBaseline)}
                </text>
              </g>
            );
          })}
          {dates.map((date, index) => {
            if (index !== 0 && index !== Math.floor((dates.length - 1) / 2) && index !== dates.length - 1) return null;
            const x = xFor(index, dates.length);
            return (
              <text key={date} x={x - 18} y="196" className={`chart-tick${unreliableDates.includes(date) ? ' incomplete-date' : ''}`}>
                {date}
              </text>
            );
          })}
          {visibleLines.map((line, visibleIndex) => {
            const sourceIndex = lines.findIndex((item) => item.label === line.label);
            const color = palette[line.tone ?? (sourceIndex === 0 ? 'blue' : 'orange')];
            const visual = lineStyles[sourceIndex % lineStyles.length];
            const dimmed = highlightLabel !== null && highlightLabel !== line.label;
            const latestPoint = [...line.points].reverse().find((point) => point.reliable && point.value !== null);
            const latestIndex = latestPoint ? line.points.findIndex((point) => point.date === latestPoint.date) : -1;
            const latestX = latestIndex >= 0 ? xFor(latestIndex, line.points.length) : plot.right;
            const latestY = latestPoint?.value !== null && latestPoint?.value !== undefined ? yFor(latestPoint.value, min, max) : plot.top;
            return (
              <g key={line.label} className={dimmed ? 'chart-line-dimmed' : undefined} data-line-index={visibleIndex}>
                <path
                  d={linePath(line.points, min, max)}
                  fill="none"
                  stroke={color}
                  strokeWidth={visual.width}
                  strokeLinecap="round"
                  strokeDasharray={visual.dash}
                />
                {latestPoint ? (
                  <text x={Math.min(latestX + 8, 342)} y={Math.max(latestY - 8, 18)} className="chart-end-label">
                    {line.label} {latestPoint.value}{unit}
                  </text>
                ) : null}
                {line.points.map((point, index) => {
                  if (!point.reliable || point.value === null) return null;
                  const x = xFor(index, line.points.length);
                  const y = yFor(point.value, min, max);
                  const isMarker = point.date === markerDate;
                  const label = `${point.date} ${line.label} ${point.value}${unit}`;
                  const nextTooltip = tooltipState(label, x, y);
                  return (
                    <g key={`${line.label}-${point.date}`}>
                      {markerShape(visual.marker, x, y, isMarker, color)}
                      <circle
                        className="chart-hit-area"
                        cx={x}
                        cy={y}
                        r="13"
                        tabIndex={0}
                        role="img"
                        aria-label={label}
                        onMouseEnter={() => setTooltip(nextTooltip)}
                        onFocus={() => setTooltip(nextTooltip)}
                        onMouseLeave={() => setTooltip(null)}
                        onBlur={() => setTooltip(null)}
                      >
                        <title>{label}</title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div
          className="chart-tooltip"
          role="status"
          aria-hidden={tooltip ? undefined : true}
          data-visible={tooltip ? 'true' : 'false'}
          data-x-edge={tooltip?.xEdge ?? 'center'}
          data-y-edge={tooltip?.yEdge ?? 'above'}
          style={{
            left: `${((tooltip?.x ?? 215) / 430) * 100}%`,
            top: `${((tooltip?.y ?? 115) / 230) * 100}%`,
          }}
        >
          {tooltip?.label ?? ''}
        </div>
      </div>
      {hideLegend || lines.length <= 1 ? null : <div className="chart-legend" aria-label="趋势图图例">
        {lines.map((line, index) => {
          const hidden = hiddenLabels.includes(line.label);
          return (
            <button
              key={line.label}
              type="button"
              aria-pressed={!hidden}
              className={hidden ? 'muted' : ''}
              onClick={() => toggleLine(line.label)}
              onMouseEnter={() => setHighlightLabel(line.label)}
              onFocus={() => setHighlightLabel(line.label)}
              onMouseLeave={() => setHighlightLabel(null)}
              onBlur={() => setHighlightLabel(null)}
            >
              <i
                data-shape={lineStyles[index % lineStyles.length].marker}
                style={{
                  backgroundColor: palette[line.tone ?? (index === 0 ? 'blue' : 'orange')],
                  borderStyle: lineStyles[index % lineStyles.length].dash ? 'dashed' : 'solid',
                }}
              />
              {line.label}
            </button>
          );
        })}
      </div>}
      {hideStats ? null : <div className="chart-stat-grid">
        {summary.map((item) => (
          <span key={item}>{item}</span>
        ))}
        {comparisonNote ? <span>{comparisonNote}</span> : null}
      </div>}
      {lines.some((line) => line.points.some((point) => !point.reliable)) ? (
        <p className="chart-note">扫描不完整的日期使用断线和浅灰日期标记；当日不生成业务结论，也不进入平均值。</p>
      ) : null}
    </div>
  );
}
