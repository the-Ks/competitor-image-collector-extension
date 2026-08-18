import { EmptyState } from '../components/EmptyState';

export function TasksPage() {
  return (
    <section className="page-stack tasks-page">
      <section className="workspace-section warning-panel">
        <strong>任务执行边界</strong>
        <span>任务领取、调度、重试和自动同步尚未实现，本轮不展示模拟任务列表。</span>
      </section>
      <section className="workspace-section">
        <EmptyState title="暂无采集任务" description="等待真实任务接口接入；当前不会创建或调度采集任务。" />
      </section>
    </section>
  );
}
