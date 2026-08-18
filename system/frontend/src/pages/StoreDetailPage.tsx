import { useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';

export function StoreDetailPage() {
  const { storeId } = useParams();
  return (
    <section className="page-stack store-detail-page">
      <section className="workspace-section">
        <EmptyState
          title="店铺详情等待真实数据接入"
          description={`店铺 ${storeId ?? ''} 尚无正式查询接口；本轮不展示模拟店铺商品、扫描趋势或下架结论。`}
          actionLabel="返回店铺监控"
          actionTo="/stores"
        />
      </section>
    </section>
  );
}
