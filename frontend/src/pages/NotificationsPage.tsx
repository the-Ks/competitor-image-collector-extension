import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { demoNotifications } from '../mocks/demoData';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState(demoNotifications);
  const [filter, setFilter] = useState('全部');
  const unreadCount = notifications.filter((item) => item.unread).length;
  const types = ['全部', '价格下降', '优惠变化', '缺货', '补货', '图片变化', '采集异常'];
  const visible = useMemo(() => notifications.filter((item) => filter === '全部' || item.type === filter), [filter, notifications]);

  return (
    <section className="page-stack">
      <PageHeader title="通知中心" description="允许在前端内存中切换已读状态，刷新后恢复。" />
      <section className="panel notification-summary">
        <div>
          <span>未读数量</span>
          <strong>{unreadCount}</strong>
        </div>
        <label>
          通知类型筛选
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            {types.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </section>
      <section className="notification-list">
        {visible.map((item) => (
          <article key={item.id} className="panel notification-card">
            <div>
              <StatusBadge tone={item.tone}>{item.type}</StatusBadge>
              <h2>{item.productName}</h2>
              <p>{item.message}</p>
              <small>{item.time}，仅演示数据</small>
            </div>
            <button
              type="button"
              className={item.unread ? 'secondary-button' : 'ghost-button'}
              onClick={() =>
                setNotifications((current) =>
                  current.map((notice) => (notice.id === item.id ? { ...notice, unread: !notice.unread } : notice)),
                )
              }
            >
              {item.unread ? '标记已读' : '标记未读'}
            </button>
          </article>
        ))}
      </section>
    </section>
  );
}
