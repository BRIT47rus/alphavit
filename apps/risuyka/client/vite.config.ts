import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Базовый путь для деплоя: game.bukwosha.ru/risuika/
const BASE_PATH = '/risuika/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    port: 3000,
    // В dev-режиме — без base (корень), чтобы не ломать HMR
    // Но роутер работает с basename
    proxy: {
      // WebSocket — проксируем на бэкенд
      '/risuika/ws': {
        target: 'ws://localhost:3001',
        ws: true,
        rewrite: (p) => p.replace(/^\/risuika\/ws/, '/ws'),
      },
      // REST API (если будет)
      '/risuika/api': {
        target: 'http://localhost:3001',
        rewrite: (p) => p.replace(/^\/risuika\/api/, '/api'),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    // Папка для деплоя — будет скопирована в основной dist/risuika/
    emptyOutDir: true,
  },
});
