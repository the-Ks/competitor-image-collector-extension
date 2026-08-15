import { Link } from 'react-router-dom';
import { CardDetailPopover, type CardDetail } from '../components/CardDetailPopover';
import { DataTable, type DataColumn } from '../components/DataTable';
import { KpiCard } from '../components/KpiCard';
import { FlowSection } from '../components/FlowSection';
import { StatusBadge } from '../components/StatusBadge';
import { demoChanges, demoCollectors, demoProducts, demoStoreEvents, demoStoreSummary, demoStores, kpis } from '../mocks/demoData';
import type { UiDemoChange, UiDemoStoreEvent } from '../types/ui';
import { productAccentStyle } from '../utils/productAccent';

const demoProductById = new Map(demoProducts.map((product) => [product.id, product]));

function productVisual(productId: string | null) {
  return productId ? demoProductById.get(productId)?.visual : undefined;
}

const latestColumns: DataColumn<UiDemoChange>[] = [
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  {
    key: 'product',
    header: '商品',
    render: (row) => (
      <div
        className={`product-cell rich-product-cell${row.productId ? ' product-accent-surface' : ''}`}
        style={productAccentStyle(productVisual(row.productId))}
        data-product-accent-id={row.productId ?? undefined}
      >
        <span className="mock-thumb small-thumb" aria-hidden="true">{row.thumbnailLabel ?? row.objectType}</span>
        <Link className="table-link" to={`/products/${row.productId}`}>
          {row.productName}
        </Link>
      </div>
    ),
  },
  { key: 'content', header: '变化内容', render: (row) => row.changeContent },
  { key: 'before', header: '变更前', render: (row) => row.before },
  { key: 'after', header: '变更后', render: (row) => row.after },
  { key: 'time', header: '发现时间', render: (row) => row.foundAt },
  { key: 'status', header: '系统判断', render: (row) => <StatusBadge tone={row.systemTone}>{row.systemJudgement}</StatusBadge> },
];

const storeDynamicCards = [
  { label: '监控店铺', value: demoStoreSummary.monitoredStores, delta: '本地模拟范围', tone: 'blue' },
  { label: '今日新发现商品', value: demoStoreSummary.newProducts, delta: '不等于真实上架时间', tone: 'blue' },
  { label: '疑似下架', value: demoStoreSummary.suspectedRemoved, delta: '单次缺失不确认下架', tone: 'orange' },
  { label: '缺货', value: demoStoreSummary.outOfStock, delta: '固定地区/SKU/账号口径', tone: 'red' },
  { label: '补货', value: demoStoreSummary.restocked, delta: '固定口径下模拟', tone: 'purple' },
  { label: '异常扫描', value: demoStoreSummary.abnormalScans, delta: '不完整不生成结论', tone: 'red' },
] as const;

const storeEventColumns: DataColumn<UiDemoStoreEvent>[] = [
  {
    key: 'store',
    header: '店铺',
    render: (row) => {
      const store = demoStores.find((item) => item.id === row.storeId);
      return store ? (
        <Link className="table-link" to={`/stores/${store.id}`}>
          {store.name}
        </Link>
      ) : (
        '模拟店铺'
      );
    },
  },
  { key: 'platform', header: '平台', render: (row) => <span className="platform-tag">{row.platform}</span> },
  { key: 'type', header: '变化类型', render: (row) => row.type },
  {
    key: 'product',
    header: '涉及商品',
    render: (row) => (
      <span
        className={row.productId ? 'product-accent-inline' : ''}
        style={productAccentStyle(productVisual(row.productId))}
        data-product-accent-id={row.productId ?? undefined}
      >
        {row.productName}
      </span>
    ),
  },
  { key: 'time', header: '发现时间', render: (row) => row.foundAt },
  { key: 'status', header: '确认状态', render: (row) => <StatusBadge tone={row.statusTone}>{row.status}</StatusBadge> },
];

const dashboardStoreEvents = demoStoreEvents.filter((event) => event.type !== '扫描不完整' && event.type !== '遇到风控');
const priorityChanges = demoChanges.filter((change) => change.severity === '高').slice(0, 3);

