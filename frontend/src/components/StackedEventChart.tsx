import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Tone, UiDemoDashboardEventType, UiDemoDashboardTrendDay, UiDemoDashboardTrendItem, UiTrendRange } from '../types/ui';
import { sliceTrend } from '../utils/comparison';
import { StatusBadge } from './StatusBadge';

type StackedEventChartProps = {
  days: UiDemoDashboardTrendDay[];
  range: UiTrendRange;
};

const eventMeta: Record<UiDemoDashboardEventType, { tone: Tone; label: string }> = {
  价格变化: { tone: 'blue', label: '价格变化' },
  平台展示销量变化: { tone: 'green', label: '平台展示销量变化' },
  优惠变化: { tone: 'purple', label: '优惠变化' },
  库存变化: { tone: 'orange', label: '库存变化' },
  图片变化: { tone: 'gray', label: '图片变化' },
};

const eventTypes = Object.keys(eventMeta) as UiDemoDashboardEventType[];

function dayTotal(day: UiDemoDashboardTrendDay) {
  return eventTypes.reduce((sum, type) => sum + day.events[type], 0);
}

function selectedItems(days: UiDemoDashboardTrendDay[], date: string, type: UiDemoDashboardEventType): UiDemoDashboardTrendItem[] {
  return days.find((day) => day.date === date)?.items.filter((item) => item.type === type) ?? [];
}

export function StackedEventChart({ days, range }: StackedEventChartProps) {
  const visibleDays = useMemo(() => sliceTrend(days, range), [days, range]);
  const reliableDays = visibleDays.filter((day) => day.reliable);
  const [selection, setSelection] = useState<{ date: string; type: UiDemoDashboardEventType } | null>(() => {
    const latest = reliableDays.at(-1);
    return latest ? { date: latest.date, type: '价格变化' } : null;
  });
  const maxTotal = Math.max(...visibleDays.map(dayTotal), 1);
  const details = selection ? selectedItems(visibleDays, selection.date, selection.type) : [];

  if (reliableDays.length < 2) {
    return (
      <div className="compact-empty-state" role="status">
        <strong>暂无可用趋势</strong>
        <span>完成至少2次有效采集后生成趋势</span>
      </div>
    );
  }

  return (
    <div className="stacked-event-chart">
      <div className="chart-axis-copy">
        <span>横坐标：日期</span>
        <span>纵坐标：变化事件数（条/日）</span>
      </div>
      <div className="event-chart-plot" role="img" aria-label="全部监控商品每日变化事件趋势">
        <div className="event-y-axis" aria-hidden="true">
          <span>{maxTotal}</span>
          <span>{Math.ceil(maxTotal / 2)}</span>
          <span>0</span>
        </div>
        <div className="event-bars">
          {visibleDays.map((day) => {
            const total = dayTotal(day);
            return (
              <div key={day.date} className={`event-bar-column ${day.reliable ? '' : 'unreliable-day'}`}>
                <div className="event-stack" style={{ height: `${Math.max((total / maxTotal) * 100, day.reliable ? 8 : 4)}%` }}>
                  {eventTypes.map((type) => {
                    const value = day.events[type];
                    if (!day.reliable || value === 0) return null;
                    const active = selection?.date === day.date && selection.type === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        className={`event-stack-segment event-tone-${eventMeta[type].tone} ${active ? 'active' : ''}`}
                        style={{ flexGrow: value }}
                        aria-label={`${day.date} ${eventMeta[type].label} ${value}条，当日总数 ${total}条`}
                        title={`${day.date} ${eventMeta[type].label} ${value}条，当日总数 ${total}条`}
                        onClick={() => setSelection({ date: day.date, type })}
                        onFocus={() => setSelection({ date: day.date, type })}
                      >
                        <span>{value}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="event-bar-date">{day.date}</span>
                {!day.reliable ? <small>无可靠结论</small> : null}
              </div>
            );
          })}
        </div>
      </div>
      <div className="chart-legend">
        {eventTypes.map((type) => (
          <span key={type}>
            <i className={`legend-dot event-bg-${eventMeta[type].tone}`} />
            {eventMeta[type].label}
          </span>
        ))}
      </div>
      <div className="event-drilldown">
        <div>
          <strong>{selection ? `${selection.date} · ${selection.type}` : '选择柱段查看商品'}</strong>
          <span>{details.length > 0 ? `对应 ${details.length} 条 Mock 商品变化` : '该柱段没有可展示的可靠变化明细'}</span>
        </div>
        <div className="event-drilldown-list">
          {details.map((item) => (
            <Link key={item.id} className="event-drilldown-item" to={`/products/${item.productId}`}>
              <StatusBadge tone={eventMeta[item.type].tone}>{item.platform}</StatusBadge>
              <strong>{item.productName}</strong>
              <span>{item.storeName} · {item.summary}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
