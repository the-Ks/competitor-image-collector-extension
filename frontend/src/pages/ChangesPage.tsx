import { useMemo, useState } from 'react';
import { FilterPopover } from '../components/FilterPopover';
import { MetricTrendChart, type TrendLine } from '../components/MetricTrendChart';
import { StatusBadge } from '../components/StatusBadge';
import { changeTypes, demoChanges, demoProducts, platforms, severities, systemJudgements, userChangeStatuses } from '../mocks/demoData';
import type {
  DemoChangeType,
  DemoPlatform,
  DemoSeverity,
  DemoSystemJudgement,
  DemoUserChangeStatus,
  UiDemoChange,
  UiTrendRange,
} from '../types/ui';
import { sliceTrend } from '../utils/comparison';
import { productAccentStyle } from '../utils/productAccent';

const demoProductById = new Map(demoProducts.map((product) => [product.id, product]));

function productVisual(productId: string | null) {
  return productId ? demoProductById.get(productId)?.visual : undefined;
}

type ChangeFilters = {
  platform: '全部' | DemoPlatform;
  objectType: '全部' | '商品' | '店铺';
  changeType: '全部' | DemoChangeType;
  severity: '全部' | DemoSeverity;
  systemJudgement: '全部' | DemoSystemJudgement;
  userStatus: '全部' | DemoUserChangeStatus;
};

const defaultFilters: ChangeFilters = {
  platform: '全部',
  objectType: '全部',
  changeType: '全部',
  severity: '全部',
  systemJudgement: '全部',
  userStatus: '全部',
};

function appliedCount(filters: ChangeFilters) {
  return Object.values(filters).filter((value) => value !== '全部').length;
}

function trendComparison(points: UiDemoChange['trend']): string {
  const reliable = points.filter((point) => point.reliable && point.value !== null).map((point) => point.value as number);
  const latest = reliable.at(-1);
  const yesterday = reliable.at(-2);
  if (latest === undefined || yesterday === undefined) return '对比数据不足';

  const avg = (items: number[]) => items.reduce((sum, value) => sum + value, 0) / items.length;
  const last3 = reliable.slice(-4, -1);
  const last7 = reliable.slice(-8, -1);
  const dayDiff = latest - yesterday;
  const avg3 = last3.length === 3 ? latest - avg(last3) : null;
  const avg7 = last7.length === 7 ? latest - avg(last7) : null;
  const fmt = (value: number | null) => (value === null ? '不足' : `${value > 0 ? '+' : ''}${Number(value.toFixed(1))}`);
  return `相比昨日 ${fmt(dayDiff)}；相比前3日平均 ${fmt(avg3)}；相比前7日平均 ${fmt(avg7)}`;
}

function reliableValues(points: UiDemoChange['trend']) {
  return points.filter((point) => point.reliable && point.value !== null).map((point) => point.value as number);
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatMetric(value: number | null, unit: string) {
  if (value === null) return '不足';
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(1));
  return `${rounded}${unit}`;
}

function formatDelta(value: number | null, unit: string) {
  if (value === null) return '不足';
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(1));
  return `${value > 0 ? '+' : ''}${rounded}${unit}`;
}

function changeSummary(change: UiDemoChange, unit: string) {
  const values = reliableValues(change.trend);
  const latest = values.at(-1) ?? null;
  const previous = values.at(-2) ?? null;
  const last3 = values.slice(-4, -1);
  const last7 = values.slice(-8, -1);
  const percentMatch = change.magnitude.match(/[+-]?\d+(?:\.\d+)?%/);
  const headline =
    change.trendKind === 'price' && percentMatch
      ? `${change.before} → ${change.after}，${percentMatch[0]}`
      : `${change.before} → ${change.after}，${change.magnitude}`;

  const objectLabel = change.trendKind === 'price' ? '价格' : change.trendKind === 'inventory' ? '库存' : '值';

  return [
    { label: change.trendKind === 'price' ? '当前价格' : change.trendKind === 'inventory' ? '当前库存' : '当前值', value: formatMetric(latest, unit) },
    { label: '本次变化', value: headline },
    { label: `最高${objectLabel}`, value: formatMetric(values.length > 0 ? Math.max(...values) : null, unit) },
    { label: `最低${objectLabel}`, value: formatMetric(values.length > 0 ? Math.min(...values) : null, unit) },
    { label: `平均${objectLabel}`, value: formatMetric(values.length > 0 ? average(values) : null, unit) },
    { label: '较昨日', value: latest === null || previous === null ? '不足' : formatDelta(latest - previous, unit) },
    { label: '较前3日平均', value: latest === null || last3.length !== 3 ? '不足' : formatDelta(latest - average(last3), unit) },
    { label: '较前7日平均', value: latest === null || last7.length !== 7 ? '不足' : formatDelta(latest - average(last7), unit) },
  ];
}

