import React, { Suspense, lazy, useMemo } from 'react';
import type { SkiaGateProps } from './SkiaGate';

/**
 * Веб-версия гейта: лениво грузит canvaskit.wasm и только потом require()-ит
 * модуль сцены (load()). Ключевой порядок — модули со статическим импортом
 * '@shopify/react-native-skia' вычисляются только здесь, ПОСЛЕ того как
 * LoadSkiaWeb выставит global.CanvasKit (Skia.web в 2.6.2 инициализирует API
 * на вычислении модуля). Повторные монтирования мгновенны — CanvasKit
 * кэшируется в global.CanvasKit внутри пакета.
 *
 * LoadSkiaWeb (вместе с клей canvaskit-wasm) требуется ТОЛЬКО внутри ленивого
 * колбэка: статический импорт тянет ~0.4 МБ клей в стартовый entry-бандл
 * (замер 2026-11-30: 4.58 МБ против 4.15 у base). Через require() байты
 * остаются в общих/ленивых чанках и не грузятся теми, кто Skia не встретил.
 *
 * Wasm лежит в public/canvaskit.wasm и раздаётся Expo с корня сайта
 * (/canvaskit.wasm), locateFile ведёт туда; при неудаче — CDN-повтор.
 *
 * Нативная версия — SkiaGate.tsx (Metro резолвит по платформе).
 */
export default function SkiaGate({
  load,
  fallback = null,
  active = true,
  wasmSource = '/canvaskit.wasm',
}: SkiaGateProps) {
  const Stage = useMemo(
    () =>
      lazy(async () => {
        const { LoadSkiaWeb } = require(
          '@shopify/react-native-skia/lib/module/web/LoadSkiaWeb',
        ) as typeof import('@shopify/react-native-skia/lib/module/web/LoadSkiaWeb');
        try {
          await LoadSkiaWeb({ locateFile: () => wasmSource });
        } catch {
          // Запасной путь: CDN с точной версией canvaskit-wasm (совпадает с
          // подходом src/components/vocab/skiaLoad.ts).
          const { version } = require('canvaskit-wasm/package.json') as {
            version: string;
          };
          await LoadSkiaWeb({
            locateFile: (file: string) =>
              `https://cdn.jsdelivr.net/npm/canvaskit-wasm@${version}/bin/full/${file}`,
          });
        }
        return load();
      }),
    [], // load — стабильная фабрика require(); правило exhaustive-deps не нарушает смысл
  );
  if (!active) return null;
  return (
    <Suspense fallback={fallback}>
      <Stage />
    </Suspense>
  );
}
