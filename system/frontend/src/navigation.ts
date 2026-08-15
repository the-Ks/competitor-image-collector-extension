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
