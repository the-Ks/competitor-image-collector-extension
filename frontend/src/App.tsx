import { Route, Routes, useLocation } from 'react-router-dom';
import { DemoAuthProvider, useDemoAuth, type DemoUser } from './auth/DemoAuthContext';
import { RequireDemoAuth } from './auth/RequireDemoAuth';
import { SilkBackground } from './components/SilkBackground';
import { AppShell } from './layouts/AppShell';
import { AccountPage } from './pages/AccountPage';
import { ChangesPage } from './pages/ChangesPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StoreDetailPage } from './pages/StoreDetailPage';
import { StoresPage } from './pages/StoresPage';
import { TasksPage } from './pages/TasksPage';

type AppProps = {
  initialUser?: DemoUser | null;
};

function RoutedSilkBackground() {
  const location = useLocation();
  const { user } = useDemoAuth();
  const mode = location.pathname === '/login' || !user ? 'login' : 'app';

  return <SilkBackground mode={mode} />;
}

export default function App({ initialUser = null }: AppProps = {}) {
  return (
    <DemoAuthProvider initialUser={initialUser}>
      <RoutedSilkBackground />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="*"
          element={
            <RequireDemoAuth>
              <AppShell>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/stores" element={<StoresPage />} />
                  <Route path="/stores/:storeId" element={<StoreDetailPage />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/products/:productId" element={<ProductDetailPage />} />
                  <Route path="/changes" element={<ChangesPage />} />
                  <Route path="/tasks" element={<TasksPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </AppShell>
            </RequireDemoAuth>
          }
        />
      </Routes>
    </DemoAuthProvider>
  );
}
