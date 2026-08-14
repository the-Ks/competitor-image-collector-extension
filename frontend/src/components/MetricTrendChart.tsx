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
  green: '#404040',
  orange: '#737373',
  red: '#000000',
  purple: '#bdbdbd',
  gray: '#8a8a8a',
};

const lineStyles = [
  { width: 3.5, dash: '', marker: 'circle' },
  { width: 3, dash: '8 5', marker: 'square' },
  { width: 2.5, dash: '2 5', marker: 'circle' },
  { width: 4, dash: '10 4 2 4', marker: 'square' },
  { width: 2, dash: '14 5', marker: 'circle' },
] as const;

function numericValues(lines: TrendLine[]) {
  return lines.flatMap((line) => line.points.map((point) => point.value).filter((value): value is number => value !== null));
}

function linePath(points: UiDemoTrendPoint[], min: number, max: number) {
  const range = Math.max(max - min, 1);
  let started = false;
  return points
    .map((point, index) => {
      if (!point.reliable || point.value === null) {
        started = false;
        return '';
      }
      const x = 48 + index * (352 / Math.max(points.length - 1, 1));
      const y = 168 - ((point.value - min) / range) * 120;
      const command = started ? 'L' : 'M';
      started = true;
      return `${command} ${x} ${y}`;
    })
    .filter(Boolean)
    .join(' ');
}

function chartDomain(values: number[]) {
  if (values.length === 0) {
    return { min: 0, max: 1 };
  }

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  if (rawMin === rawMax) {
    const padding = Math.max(Math.abs(rawMin) * 0.05, 1);
    return { min: rawMin - padding, max: rawMax + padding };
  }

  const padding = Math.max((rawMax - rawMin) * 0.08, 1);
  return { min: rawMin - padding, max: rawMax + padding };
}

function stat(values: number[]) {
  if (values.length === 0) {
    return { max: null, min: null, avg: null };
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    max,
    min,
    avg: Number.isInteger(avg) ? avg : Number(avg.toFixed(1)),
  };
}

function formatTick(value: number) {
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
}: MetricTrendChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const values = useMemo(() => numericValues(lines), [lines]);
  const stats = useMemo(() => stat(values), [values]);
  const { min, max } = useMemo(() => chartDomain(values), [values]);
  const dates = lines[0]?.points.map((point) => point.date) ?? [];

  if (values.length === 0) {
    return (
      <div className="readable-chart empty-chart">
        {hideTitle ? null : <h3>{title}</h3>}
        <p>{subtitle ?? '当前范围内没有可靠数据。'}</p>
        <strong>空数据：当日无可靠结论</strong>
      </div>
    );
  }

  return (
    <div className={`readable-chart ${compact ? 'compact-chart' : ''}`}>
      <div className="chart-heading">
        <div>
          {hideTitle ? null : <h3>{title}</h3>}
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {hideAxisCopy ? null : <div className="chart-axis-copy">
          <span>横坐标：日期</span>
          <span>
            纵坐标：{yLabel}（{unit}）
          </span>
        </div>}
      </div>
      <div className="chart-plot">
        <svg viewBox="0 0 430 230" role="img" aria-label={`${title}，单位 ${unit}`}>
          <line x1="48" y1="168" x2="400" y2="168" className="chart-axis" />
          <line x1="48" y1="48" x2="48" y2="168" className="chart-axis" />
          {[0, 0.5, 1].map((ratio) => {
            const y = 168 - ratio * 120;
            const value = min + (max - min) * ratio;
            return (
              <g key={ratio}>
                <line x1="48" y1={y} x2="400" y2={y} className="chart-grid" />
                <text x="8" y={y + 4} className="chart-tick">
                  {formatTick(value)}
                </text>
              </g>
            );
          })}
          {dates.map((date, index) => {
            if (index !== 0 && index !== Math.floor((dates.length - 1) / 2) && index !== dates.length - 1) return null;
            const x = 48 + index * (352 / Math.max(dates.length - 1, 1));
            return (
              <text key={date} x={x - 18} y="196" className="chart-tick">
                {date}
              </text>
            );
          })}
          {lines.map((line, lineIndex) => {
            const color = palette[line.tone ?? (lineIndex === 0 ? 'blue' : 'orange')];
            const visual = lineStyles[lineIndex % lineStyles.length];
            return (
              <g key={line.label}>
                <path
                  d={linePath(line.points, min, max)}
                  fill="none"
                  stroke={color}
                  strokeWidth={visual.width}
                  strokeLinecap="round"
                  strokeDasharray={visual.dash}
                />
                {line.points.map((point, index) => {
                  if (!point.reliable || point.value === null) return null;
                  const x = 48 + index * (352 / Math.max(line.points.length - 1, 1));
                  const y = 168 - ((point.value - min) / Math.max(max - min, 1)) * 120;
                  const isMarker = point.date === markerDate;
                  const label = `${point.date} ${line.label} ${point.value}${unit}`;
                  const nextTooltip = tooltipState(label, x, y);
                  return (
                    <g key={`${line.label}-${point.date}`}>
                      {visual.marker === 'square' ? (
                        <rect
                          x={x - (isMarker ? 6 : 4)}
                          y={y - (isMarker ? 6 : 4)}
                          width={isMarker ? 12 : 8}
                          height={isMarker ? 12 : 8}
                          fill={isMarker ? '#f5f5f5' : color}
                          stroke={isMarker ? color : 'transparent'}
                          strokeWidth={isMarker ? 3 : 0}
                          aria-hidden="true"
                        />
                      ) : (
                        <circle
                          cx={x}
                          cy={y}
                          r={isMarker ? 6 : 4}
                          fill={isMarker ? '#f5f5f5' : color}
                          stroke={isMarker ? color : 'transparent'}
                          strokeWidth={isMarker ? 3 : 0}
                          aria-hidden="true"
                        />
                      )}
                      <circle
                        className="chart-hit-area"
                        cx={x}
                        cy={y}
                        r="12"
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
      {hideLegend || lines.length <= 1 ? null : <div className="chart-legend">
        {lines.map((line, index) => (
          <span key={line.label}>
            <i
              data-shape={lineStyles[index % lineStyles.length].marker}
              style={{
                backgroundColor: palette[line.tone ?? (index === 0 ? 'blue' : 'orange')],
                borderStyle: lineStyles[index % lineStyles.length].dash ? 'dashed' : 'solid',
              }}
            />
            {line.label}
          </span>
        ))}
      </div>}
      {hideStats ? null : <div className="chart-stat-grid">
        <span>最高值：{stats.max ?? '无'}{stats.max === null ? '' : unit}</span>
        <span>最低值：{stats.min ?? '无'}{stats.min === null ? '' : unit}</span>
        <span>平均值：{stats.avg ?? '无'}{stats.avg === null ? '' : unit}</span>
        <span>{comparisonNote ?? '相比昨日、前3日平均、前7日平均见当前对象说明'}</span>
      </div>}
      {lines.some((line) => line.points.some((point) => !point.reliable)) ? (
        <p className="chart-note">标记为扫描不完整的日期不生成业务变化数值，当日无可靠结论。</p>
      ) : null}
    </div>
  );
}