const kpiDetails: Record<string, CardDetail> = {
  监控商品: {
    title: '监控商品',
    items: [
      { label: '当前监控商品数', value: `${kpis[0].value} 件` },
      { label: '平台分布', value: '淘宝 2 / 天猫 2 / 京东 1' },
      { label: '涉及店铺数', value: `${demoStoreSummary.monitoredStores} 家` },
      { label: '今日有效采集', value: `${demoStoreSummary.completedScansToday} 家店铺完成` },
      { label: '最近采集', value: '11:36 蓝海数码配件旗舰店' },
    ],
    conclusion: '商品监控仍为 Mock 数据，不代表真实平台覆盖。',
    to: '/products',
  },
  今日变化: {
    title: '今日变化',
    items: [
      { label: '价格变化', value: `${demoChanges.filter((change) => change.trendKind === 'price').length} 条` },
      { label: '库存变化', value: `${demoChanges.filter((change) => change.trendKind === 'inventory').length} 条` },
      { label: '优惠变化', value: '1 条' },
      { label: '图片/状态变化', value: '1 条' },
    ],
    conclusion: '仅展示可定位商品、店铺和变化依据的业务变化。',
    to: '/changes',
  },
  待采集任务: {
    title: '待采集任务',
    items: [
      { label: '待领取任务', value: 'TASK-20260813-002' },
      { label: '在线采集端', value: `${demoCollectors.filter((collector) => collector.status === '在线').length} / ${demoCollectors.length}` },
      { label: '下一计划', value: '15:30 无线静音蓝牙键盘' },
      { label: '任务入口', value: '采集任务页' },
    ],
    conclusion: '当前不会创建、调度或重试真实采集任务。',
    to: '/tasks',
  },
  异常任务: {
    title: '异常任务',
    items: [
      { label: '异常店铺', value: '晨光家电专营店' },
      { label: '异常原因', value: '第4页加载失败 / 遇到风控' },
      { label: '发生时间', value: '10:40 / 10:49' },
      { label: '对应任务', value: 'TASK-20260813-005' },
    ],
    conclusion: '采集异常只进入任务和状态说明，不伪装成商品变化。',
    to: '/tasks',
  },
};

function storeDynamicDetail(label: string): CardDetail {
  const common = [
    { label: '监控店铺', value: `${demoStoreSummary.monitoredStores} 家` },
    { label: '有效扫描', value: `${demoStoreSummary.completedScansToday} 家` },
    { label: '代表店铺', value: '蓝海数码配件旗舰店' },
  ];
  if (label === '异常扫描') {
    return {
      title: '异常扫描',
      items: [
        { label: '异常店铺', value: '晨光家电专营店' },
        { label: '异常原因', value: '第4页加载失败，本次未生成上下架结论' },
        { label: '发生时间', value: '10:40' },
        { label: '处理入口', value: '采集任务 / 状态说明' },
      ],
      conclusion: '异常扫描不进入变化中心可靠结论。',
      to: '/stores',
    };
  }
  return {
    title: label,
    items: [
      ...common,
      { label: '涉及商品示例', value: '便携式直播补光灯套餐 / 无线静音蓝牙键盘' },
      { label: '判断口径', value: '完整目录扫描 + 固定地区/SKU/账号' },
    ],
    conclusion: `${label} 只展示本地模拟口径下的店铺动态。`,
    to: '/stores',
  };
}

function changeDetail(change: UiDemoChange): CardDetail {
  return {
    title: change.productName,
    items: [
      { label: '所属店铺', value: change.storeName },
      { label: '平台', value: change.platform },
      { label: '变化内容', value: change.changeContent },
      { label: '变化前后', value: `${change.before} → ${change.after}` },
      { label: '发现时间', value: change.foundAt },
    ],
    conclusion: change.conclusion,
    to: '/changes',
  };
}

