import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

/** الـ staging لا يرسل ترويسات CORS، فخادم التطوير يمرّر /api إليه (نفس الأصل). يُغيَّر بـ VITE_PROXY_TARGET */
const API_PROXY_TARGET = process.env.VITE_PROXY_TARGET ?? 'https://staging-financial-api.reemlink.com';

export default defineConfig({
  server: {
    proxy: { '/api': { target: API_PROXY_TARGET, changeOrigin: true, secure: true } },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  base: './',
  test: {
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    setupFiles: './src/test-setup.ts',
  },
});