function summaryItems(changes: UiDemoChange[]) {
  return [
    { label: '今日变化总数', value: changes.length, filter: '全部' as const },
    { label: '降价商品', value: changes.filter((change) => change.changeType === '降价').length, filter: '降价' as const },
    { label: '涨价商品', value: changes.filter((change) => change.changeType === '涨价').length, filter: '涨价' as const },
    { label: '新增缺货', value: changes.filter((change) => change.changeType === '缺货').length, filter: '缺货' as const },
    { label: '恢复有货', value: changes.filter((change) => change.changeType === '补货').length, filter: '补货' as const },
    { label: '观察中下架', value: changes.filter((change) => change.changeType === '疑似下架').length, filter: '疑似下架' as const },
  ];
}

function TrendPanel({ change, range, onRangeChange }: { change: UiDemoChange; range: UiTrendRange; onRangeChange: (range: UiTrendRange) => void }) {
  const rangeButtons: UiTrendRange[] = ['近3天', '近7天', '近30天'];
  const metricUnit = change.trendKind === 'price' ? '元' : change.trendKind === 'inventory' ? '件' : '件/日';
  const metricName = change.trendKind === 'price' ? '价格' : change.trendKind === 'inventory' ? '库存' : '变化数量';
  const markerDate = change.trend.at(-1)?.date;
  const panelTitle =
    change.trendKind === 'price'
      ? '价格趋势'
      : change.trendKind === 'inventory'
        ? '库存趋势'
        : change.trendKind === 'store-dynamic'
          ? '商品动态趋势'
          : change.trendKind === 'promotion'
            ? '优惠变化时间线'
            : change.trendKind === 'image'
              ? '图片版本对比'
              : '上下架证据时间线';
  const summary = change.trendKind === 'price' || change.trendKind === 'inventory' || change.trendKind === 'store-dynamic' ? changeSummary(change, metricUnit) : [];

  const lines: TrendLine[] =
    change.trendKind === 'store-dynamic' && change.storeTrend
      ? Object.entries(change.storeTrend).map(([label, points], index) => ({
          label,
          points: sliceTrend(points, range),
          tone: (['blue', 'orange', 'gray', 'red', 'purple'] as const)[index] ?? 'blue',
        }))
      : [{ label: change.metricLabel, points: sliceTrend(change.trend, range), tone: change.trendKind === 'price' ? 'blue' : 'green' }];

  return (
    <div
      className={`inline-trend-panel${change.productId ? ' product-accent-surface' : ''}`}
      style={productAccentStyle(productVisual(change.productId))}
      data-product-accent-id={change.productId ?? undefined}
    >
      <div className="trend-panel-header">
        <div>
          <h3>{change.objectType === '商品' ? `${panelTitle}｜${change.platform}｜${change.storeName}` : panelTitle}</h3>
          <p>
            {change.platform}｜{change.storeName}｜{change.metricLabel}｜本次 {change.before} → {change.after}｜{change.foundAt}
          </p>
        </div>
        <div className="segmented-control compact-segmented" aria-label="趋势时间范围">
          {rangeButtons.map((item) => (
            <button key={item} type="button" className={range === item ? 'active' : ''} onClick={() => onRangeChange(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>
      {change.trendKind === 'price' || change.trendKind === 'inventory' || change.trendKind === 'store-dynamic' ? (
        <div className="trend-detail-grid">
          <MetricTrendChart
            title={panelTitle}
            subtitle={change.trendKind === 'store-dynamic' ? '每日新发现、疑似下架、确认下架、缺货、补货数量，单位一致。' : undefined}
            yLabel={metricName}
            unit={metricUnit}
            lines={lines}
            markerDate={markerDate}
            comparisonNote={change.trendKind === 'store-dynamic' ? '店铺每日变化对比：见店铺详情完整口径' : trendComparison(change.trend)}
            hideTitle
            hideAxisCopy
            hideLegend={lines.length === 1}
            hideStats
            zeroBaseline={change.trendKind === 'store-dynamic'}
            interactiveLegend={change.trendKind === 'store-dynamic'}
            compact
          />
          <aside className="trend-summary-panel" aria-label={`${panelTitle}关键指标摘要`}>
            <strong>{change.trendKind === 'price' ? '当前变化节点' : '关键指标摘要'}</strong>
            <dl className="trend-summary-list">
              {summary.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      ) : null}
      {change.trendKind === 'promotion' ? (
        <div className="event-timeline">
          {change.promotionTimeline?.map((item) => (
            <article key={`${change.id}-${item.date}`}>
              <strong>{item.date}：{item.text}</strong>
              <span>{item.note}</span>
            </article>
          ))}
        </div>
      ) : null}
      {change.trendKind === 'image' ? (
        <div className="image-version-grid">
          <div className="image-version old-version">旧图：{change.before}</div>
          <div className="image-version new-version">新图：{change.after}</div>
          <div className="event-timeline">
            {change.imageVersions?.map((item) => (
              <article key={`${change.id}-${item.date}`}>
                <StatusBadge tone={item.tone}>{item.date}</StatusBadge>
                <span>{item.label}</span>
              </article>
            ))}
          </div>
        </div>
      ) : null}
      {change.trendKind === 'listing-evidence' ? (
        <div className="event-timeline">
          {change.evidenceTimeline?.map((item) => (
            <article key={`${change.id}-${item.date}`}>
              <StatusBadge tone={item.tone}>{item.label}</StatusBadge>
              <span>{item.date}：{item.description}</span>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ChangesPage() {
  const [keyword, setKeyword] = useState('');
  const [range, setRange] = useState('今天');
  const [trendRange, setTrendRange] = useState<UiTrendRange>('近7天');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<ChangeFilters>(defaultFilters);
  const [filters, setFilters] = useState<ChangeFilters>(defaultFilters);

  const filtered = useMemo(
    () =>
      demoChanges.filter((change) => {
        const term = keyword.trim();
        const matchesKeyword =
          term.length === 0 || change.productName.includes(term) || change.storeName.includes(term) || change.conclusion.includes(term);
        const matchesPlatform = filters.platform === '全部' || change.platform === filters.platform;
        const matchesObject = filters.objectType === '全部' || change.objectType === filters.objectType;
        const matchesType = filters.changeType === '全部' || change.changeType === filters.changeType;
        const matchesSeverity = filters.severity === '全部' || change.severity === filters.severity;
        const matchesSystem = filters.systemJudgement === '全部' || change.systemJudgement === filters.systemJudgement;
        const matchesUser = filters.userStatus === '全部' || change.userStatus === filters.userStatus;
        return matchesKeyword && matchesPlatform && matchesObject && matchesType && matchesSeverity && matchesSystem && matchesUser;
      }),
    [filters, keyword],
  );

  const activeFilterTags = useMemo(
    () =>
      [
        filters.platform !== '全部' ? { key: 'platform', label: `平台：${filters.platform}` } : null,
        filters.objectType !== '全部' ? { key: 'objectType', label: `对象：${filters.objectType}` } : null,
        filters.changeType !== '全部' ? { key: 'changeType', label: `变化：${filters.changeType}` } : null,
        filters.severity !== '全部' ? { key: 'severity', label: `重要程度：${filters.severity}` } : null,
        filters.systemJudgement !== '全部' ? { key: 'systemJudgement', label: `系统判断：${filters.systemJudgement}` } : null,
        filters.userStatus !== '全部' ? { key: 'userStatus', label: `用户处理：${filters.userStatus}` } : null,
      ].filter(Boolean) as { key: keyof ChangeFilters; label: string }[],
    [filters],
  );

  const removeTag = (key: keyof ChangeFilters) => {
    setFilters((current) => ({ ...current, [key]: '全部' }));
    setDraftFilters((current) => ({ ...current, [key]: '全部' }));
  };

  const toggleExpanded = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };
  const highSeverityCount = filtered.filter((change) => change.severity === '高').length;
  const reviewCount = filtered.filter((change) => change.systemJudgement === '待人工复核').length;
  const objectSummary = [
    { label: '商品变化', value: filtered.filter((change) => change.objectType === '商品').length },
    { label: '店铺变化', value: filtered.filter((change) => change.objectType === '店铺').length },
    { label: '高优先级', value: highSeverityCount },
    { label: '待人工复核', value: reviewCount },
  ];
  const typeSummary = changeTypes
    .map((type) => ({ type, count: filtered.filter((change) => change.changeType === type).length }))
    .filter((item) => item.count > 0);

  return (
    <section className="page-stack">
      <div className="context-layout changes-context-layout">
        <div className="context-layout-main">
          <section id="changes-overview" className="module-intro">
            <h2>今日变化概览</h2>
            <p>只展示可靠记录、系统观察中或待人工复核的业务变化；采集失败、验证码、插件离线留在采集任务页。</p>
          </section>
          <section className="summary-action-grid" aria-label="今日变化汇总">
            {summaryItems(demoChanges).map((item) => (
              <button
                key={item.label}
                type="button"
                className="summary-action-card"
                onClick={() => {
                  const next = { ...defaultFilters, changeType: item.filter };
                  setFilters(next);
                  setDraftFilters(next);
                }}
              >
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <small>点击作为本地快捷筛选</small>
              </button>
            ))}
          </section>
          <section id="changes-filter" className="panel">
            <div className="toolbar-row change-toolbar">
              <FilterPopover label="筛选" count={appliedCount(filters)} open={filterOpen} onToggle={() => setFilterOpen((value) => !value)} onClose={() => setFilterOpen(false)}>
                <div className="filter-grid">
                  <label>
                    平台
                    <select value={draftFilters.platform} onChange={(event) => setDraftFilters((current) => ({ ...current, platform: event.target.value as ChangeFilters['platform'] }))}>
                      <option>全部</option>
                      {platforms.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    对象类型
                    <select value={draftFilters.objectType} onChange={(event) => setDraftFilters((current) => ({ ...current, objectType: event.target.value as ChangeFilters['objectType'] }))}>
                      <option>全部</option>
                      <option>商品</option>
                      <option>店铺</option>
                    </select>
                  </label>
                  <label>
                    变化类型
                    <select value={draftFilters.changeType} onChange={(event) => setDraftFilters((current) => ({ ...current, changeType: event.target.value as ChangeFilters['changeType'] }))}>
                      <option>全部</option>
                      {changeTypes.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    重要程度
                    <select value={draftFilters.severity} onChange={(event) => setDraftFilters((current) => ({ ...current, severity: event.target.value as ChangeFilters['severity'] }))}>
                      <option>全部</option>
                      {severities.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    系统判断状态
                    <select value={draftFilters.systemJudgement} onChange={(event) => setDraftFilters((current) => ({ ...current, systemJudgement: event.target.value as ChangeFilters['systemJudgement'] }))}>
                      <option>全部</option>
                      {systemJudgements.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    用户处理状态
                    <select value={draftFilters.userStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, userStatus: event.target.value as ChangeFilters['userStatus'] }))}>
                      <option>全部</option>
                      {userChangeStatuses.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="dialog-actions">
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      setDraftFilters(defaultFilters);
                      setFilters(defaultFilters);
                    }}
                  >
                    重置
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      setFilters(draftFilters);
                      setFilterOpen(false);
                    }}
                  >
                    应用筛选
                  </button>
                </div>
              </FilterPopover>
              <label className="inline-search">
                <span>搜索变化、商品或店铺</span>
                <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索变化、商品或店铺" />
              </label>
              <label className="compact-select">
                <span className="sr-only">变化时间范围</span>
                <select value={range} onChange={(event) => setRange(event.target.value)}>
                  <option>今天</option>
                  <option>近 7 天</option>
                  <option>近 30 天</option>
                </select>
              </label>
            </div>
            {activeFilterTags.length > 0 ? (
              <div className="filter-tags" aria-label="已应用变化筛选">
                {activeFilterTags.map((tag) => (
                  <button key={tag.key} type="button" onClick={() => removeTag(tag.key)}>
                    {tag.label} ×
                  </button>
                ))}
              </div>
            ) : null}
          </section>
          <section id="changes-list" className="change-list" aria-label={`变化中心列表 ${range}`}>
            {filtered.map((change) => (
              <article
                key={change.id}
                className={`change-card${change.productId ? ' product-accent-surface' : ''}`}
                style={productAccentStyle(productVisual(change.productId))}
                data-product-accent-id={change.productId ?? undefined}
              >
                <button
                  type="button"
                  className="change-card-main"
                  aria-expanded={expandedId === change.id}
                  onClick={() => toggleExpanded(change.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      toggleExpanded(change.id);
                    }
                  }}
                >
                  <span className="mock-thumb" aria-hidden="true">
                    {change.thumbnailLabel ?? change.objectType}
                  </span>
                  <span className="change-main-copy">
                    <strong>{change.productName}</strong>
                    <span>{change.storeName}｜{change.platform}｜{change.objectType}｜{change.foundAt}</span>
                    <em>{change.conclusion}</em>
                    <small>
                      {change.before} → {change.after}；变化幅度：{change.magnitude}
                    </small>
                  </span>
                  <span className="change-status-stack">
                    <StatusBadge tone={change.severityTone}>{`重要程度：${change.severity}`}</StatusBadge>
                    <StatusBadge tone={change.systemTone}>{`系统：${change.systemJudgement}`}</StatusBadge>
                    <StatusBadge tone={change.userTone}>{`用户：${change.userStatus}`}</StatusBadge>
                  </span>
                </button>
                {expandedId === change.id ? <TrendPanel change={change} range={trendRange} onRangeChange={setTrendRange} /> : null}
              </article>
            ))}
          </section>
        </div>
        <aside className="context-layout-aside" aria-label="变化中心辅助信息">
          <section className="panel context-panel">
            <h2>当前结果摘要</h2>
            <div className="context-stat-list">
              {objectSummary.map((item) => (
                <article key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </article>
              ))}
            </div>
          </section>
          <section className="panel context-panel">
            <h2>变化类型</h2>
            <div className="context-list">
              {typeSummary.map((item) => (
                <span key={item.type}>{item.type}：{item.count} 条</span>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
