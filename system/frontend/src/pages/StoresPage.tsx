import { EmptyState } from '../components/EmptyState';

export function StoresPage() {
  return (
    <section className="page-stack">
      <div className="context-layout stores-context-layout">
        <div className="context-layout-main">
          <section className="panel">
            <EmptyState
              title="暂无店铺监控数据"
              description="店铺列表、扫描状态和上下架结论接口尚未实现；当前页面不展示模拟店铺或假扫描结果。"
            />
          </section>
        </div>
        <aside className="context-layout-aside" aria-label="店铺监控辅助信息">
          <section className="panel context-panel">
            <h2>当前能力边界</h2>
            <div className="context-list">
              <span>商品快照接收：已启用</span>
              <span>店铺目录合同：未冻结</span>
              <span>店铺扫描任务：未实现</span>
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
