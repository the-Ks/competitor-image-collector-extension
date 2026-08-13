import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { TrendChart } from '../components/TrendChart';
import { demoChanges, demoProducts, demoTasks } from '../mocks/demoData';

export function ProductDetailPage() {
  const { productId } = useParams();
  const product = demoProducts.find((item) => item.id === productId);

  if (!product) {
    return <EmptyState title="未找到模拟商品" description="该商品 ID 不在当前演示数据中。" actionLabel="返回监控商品" actionTo="/products" />;
  }

  const relatedChanges = demoChanges.filter((item) => item.productId === product.id);
  const relatedTasks = demoTasks.filter((item) => item.productId === product.id);

  return (
    <section className="page-stack">
      <PageHeader title="商品详情" description="当前内容为界面演示，尚未接入真实商品快照。" />
      <section className="panel product-hero">
        <div>
          <span className="platform-tag">{product.platform}</span>
          <h2>{product.title}</h2>
          <p>{product.demoLink}</p>
          <div className="detail-meta">
            <span>当前价格：{product.currentPrice}</span>
            <span>上次采集：{product.lastCollectedAt}</span>
            <span>下次计划：{product.nextRunAt}</span>
          </div>
        </div>
        <StatusBadge tone={product.statusTone}>{product.status}</StatusBadge>
      </section>
      <div className="two-column-grid">
        <section className="panel">
          <h2>监控字段</h2>
          <div className="field-list">
            {product.monitorFields.map((field) => (
              <StatusBadge key={field} tone={field.includes('图') ? 'purple' : 'blue'}>
                {field}
              </StatusBadge>
            ))}
          </div>
          <div className="split-list">
            <span>优惠变化：{product.couponText}</span>
            <span>库存变化：{product.stockText}</span>
          </div>
        </section>
        <section className="panel">
          <h2>价格趋势</h2>
          <TrendChart series={{ 模拟价格: product.priceTrend }} />
        </section>
      </div>
      <section className="panel">
        <h2>主图变化前后对照占位区</h2>
        <div className="image-compare">
          <div>
            <span>变更前占位</span>
          </div>
          <div>
            <span>变更后占位</span>
          </div>
        </div>
      </section>
      <div className="two-column-grid">
        <section className="panel">
          <h2>最近变化时间线</h2>
          <div className="timeline">
            {relatedChanges.map((change) => (
              <article key={change.id}>
                <strong>{change.changeContent}</strong>
                <span>
                  {change.before} 到 {change.after}，{change.foundAt}
                </span>
              </article>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>最近采集任务摘要</h2>
          <div className="timeline">
            {relatedTasks.map((task) => (
              <article key={task.id}>
                <strong>{task.id}</strong>
                <span>{task.summary}</span>
              </article>
            ))}
          </div>
          <Link className="secondary-button" to="/tasks">
            查看全部任务
          </Link>
        </section>
      </div>
    </section>
  );
}
