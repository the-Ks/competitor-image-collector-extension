import { Bell, ClipboardList, Home, PackageSearch, Settings, Store, TrendingUp, UserCircle } from 'lucide-react';

export const navItems = [
  { label: '数据总览', to: '/', icon: Home, code: '01' },
  { label: '店铺监控', to: '/stores', icon: Store, code: '02' },
  { label: '监控商品', to: '/products', icon: PackageSearch, code: '03' },
  { label: '变化中心', to: '/changes', icon: TrendingUp, code: '04' },
  { label: '采集任务', to: '/tasks', icon: ClipboardList, code: '05' },
  { label: '通知中心', to: '/notifications', icon: Bell, code: '06' },
  { label: '系统设置', to: '/settings', icon: Settings, code: '07' },
];

export const accountNavItem = { label: '演示账户', to: '/account', icon: UserCircle, code: '08' };

const titleByPath = [
  { prefix: '/account', title: '演示账户' },
  { prefix: '/stores/', title: '店铺详情' },
  { prefix: '/stores', title: '店铺监控' },
  { prefix: '/products/', title: '商品详情' },
  { prefix: '/products', title: '监控商品' },
  { prefix: '/changes', title: '变化中心' },
  { prefix: '/tasks', title: '采集任务' },
  { prefix: '/notifications', title: '通知中心' },
  { prefix: '/settings', title: '系统设置' },
];

export function resolveTitle(pathname: string) {
  if (pathname === '/') return '数据总览';
  return titleByPath.find((item) => pathname.startsWith(item.prefix))?.title ?? '页面未找到';
}

export type SectionTrailItem = {
  id: string;
  label: string;
};

export function sectionsForPath(pathname: string): SectionTrailItem[] {
  if (pathname === '/') {
    return [
      { id: 'dashboard-overview', label: '概览' },
      { id: 'dashboard-store-dynamic', label: '店铺动态' },
      { id: 'dashboard-priority', label: '今日重点变化' },
      { id: 'dashboard-attention', label: '需要关注' },
      { id: 'dashboard-collectors', label: '采集端状态' },
      { id: 'dashboard-latest', label: '最新变化' },
      { id: 'dashboard-store-events', label: '最近店铺变化' },
    ];
  }

  if (pathname.startsWith('/stores/')) {
    return [
      { id: 'store-detail-overview', label: '店铺概览' },
      { id: 'store-detail-metrics', label: '今日指标' },
      { id: 'store-detail-trends', label: '每日趋势' },
      { id: 'store-detail-timeline', label: '变化时间线' },
      { id: 'store-detail-directory', label: '商品目录' },
      { id: 'store-detail-pending', label: '待确认变化' },
    ];
  }

  if (pathname.startsWith('/products/')) {
    return [
      { id: 'product-detail-overview', label: '商品概览' },
      { id: 'product-detail-analysis', label: '多指标分析' },
      { id: 'product-detail-recent', label: '最近变化' },
      { id: 'product-detail-tasks', label: '采集摘要' },
    ];
  }

  if (pathname.startsWith('/changes')) {
    return [
      { id: 'changes-overview', label: '今日概览' },
      { id: 'changes-filter', label: '筛选' },
      { id: 'changes-list', label: '变化列表' },
    ];
  }

  return [];
}
