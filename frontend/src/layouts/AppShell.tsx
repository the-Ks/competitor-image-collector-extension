import type { ReactNode } from 'react';
import { useState } from 'react';
import { AddProductDialog } from '../components/AddProductDialog';
import { AddStoreDialog } from '../components/AddStoreDialog';
import { DemoDataBanner } from '../components/DemoDataBanner';
import { SectionTrail } from '../components/SectionTrail';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [storeDialogOpen, setStoreDialogOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Topbar onAddProduct={() => setProductDialogOpen(true)} onAddStore={() => setStoreDialogOpen(true)} />
        <SectionTrail />
        <main className="content-area" aria-label="主内容区">
          <DemoDataBanner />
          <div className="route-transition">
            {children}
          </div>
        </main>
      </div>
      <AddProductDialog open={productDialogOpen} onClose={() => setProductDialogOpen(false)} />
      <AddStoreDialog open={storeDialogOpen} onClose={() => setStoreDialogOpen(false)} />
    </div>
  );
}
