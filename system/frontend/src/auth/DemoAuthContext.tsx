/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type DemoUser = {
  name: string;
  organization: string;
  role: string;
  email: string;
};

type DemoAuthContextValue = {
  user: DemoUser | null;
  login: (account: string) => void;
  logout: () => void;
  updateUser: (updates: Partial<DemoUser>) => void;
};

export const defaultDemoUser: DemoUser = {
  name: '林亦然',
  organization: '012 演示工作台',
  role: '运营观察员',
  email: 'demo-user@012.local',
};

const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);

export function DemoAuthProvider({ children, initialUser = null }: { children: ReactNode; initialUser?: DemoUser | null }) {
  const [user, setUser] = useState<DemoUser | null>(initialUser);

  const value = useMemo<DemoAuthContextValue>(
    () => ({
      user,
      login: (account: string) => {
        const trimmed = account.trim();
        setUser({
          ...defaultDemoUser,
          name: trimmed.includes('@') ? defaultDemoUser.name : trimmed,
          email: trimmed.includes('@') ? trimmed : defaultDemoUser.email,
        });
      },
      logout: () => setUser(null),
      updateUser: (updates: Partial<DemoUser>) => setUser((current) => (current ? { ...current, ...updates } : current)),
    }),
    [user],
  );

  return <DemoAuthContext.Provider value={value}>{children}</DemoAuthContext.Provider>;
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) throw new Error('useDemoAuth must be used inside DemoAuthProvider');
  return context;
}
