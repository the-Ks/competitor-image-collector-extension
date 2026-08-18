import { EmptyState } from '../components/EmptyState';

export function NotificationsPage() {
  return (
    <section className="page-stack notifications-page">
      <section className="workspace-section">
        <EmptyState
          title="暂无通知"
          description="价格、库存和图片调整提醒正在准备中。"
        />
      </section>
    </section>
  );
}
