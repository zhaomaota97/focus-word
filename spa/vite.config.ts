import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const spaRoot = fileURLToPath(new URL('.', import.meta.url));
const localApi = 'http://127.0.0.1:4173';
const proxyPaths = [
  '/shanbay-api',
  '/host-login',
  '/host-logout',
  '/host-session',
  '/host-password',
  '/apk-resources',
  '/local-data',
  '/local-media',
  '/webview-assets',
  '/assets',
  '/audio-cache',
  '/shanbay-web',
  '/vendor',
];

export default defineConfig({
  root: spaRoot,
  base: process.env.VITE_SPA_BASE || '/spa/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] },
    proxy: Object.fromEntries(proxyPaths.map((path) => [path, { target: localApi, changeOrigin: false }])),
  },
  build: {
    outDir: fileURLToPath(new URL('../spa-dist', import.meta.url)),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    manifest: true,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/api/')) return 'api';
          if (id.includes('node_modules/react') || id.includes('node_modules/react-router')) return 'react';
          if (id.includes('node_modules/@tanstack/react-query')) return 'query';
          if (id.includes('node_modules/zustand')) return 'state';
          if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) return 'echarts-vendor';
          return undefined;
        },
      },
    },
  },
});

