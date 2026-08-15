import { EmptyState } from '../components/EmptyState';

export function ChangesPage() {
  return (
    <section className="page-stack">
      <div className="context-layout changes-context-layout">
        <div className="context-layout-main">
          <section className="module-intro">
            <h2>今日变化概览</h2>
            <p>差异分析尚未实现，当前只保留页面入口和真实能力边界，不展示硬编码变化记录。</p>
          </section>
          <section className="panel">
            <EmptyState
              title="暂无真实变化"
              description="价格、库存、优惠、图片版本和上下架变化需要后续差异分析接入；当前不使用生产 Mock 数据。"
            />
          </section>
        </div>
        <aside className="context-layout-aside" aria-label="变化中心辅助信息">
          <section className="panel context-panel">
            <h2>后续接入</h2>
            <div className="context-list">
              <span>商品图片上传：M4-C.3B 插件端实现</span>
              <span>图片变化检测：未实现</span>
              <span>业务差异分析：未实现</span>
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
