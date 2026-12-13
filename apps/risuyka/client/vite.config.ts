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
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    // Папка для деплоя — копируется в основной dist/risuika/
    emptyOutDir: true,
  },
});
