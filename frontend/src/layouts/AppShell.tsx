import type { ReactNode } from 'react';
import { useState } from 'react';
import { AddProductDialog } from '../components/AddProductDialog';
import { DemoDataBanner } from '../components/DemoDataBanner';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Topbar onAddProduct={() => setDialogOpen(true)} />
        <main className="content-area" aria-label="主内容区">
          <DemoDataBanner />
          {children}
        </main>
      </div>
      <AddProductDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
