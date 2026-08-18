import { EmptyState } from '../components/EmptyState';

export function StoresPage() {
  return (
    <section className="page-stack stores-page">
      <section className="workspace-section module-intro"><div><span className="section-eyebrow">监控范围</span><h2>店铺监控</h2><p>店铺目录和扫描合同尚未冻结，页面保持真实空状态。</p></div></section>
      <section className="workspace-section"><EmptyState title="暂无店铺监控数据" description="店铺列表、扫描状态和上下架结论接口尚未实现；当前页面不展示模拟店铺或假扫描结果。" /></section>
      <section className="workspace-section capability-note" aria-label="店铺监控当前能力边界"><h2>当前能力边界</h2><div className="context-list"><span>商品快照接收：已启用</span><span>店铺目录合同：未冻结</span><span>店铺扫描任务：未实现</span></div></section>
    </section>
  );
}
