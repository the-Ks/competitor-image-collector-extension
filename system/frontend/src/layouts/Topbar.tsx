import { ArrowLeft, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { resolveTitle } from '../navigation';

type TopbarProps = {
  onAddProduct: () => void;
};

export function Topbar({ onAddProduct }: TopbarProps) {
  const location = useLocation();
  const title = resolveTitle(location.pathname);
  const isProductDetail = location.pathname.startsWith('/products/');
  const returnToProducts = `/products${location.search}`;

  return (
    <header className="topbar">
      <BrandMark compact className="topbar-mobile-brand" />
      <div className="topbar-heading">
        {isProductDetail ? (
          <Link className="topbar-back" to={returnToProducts}>
            <ArrowLeft size={17} aria-hidden="true" />
            返回监控商品
          </Link>
        ) : null}
        <h1 className="topbar-title">{title}</h1>
      </div>
      <div className="topbar-tools">
        <span className="collector-pill workspace-status-pill" aria-label="工作台状态">商品监控工作台</span>
        {location.pathname === '/products' || location.pathname === '/' ? (
          <button type="button" className="primary-button" onClick={onAddProduct}>
            <Plus size={17} aria-hidden="true" />
            添加监控商品
          </button>
        ) : null}
      </div>
    </header>
  );
}
