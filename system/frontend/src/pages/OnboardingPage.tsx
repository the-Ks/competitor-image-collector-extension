import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, ExternalLink, FolderOpen, Globe2, PackageCheck, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { AddProductDialog } from '../components/AddProductDialog';
import { BrandMark } from '../components/BrandMark';
import { getConnectorStatus, type ConnectorStatus } from '../api/localConnector';
import { listBackendProducts } from '../api/products';
import {
  confirmFormalWorkspace,
  getOnboardingSnapshot,
  openChromeExtensions,
  openExtensionDirectory,
  openTaobaoLogin,
  releaseExtension,
  saveOnboardingState,
  startBackend,
  type DesktopOnboardingSnapshot,
  type OnboardingState,
} from '../desktopBridge';

type StepId = 'service' | 'data' | 'chrome' | 'extension' | 'connector' | 'taobao' | 'product';
type Step = { id: StepId; label: string; title: string; icon: LucideIcon };

const steps: Step[] = [
  { id: 'service', label: '本机服务', title: '确认本机服务', icon: Server },
  { id: 'data', label: '正式数据', title: '确认正式数据目录', icon: ShieldCheck },
  { id: 'chrome', label: 'Chrome', title: '检测 Chrome', icon: Globe2 },
  { id: 'extension', label: '采集伴侣', title: '安装采集伴侣', icon: PackageCheck },
  { id: 'connector', label: '插件连接', title: '检查插件连接', icon: RefreshCw },
  { id: 'taobao', label: '淘宝账号', title: '验证淘宝状态', icon: Globe2 },
  { id: 'product', label: '第一个商品', title: '添加第一个商品', icon: PackageCheck },
];

const stepIndex = new Map(steps.map((item, index) => [item.id, index]));

function normalizeStep(value: string): StepId {
  return stepIndex.has(value as StepId) ? value as StepId : 'service';
}

function resumableStep(snapshot: DesktopOnboardingSnapshot, connector: ConnectorStatus | null): StepId {
  const requested = normalizeStep(snapshot.onboarding.current_step);
  const requestedIndex = stepIndex.get(requested) ?? 0;
  if (snapshot.backend_status !== 'ready') return 'service';
  if (!snapshot.formal_data_ready && requestedIndex > (stepIndex.get('data') ?? 1)) return 'data';
  if (!snapshot.onboarding.chrome_confirmed && requestedIndex > (stepIndex.get('chrome') ?? 2)) return 'chrome';
  if ((!snapshot.onboarding.extension_released || !snapshot.extension_installed) && requestedIndex > (stepIndex.get('extension') ?? 3)) return 'extension';
  if ((!connector || connector.status !== 'connected' || connector.version_status !== 'current') && requestedIndex > (stepIndex.get('connector') ?? 4)) return 'connector';
  return requested;
}

function statusLabel(status: ConnectorStatus | null) {
  if (!status || status.status === 'not_detected') return '未检测到插件，可能未安装或 Chrome 未启动';
  if (status.version_status === 'outdated') return '插件版本 ' + status.extension_version + '，需要更新至 ' + status.expected_extension_version;
  if (status.taobao_status === 'AVAILABLE') return '淘宝状态：可用';
  if (status.taobao_status === 'LOGIN_EXPIRED') return '淘宝状态：登录失效';
  return '淘宝状态：尚未验证';
}

function stepDone(step: StepId, snapshot: DesktopOnboardingSnapshot, connector: ConnectorStatus | null, hasProduct: boolean) {
  const state = snapshot.onboarding;
  if (step === 'service') return snapshot.backend_status === 'ready';
  if (step === 'data') return snapshot.data_status === 'ready' || snapshot.data_status === 'workspace_created';
  if (step === 'chrome') return state.chrome_confirmed;
  if (step === 'extension') return state.extension_released && snapshot.extension_installed;
  if (step === 'connector') return connector?.status === 'connected' && connector.version_status === 'current';
  if (step === 'taobao') return connector?.taobao_status === 'AVAILABLE';
  return state.first_product_confirmed || hasProduct;
}

