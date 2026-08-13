import { useMemo, useState } from 'react';
import { Modal } from './Modal';

type AddStoreDialogProps = {
  open: boolean;
  onClose: () => void;
};

function detectPlatform(value: string) {
  const lower = value.toLowerCase();
  if (lower.includes('taobao')) return '淘宝';
  if (lower.includes('tmall')) return '天猫';
  if (lower.includes('jd')) return '京东';
  if (lower.includes('pinduoduo') || lower.includes('yangkeduo')) return '拼多多';
  return '待识别';
}

export function AddStoreDialog({ open, onClose }: AddStoreDialogProps) {
  const [url, setUrl] = useState('');
  const platform = useMemo(() => detectPlatform(url), [url]);
  const isUrlLike = /^https?:\/\/\S+\.\S+/.test(url.trim());

  return (
    <Modal open={open} title="添加监控店铺" onClose={onClose}>
      <form className="dialog-form" aria-label="添加监控店铺演示表单">
        <p className="form-note">店铺扫描能力尚未接入插件，当前不能创建真实监控任务。</p>
        <label>
          店铺链接
          <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://demo.local/store" />
        </label>
        <div className="form-grid">
          <label>
            平台识别
            <input value={isUrlLike ? platform : '请输入完整店铺链接'} readOnly />
          </label>
          <label>
            扫描频率
            <select defaultValue="每天一次">
              <option>每天一次</option>
              <option>每天两次</option>
              <option>每 6 小时一次</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend>店铺变化跟踪</legend>
          <div className="checkbox-grid">
            {['跟踪新增商品', '跟踪疑似下架', '检查缺货和补货', '异常通知'].map((item) => (
              <label key={item}>
                <input type="checkbox" defaultChecked />
                {item}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            关闭
          </button>
          <button type="button" className="primary-button" disabled>
            等待插件能力接入
          </button>
        </div>
      </form>
    </Modal>
  );
}
