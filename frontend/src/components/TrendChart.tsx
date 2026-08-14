type TrendChartProps = {
  series: Record<string, number[]>;
};

const palette = ['#f5f5f5', '#bdbdbd', '#737373', '#404040'];

function pointsFor(values: number[]) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(max - min, 1);
  return values
    .map((value, index) => {
      const x = 16 + index * (268 / Math.max(values.length - 1, 1));
      const y = 128 - ((value - min) / range) * 92;
      return `${x},${y}`;
    })
    .join(' ');
}

export function TrendChart({ series }: TrendChartProps) {
  return (
    <div className="trend-chart" aria-label="商品变化趋势演示图">
      <svg viewBox="0 0 320 150" role="img" aria-label="最近趋势">
        <line x1="16" y1="128" x2="304" y2="128" className="chart-axis" />
        <line x1="16" y1="36" x2="304" y2="36" className="chart-grid" />
        {Object.entries(series).map(([label, values], index) => (
          <polyline
            key={label}
            points={pointsFor(values)}
            fill="none"
            stroke={palette[index % palette.length]}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div className="chart-legend">
        {Object.keys(series).map((label, index) => (
          <span key={label}>
            <i style={{ backgroundColor: palette[index % palette.length] }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
