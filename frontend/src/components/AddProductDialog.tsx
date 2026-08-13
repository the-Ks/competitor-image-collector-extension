import { useMemo, useState } from 'react';
import { Modal } from './Modal';

type AddProductDialogProps = {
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

export function AddProductDialog({ open, onClose }: AddProductDialogProps) {
  const [url, setUrl] = useState('');
  const platform = useMemo(() => detectPlatform(url), [url]);
  const isUrlLike = /^https?:\/\/\S+\.\S+/.test(url.trim());

  return (
    <Modal open={open} title="添加监控商品" onClose={onClose}>
      <form className="dialog-form" aria-label="添加监控商品演示表单">
        <p className="form-note">真实数据契约和商品接口尚未确定，当前不能创建监控任务。</p>
        <label>
          商品链接
          <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://demo.local/product" />
        </label>
        <div className="form-grid">
          <label>
            识别平台
            <input value={isUrlLike ? platform : '请输入完整链接'} readOnly />
          </label>
          <label>
            采集频率
            <select defaultValue="每天一次">
              <option>每天一次</option>
              <option>每天两次</option>
              <option>每 6 小时一次</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend>监控字段</legend>
          <div className="checkbox-grid">
            {['价格', '优惠', '库存', '主图', '详情图'].map((field) => (
              <label key={field}>
                <input type="checkbox" defaultChecked={field === '价格'} />
                {field}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          通知规则
          <select defaultValue="变化后进入通知中心">
            <option>变化后进入通知中心</option>
            <option>仅异常时提示</option>
            <option>暂不提醒</option>
          </select>
        </label>
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            关闭
          </button>
          <button type="button" className="primary-button" disabled>
            等待接口接入
          </button>
        </div>
      </form>
    </Modal>
  );
}
