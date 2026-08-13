import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="页面未找到"
      description="该路由不在当前 M1 UI 演示范围内。"
      actionLabel="返回数据总览"
      actionTo="/"
    />
  );
}
