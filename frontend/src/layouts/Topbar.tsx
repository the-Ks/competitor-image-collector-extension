import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { demoCollectors, trendRanges } from '../mocks/demoData';

type TopbarProps = {
  onAddProduct: () => void;
};

const titleByPath = [
  { prefix: '/stores/', title: '店铺详情' },
  { prefix: '/stores', title: '店铺监控' },
  { prefix: '/products/', title: '商品详情' },
  { prefix: '/products', title: '监控商品' },
  { prefix: '/changes', title: '变化记录' },
  { prefix: '/tasks', title: '采集任务' },
  { prefix: '/notifications', title: '通知中心' },
  { prefix: '/settings', title: '系统设置' },
];

function resolveTitle(pathname: string) {
  if (pathname === '/') return '数据总览';
  return titleByPath.find((item) => pathname.startsWith(item.prefix))?.title ?? '页面未找到';
}

export function Topbar({ onAddProduct }: TopbarProps) {
  const location = useLocation();
  const [search, setSearch] = useState('');
  const title = resolveTitle(location.pathname);
  const onlineCount = useMemo(() => demoCollectors.filter((collector) => collector.status === '在线').length, []);

  return (
    <header className="topbar">
      <div>
        <span className="section-kicker">M1-UI</span>
        <p className="topbar-title">{title}</p>
      </div>
      <div className="topbar-tools">
        <label className="search-box">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">本地模拟搜索</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="本地模拟搜索" />
        </label>
        <label className="compact-select">
          <span className="sr-only">时间范围</span>
          <select defaultValue="近 7 天">
            {trendRanges.map((range) => (
              <option key={range}>{range}</option>
            ))}
          </select>
        </label>
        <span className="collector-pill">模拟状态：插件在线 {onlineCount}/{demoCollectors.length}</span>
        <button type="button" className="primary-button" onClick={onAddProduct}>
          <Plus size={17} aria-hidden="true" />
          添加监控商品
        </button>
      </div>
    </header>
  );
}
