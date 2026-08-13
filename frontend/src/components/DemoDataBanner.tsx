import { Info } from 'lucide-react';

export function DemoDataBanner() {
  return (
    <section className="demo-banner" aria-label="演示数据提示">
      <Info size={18} aria-hidden="true" />
      <div>
        <strong>演示数据</strong>
        <span>当前界面仅用于确认产品结构、视觉方向和页面交互，尚未接入真实插件、数据库或业务 API。</span>
      </div>
    </section>
  );
}