export function DashboardPage() {
  const unreadImportantChanges = demoChanges.filter((change) => change.severity === '高' && change.userStatus === '未读').length;

  return (
    <div className="page-stack flow-sections dashboard-layout" data-testid="content-flow-sections">
      <div className="context-layout dashboard-context-layout">
        <div className="context-layout-main">
          <FlowSection id="dashboard-overview" title="概览" summary="核心指标与今日状态" index={0} contentClassName="kpi-grid">
            {kpis.map((item) => (
              <CardDetailPopover key={item.label} detail={kpiDetails[item.label]}>
                <KpiCard label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
              </CardDetailPopover>
            ))}
          </FlowSection>
          <FlowSection id="dashboard-store-dynamic" title="店铺动态" summary="店铺监控今日口径" index={1}>
            <div className="panel-header">
              <div>
                <strong className="panel-title">店铺监控今日口径</strong>
                <p>店铺监控使用独立模拟数据；扫描不完整时不生成上下架或库存结论。</p>
              </div>
              <Link className="secondary-button" to="/stores">
                查看店铺监控
              </Link>
            </div>
            <div className="store-dashboard-grid">
              {storeDynamicCards.map((item) => (
                <CardDetailPopover key={item.label} detail={storeDynamicDetail(item.label)}>
                  <KpiCard label={item.label} value={item.value} delta={item.delta} tone={item.tone} />
                </CardDetailPopover>
              ))}
            </div>
          </FlowSection>
        </div>
        <aside className="context-layout-aside" aria-label="数据总览辅助信息">
          <FlowSection id="dashboard-priority" title="今日重点变化" summary="高优先级业务变化" index={2} className="priority-change-panel">
            <div className="panel-header">
              <div>
                <strong className="panel-title">高优先级业务变化</strong>
                <p>只展示可定位到具体商品、店铺和变化结论的 Mock 业务变化。</p>
              </div>
            </div>
            <div className="priority-change-list">
              {priorityChanges.map((change) => (
                <CardDetailPopover key={change.id} detail={changeDetail(change)}>
                  <article
                    className="priority-change-item product-accent-surface"
                    style={productAccentStyle(productVisual(change.productId))}
                    data-product-accent-id={change.productId ?? undefined}
                  >
                    <span className="mock-thumb small-thumb" aria-hidden="true">
                      {change.thumbnailLabel ?? change.objectType}
                    </span>
                    <div>
                      <strong>{change.productName}</strong>
                      <span>{change.storeName}｜{change.platform}</span>
                      <em>{change.conclusion}｜{change.foundAt}</em>
                    </div>
                    <div className="priority-change-actions">
                      <StatusBadge tone={change.severityTone}>{`重要程度：${change.severity}`}</StatusBadge>
                      <Link className="secondary-button small-button" to="/changes">
                        进入变化详情
                      </Link>
                    </div>
                  </article>
                </CardDetailPopover>
              ))}
            </div>
          </FlowSection>
          <FlowSection id="dashboard-attention" title="需要关注" summary="业务变化与运行状态" index={3} className="attention-panel">
              <div className="panel-header">
                <div>
                  <strong className="panel-title">业务变化与运行状态</strong>
                  <p>业务变化和运行状态分开展示，扫描异常不伪装成商品变化。</p>
                </div>
              </div>
              <div className="attention-group-grid">
                <CardDetailPopover
                  detail={{
                    title: '复核与观察业务变化',
                    items: [
                      { label: '疑似下架数量', value: `${demoStoreSummary.suspectedRemoved} 件` },
                      { label: '缺货数量', value: `${demoStoreSummary.outOfStock} 件` },
                      { label: '证据不足示例', value: '无线静音蓝牙键盘' },
                      { label: '库存口径不确定', value: 'SKU/地区/账号差异需复核' },
                    ],
                    conclusion: '复核与观察事项需要查看证据，不自动写入正式结论。',
                    to: '/changes',
                  }}
                >
                  <div className="attention-group business-attention">
                    <strong>业务变化</strong>
                    <span>疑似下架商品：{demoStoreSummary.suspectedRemoved} 件</span>
                    <span>缺货商品：{demoStoreSummary.outOfStock} 件</span>
                    <span>尚未查看的重要变化：{unreadImportantChanges} 条</span>
                  </div>
                </CardDetailPopover>
                <CardDetailPopover
                  detail={{
                    title: '运行状态',
                    items: [
                      { label: '扫描异常店铺', value: '晨光家电专营店' },
                      { label: '异常原因', value: '分页未完成 / 风控提示' },
                      { label: '发生时间', value: '10:40' },
                      { label: '对应入口', value: '采集任务页' },
                    ],
                    conclusion: '运行异常与商品变化分离展示。',
                    to: '/tasks',
                  }}
                >
                  <div className="attention-group runtime-attention">
                    <strong>运行状态</strong>
                    <span>扫描异常店铺：{demoStoreSummary.abnormalScans} 家</span>
                    <span>异常只进入采集任务和状态说明</span>
                  </div>
                </CardDetailPopover>
              </div>
          </FlowSection>
          <FlowSection id="dashboard-collectors" title="采集端状态" summary="模拟插件在线情况" index={4} className="compact-status-panel">
            <div className="panel-header">
              <div>
                <strong className="panel-title">模拟插件在线情况</strong>
                <p>紧凑展示在线情况；插件离线不进入变化中心。</p>
              </div>
            </div>
            <div className="collector-list compact-collector-list">
                {demoCollectors.map((collector) => (
                  <article key={collector.id} className="collector-card">
                    <div>
                      <strong>{collector.name}</strong>
                      <span>最近模拟同步：{collector.lastSync}</span>
                    </div>
                    <StatusBadge tone={collector.statusTone}>{collector.status}</StatusBadge>
                  </article>
                ))}
            </div>
          </FlowSection>
        </aside>
      </div>
      <FlowSection id="dashboard-latest" title="最新变化" summary="商品级变化列表" index={5}>
        <div className="panel-header">
          <div>
            <strong className="panel-title">商品级变化列表</strong>
            <p>点击商品名称进入模拟商品详情页。</p>
          </div>
        </div>
        <DataTable columns={latestColumns} rows={demoChanges} rowKey={(row) => row.id} />
      </FlowSection>
      <FlowSection id="dashboard-store-events" title="最近店铺变化" summary="店铺目录事件" index={6}>
        <div className="panel-header">
          <div>
            <strong className="panel-title">店铺目录事件</strong>
            <p>新发现不等于真实首次上架，单次目录缺失只显示疑似下架。</p>
          </div>
        </div>
        <DataTable columns={storeEventColumns} rows={dashboardStoreEvents.slice(0, 5)} rowKey={(row) => row.id} />
      </FlowSection>
    </div>
  );
}
