import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const desktopBackendOrigin = mode === 'desktop' ? 'http://127.0.0.1:18012' : '';

  return {
    plugins: [react()],
    define: {
      __GUANLAN_BACKEND_ORIGIN__: JSON.stringify(desktopBackendOrigin),
      __GUANLAN_DESKTOP_APP__: JSON.stringify(mode === 'desktop'),
    },
    server: {
      host: '127.0.0.1',
      port: 18013,
      strictPort: true,
      proxy: {
        '/api': {
          target: process.env.VITE_BACKEND_TARGET ?? 'http://127.0.0.1:18012',
          changeOrigin: false,
        },
      },
    },
    preview: {
      host: '127.0.0.1',
      port: 18013,
      strictPort: true,
    },
    test: {
      setupFiles: ['./tests/setup.ts'],
    },
  };
});
