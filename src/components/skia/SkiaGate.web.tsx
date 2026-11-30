import React, { useEffect, useState } from 'react';
// LoadSkiaWeb - только клей canvaskit-wasm (не рантайм Skia): модуль
// вычисляется без загрузки wasm и безопасен в стартовом графе (тот же
// статический импорт использует src/components/vocab/skiaLoad.ts).
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web/LoadSkiaWeb';
import type { SkiaGateProps } from './SkiaGate';

/**
 * Веб-версия гейта: дожидается canvaskit.wasm и ТОЛЬКО ТОГДА require()-ит
 * модуль сцены (load()). Ключевой порядок - модули со статическим импортом
 * '@shopify/react-native-skia' вычисляются в момент require(), а в RN Skia
 * 2.6.2 Skia.web инициализирует API из global.CanvasKit на вычислении
 * модуля, поэтому сцена не должна вычисляться до загрузки wasm.
 *
 * React Compiler не запрещённый приём «lazy в useMemo» тут не используется:
 * готовность - в стейт из эффекта (async после await), сцена - синхронный
 * require готового модуля. Повторные монтирования мгновенны - LoadSkiaWeb
 * кэшируется в global.CanvasKit внутри пакета.
 *
 * Wasm лежит в public/canvaskit.wasm (в CI генерится setup-skia-web) и
 * раздаётся Expo с корня сайта (/canvaskit.wasm); при неудаче - CDN-повтор
 * с точной версией canvaskit-wasm (та же логика в vocab/skiaLoad.ts).
 *
 * Нативная версия - SkiaGate.tsx (Metro резолвит по платформе).
 */
export default function SkiaGate({
  load,
  fallback = null,
  active = true,
  wasmSource = '/canvaskit.wasm',
}: SkiaGateProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Правило 16: неактивный гейт wasm не качает (prefetch монтирует экраны
    // без жеста - экраны включают active только по необходимости).
    if (!active) return;
    let mounted = true;
    void (async () => {
      try {
        await LoadSkiaWeb({ locateFile: () => wasmSource });
      } catch {
        // Запасной путь: CDN с точной версией canvaskit-wasm
        const { version } = require('canvaskit-wasm/package.json') as { version: string };
        await LoadSkiaWeb({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/canvaskit-wasm@${version}/bin/full/${file}`,
        });
      }
      if (mounted) setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [active, wasmSource]);

  if (!active) return null;
  if (!ready) return <>{fallback}</>;
  const Stage = load().default;
  return <Stage />;
}
