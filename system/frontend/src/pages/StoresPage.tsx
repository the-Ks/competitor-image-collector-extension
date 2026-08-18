import { EmptyState } from '../components/EmptyState';

export function StoresPage() {
  return (
    <section className="page-stack stores-page">
      <section className="workspace-section module-intro"><div><span className="section-eyebrow">监控范围</span><h2>店铺监控</h2><p>集中查看店铺与商品的更新状态。</p></div></section>
      <section className="workspace-section"><EmptyState title="暂无店铺监控数据" description="店铺信息正在准备中，暂不展示未确认的内容。" /></section>
      <section className="workspace-section capability-note" aria-label="店铺监控状态"><h2>当前状态</h2><div className="context-list"><span>商品更新：已启用</span><span>店铺目录：准备中</span><span>店铺检查：准备中</span></div></section>
    </section>
  );
}
