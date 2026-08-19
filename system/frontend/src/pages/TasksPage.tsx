import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  cancelBackendCollectionTask,
  listBackendCollectionTasks,
  retryBackendCollectionTask,
  type BackendCollectionTask,
  type BackendCollectionTaskStatus,
} from '../api/products';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { formatLocalDateTime } from '../utils/dateTime';
import type { Tone } from '../types/ui';

type LoadState = 'loading' | 'success' | 'error';
type TaskFilter = 'ALL' | BackendCollectionTaskStatus;

const statusLabels: Record<BackendCollectionTaskStatus, string> = {
  PENDING: '待执行',
  LEASED: '执行中',
  SUCCEEDED: '已完成',
  RETRYABLE_FAILED: '暂时失败，可重新入队',
  BLOCKED: '需要处理后重新入队',
  CANCELLED: '已取消',
};

const statusTones: Record<BackendCollectionTaskStatus, Tone> = {
  PENDING: 'blue',
  LEASED: 'orange',
  SUCCEEDED: 'green',
  RETRYABLE_FAILED: 'orange',
  BLOCKED: 'red',
  CANCELLED: 'gray',
};

const groupDefinitions: Array<{ key: string; label: string; statuses: BackendCollectionTaskStatus[] }> = [
  { key: 'pending', label: '待执行', statuses: ['PENDING'] },
  { key: 'leased', label: '执行中', statuses: ['LEASED'] },
  { key: 'succeeded', label: '已完成', statuses: ['SUCCEEDED'] },
  { key: 'failed', label: '待处理失败', statuses: ['RETRYABLE_FAILED', 'BLOCKED'] },
];

const blockedTaskLabels: Record<string, string> = {
  LOGIN_REQUIRED: '需要登录淘宝后重试',
  RISK_CONTROL: '需要完成页面验证',
  PERMISSION_DENIED: '需要授予淘宝页面权限',
  UNSUPPORTED_PAGE: '需要打开完整淘宝商品页后重新入队',
  INCOMPLETE_PAGE: '页面信息不完整，请打开完整商品页后重新入队',
};

function hasPartialImageFailure(task: BackendCollectionTask) {
  return task.status === 'SUCCEEDED' && (task.result?.images.failed ?? 0) > 0;
}

function taskStatusLabel(task: BackendCollectionTask) {
  if (task.status === 'BLOCKED') return blockedTaskLabels[task.last_error_code ?? ''] ?? statusLabels.BLOCKED;
  return hasPartialImageFailure(task) ? '部分图片失败' : statusLabels[task.status];
}

function taskStatusTone(task: BackendCollectionTask): Tone {
  return hasPartialImageFailure(task) ? 'orange' : statusTones[task.status];
}

function taskTypeLabel(task: BackendCollectionTask) {
  return task.task_type === 'TAOBAO_PRODUCT_SNAPSHOT' ? '淘宝商品检查' : task.task_type;
}

function scopeLabel(task: BackendCollectionTask) {
  return task.collection_scope.product_data ? '商品数据 + 主图、详情图' : '商品数据';
}

function taskCanCancel(task: BackendCollectionTask) {
  return task.status === 'PENDING' || task.status === 'RETRYABLE_FAILED' || task.status === 'BLOCKED';
}

function taskCanRetry(task: BackendCollectionTask) {
  return task.status === 'RETRYABLE_FAILED' || task.status === 'BLOCKED';
}

function TaskRow({
  task,
  busy,
  onAction,
}: {
  task: BackendCollectionTask;
  busy: boolean;
  onAction: (task: BackendCollectionTask, action: 'cancel' | 'retry') => void;
}) {
  const title = task.product.title ?? `淘宝商品 ${task.product_id ?? task.target_product_id ?? ''}`;
  const productLink = task.product_internal_id ? `/products/${task.product_internal_id}` : null;
  return (
    <article className="collection-task-row">
      <div className="collection-task-main">
        <div className="collection-task-title-row">
          {productLink ? <Link className="table-link safe-wrap-text" to={productLink}>{title}</Link> : <span className="table-link safe-wrap-text">{title}</span>}
          <StatusBadge tone={taskStatusTone(task)}>{taskStatusLabel(task)}</StatusBadge>
        </div>
        <div className="collection-task-meta">
          <span>{taskTypeLabel(task)}</span>
          <span>{scopeLabel(task)}</span>
          <span>尝试 {task.attempt_count}/{task.max_attempts}</span>
        </div>
        <span className="collection-task-target-url" title={task.target_url}>{task.target_url}</span>
        {task.last_error_message ? <span className="collection-task-error safe-wrap-text">{task.last_error_message}</span> : null}
      </div>
      <dl className="collection-task-facts">
        <div><dt>计划时间</dt><dd>{formatLocalDateTime(task.scheduled_for)}</dd></div>
        <div><dt>创建时间</dt><dd>{formatLocalDateTime(task.created_at)}</dd></div>
        <div><dt>状态</dt><dd>{taskStatusLabel(task)}</dd></div>
      </dl>
      <div className="collection-task-actions">
        {productLink ? <Link className="secondary-button" to={productLink}>查看商品</Link> : <span className="secondary-button" aria-disabled="true">待首次采集</span>}
        {taskCanCancel(task) ? <button type="button" className="secondary-button" onClick={() => onAction(task, 'cancel')} disabled={busy}>取消</button> : null}
        {taskCanRetry(task) ? <button type="button" className="primary-button" onClick={() => onAction(task, 'retry')} disabled={busy}>重新入队</button> : null}
      </div>
    </article>
  );
}

