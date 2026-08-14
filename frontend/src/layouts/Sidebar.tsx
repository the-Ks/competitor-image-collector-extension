import { X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { accountNavItem, navItems } from '../navigation';

type SidebarProps = {
  mobile?: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
};

export function Sidebar({ mobile = false, onNavigate, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const AccountIcon = accountNavItem.icon;
  const go = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  return (
    <aside className={`editorial-sidebar${mobile ? ' mobile-sidebar' : ''}`} aria-label={mobile ? '移动端菜单' : '后台常驻菜单'} onClick={(event) => event.stopPropagation()}>
      <div className="sidebar-brand-block">
        <span className="sidebar-brand-code">012</span>
        <div>
          <span className="editorial-kicker">012 System</span>
          <strong>后台系统</strong>
        </div>
        {mobile ? (
          <button type="button" className="icon-button sidebar-close" aria-label="关闭菜单" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <nav id="main-editorial-menu" className="editorial-menu" aria-label="主导航">
        <div className="editorial-nav-list">
          {navItems.map((item) => {
            const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                className={`editorial-nav-item${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => go(item.to)}
              >
                <span className="nav-item-main">
                  <Icon size={18} aria-hidden="true" />
                  {item.label}
                </span>
                <small>{item.code}</small>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className={`editorial-account-link${location.pathname.startsWith('/account') ? ' active' : ''}`}
          aria-current={location.pathname.startsWith('/account') ? 'page' : undefined}
          onClick={() => go(accountNavItem.to)}
        >
          <span className="nav-item-main">
            <AccountIcon size={18} aria-hidden="true" />
            {accountNavItem.label}
          </span>
          <small>{accountNavItem.code}</small>
        </button>
      </nav>
      <div className="sidebar-product-note">
        <span>Mock-only</span>
        <strong>012-system</strong>
        <small>本地演示 · 不连接真实账号</small>
      </div>
    </aside>
  );
}
