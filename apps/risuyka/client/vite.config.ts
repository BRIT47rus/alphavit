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
    },
  },
  server: {
    port: 3000,
    // Ядро и API живут рядом (/risuika/api). Локально PHP поднимается
    // отдельно: `php -S 127.0.0.1:8099 -t apps/risuyka/api`.
    proxy: {
      '/risuika/api': {
        target: 'http://127.0.0.1:8099',
        changeOrigin: true,
        rewrite: (path) => path.replace('/risuika/api', ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    // Папка для деплоя — копируется в основной dist/risuika/
    emptyOutDir: true,
  },
});
