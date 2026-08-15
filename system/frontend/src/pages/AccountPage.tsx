import { useState, type FormEvent } from 'react';
import { useDemoAuth } from '../auth/DemoAuthContext';
import { Badge } from '../components/Badge';

export function AccountPage() {
  const { user, updateUser } = useDemoAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saved, setSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateUser({ name, organization, role, email });
    setSaved(true);
  };

  return (
    <section className="page-stack account-page">
      <section className="panel account-hero">
        <div className="account-avatar" aria-hidden="true">{(user?.name ?? '演').slice(0, 1)}</div>
        <div>
          <div className="row-actions">
            <Badge tone="gray">演示账户</Badge>
            <Badge tone="blue">Mock-only</Badge>
          </div>
          <h2>{user?.name ?? '演示用户'}</h2>
          <p>本页不具备真实认证、权限保存、密码修改或服务器会话能力。</p>
          <div className="detail-meta">
            <span>组织：{user?.organization}</span>
            <span>角色：{user?.role}</span>
            <span>联系方式：{user?.email}</span>
          </div>
        </div>
      </section>

      <div className="two-column-grid">
        <section className="panel account-form-panel">
          <div className="panel-header">
            <div>
              <h2>演示字段</h2>
              <p>修改仅用于当前演示，刷新后不会保存。</p>
            </div>
          </div>
          <form className="dialog-form" onSubmit={submit}>
            <div className="form-grid">
              <label>
                姓名
                <input value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label>
                组织
                <input value={organization} onChange={(event) => setOrganization(event.target.value)} />
              </label>
              <label>
                角色
                <input value={role} onChange={(event) => setRole(event.target.value)} />
              </label>
              <label>
                邮箱
                <input value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
            </div>
            {saved ? <p className="form-note">已更新当前内存中的演示账户字段；没有写入服务器。</p> : null}
            <div className="dialog-actions">
              <button type="submit" className="primary-button">更新演示字段</button>
            </div>
          </form>
        </section>
        <section className="panel account-scope-panel">
          <h2>演示权限范围</h2>
          <div className="semantic-grid">
            <span>查看 Mock 商品、店铺、变化和任务</span>
            <span>使用本地筛选、排序和演示弹窗</span>
            <span>不能保存真实账户、密码或权限</span>
          </div>
          <div className="compact-empty-state">
            <strong>密码与安全验证：尚未接入</strong>
            <span>双因素认证、服务器会话、权限组和审计日志均未实现。</span>
          </div>
        </section>
      </div>
    </section>
  );
}
