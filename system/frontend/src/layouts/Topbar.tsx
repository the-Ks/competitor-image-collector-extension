import { ArrowLeft, ChevronDown, LogOut, Plus, UserCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDemoAuth } from '../auth/DemoAuthContext';
import { BrandMark } from '../components/BrandMark';
import { resolveTitle } from '../navigation';

type TopbarProps = {
  onAddProduct: () => void;
  onAddStore: () => void;
};

export function Topbar({ onAddProduct, onAddStore }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useDemoAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const title = resolveTitle(location.pathname);
  const isStoreDetail = location.pathname.startsWith('/stores/');
  const isProductDetail = location.pathname.startsWith('/products/');
  const returnToStores = `/stores${location.search}`;
  const returnToProducts = `/products${location.search}`;

  useEffect(() => {
    if (!accountOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (accountRef.current?.contains(event.target as Node)) return;
      setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const exitDemo = () => {
    logout();
    setAccountOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <BrandMark compact className="topbar-mobile-brand" />
      <div className="topbar-heading">
        {isStoreDetail ? (
          <Link className="topbar-back" to={returnToStores}>
            <ArrowLeft size={17} aria-hidden="true" />
            返回店铺列表
          </Link>
        ) : null}
        {isProductDetail ? (
          <Link className="topbar-back" to={returnToProducts}>
            <ArrowLeft size={17} aria-hidden="true" />
            返回监控商品
          </Link>
        ) : null}
        <h1 className="topbar-title">{title}</h1>
      </div>
      <div className="topbar-tools">
        <span className="collector-pill demo-data-pill" aria-label="工作台状态">商海观澜工作台</span>
        {location.pathname === '/stores' ? (
          <button type="button" className="primary-button" onClick={onAddStore}>
            <Plus size={17} aria-hidden="true" />
            添加监控店铺
          </button>
        ) : null}
        {location.pathname === '/products' || location.pathname === '/' ? (
          <button type="button" className="primary-button" onClick={onAddProduct}>
            <Plus size={17} aria-hidden="true" />
            添加监控商品
          </button>
        ) : null}
        <div ref={accountRef} className="account-menu-host">
          <button type="button" className="account-trigger" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((value) => !value)}>
            <span className="account-initial" aria-hidden="true">{(user?.name ?? '演').slice(0, 1)}</span>
            <span className="account-trigger-copy">
              <strong>{user?.name ?? '演示用户'}</strong>
              <small>{user?.organization ?? '商海观澜'}</small>
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
          {accountOpen ? (
            <div className="account-menu" role="menu" aria-label="演示账户菜单">
              <Link role="menuitem" className="account-menu-item" to="/account" onClick={() => setAccountOpen(false)}>
                <UserCircle size={16} aria-hidden="true" />
                账户信息
              </Link>
              <button role="menuitem" type="button" className="account-menu-item" onClick={exitDemo}>
                <LogOut size={16} aria-hidden="true" />
                退出演示登录
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
