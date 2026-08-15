import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { defaultDemoUser, useDemoAuth } from '../auth/DemoAuthContext';

type LoginLocationState = {
  returnTo?: string;
};

export function LoginPage() {
  const { user, login } = useDemoAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [account, setAccount] = useState(defaultDemoUser.email);
  const [password, setPassword] = useState('demo-pass');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pendingReturnTo, setPendingReturnTo] = useState<string | null>(null);
  const state = location.state as LoginLocationState | null;
  const returnTo = state?.returnTo?.startsWith('/') ? state.returnTo : '/';
  const accountError = submitted && account.trim().length === 0;
  const passwordError = submitted && password.length === 0;

  useEffect(() => {
    if (!user || !pendingReturnTo) return;
    navigate(pendingReturnTo, { replace: true });
  }, [navigate, pendingReturnTo, user]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (account.trim().length === 0 || password.length === 0) return;
    setPendingReturnTo(returnTo);
    login(account);
  };

  return (
    <main className="login-screen" aria-label="演示登录页面">
      <section className="login-panel" aria-label="登录面板">
        <div className="login-card-heading">
          <span className="login-brand-code">012</span>
          <span className="login-eyebrow">演示登录</span>
          <strong>项目 012 后台系统</strong>
          <h2>登录</h2>
          <p>本机后台演示入口。已预填演示账号，不发送网络请求，不保存浏览器登录态。</p>
        </div>
        <form className="login-form" onSubmit={onSubmit} noValidate>
          <label>
            账号
            <input
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              aria-invalid={accountError}
              aria-describedby={accountError ? 'account-error' : undefined}
              placeholder={defaultDemoUser.email}
              autoComplete="username"
            />
          </label>
          {accountError ? <span id="account-error" className="form-error">请输入演示账号。</span> : null}
          <label>
            密码
            <span className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={passwordError}
                aria-describedby={passwordError ? 'password-error' : undefined}
                placeholder="demo-pass"
                autoComplete="current-password"
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? '隐藏密码' : '显示密码'}>
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </span>
          </label>
          {passwordError ? <span id="password-error" className="form-error">请输入演示密码。</span> : null}
          <button type="submit" className="login-submit">进入演示系统</button>
          <p className="login-boundary">演示会话只存在当前标签页内存中；刷新后可以重新回到登录页。</p>
        </form>
      </section>
    </main>
  );
}
