import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { changeTypes, demoProducts, platforms, productStatuses } from '../mocks/demoData';
import type { DemoChangeType, DemoPlatform, DemoProductStatus, UiDemoProduct } from '../types/ui';

const columns: DataColumn<UiDemoProduct>[] = [
  {
    key: 'product',
    header: '商品',
    render: (row) => (
      <div className="product-cell">
        <strong>{row.title}</strong>
        <span>{row.demoLink}</span>
      </div>
    ),
  },
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  { key: 'price', header: '当前价格', render: (row) => row.currentPrice },
  { key: 'fields', header: '监控内容', render: (row) => row.monitorFields.join('、') },
  { key: 'last', header: '上次采集', render: (row) => row.lastCollectedAt },
  { key: 'next', header: '下次计划', render: (row) => row.nextRunAt },
  { key: 'status', header: '运行状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
  {
    key: 'actions',
    header: '操作',
    render: (row) => (
      <div className="row-actions">
        <Link className="secondary-button small-button" to={`/products/${row.id}`}>
          查看详情
        </Link>
        <button type="button" className="ghost-button small-button" disabled title="演示模式，不会执行真实操作">
          暂停
        </button>
      </div>
    ),
  },
];

export function ProductsPage() {
  const [keyword, setKeyword] = useState('');
  const [linkKeyword, setLinkKeyword] = useState('');
  const [platform, setPlatform] = useState<'全部' | DemoPlatform>('全部');
  const [status, setStatus] = useState<'全部' | DemoProductStatus>('全部');
  const [field, setField] = useState<'全部' | DemoChangeType>('全部');
  const [sort, setSort] = useState('上次采集');

  const filtered = useMemo(() => {
    const rows = demoProducts.filter((product) => {
      const matchesKeyword = product.title.includes(keyword.trim());
      const matchesLink = product.demoLink.includes(linkKeyword.trim());
      const matchesPlatform = platform === '全部' || product.platform === platform;
      const matchesStatus = status === '全部' || product.status === status;
      const matchesField = field === '全部' || product.monitorFields.includes(field);
      return matchesKeyword && matchesLink && matchesPlatform && matchesStatus && matchesField;
    });

    return [...rows].sort((a, b) => {
      if (sort === '价格从高到低') {
        return Number.parseFloat(b.currentPrice.replace(/[¥,]/g, '')) - Number.parseFloat(a.currentPrice.replace(/[¥,]/g, ''));
      }
      return a.title.localeCompare(b.title, 'zh-CN');
    });
  }, [field, keyword, linkKeyword, platform, sort, status]);

  return (
    <section className="page-stack">
      <PageHeader title="监控商品" description="本页只筛选和排序本地模拟商品，暂停等操作不会影响真实数据。" />
      <section className="panel">
        <div className="filter-grid">
          <label>
            搜索商品名称
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="输入商品名称" />
          </label>
          <label>
            搜索模拟链接
            <input value={linkKeyword} onChange={(event) => setLinkKeyword(event.target.value)} placeholder="demo.local" />
          </label>
          <label>
            平台筛选
            <select value={platform} onChange={(event) => setPlatform(event.target.value as '全部' | DemoPlatform)}>
              <option>全部</option>
              {platforms.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            状态筛选
            <select value={status} onChange={(event) => setStatus(event.target.value as '全部' | DemoProductStatus)}>
              <option>全部</option>
              {productStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            监控字段筛选
            <select value={field} onChange={(event) => setField(event.target.value as '全部' | DemoChangeType)}>
              <option>全部</option>
              {changeTypes.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            本地排序
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option>上次采集</option>
              <option>价格从高到低</option>
            </select>
          </label>
        </div>
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>商品列表</h2>
            <p>共 {filtered.length} 条演示商品，分页仅为外观展示。</p>
          </div>
          <span className="pagination-look">第 1 页 / 共 1 页</span>
        </div>
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
      </section>
    </section>
  );
}