export function TasksPage() {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [tasks, setTasks] = useState<BackendCollectionTask[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilter>('ALL');
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  const loadTasks = useCallback((signal?: AbortSignal) => {
    return listBackendCollectionTasks({ signal })
      .then((response) => {
        setTasks(response.items);
        setLoadState('success');
        setError(null);
      })
      .catch((reason: unknown) => {
        if (signal?.aborted) return;
        setTasks([]);
        setLoadState('error');
        setError(reason instanceof Error ? reason.message : '任务读取失败');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadTasks(controller.signal);
    let timer: ReturnType<typeof setInterval> | null = null;
    const scheduleVisibleRefresh = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (document.visibilityState === 'hidden') return;
      timer = setInterval(() => {
        if (document.visibilityState !== 'hidden') void loadTasks();
      }, 30000);
    };
    const onVisibilityChange = () => scheduleVisibleRefresh();
    document.addEventListener('visibilitychange', onVisibilityChange);
    scheduleVisibleRefresh();
    return () => {
      controller.abort();
      if (timer !== null) clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [loadTasks]);

  const visibleTasks = useMemo(
    () => filter === 'ALL' ? tasks : tasks.filter((task) => task.status === filter),
    [filter, tasks],
  );

  const handleAction = async (task: BackendCollectionTask, action: 'cancel' | 'retry') => {
    setBusyTaskId(task.id);
    try {
      const response = action === 'cancel'
        ? await cancelBackendCollectionTask(task.id)
        : await retryBackendCollectionTask(task.id);
      setTasks((current) => current.map((candidate) => candidate.id === task.id ? response.task : candidate));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '任务操作失败');
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <section className="page-stack tasks-page">
      <section className="workspace-section task-page-toolbar">
        <div className="workspace-section-heading">
          <div>
            <h2>采集任务</h2>
            <p>查看商品检查任务的排队、执行与结果状态。</p>
          </div>
          <div className="task-toolbar-actions">
            <label className="compact-select">
              <span>筛选：</span>
              <select value={filter} onChange={(event) => setFilter(event.target.value as TaskFilter)} aria-label="任务状态筛选">
                <option value="ALL">全部状态</option>
                <option value="PENDING">待执行</option>
                <option value="LEASED">执行中</option>
                <option value="SUCCEEDED">已完成</option>
                <option value="RETRYABLE_FAILED">暂时失败</option>
                <option value="BLOCKED">需要处理</option>
                <option value="CANCELLED">已取消</option>
              </select>
            </label>
            <button type="button" className="secondary-button" onClick={() => void loadTasks()} disabled={loadState === 'loading'}>
              {loadState === 'loading' ? '读取中…' : '刷新任务'}
            </button>
          </div>
        </div>
      </section>

      {loadState === 'error' ? <section className="workspace-section"><EmptyState title="任务读取失败" description={error ?? '请确认工作台服务正在运行。'} /></section> : null}
      {loadState === 'loading' ? <section className="workspace-section"><EmptyState title="正在读取任务" description="正在整理检查任务。" /></section> : null}
      {loadState === 'success' && tasks.length === 0 ? <section className="workspace-section"><EmptyState title="暂无采集任务" description="在已监控且有完整淘宝采集链接的商品详情页点击“立即检查”后，任务会出现在这里。" /></section> : null}
      {loadState === 'success' && tasks.length > 0 ? (
        <section className="workspace-section collection-task-groups" aria-label="任务状态">
          {groupDefinitions.map((group) => {
            const groupTasks = visibleTasks.filter((task) => group.statuses.includes(task.status));
            return (
              <section key={group.key} className="collection-task-group">
                <div className="collection-task-group-heading"><h3>{group.label}</h3><span>{groupTasks.length} 项</span></div>
                {groupTasks.length === 0 ? <p className="muted-text">暂无{group.label}任务</p> : groupTasks.map((task) => <TaskRow key={task.id} task={task} busy={busyTaskId === task.id} onAction={(candidate, action) => void handleAction(candidate, action)} />)}
              </section>
            );
          })}
        </section>
      ) : null}
    </section>
  );
}
