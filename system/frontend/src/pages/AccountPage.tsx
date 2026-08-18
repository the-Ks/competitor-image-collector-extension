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
            <Badge tone="blue">工作台成员</Badge>
          </div>
          <h2>{user?.name ?? '演示用户'}</h2>
          <p>管理当前工作台中的个人显示信息。</p>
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
              <h2>个人信息</h2>
              <p>修改仅用于当前工作台会话。</p>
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
            {saved ? <p className="form-note">个人信息已更新。</p> : null}
            <div className="dialog-actions">
              <button type="submit" className="primary-button">保存信息</button>
            </div>
          </form>
        </section>
        <section className="panel account-scope-panel">
          <h2>工作台范围</h2>
          <div className="semantic-grid">
            <span>查看商品、店铺、近期调整和任务</span>
            <span>使用筛选、排序和工作台操作</span>
            <span>账户安全设置由后续版本提供</span>
          </div>
          <div className="compact-empty-state">
            <strong>密码与安全验证：准备中</strong>
            <span>安全设置将在后续版本开放。</span>
          </div>
        </section>
      </div>
    </section>
  );
}
