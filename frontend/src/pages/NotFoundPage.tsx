import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="没有这个演示页面"
      description="该路由不在当前 M1 UI 演示范围内。"
      actionLabel="返回数据总览"
      actionTo="/"
    />
  );
}
