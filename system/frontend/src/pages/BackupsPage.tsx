import { useEffect, useState } from 'react';
import {
  DatabaseBackup,
  Download,
  Eye,
  FileUp,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import {
  chooseBackupExportPath,
  chooseBackupRestorePath,
  createDataBackup,
  exportDataBackup,
  listDataBackups,
  restoreDataBackup,
  verifyDataBackup,
  type DataBackupList,
  type DataBackupRecord,
} from '../desktopBridge';
import { formatLocalDateTime } from '../utils/dateTime';

type RestoreCandidate = {
  backup: DataBackupRecord;
  source: { backupId?: string; path?: string };
};

type Operation = 'loading' | 'creating' | 'exporting' | 'verifying' | 'restoring' | null;

const kindLabels: Record<DataBackupRecord['kind'], string> = {
  manual: '手动备份',
  automatic: '自动备份',
  pre_restore: '恢复前自动备份',
  unknown: '无法识别',
};

function formatBytes(value: number) {
  if (!Number.isFinite(value) || value < 0) return '未记录';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function operationLabel(operation: Operation) {
  if (operation === 'creating') return '正在创建并校验备份...';
  if (operation === 'exporting') return '正在校验并导出备份...';
  if (operation === 'verifying') return '正在验证所选备份...';
  if (operation === 'restoring') return '正在安全恢复并重启本机服务...';
  return null;
}

export function BackupsPage() {
  const [snapshot, setSnapshot] = useState<DataBackupList | null>(null);
  const [operation, setOperation] = useState<Operation>('loading');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [details, setDetails] = useState<DataBackupRecord | null>(null);
  const [restoreCandidate, setRestoreCandidate] = useState<RestoreCandidate | null>(null);

  const refresh = async () => {
    setError(null);
    const next = await listDataBackups();
    setSnapshot(next);
    return next;
  };

  useEffect(() => {
    let active = true;
    void listDataBackups()
      .then((next) => {
        if (active) setSnapshot(next);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        if (active) setOperation(null);
      });
    return () => { active = false; };
  }, []);

  const backups = snapshot?.backups ?? [];
  const verifiedBackups = backups.filter((backup) => backup.integrity_status === 'verified');
  const latest = verifiedBackups[0] ?? null;
  const busy = operation !== null;

  const reload = async () => {
    setOperation('loading');
    try {
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setOperation(null);
    }
  };

  const create = async () => {
    setOperation('creating');
    setError(null);
    setNotice(null);
    try {
      await createDataBackup();
      await refresh();
      setNotice('本机备份已创建并通过完整性校验。');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      await refresh().catch(() => undefined);
    } finally {
      setOperation(null);
    }
  };

  const exportBackup = async (backup: DataBackupRecord) => {
    const destination = await chooseBackupExportPath(backup.archive_name);
    if (!destination) return;
    setOperation('exporting');
    setError(null);
    setNotice(null);
    try {
      const result = await exportDataBackup(backup.backup_id, destination);
      setNotice(`备份已导出为 ${result.file_name}。`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setOperation(null);
    }
  };

  const chooseExternalRestore = async () => {
    const path = await chooseBackupRestorePath();
    if (!path) return;
    setOperation('verifying');
    setError(null);
    setNotice(null);
    try {
      const backup = await verifyDataBackup(path);
      setRestoreCandidate({ backup, source: { path } });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setOperation(null);
    }
  };

  const restore = async () => {
    if (!restoreCandidate) return;
    setOperation('restoring');
    setError(null);
    setNotice(null);
    try {
      const result = await restoreDataBackup(restoreCandidate.source);
      setRestoreCandidate(null);
      await refresh();
      setNotice(`恢复完成；恢复前数据已自动保存为 ${result.safety_backup.archive_name}。`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      await refresh().catch(() => undefined);
    } finally {
      setOperation(null);
    }
  };

  return (
    <section className="page-stack backups-page">
      <header className="workspace-section module-intro backup-page-header">
        <div>
          <span className="section-eyebrow">本机数据保护</span>
          <h2>本机数据备份</h2>
        </div>
        <div className="backup-header-actions">
          <button type="button" className="secondary-button" onClick={() => void chooseExternalRestore()} disabled={busy}>
            <FileUp size={16} aria-hidden="true" />选择备份恢复
          </button>
          <button type="button" className="primary-button" onClick={() => void create()} disabled={busy}>
            <DatabaseBackup size={16} aria-hidden="true" />立即备份
          </button>
        </div>
      </header>

      {operationLabel(operation) ? <p className="backup-operation" role="status">{operationLabel(operation)}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {notice ? <p className="form-success" role="status">{notice}</p> : null}

      <section className="backup-summary" aria-label="备份概况">
        <div><span>可用备份</span><strong>{verifiedBackups.length}</strong></div>
        <div><span>最近备份</span><strong>{latest ? formatLocalDateTime(latest.created_at) : '暂无'}</strong></div>
        <div><span>商品数</span><strong>{latest?.business_counts.products ?? 0}</strong></div>
        <div><span>历史数</span><strong>{latest?.business_counts.history ?? 0}</strong></div>
      </section>

      <section className="workspace-section backup-list-section">
        <div className="workspace-section-heading">
          <div><span className="section-eyebrow">本机备份目录</span><h2>备份记录</h2></div>
          <button type="button" className="icon-button" aria-label="刷新备份列表" title="刷新备份列表" onClick={() => void reload()} disabled={busy}>
            <RefreshCw size={17} aria-hidden="true" />
          </button>
        </div>
        {operation === 'loading' && !snapshot ? <p>正在读取备份...</p> : null}
        {snapshot && backups.length === 0 ? <div className="empty-state backup-empty-state"><DatabaseBackup size={28} aria-hidden="true" /><h2>暂无备份记录</h2><button type="button" className="primary-button" onClick={() => void create()} disabled={busy}>立即备份</button></div> : null}
        {backups.length > 0 ? (
          <div className="table-wrap backup-table-wrap">
            <table className="data-table backup-table">
              <thead><tr><th>备份时间</th><th>类型</th><th>商品数</th><th>历史数</th><th>图片数</th><th>大小</th><th>状态</th><th aria-label="操作" /></tr></thead>
              <tbody>
                {backups.map((backup) => {
                  const verified = backup.integrity_status === 'verified';
                  return (
                    <tr key={`${backup.backup_id}-${backup.archive_name}`}>
                      <td data-label="备份时间">{formatLocalDateTime(backup.created_at)}</td>
                      <td data-label="类型">{kindLabels[backup.kind]}</td>
                      <td data-label="商品数">{backup.business_counts.products}</td>
                      <td data-label="历史数">{backup.business_counts.history}</td>
                      <td data-label="图片数">{backup.business_counts.images}</td>
                      <td data-label="大小">{formatBytes(backup.archive_size)}</td>
                      <td data-label="状态"><span className={`backup-integrity ${verified ? 'is-verified' : 'is-invalid'}`}>{verified ? <ShieldCheck size={15} aria-hidden="true" /> : <TriangleAlert size={15} aria-hidden="true" />}{verified ? '已校验' : '不可用'}</span></td>
                      <td className="backup-row-actions">
                        <button type="button" className="icon-button" aria-label={`查看 ${formatLocalDateTime(backup.created_at)} 技术详情`} title="技术详情" onClick={() => setDetails(backup)}><Eye size={16} aria-hidden="true" /></button>
                        <button type="button" className="icon-button" aria-label={`导出 ${formatLocalDateTime(backup.created_at)} 备份`} title="导出备份" onClick={() => void exportBackup(backup)} disabled={busy || !verified}><Download size={16} aria-hidden="true" /></button>
                        <button type="button" className="icon-button" aria-label={`恢复 ${formatLocalDateTime(backup.created_at)} 备份`} title="恢复备份" onClick={() => setRestoreCandidate({ backup, source: { backupId: backup.backup_id } })} disabled={busy || !verified}><RotateCcw size={16} aria-hidden="true" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <Modal open={details !== null} title="备份技术详情" onClose={() => setDetails(null)}>
        {details ? <div className="modal-form backup-technical-details"><dl><div><dt>文件名</dt><dd>{details.archive_name}</dd></div><div><dt>备份编号</dt><dd>{details.backup_id}</dd></div><div><dt>文件校验</dt><dd>{details.technical_details.archive_sha256 || '不可用'}</dd></div><div><dt>数据库校验</dt><dd>{details.technical_details.database_sha256 || '不可用'}</dd></div><div><dt>数据库版本</dt><dd>{details.technical_details.alembic_revision || '未记录'}</dd></div><div><dt>图片文件</dt><dd>{details.image_file_count} 个 · {formatBytes(details.image_total_size)}</dd></div><div><dt>监控目标 / 任务 / 近期调整</dt><dd>{details.business_counts.monitoring_targets} / {details.business_counts.tasks} / {details.business_counts.changes}</dd></div><div><dt>本机路径</dt><dd>{details.technical_details.archive_path}</dd></div>{details.technical_details.error ? <div><dt>校验错误</dt><dd>{details.technical_details.error}</dd></div> : null}</dl></div> : null}
      </Modal>

      <Modal open={restoreCandidate !== null} title="确认恢复备份" onClose={() => { if (operation !== 'restoring') setRestoreCandidate(null); }}>
        {restoreCandidate ? <div className="modal-form backup-restore-confirm"><div className="backup-restore-warning"><TriangleAlert size={20} aria-hidden="true" /><div><strong>工作台将在恢复期间暂停写入</strong><span>所选备份会再次完整校验，当前数据会先自动备份；恢复失败将自动回滚。</span></div></div><dl><div><dt>备份时间</dt><dd>{formatLocalDateTime(restoreCandidate.backup.created_at)}</dd></div><div><dt>商品数</dt><dd>{restoreCandidate.backup.business_counts.products}</dd></div><div><dt>历史数</dt><dd>{restoreCandidate.backup.business_counts.history}</dd></div><div><dt>图片数</dt><dd>{restoreCandidate.backup.business_counts.images}</dd></div></dl><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setRestoreCandidate(null)} disabled={operation === 'restoring'}>取消</button><button type="button" className="danger-button" onClick={() => void restore()} disabled={operation === 'restoring'}><RotateCcw size={16} aria-hidden="true" />确认恢复</button></div></div> : null}
      </Modal>
    </section>
  );
}
