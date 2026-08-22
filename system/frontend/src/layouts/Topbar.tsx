import { Activity, ArrowLeft, DatabaseBackup, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { resolveTitle } from '../navigation';
import { desktopAvailable } from '../desktopBridge';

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
        {desktopAvailable ? <Link className="secondary-button runtime-status-link" to="/backups" aria-label="数据备份" title="数据备份"><DatabaseBackup size={16} aria-hidden="true" /><span className="runtime-status-link-label">数据备份</span></Link> : null}
        {desktopAvailable ? <Link className="secondary-button runtime-status-link" to="/runtime" aria-label="运行状态" title="运行状态"><Activity size={16} aria-hidden="true" /><span className="runtime-status-link-label">运行状态</span></Link> : null}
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
