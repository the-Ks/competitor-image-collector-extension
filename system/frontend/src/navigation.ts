import { Bell, ClipboardList, Home, PackageSearch, Settings, Store, TrendingUp } from 'lucide-react';
import { isFirstReleaseCapabilityEnabled } from './release/capabilities';

const allNavItems = [
  { label: '数据总览', to: '/', icon: Home, code: '01', capability: 'dashboard' as const },
  { label: '店铺监控', to: '/stores', icon: Store, code: '02', capability: 'storeMonitoring' as const },
  { label: '监控商品', to: '/products', icon: PackageSearch, code: '03', capability: 'productMonitoring' as const },
  { label: '近期调整', to: '/changes', icon: TrendingUp, code: '04', capability: 'changes' as const },
  { label: '采集任务', to: '/tasks', icon: ClipboardList, code: '05', capability: 'collectionTasks' as const },
  { label: '通知中心', to: '/notifications', icon: Bell, code: '06', capability: 'notifications' as const },
  { label: '系统设置', to: '/settings', icon: Settings, code: '07', capability: 'settings' as const },
];

export const navItems = allNavItems.filter((item) => isFirstReleaseCapabilityEnabled(item.capability));

const titleByPath = [
  { prefix: '/account', title: '账户' },
  { prefix: '/stores/', title: '店铺详情' },
  { prefix: '/stores', title: '店铺监控' },
  { prefix: '/products/', title: '商品详情' },
  { prefix: '/products', title: '监控商品' },
  { prefix: '/changes', title: '近期调整' },
  { prefix: '/tasks', title: '采集任务' },
  { prefix: '/backups', title: '数据备份' },
  { prefix: '/runtime', title: '运行状态' },
  { prefix: '/notifications', title: '通知中心' },
  { prefix: '/settings', title: '系统设置' },
];

export function resolveTitle(pathname: string) {
  if (pathname === '/') return '数据总览';
  return titleByPath.find((item) => pathname.startsWith(item.prefix))?.title ?? '页面未找到';
}
