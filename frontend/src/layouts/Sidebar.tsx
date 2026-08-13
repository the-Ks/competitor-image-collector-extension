import { Bell, ClipboardList, Home, PackageSearch, Settings, Store, TrendingUp } from 'lucide-react';
import type { PointerEvent } from 'react';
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
  const runRipple = (event: PointerEvent<HTMLAnchorElement>) => {
    const link = event.currentTarget;
    const rect = link.getBoundingClientRect();
    link.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`);
    link.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`);
    link.classList.remove('ripple-run');
    void link.offsetWidth;
    link.classList.add('ripple-run');
  };

  return (
    <nav className="sidebar" aria-label="主导航">
      <div className="brand-block">
        <span className="brand-mark">012</span>
        <div>
          <strong>后台系统</strong>
          <small>电商情报看板</small>
        </div>
      </div>
      <div className="nav-list">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onPointerDown={runRipple}
              onKeyDown={(event) => {
                if (event.key === ' ') {
                  event.preventDefault();
                  event.currentTarget.click();
                }
              }}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
