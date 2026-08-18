import { useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';

export function StoreDetailPage() {
  const { storeId } = useParams();
  return (
    <section className="page-stack store-detail-page">
      <section className="workspace-section">
        <EmptyState
          title="店铺详情正在准备中"
          description={`店铺 ${storeId ?? ''} 暂无可展示的商品与更新信息。`}
          actionLabel="返回店铺监控"
          actionTo="/stores"
        />
      </section>
    </section>
  );
}
