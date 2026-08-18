const settingSections = [
  {
    title: '更新状态',
    items: ['显示最近商品更新', '展示最近更新时间', '连接状态由工作台维护'],
  },
  {
    title: '默认监控频率',
    items: ['每天一次', '每天两次', '每 6 小时一次'],
  },
  {
    title: '默认监控字段',
    items: ['价格', '平台展示销量', '优惠', '库存', '主图', '详情图'],
  },
  {
    title: '通知规则',
    items: ['价格下降提示', '库存异常提示', '采集异常提示'],
  },
  {
    title: '数据保留策略',
    items: ['保留策略待定', '历史清理待定', '导出能力待定'],
  },
  {
    title: '工作台说明',
    items: ['商品与图片资料', '历史记录', '近期调整与任务'],
  },
];

export function SettingsPage() {
  return (
    <section className="page-stack settings-page">
      <section className="panel warning-panel">
        <strong>设置功能正在准备中。</strong>
        <span>当前可先查看工作台支持的监控字段与通知范围。</span>
      </section>
      <div className="settings-grid">
        {settingSections.map((section) => (
          <section key={section.title} className="panel">
            <h2>{section.title}</h2>
            <div className="settings-list">
              {section.items.map((item) => (
                <label key={item}>
                  <input type="checkbox" disabled checked readOnly />
                  {item}
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
