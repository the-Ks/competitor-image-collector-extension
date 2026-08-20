import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="页面未找到"
      description="请从工作台导航进入可用功能。"
      actionLabel="返回数据总览"
      actionTo="/"
    />
  );
}
