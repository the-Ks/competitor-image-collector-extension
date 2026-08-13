import { useMemo, useState } from 'react';
import { DataTable, type DataColumn } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { changeStatuses, changeTypes, demoChanges, platforms } from '../mocks/demoData';
import type { DemoChangeStatus, DemoChangeType, DemoPlatform, UiDemoChange } from '../types/ui';

export function ChangesPage() {
  const [changes, setChanges] = useState(demoChanges);
  const [selected, setSelected] = useState<UiDemoChange | null>(null);
  const [keyword, setKeyword] = useState('');
  const [platform, setPlatform] = useState<'全部' | DemoPlatform>('全部');
  const [type, setType] = useState<'全部' | DemoChangeType>('全部');
  const [status, setStatus] = useState<'全部' | DemoChangeStatus>('全部');
  const [range, setRange] = useState('今天');

  const filtered = useMemo(
    () =>
      changes.filter((change) => {
        const matchesKeyword = change.productName.includes(keyword.trim()) || change.changeContent.includes(keyword.trim());
        const matchesPlatform = platform === '全部' || change.platform === platform;
        const matchesType = type === '全部' || change.changeType === type;
        const matchesStatus = status === '全部' || change.status === status;
        return matchesKeyword && matchesPlatform && matchesType && matchesStatus;
      }),
    [changes, keyword, platform, status, type],
  );

  const markHandled = (id: string) => {
    setChanges((current) =>
      current.map((change) => (change.id === id ? { ...change, status: '已处理', statusTone: 'green' } : change)),
    );
    setSelected((current) => (current ? { ...current, status: '已处理', statusTone: 'green' } : current));
  };

  const columns: DataColumn<UiDemoChange>[] = [
    { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
    { key: 'product', header: '商品', render: (row) => row.productName },
    { key: 'changeType', header: '变化类型', render: (row) => row.changeType },
    { key: 'before', header: '变更前', render: (row) => row.before },
    { key: 'after', header: '变更后', render: (row) => row.after },
    { key: 'status', header: '处理状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
    {
      key: 'actions',
      header: '操作',
      render: (row) => (
        <button type="button" className="secondary-button small-button" onClick={() => setSelected(row)}>
          查看
        </button>
      ),
    },
  ];

  return (
    <section className="page-stack">
      <PageHeader title="变化记录" description="筛选和处理状态只影响本次演示内存，刷新后恢复默认状态。" />
      <section className="panel">
        <div className="filter-grid">
          <label>
            关键词
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="商品或变化内容" />
          </label>
          <label>
            平台
            <select value={platform} onChange={(event) => setPlatform(event.target.value as '全部' | DemoPlatform)}>
              <option>全部</option>
              {platforms.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            变化类型
            <select value={type} onChange={(event) => setType(event.target.value as '全部' | DemoChangeType)}>
              <option>全部</option>
              {changeTypes.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            处理状态
            <select value={status} onChange={(event) => setStatus(event.target.value as '全部' | DemoChangeStatus)}>
              <option>全部</option>
              {changeStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            时间范围
            <select value={range} onChange={(event) => setRange(event.target.value)}>
              <option>今天</option>
              <option>近 7 天</option>
              <option>近 30 天</option>
            </select>
          </label>
        </div>
      </section>
      <section className="panel">
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
      </section>
      <Modal open={selected !== null} title="变化详情" onClose={() => setSelected(null)}>
        {selected ? (
          <div className="detail-dialog">
            <p className="form-note">仅本次演示有效，刷新后恢复。</p>
            <dl>
              <dt>商品</dt>
              <dd>{selected.productName}</dd>
              <dt>变化</dt>
              <dd>{selected.changeContent}</dd>
              <dt>变更前</dt>
              <dd>{selected.before}</dd>
              <dt>变更后</dt>
              <dd>{selected.after}</dd>
              <dt>状态</dt>
              <dd>
                <StatusBadge tone={selected.statusTone}>{selected.status}</StatusBadge>
              </dd>
            </dl>
            <button type="button" className="primary-button" onClick={() => markHandled(selected.id)}>
              演示标记已处理
            </button>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