async function loadOnboardingRuntime() {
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

export function OnboardingPage({ onComplete, onCancel }: { onComplete: () => void; onCancel?: () => void | Promise<void> }) {
  const [snapshot, setSnapshot] = useState<DesktopOnboardingSnapshot | null>(null);
  const [connector, setConnector] = useState<ConnectorStatus | null>(null);
  const [step, setStep] = useState<StepId>('service');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [existingProductCount, setExistingProductCount] = useState<number | null>(null);

  const refresh = async () => {
    const runtime = await loadOnboardingRuntime();
    setSnapshot(runtime.snapshot);
    setStep(resumableStep(runtime.snapshot, runtime.connector));
    setConnector(runtime.connector);
  };

  useEffect(() => {
    let active = true;
    void loadOnboardingRuntime()
      .then((runtime) => {
        if (!active) return;
        setSnapshot(runtime.snapshot);
        setStep(resumableStep(runtime.snapshot, runtime.connector));
        setConnector(runtime.connector);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : '无法读取首次启动状态');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!snapshot || snapshot.onboarding.completed) return undefined;
    const timer = window.setInterval(() => { void refresh().catch(() => undefined); }, 3000);
    return () => window.clearInterval(timer);
  }, [snapshot]);

  useEffect(() => {
    if (step !== 'product' || snapshot?.backend_status !== 'ready') return undefined;
    let active = true;
    void listBackendProducts()
      .then((response) => {
        if (active) setExistingProductCount(response.total);
      })
      .catch(() => {
        if (active) setExistingProductCount(null);
      });
    return () => { active = false; };
  }, [step, snapshot?.backend_status]);

  const activeIndex = stepIndex.get(step) ?? 0;
  const current = steps[activeIndex];
  const hasProduct = (existingProductCount ?? 0) > 0;
  const connectorReady = connector?.status === 'connected' && connector.version_status === 'current';
  const completedCount = useMemo(
    () => steps.filter((item) => snapshot && stepDone(item.id, snapshot, connector, hasProduct)).length,
    [snapshot, connector, hasProduct],
  );

  const persistStep = async (nextStep: StepId, extra: Partial<OnboardingState> = {}) => {
    if (!snapshot) return;
    const nextSnapshot = await saveOnboardingState({ ...snapshot.onboarding, current_step: nextStep, ...extra });
    setSnapshot(nextSnapshot);
    setStep(nextStep);
  };

  const run = async (
    action: () => Promise<DesktopOnboardingSnapshot>,
    nextStep?: StepId,
    extra: Partial<OnboardingState> = {},
  ) => {
    setBusy(true);
    setError(null);
    try {
      let nextSnapshot = await action();
      if (nextStep) {
        nextSnapshot = await saveOnboardingState({
          ...nextSnapshot.onboarding,
          current_step: nextStep,
          ...extra,
        });
      }
      setSnapshot(nextSnapshot);
      if (nextStep) setStep(nextStep);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  const completeOnboarding = async (productConfirmed: boolean) => {
    if (!snapshot || !connectorReady) return;
    setBusy(true);
    setError(null);
    try {
      const nextSnapshot = await saveOnboardingState({
        ...snapshot.onboarding,
        completed: true,
        current_step: 'product',
        first_product_confirmed: productConfirmed,
      });
      setSnapshot(nextSnapshot);
      onComplete();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '无法保存首次启动状态');
    } finally {
      setBusy(false);
    }
  };

  const cancelOnboarding = async () => {
    if (!onCancel) return;
    setBusy(true);
    setError(null);
    try {
      await onCancel();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '无法返回工作台');
    } finally {
      setBusy(false);
    }
  };

  if (!snapshot) return <section className="onboarding-page workspace-section"><p>正在准备首次启动...</p></section>;

  return (
    <section className="onboarding-page">
      <header className="onboarding-header">
        <div><BrandMark compact className="onboarding-brand" /><span className="section-eyebrow">首次启动</span><h1>配置商海观澜</h1><p>完成本机服务、采集伴侣和淘宝连接检查后进入商品监控工作台。</p></div>
        <div className="onboarding-header-actions"><div className="onboarding-progress" aria-label={'已完成 ' + completedCount + ' 项，共 ' + steps.length + ' 项'}><strong>{completedCount}/{steps.length}</strong><span>配置进度</span></div>{onCancel ? <button type="button" className="secondary-button" onClick={() => void cancelOnboarding()} disabled={busy}>返回工作台</button> : null}</div>
      </header>
      <div className="onboarding-layout">
        <nav className="onboarding-steps" aria-label="首次启动步骤">
          {steps.map((item, index) => {
            const done = stepDone(item.id, snapshot, connector, hasProduct);
            return <button type="button" key={item.id} className={'onboarding-step ' + (item.id === step ? 'active' : '')} onClick={() => void persistStep(item.id)} disabled={busy}><span className={'onboarding-step-icon ' + (done ? 'done' : '')}>{done ? <Check size={15} aria-hidden="true" /> : index + 1}</span><span>{item.label}</span></button>;
          })}
        </nav>
        <div className="onboarding-panel workspace-section">
          <div className="onboarding-panel-heading"><div className="onboarding-title-icon"><current.icon /></div><div><span className="section-eyebrow">步骤 {activeIndex + 1}</span><h2>{current.title}</h2></div></div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          {!error && snapshot.backend_error ? <p className="form-error" role="alert">{snapshot.backend_error}</p> : null}
          {step === 'service' ? <div className="onboarding-content"><StatusRow icon={<Server size={18} />} label="本机服务" value={snapshot.backend_status === 'ready' ? '已就绪' : snapshot.mode === 'formal' ? '等待正式数据确认' : '尚未启动'} /><p className="form-note">服务只监听 127.0.0.1:18012，插件和工作台通过本机连接。</p>{snapshot.backend_status === 'ready' ? <ActionButton onClick={() => void persistStep('data')} label="继续" /> : snapshot.mode === 'formal' ? <ActionButton onClick={() => void persistStep('data')} label="继续确认数据" /> : <ActionButton onClick={() => void run(startBackend, 'data')} label="启动本机服务" busy={busy} />}</div> : null}
          {step === 'data' ? <div className="onboarding-content"><StatusRow icon={<ShieldCheck size={18} />} label="正式数据目录" value={snapshot.data_status === 'ready' ? '已确认' : snapshot.data_status === 'workspace_created' ? '空白工作区已创建' : '尚未确认'} /><code className="onboarding-path">{snapshot.data_dir}</code>{snapshot.data_status === 'missing' ? <p className="form-note">正式包不会自动迁移旧数据。请先使用迁移工具完成迁移，或明确创建空白正式工作区。</p> : null}{snapshot.data_status === 'invalid' ? <p className="form-error">正式数据目录标记无效，请完成迁移后再继续。</p> : null}<div className="onboarding-actions"><ActionButton onClick={() => void refresh().catch((reason) => setError(String(reason)))} label="重新检查" icon={<RefreshCw size={16} />} />{snapshot.data_status === 'missing' && snapshot.mode === 'formal' ? <ActionButton onClick={() => void run(async () => { await confirmFormalWorkspace(); return startBackend(); }, 'chrome', { data_decision: 'blank_workspace' })} label="创建空白工作区并启动服务" busy={busy} /> : null}{snapshot.data_status === 'ready' || snapshot.data_status === 'workspace_created' ? <ActionButton onClick={() => void run(startBackend, 'chrome', { data_decision: snapshot.onboarding.data_decision || 'existing_workspace' })} label="继续" busy={busy} /> : null}</div></div> : null}
          {step === 'chrome' ? <div className="onboarding-content"><StatusRow icon={<Globe2 size={18} />} label="Google Chrome" value={snapshot.chrome_installed ? '已检测到' : '未检测到'} /><p className="form-note">App 不会修改 Chrome 设置。你可以手动打开扩展管理页完成加载和启用。</p><div className="onboarding-actions"><ActionButton onClick={() => void refresh().catch((reason) => setError(String(reason)))} label="重新检测" icon={<RefreshCw size={16} />} /><ActionButton onClick={() => void openChromeExtensions().catch((reason) => setError(String(reason)))} label="打开扩展管理页" icon={<ExternalLink size={16} />} disabled={!snapshot.chrome_installed} /><ActionButton onClick={() => void persistStep('extension', { chrome_confirmed: true })} label="已确认，继续" disabled={!snapshot.chrome_installed} /></div></div> : null}
          {step === 'extension' ? <div className="onboarding-content"><StatusRow icon={<PackageCheck size={18} />} label="采集伴侣目录" value={snapshot.extension_installed ? '已释放 v' + (snapshot.extension_version || '-') : '尚未释放'} /><code className="onboarding-path">{snapshot.extension_dir}</code><p className="form-note">复制完成后，在 Chrome 的扩展管理页选择“加载已解压的扩展程序”，目录为上方路径。</p><div className="onboarding-actions"><ActionButton onClick={() => void run(releaseExtension)} label="释放采集伴侣" busy={busy} /><ActionButton onClick={() => void openExtensionDirectory().catch((reason) => setError(String(reason)))} label="打开插件目录" icon={<FolderOpen size={16} />} /></div>{snapshot.extension_installed ? <ActionButton onClick={() => void persistStep('connector')} label="已加载，检查连接" /> : null}</div> : null}
          {step === 'connector' ? <div className="onboarding-content"><StatusRow icon={<RefreshCw size={18} />} label="插件连接" value={statusLabel(connector)} /><p className="form-note">无心跳时只显示未检测到插件，可能未安装或 Chrome 未启动，不推断具体原因。</p><div className="onboarding-actions"><ActionButton onClick={() => void refresh()} label="重新检查" icon={<RefreshCw size={16} />} /><ActionButton onClick={() => void openChromeExtensions().catch((reason) => setError(String(reason)))} label="打开扩展管理页" icon={<ExternalLink size={16} />} /></div>{connector?.status === 'connected' && connector.version_status === 'current' ? <ActionButton onClick={() => void persistStep('taobao')} label="继续" /> : null}</div> : null}
          {step === 'taobao' ? <div className="onboarding-content"><StatusRow icon={<Globe2 size={18} />} label="淘宝状态" value={connector?.taobao_status === 'AVAILABLE' ? '可用' : connector?.taobao_status === 'LOGIN_EXPIRED' ? '登录失效' : '尚未验证'} /><p className="form-note">淘宝状态只依据插件真实采集任务结果。App 不读取 Cookie、Profile 或登录态。</p><div className="onboarding-actions"><ActionButton onClick={() => void openTaobaoLogin().catch((reason) => setError(String(reason)))} label="打开淘宝登录" icon={<ExternalLink size={16} />} /><ActionButton onClick={() => void persistStep('product')} label="先进入商品步骤" /></div>{connector?.taobao_status === 'AVAILABLE' ? <ActionButton onClick={() => void persistStep('product')} label="继续添加商品" /> : null}</div> : null}
          {step === 'product' ? <div className="onboarding-content"><StatusRow icon={<PackageCheck size={18} />} label="监控商品" value={hasProduct ? `已有 ${existingProductCount} 个商品` : snapshot.onboarding.first_product_confirmed ? '已确认' : '尚未添加'} /><p className="form-note">添加一个完整淘宝商品链接后，插件会按现有任务流程执行采集。</p>{!connectorReady ? <p className="form-error">先完成采集伴侣连接和版本检查，再添加商品并进入工作台。</p> : null}<div className="onboarding-actions">{hasProduct ? <ActionButton onClick={() => void completeOnboarding(true)} label="使用现有商品并进入工作台" busy={busy} disabled={!connectorReady} /> : <ActionButton onClick={() => setProductDialogOpen(true)} label="添加第一个商品" disabled={!connectorReady} />}</div></div> : null}
        </div>
      </div>
      <AddProductDialog open={productDialogOpen} onClose={() => setProductDialogOpen(false)} onCreated={() => { setProductDialogOpen(false); void completeOnboarding(true); }} />
    </section>
  );
}

function StatusRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="onboarding-status-row"><span className="onboarding-status-icon">{icon}</span><span>{label}</span><strong>{value}</strong></div>;
}

function ActionButton({ onClick, label, busy = false, disabled = false, icon }: { onClick: () => void; label: string; busy?: boolean; disabled?: boolean; icon?: ReactNode }) {
  return <button type="button" className="primary-button" onClick={onClick} disabled={busy || disabled}>{icon}{busy ? '处理中...' : label}</button>;
}
