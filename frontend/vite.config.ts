import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const LOCAL_BACKEND_URL = 'http://localhost:5050';
const PROD_BACKEND_URL = 'https://kvm-erp-1vwh.onrender.com';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const targetEnv = (env.VITE_ENV || 'local').trim().toLowerCase();
  const backendTarget = (
    targetEnv === 'prod'
      ? env.VITE_PROD_BACKEND_URL || PROD_BACKEND_URL
      : env.VITE_LOCAL_BACKEND_URL || LOCAL_BACKEND_URL
  ).replace(/\/+$/, '');

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: true,
        },
        '/uploads': {
          target: backendTarget,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
