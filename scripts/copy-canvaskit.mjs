// Копирует canvaskit.wasm из node_modules в public/ для веб-сборки.
//
// Зачем: RN Skia на вебе запрашивает canvaskit.wasm через locateFile.
// Хостим локально (public/ -> корень dist), а не с зарубежного CDN
// (unpkg/jsdelivr): в РФ и на мобильном интернете CDN даёт 2-5 с задержки.
// Локальный файл = та же версия, что установленная @shopify/react-native-skia.
//
// Запускается автоматически: package.json -> postinstall (npm install),
// а также явно в CI (.github/workflows/deploy.yml) перед expo export.
// Файл в .gitignore (перегенерируется, 8 МБ не для git).
//
// Замена `npx setup-skia-web`: тот же результат, но без стороннего пакета
// и с понятной диагностикой. Ошибки не роняют установку: на нативных
// машинах wasm не нужен.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const src = path.resolve('node_modules/canvaskit-wasm/bin/full/canvaskit.wasm');
const destDir = path.resolve('public');
const dest = path.join(destDir, 'canvaskit.wasm');

if (!existsSync(src)) {
  console.warn('[copy-canvaskit] canvaskit-wasm не установлен - пропускаю (нативная сборка?).');
  process.exit(0);
}

if (existsSync(dest) && statSync(dest).size === statSync(src).size) {
  // Уже актуален (postinstall повторно после git pull и т.п.)
  console.log('[copy-canvaskit] public/canvaskit.wasm уже актуален - пропускаю.');
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });
copyFileSync(src, dest);

const { version } = JSON.parse(readFileSync(path.resolve('node_modules/canvaskit-wasm/package.json'), 'utf8'));
console.log(`[copy-canvaskit] скопирован canvaskit.wasm (canvaskit-wasm ${version}, ${Math.round(statSync(dest).size / 1024 / 1024)} МБ) -> public/`);
