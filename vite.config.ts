import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * على Windows قد يُفتح المشروع بـ d:\ أو D:\ فيُحمَّل React مرتين (Invalid hook call وشاشة فاضية).
 * realpathSync.native يرجع المسار بحالة الأحرف الحقيقية دائمًا، فنبني عليه الجذر والـ alias.
 */
const ROOT = realpathSync.native(dirname(fileURLToPath(import.meta.url)));

/** الـ staging لا يرسل ترويسات CORS، فخادم التطوير يمرّر /api إليه (نفس الأصل). يُغيَّر بـ VITE_PROXY_TARGET */
const API_PROXY_TARGET = process.env.VITE_PROXY_TARGET ?? 'https://staging-financial-api.reemlink.com';

export default defineConfig({
  root: ROOT,
  server: {
    proxy: { '/api': { target: API_PROXY_TARGET, changeOrigin: true, secure: true } },
    watch: {
      ignored: ['**/node_modules/**', '**/dist/**', '**/dist-electron/**', '**/.git/**'],
      usePolling: false,
    },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': join(ROOT, 'src') },
    dedupe: ['react', 'react-dom'],
  },
  base: './',
  test: {
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    setupFiles: './src/test-setup.ts',
  },
});
