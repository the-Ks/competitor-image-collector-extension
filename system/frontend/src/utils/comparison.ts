import type { StoreComparisonMetric, StoreComparisonMode, UiDemoStore, UiDemoStoreScan } from '../types/ui';

export const comparisonOptions: { id: StoreComparisonMode; label: string; baselineLabel: string; requiredDays: number }[] = [
  { id: 'yesterday', label: '较昨日', baselineLabel: '昨日', requiredDays: 1 },
  { id: 'avg3', label: '较前3日平均', baselineLabel: '前3日平均', requiredDays: 3 },
  { id: 'avg7', label: '较前7日平均', baselineLabel: '前7日平均', requiredDays: 7 },
];

export const storeMetricLabels: Record<StoreComparisonMetric, string> = {
  newProducts: '今日新发现',
  suspectedRemoved: '今日疑似下架',
  confirmedRemoved: '今日确认下架',
  outOfStock: '今日缺货',
  restocked: '今日补货',
};

export type ComparisonResult = {
  status: 'ok' | 'zero-baseline' | 'insufficient' | 'no-conclusion';
  today: number | null;
  baseline: number | null;
  diff: number | null;
  percent: number | null;
  direction: 'up' | 'down' | 'flat' | 'unknown';
  baselineLabel: string;
  message: string;
};

function isReliable(scan: UiDemoStoreScan) {
  return scan.completeness === '完整';
}

function metricValue(scan: UiDemoStoreScan, metric: StoreComparisonMetric) {
  return scan[metric];
}

function rounded(value: number) {
  return Number.isInteger(value) ? value : Number(value.toFixed(1));
}

function formatPercent(value: number) {
  const roundedValue = Math.abs(value) >= 10 ? Math.round(value) : Number(value.toFixed(1));
  return `${value > 0 ? '+' : ''}${roundedValue}%`;
}

export function calculateComparison(
  scans: UiDemoStoreScan[],
  metric: StoreComparisonMetric,
  mode: StoreComparisonMode,
): ComparisonResult {
  const option = comparisonOptions.find((item) => item.id === mode) ?? comparisonOptions[0];
  const todayScan = scans.at(-1);
  const today = todayScan ? metricValue(todayScan, metric) : null;

  if (!todayScan || !isReliable(todayScan) || today === null) {
    return {
      status: 'no-conclusion',
      today,
      baseline: null,
      diff: null,
      percent: null,
      direction: 'unknown',
      baselineLabel: option.baselineLabel,
      message: '当日无可靠结论',
    };
  }

  const comparisonWindow = scans.slice(0, -1).slice(-option.requiredDays);
  const history = comparisonWindow.filter((scan) => isReliable(scan) && metricValue(scan, metric) !== null);

  if (history.length < option.requiredDays) {
    return {
      status: 'insufficient',
      today,
      baseline: null,
      diff: null,
      percent: null,
      direction: 'unknown',
      baselineLabel: option.baselineLabel,
      message: '对比数据不足',
    };
  }

  const baseline = history.reduce((sum, scan) => sum + (metricValue(scan, metric) ?? 0), 0) / option.requiredDays;
  const diff = today - baseline;

  if (baseline === 0) {
    return {
      status: diff === 0 ? 'ok' : 'zero-baseline',
      today,
      baseline,
      diff,
      percent: diff === 0 ? 0 : null,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
      baselineLabel: option.baselineLabel,
      message: diff === 0 ? `${option.baselineLabel} 0，无变化` : `较基准新增 ${rounded(Math.abs(diff))}`,
    };
  }

  const percent = (diff / baseline) * 100;
  return {
    status: 'ok',
    today,
    baseline: rounded(baseline),
    diff: rounded(diff),
    percent,
    direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
    baselineLabel: option.baselineLabel,
    message: `${diff > 0 ? '↑' : diff < 0 ? '↓' : '→'} ${rounded(Math.abs(diff))}（${formatPercent(percent)}）`,
  };
}

export function formatBaseline(value: number | null) {
  if (value === null) return '无可用基准';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function aggregateStoreScans(stores: UiDemoStore[]): UiDemoStoreScan[] {
  const dates = Array.from(new Set(stores.flatMap((store) => store.scans.map((scan) => scan.scannedAt))));

  return dates.map((date) => {
    const scans = stores.map((store) => store.scans.find((scan) => scan.scannedAt === date)).filter(Boolean) as UiDemoStoreScan[];
    const reliable = scans.filter(isReliable);
    const sum = (metric: StoreComparisonMetric) =>
      reliable.reduce((total, scan) => total + (metricValue(scan, metric) ?? 0), 0);

    return {
      id: `aggregate-${date}`,
      scannedAt: date,
      completeness: reliable.length > 0 ? '完整' : '不完整',
      totalProducts: reliable.reduce((total, scan) => total + scan.totalProducts, 0),
      newProducts: reliable.length > 0 ? sum('newProducts') : null,
      suspectedRemoved: reliable.length > 0 ? sum('suspectedRemoved') : null,
      confirmedRemoved: reliable.length > 0 ? sum('confirmedRemoved') : null,
      outOfStock: reliable.length > 0 ? sum('outOfStock') : null,
      restocked: reliable.length > 0 ? sum('restocked') : null,
      note: reliable.length === scans.length ? '全部可靠扫描汇总' : '仅汇总可靠扫描，排除不完整或异常扫描',
    };
  });
}

export function sliceTrend<T>(items: T[], range: '近3天' | '近7天' | '近30天') {
  const size = range === '近3天' ? 3 : range === '近7天' ? 7 : 30;
  return items.slice(-size);
}
