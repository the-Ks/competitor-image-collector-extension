import { DataTable, type DataColumn } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { demoTasks } from '../mocks/demoData';
import type { UiDemoTask } from '../types/ui';

const columns: DataColumn<UiDemoTask>[] = [
  { key: 'id', header: '任务编号', render: (row) => row.id },
  { key: 'product', header: '商品', render: (row) => row.productName },
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  { key: 'planned', header: '计划时间', render: (row) => row.plannedAt },
  { key: 'collector', header: '领取端', render: (row) => row.collector },
  { key: 'started', header: '开始时间', render: (row) => row.startedAt },
  { key: 'finished', header: '完成时间', render: (row) => row.finishedAt },
  { key: 'status', header: '任务状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
  { key: 'summary', header: '结果摘要', render: (row) => row.summary },
  {
    key: 'action',
    header: '操作',
    render: () => (
      <button type="button" className="ghost-button small-button" disabled title="等待任务接口接入">
        重新执行
      </button>
    ),
  },
];

export function TasksPage() {
  return (
    <section className="page-stack">
      <PageHeader title="采集任务" description="任务状态清楚区分商品无变化、采集失败、插件离线、验证码或风控。" />
      <section className="panel warning-panel">
        <strong>演示数据</strong>
        <span>“重新执行”等待任务接口接入，本轮不会创建或调度真实采集任务。</span>
      </section>
      <section className="panel">
        <DataTable columns={columns} rows={demoTasks} rowKey={(row) => row.id} />
      </section>
    </section>
  );
}
