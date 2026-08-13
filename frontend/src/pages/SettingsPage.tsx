import { PageHeader } from '../components/PageHeader';

const settingSections = [
  {
    title: '采集端连接',
    items: ['显示插件在线状态', '展示最近模拟同步时间', '连接配置等待契约确定'],
  },
  {
    title: '默认监控频率',
    items: ['每天一次', '每天两次', '每 6 小时一次'],
  },
  {
    title: '默认监控字段',
    items: ['价格', '优惠', '库存', '主图', '详情图'],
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
    title: '系统信息',
    items: ['前端演示端口 18013', '后端 M0 端口 18012', 'admin_ui 仍为 false'],
  },
];

export function SettingsPage() {
  return (
    <section className="page-stack">
      <PageHeader title="系统设置" description="当前为界面预览，设置不会保存。" />
      <section className="panel warning-panel">
        <strong>当前为界面预览，设置不会保存。</strong>
        <span>本页不接入真实配置保存，也不展示敏感账号材料输入框。</span>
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
