import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { accountNavItem, navItems, resolveTitle } from '../navigation';

function focusableItems(container: HTMLElement | null) {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'));
}

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const title = resolveTitle(location.pathname);

  const closeMenu = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) window.setTimeout(() => menuButtonRef.current?.focus(), 0);
  };

  const navigateWithClose = (to: string) => {
    setOpen(false);
    window.setTimeout(() => {
      navigate(to);
      menuButtonRef.current?.focus();
    }, 170);
  };

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return;
    const items = focusableItems(drawerRef.current);
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <aside className="menu-rail" aria-label="后台菜单入口">
        <span className="rail-brand">012</span>
        <button ref={menuButtonRef} type="button" className="rail-menu-button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="main-editorial-menu">
          <Menu size={22} aria-hidden="true" />
          <span>菜单</span>
        </button>
        <span className="rail-page" title={title}>{title}</span>
      </aside>
      {open ? (
        <div className="editorial-menu-overlay" role="presentation" onPointerDown={() => closeMenu(false)}>
          <nav
            ref={drawerRef}
            id="main-editorial-menu"
            className="editorial-menu"
            aria-label="主导航"
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={trapFocus}
          >
            <div className="editorial-menu-top">
              <div>
                <span className="editorial-kicker">012 System</span>
                <strong>后台系统</strong>
              </div>
              <button ref={closeButtonRef} type="button" className="editorial-close" onClick={() => closeMenu()} aria-label="关闭菜单">
                关闭 <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="editorial-nav-list">
              {navItems.map((item) => {
                const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                return (
                  <button
                    key={item.to}
                    type="button"
                    className={`editorial-nav-item${active ? ' active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigateWithClose(item.to)}
                  >
                    <span>{item.label}</span>
                    <small>{item.code}</small>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className={`editorial-account-link${location.pathname.startsWith('/account') ? ' active' : ''}`}
              aria-current={location.pathname.startsWith('/account') ? 'page' : undefined}
              onClick={() => navigateWithClose(accountNavItem.to)}
            >
              <span>{accountNavItem.label}</span>
              <small>{accountNavItem.code}</small>
            </button>
          </nav>
        </div>
      ) : null}
    </>
  );
}
