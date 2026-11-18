import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  main: {
    build: {
      externalizeDeps: true,
      lib: { entry: fileURLToPath(new URL('./electron/main/index.ts', import.meta.url)), formats: ['es'], fileName: 'index.js' },
    },
  },
  preload: {
    build: {
      externalizeDeps: false,
      lib: { entry: fileURLToPath(new URL('./electron/preload/index.ts', import.meta.url)), formats: ['cjs'], fileName: 'index.cjs' },
    },
  },
  renderer: {
    root: '.',
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      outDir: 'out/renderer',
      emptyOutDir: false,
      rollupOptions: { input: 'index.html' },
    },
  },
});
