import { EmptyState } from '../components/EmptyState';

export function NotificationsPage() {
  return (
    <section className="page-stack notifications-page">
      <section className="workspace-section">
        <EmptyState
          title="暂无通知"
          description="通知发送和消息状态尚未实现；当前不展示硬编码价格、缺货、补货或图片变化通知。"
        />
      </section>
    </section>
  );
}
