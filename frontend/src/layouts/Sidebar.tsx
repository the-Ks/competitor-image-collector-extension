import { Bell, ClipboardList, Home, PackageSearch, Settings, Store, TrendingUp } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { label: '数据总览', to: '/', icon: Home },
  { label: '店铺监控', to: '/stores', icon: Store },
  { label: '监控商品', to: '/products', icon: PackageSearch },
  { label: '变化中心', to: '/changes', icon: TrendingUp },
  { label: '采集任务', to: '/tasks', icon: ClipboardList },
  { label: '通知中心', to: '/notifications', icon: Bell },
  { label: '系统设置', to: '/settings', icon: Settings },
];

export function Sidebar() {
  return (
    <nav className="sidebar" aria-label="主导航">
      <div className="brand-block">
        <span className="brand-mark">012</span>
        <div>
          <strong>后台系统</strong>
          <small>演示数据</small>
        </div>
      </div>
      <div className="nav-list">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link">
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
