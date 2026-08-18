import { useState } from 'react';
import { Modal } from './Modal';
import { createBackendMonitoringLink, type BackendCollectionTask } from '../api/products';

type AddProductDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: (task: BackendCollectionTask) => void;
};

function validateTaobaoProductUrl(value: string) {
  if (!value || value.length > 2048 || value !== value.trim() || /\s/.test(value)) {
    return '请输入完整的 HTTPS 淘宝商品链接';
  }
  try {
    const parsed = new URL(value);
    const id = parsed.searchParams.getAll('id');
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'item.taobao.com' || parsed.pathname.toLowerCase() !== '/item.htm') {
      return '仅支持完整的 HTTPS 淘宝商品链接';
    }
    if (id.length !== 1 || !/^\d{5,80}$/.test(id[0])) {
      return '链接中没有有效的淘宝商品 ID';
    }
  } catch {
    return '请输入完整的 HTTPS 淘宝商品链接';
  }
  return null;
}

export function AddProductDialog({ open, onClose, onCreated }: AddProductDialogProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const closeDialog = () => {
    setUrl('');
    setError(null);
    setMessage(null);
    setBusy(false);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateTaobaoProductUrl(url);
    if (validationError) {
      setError(validationError);
      setMessage(null);
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await createBackendMonitoringLink(url);
      setMessage(response.created ? '已加入监控，等待插件执行' : '该商品已有待执行任务');
      onCreated?.(response.task);
      setUrl('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '添加监控商品失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="添加监控商品" onClose={closeDialog}>
      <form className="dialog-form" aria-label="添加监控商品表单" onSubmit={handleSubmit}>
        <p className="form-note">每次添加一个完整淘宝商品链接，插件会在你点击执行后打开页面采集。</p>
        <label>
          商品链接
          <input
            value={url}
            onChange={(event) => { setUrl(event.target.value); setError(null); setMessage(null); }}
            placeholder="https://item.taobao.com/item.htm?id=…"
            aria-describedby="monitoring-link-help"
            disabled={busy}
          />
        </label>
        <p id="monitoring-link-help" className="form-note">仅支持 HTTPS、item.taobao.com/item.htm，并保留你粘贴的完整链接。</p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {message ? <p className="form-success" role="status">{message}</p> : null}
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={closeDialog}>
            关闭
          </button>
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? '正在添加…' : '添加并创建任务'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
