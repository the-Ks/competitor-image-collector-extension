import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useDemoAuth } from './DemoAuthContext';

export function RequireDemoAuth({ children }: { children: ReactNode }) {
  const { user } = useDemoAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }} />;
  }

  return children;
}
