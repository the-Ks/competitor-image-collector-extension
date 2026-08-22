import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { DatabaseBackup, ExternalLink, FolderOpen, PlugZap, RefreshCw, Server, Settings2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getConnectorStatus, type ConnectorStatus } from '../api/localConnector';
import {
  getOnboardingSnapshot,
  openChromeExtensions,
  openExtensionDirectory,
  releaseExtension,
  saveOnboardingState,
  startBackend,
  type DesktopOnboardingSnapshot,
} from '../desktopBridge';
import { OnboardingPage } from './OnboardingPage';

function connectorLabel(status: ConnectorStatus | null) {
  if (!status || status.status === 'not_detected') return '未检测到插件，可能未安装或 Chrome 未启动';
  if (status.version_status === 'outdated') return '版本过期：' + status.extension_version + '，应为 ' + status.expected_extension_version;
  if (status.taobao_status === 'AVAILABLE') return '已连接，淘宝状态可用';
  if (status.taobao_status === 'LOGIN_EXPIRED') return '已连接，淘宝登录失效';
  return '已连接，淘宝状态尚未验证';
}

async function loadRuntimeStatus() {
  const snapshot = await getOnboardingSnapshot();
  let connector: ConnectorStatus | null = null;
  if (snapshot.backend_status === 'ready') {
    try {
      connector = await getConnectorStatus();
    } catch {
      connector = null;
    }
  }
  return { snapshot, connector };
}

export function RuntimeStatusPage() {
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<DesktopOnboardingSnapshot | null>(null);
  const [connector, setConnector] = useState<ConnectorStatus | null>(null);
  const [reconfiguring, setReconfiguring] = useState(false);
  const [reconfigureOrigin, setReconfigureOrigin] = useState<DesktopOnboardingSnapshot['onboarding'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    const runtime = await loadRuntimeStatus();
    setSnapshot(runtime.snapshot);
    setConnector(runtime.connector);
  };

  useEffect(() => {
    let active = true;
    void loadRuntimeStatus()
      .then((runtime) => {
        if (!active) return;
        setSnapshot(runtime.snapshot);
        setConnector(runtime.connector);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : '无法读取运行状态');
      });
    return () => { active = false; };
  }, []);

  if (reconfiguring) return <OnboardingPage onComplete={() => { setReconfiguring(false); setReconfigureOrigin(null); navigate('/'); }} onCancel={async () => { if (reconfigureOrigin) await saveOnboardingState(reconfigureOrigin); setReconfiguring(false); setReconfigureOrigin(null); }} />;
  if (!snapshot) return <section className="workspace-section"><p>正在读取运行状态...</p></section>;

  const run = async (action: () => Promise<DesktopOnboardingSnapshot>) => {
    setBusy(true);
    setError(null);
    try { setSnapshot(await action()); await refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); } finally { setBusy(false); }
  };

  const reconfigure = async () => {
    setBusy(true);
    setError(null);
    try {
      setReconfigureOrigin(snapshot.onboarding);
      await saveOnboardingState({ ...snapshot.onboarding, completed: false, current_step: 'extension' });
      setReconfiguring(true);
    } catch (reason) { setReconfigureOrigin(null); setError(reason instanceof Error ? reason.message : String(reason)); } finally { setBusy(false); }
  };

  return (
    <section className="page-stack runtime-status-page">
      <header className="workspace-section module-intro"><div><span className="section-eyebrow">本机运行状态</span><h2>运行状态</h2><p>查看本机服务、Chrome 和采集伴侣连接，不读取浏览器登录态。</p></div><button type="button" className="secondary-button" onClick={() => void refresh()}><RefreshCw size={16} aria-hidden="true" />重新检查</button></header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {snapshot.backend_error ? <p className="form-error" role="alert">{snapshot.backend_error}</p> : null}
      <section className="runtime-status-grid" aria-label="本机运行状态明细">
        <StatusItem icon={<Server size={18} />} label="本机服务" value={snapshot.backend_status === 'ready' ? '已就绪 · 127.0.0.1:18012' : '未运行'} />
        <StatusItem icon={<PlugZap size={18} />} label="采集伴侣" value={connectorLabel(connector)} />
        <StatusItem icon={<Settings2 size={18} />} label="插件文件" value={snapshot.extension_installed ? '已释放 v' + (snapshot.extension_version || '-') : '未释放'} />
        <StatusItem icon={<Server size={18} />} label="数据目录" value={snapshot.mode === 'internal' ? '内部隔离数据' : snapshot.data_status === 'ready' ? '正式数据已就绪' : snapshot.data_status} />
      </section>
      <section className="workspace-section runtime-actions">
        <div className="workspace-section-heading"><div><span className="section-eyebrow">可执行操作</span><h2>重新配置插件</h2><p>App 不会自动修改 Chrome。下面的操作只打开页面或释放文件。</p></div></div>
        <div className="onboarding-actions"><Link className="secondary-button" to="/backups"><DatabaseBackup size={16} aria-hidden="true" />管理数据备份</Link><button type="button" className="secondary-button" onClick={() => void openChromeExtensions().catch((reason) => setError(String(reason)))}><ExternalLink size={16} aria-hidden="true" />打开扩展管理页</button><button type="button" className="secondary-button" onClick={() => void openExtensionDirectory().catch((reason) => setError(String(reason)))}><FolderOpen size={16} aria-hidden="true" />打开插件目录</button><button type="button" className="secondary-button" onClick={() => void run(releaseExtension)} disabled={busy}>更新插件文件</button>{snapshot.backend_status !== 'ready' ? <button type="button" className="primary-button" onClick={() => void run(startBackend)} disabled={busy}>启动本机服务</button> : null}<button type="button" className="primary-button" onClick={() => void reconfigure()} disabled={busy}>重新配置插件</button></div>
      </section>
    </section>
  );
}

function StatusItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="runtime-status-item"><span className="onboarding-status-icon">{icon}</span><span>{label}</span><strong>{value}</strong></article>;
}
