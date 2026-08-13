import { ArrowLeft, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { demoCollectors } from '../mocks/demoData';

type TopbarProps = {
  onAddProduct: () => void;
  onAddStore: () => void;
};

const titleByPath = [
  { prefix: '/stores/', title: '店铺详情' },
  { prefix: '/stores', title: '店铺监控' },
  { prefix: '/products/', title: '商品详情' },
  { prefix: '/products', title: '监控商品' },
  { prefix: '/changes', title: '变化中心' },
  { prefix: '/tasks', title: '采集任务' },
  { prefix: '/notifications', title: '通知中心' },
  { prefix: '/settings', title: '系统设置' },
];

function resolveTitle(pathname: string) {
  if (pathname === '/') return '数据总览';
  return titleByPath.find((item) => pathname.startsWith(item.prefix))?.title ?? '页面未找到';
}

export function Topbar({ onAddProduct, onAddStore }: TopbarProps) {
  const location = useLocation();
  const title = resolveTitle(location.pathname);
  const onlineCount = useMemo(() => demoCollectors.filter((collector) => collector.status === '在线').length, []);
  const isStoreDetail = location.pathname.startsWith('/stores/');
  const isProductDetail = location.pathname.startsWith('/products/');
  const returnToStores = `/stores${location.search}`;
  const returnToProducts = `/products${location.search}`;

  return (
    <header className="topbar">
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
        <span className="collector-pill">模拟状态：插件在线 {onlineCount}/{demoCollectors.length}</span>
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
      </div>
    </header>
  );
}
