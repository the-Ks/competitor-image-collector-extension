import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { ChangesPage } from './pages/ChangesPage';
import { DashboardPage } from './pages/DashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { TasksPage } from './pages/TasksPage';
import { RuntimeStatusPage } from './pages/RuntimeStatusPage';
import { BackupsPage } from './pages/BackupsPage';
import { disabledFirstReleaseRoutePatterns } from './release/capabilities';
import { desktopAvailable, getOnboardingSnapshot, requiresDesktopOnboarding } from './desktopBridge';
import { OnboardingPage } from './pages/OnboardingPage';

type DesktopBootstrapState = 'checking' | 'workbench' | 'onboarding' | 'failed';

export default function App() {
  const [desktopBootstrap, setDesktopBootstrap] = useState<DesktopBootstrapState>(desktopAvailable ? 'checking' : 'workbench');
  const [desktopError, setDesktopError] = useState<string | null>(null);

  const loadDesktopBootstrap = async () => {
    setDesktopBootstrap('checking');
    setDesktopError(null);
    try {
      const snapshot = await getOnboardingSnapshot();
      setDesktopBootstrap(requiresDesktopOnboarding(snapshot) ? 'onboarding' : 'workbench');
    } catch (reason) {
      setDesktopError(reason instanceof Error ? reason.message : '无法读取桌面运行状态');
      setDesktopBootstrap('failed');
    }
  };

  useEffect(() => {
    if (!desktopAvailable) return undefined;
    let active = true;
    void getOnboardingSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setDesktopBootstrap(requiresDesktopOnboarding(snapshot) ? 'onboarding' : 'workbench');
      })
      .catch((reason) => {
        if (!active) return;
        setDesktopError(reason instanceof Error ? reason.message : '无法读取桌面运行状态');
        setDesktopBootstrap('failed');
      });
    return () => { active = false; };
  }, []);

  if (desktopAvailable && desktopBootstrap === 'checking') {
    return <main className="desktop-bootstrap-page"><p>正在启动商海观澜...</p></main>;
  }

  if (desktopAvailable && desktopBootstrap === 'failed') {
    return <main className="desktop-bootstrap-page"><h1>桌面 App 暂未就绪</h1><p className="form-error" role="alert">{desktopError}</p><button type="button" className="primary-button" onClick={() => void loadDesktopBootstrap()}>重新检查</button></main>;
  }

  if (desktopAvailable && desktopBootstrap === 'onboarding') {
    return <OnboardingPage onComplete={() => setDesktopBootstrap('workbench')} />;
  }

  return (
    <Routes>
      {disabledFirstReleaseRoutePatterns.map((path) => (
        <Route key={path} path={path} element={<Navigate to="/" replace />} />
      ))}
      <Route
        path="*"
        element={
          <AppShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:productId" element={<ProductDetailPage />} />
              <Route path="/changes" element={<ChangesPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/runtime" element={desktopAvailable ? <RuntimeStatusPage /> : <Navigate to="/" replace />} />
              <Route path="/backups" element={desktopAvailable ? <BackupsPage /> : <Navigate to="/" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  );
}
