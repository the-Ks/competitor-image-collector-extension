import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DataTable, type DataColumn } from '../components/DataTable';
import { FilterPopover } from '../components/FilterPopover';
import { StatusBadge } from '../components/StatusBadge';
import { demoProducts, platforms, productStatuses } from '../mocks/demoData';
import type { DemoPlatform, DemoProductStatus, UiDemoProduct } from '../types/ui';
import { productAccentStyle } from '../utils/productAccent';

type ProductFilters = {
  platform: '全部' | DemoPlatform;
  status: '全部' | DemoProductStatus;
  field: '全部' | string;
};

const defaultFilters: ProductFilters = {
  platform: '全部',
  status: '全部',
  field: '全部',
};

const productMonitorFields = ['价格', '销量', '优惠', '库存', '主图', '详情图'];

function validOrDefault<T extends string>(value: string | null, options: readonly T[], fallback: T): T {
  return value && options.includes(value as T) ? (value as T) : fallback;
}

function appliedCount(filters: ProductFilters) {
  return Object.values(filters).filter((value) => value !== '全部').length;
}

export function ProductsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<ProductFilters>(defaultFilters);

  const keyword = searchParams.get('q') ?? '';
  const sort = searchParams.get('sort') ?? '最近采集';
  const filters = useMemo<ProductFilters>(
    () => ({
      platform: validOrDefault(searchParams.get('platform'), ['全部', ...platforms], '全部'),
      status: validOrDefault(searchParams.get('status'), ['全部', ...productStatuses], '全部'),
      field: validOrDefault(searchParams.get('field'), ['全部', ...productMonitorFields], '全部'),
    }),
    [searchParams],
  );

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === '全部' || (key === 'sort' && value === '最近采集')) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next);
  };

  const activeFilterTags = useMemo(
    () =>
      [
        filters.platform !== '全部' ? { key: 'platform', label: `平台：${filters.platform}` } : null,
        filters.status !== '全部' ? { key: 'status', label: `商品状态：${filters.status}` } : null,
        filters.field !== '全部' ? { key: 'field', label: `监控字段：${filters.field}` } : null,
      ].filter(Boolean) as { key: keyof ProductFilters; label: string }[],
    [filters.platform, filters.status, filters.field],
  );

  const filtered = useMemo(() => {
    const rows = demoProducts.filter((product) => {
      const term = keyword.trim();
      const matchesKeyword = term.length === 0 || product.title.includes(term) || product.demoLink.includes(term);
      const matchesPlatform = filters.platform === '全部' || product.platform === filters.platform;
      const matchesStatus = filters.status === '全部' || product.status === filters.status;
      const matchesField = filters.field === '全部' || product.monitorFields.includes(filters.field);
      return matchesKeyword && matchesPlatform && matchesStatus && matchesField;
    });

    return [...rows].sort((a, b) => {
      if (sort === '价格从高到低') {
        return Number.parseFloat(b.currentPrice.replace(/[¥,]/g, '')) - Number.parseFloat(a.currentPrice.replace(/[¥,]/g, ''));
      }
      if (sort === '商品名称') {
        return a.title.localeCompare(b.title, 'zh-CN');
      }
      return a.lastCollectedAt.localeCompare(b.lastCollectedAt, 'zh-CN');
    });
  }, [filters.field, filters.platform, filters.status, keyword, sort]);

  const columns = useMemo<DataColumn<UiDemoProduct>[]>(
    () => [
      {
        key: 'product',
        header: '商品',
        render: (row) => (
          <div
            className="product-cell rich-product-cell product-accent-surface"
            style={productAccentStyle(row.visual)}
            data-product-accent-id={row.id}
          >
            <span className="mock-thumb small-thumb" aria-hidden="true">{row.thumbnailLabel}</span>
            <div>
              <strong>{row.title}</strong>
              <span className="domain-link">demo.local · <Link to={`/products/${row.id}${location.search}`}>打开商品</Link></span>
            </div>
          </div>
        ),
      },
      { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
      { key: 'price', header: '当前价格', render: (row) => row.currentPrice },
      { key: 'sales', header: '平台展示销量', render: (row) => `${row.displayedSalesHistory.at(-1)?.value ?? '口径变化'} 件` },
      { key: 'fields', header: '监控内容', render: (row) => row.monitorFields.join('、') },
      { key: 'last', header: '上次采集', render: (row) => row.lastCollectedAt },
      { key: 'next', header: '下次计划', render: (row) => row.nextRunAt },
      { key: 'status', header: '运行状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
      {
        key: 'actions',
        header: '操作',
        render: (row) => (
          <div className="row-actions">
            <Link className="secondary-button small-button" to={`/products/${row.id}${location.search}`}>
              查看详情
            </Link>
            <button type="button" className="ghost-button small-button" disabled title="本地模拟模式，不会执行真实操作">
              暂停
            </button>
          </div>
        ),
      },
    ],
    [location.search],
  );

  const removeTag = (key: keyof ProductFilters) => updateParams({ [key]: null });

  return (
    <section className="page-stack">
      <section className="panel compact-toolbar-panel">
        <div className="toolbar-row compact-toolbar product-toolbar">
          <label className="inline-search icon-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">搜索商品名称或链接</span>
            <input value={keyword} onChange={(event) => updateParams({ q: event.target.value })} placeholder="搜索商品名称或链接" />
          </label>
          <FilterPopover
            label="筛选"
            count={appliedCount(filters)}
            open={filterOpen}
            onToggle={() => {
              if (!filterOpen) setDraftFilters(filters);
              setFilterOpen((value) => !value);
            }}
            onClose={() => setFilterOpen(false)}
          >
            <div className="filter-grid">
              <label>
                平台
                <select value={draftFilters.platform} onChange={(event) => setDraftFilters((current) => ({ ...current, platform: event.target.value as ProductFilters['platform'] }))}>
                  <option>全部</option>
                  {platforms.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                商品状态
                <select value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value as ProductFilters['status'] }))}>
                  <option>全部</option>
                  {productStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                监控字段
                <select value={draftFilters.field} onChange={(event) => setDraftFilters((current) => ({ ...current, field: event.target.value as ProductFilters['field'] }))}>
                  <option>全部</option>
                  {productMonitorFields.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="dialog-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setDraftFilters(defaultFilters);
                  updateParams({ platform: null, status: null, field: null });
                }}
              >
                重置
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  updateParams({
                    platform: draftFilters.platform,
                    status: draftFilters.status,
                    field: draftFilters.field,
                  });
                  setFilterOpen(false);
                }}
              >
                应用筛选
              </button>
            </div>
          </FilterPopover>
          <label className="compact-select sort-select">
            <span>排序：</span>
            <select value={sort} onChange={(event) => updateParams({ sort: event.target.value })} aria-label="商品本地排序">
              <option>最近采集</option>
              <option>价格从高到低</option>
              <option>商品名称</option>
            </select>
          </label>
        </div>
        {activeFilterTags.length > 0 ? (
          <div className="filter-tags" aria-label="已应用商品筛选">
            {activeFilterTags.map((tag) => (
              <button key={tag.key} type="button" onClick={() => removeTag(tag.key)}>
                {tag.label} ×
              </button>
            ))}
          </div>
        ) : null}
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>商品列表</h2>
            <p>共 {filtered.length} 条演示商品，搜索、筛选、排序均只影响本地 Mock 数据。</p>
          </div>
          <span className="pagination-look">第 1 页 / 共 1 页</span>
        </div>
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
      </section>
    </section>
  );
}
