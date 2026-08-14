import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { AddProductDialog } from '../components/AddProductDialog';
import { AddStoreDialog } from '../components/AddStoreDialog';
import { DemoDataBanner } from '../components/DemoDataBanner';
import { SilkBackground } from '../components/SilkBackground';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [storeDialogOpen, setStoreDialogOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuMode, setMobileMenuMode] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 760px)');
    const sync = () => {
      setMobileMenuMode(query.matches);
      if (!query.matches) setMobileMenuOpen(false);
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  return (
    <div className="app-shell">
      <SilkBackground />
      {mobileMenuMode ? (
        <button type="button" className="mobile-menu-button" onClick={() => setMobileMenuOpen(true)}>
          菜单
        </button>
      ) : (
        <Sidebar />
      )}
      {mobileMenuMode && mobileMenuOpen ? (
        <div className="drawer-backdrop mobile-sidebar-backdrop" role="presentation" onClick={() => setMobileMenuOpen(false)}>
          <Sidebar mobile onNavigate={() => setMobileMenuOpen(false)} onClose={() => setMobileMenuOpen(false)} />
        </div>
      ) : null}
      <div className="app-main">
        <Topbar onAddProduct={() => setProductDialogOpen(true)} onAddStore={() => setStoreDialogOpen(true)} />
        <div className="app-workbench">
          <main className="content-area" aria-label="主内容区">
            <DemoDataBanner />
            <div className="route-transition">
              {children}
            </div>
          </main>
        </div>
      </div>
      <AddProductDialog open={productDialogOpen} onClose={() => setProductDialogOpen(false)} />
      <AddStoreDialog open={storeDialogOpen} onClose={() => setStoreDialogOpen(false)} />
    </div>
  );
}
