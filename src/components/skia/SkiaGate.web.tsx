import React, { useEffect, useState } from 'react';
// Единая загрузка CanvasKit - из vocab/skiaLoad.ts (локальный wasm ->
// CDN-повтор, идемпотентный кэш promise). Раньше эта логика дублировалась
// здесь; см. также useSkiaLoaded/preloadSkia там же.
import { loadSkiaWebSafe } from '../vocab/skiaLoad';
import SkiaErrorBoundary, { SkiaFallbackCard } from './SkiaErrorBoundary';
import SkiaLoader from './SkiaLoader';
import type { SkiaGateProps } from './SkiaGate';

/**
 * Веб-версия гейта: дожидается canvaskit.wasm и ТОЛЬКО ТОГДА require()-ит
 * модуль сцены (load()). Ключевой порядок - модули со статическим импортом
 * '@shopify/react-native-skia' вычисляются в момент require(), а в RN Skia
 * 2.6.2 Skia.web инициализирует API из global.CanvasKit на вычислении
 * модуля, поэтому сцена не должна вычисляться до загрузки wasm.
 *
 * Состояния:
 * - loading: fallback (по умолчанию SkiaLoader - карточка с буквой и
 *   точками); обычно мгновенно, т.к. wasm уже в HTTP-кеше (фоновый
 *   preloadSkia качает его уже при старте приложения);
 * - failed (старый браузер без WebAssembly, офлайн): fallback экрана, а без
 *   него SkiaFallbackCard с кнопкой «Ещё раз» - никакого пустого экрана;
 * - ready: сцена под SkiaErrorBoundary (падение WebGL не роняет приложение).
 *
 * Повторные монтирования мгновенны: loadSkiaWebSafe кэширует promise, а
 * внутри LoadSkiaWeb - global.CanvasKit пакета.
 *
 * Нативная версия - SkiaGate.tsx (Metro резолвит по платформе).
 */
export default function SkiaGate({ load, fallback, active = true, stageProps }: SkiaGateProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Правило 16: неактивный гейт wasm не качает (prefetch монтирует экраны
    // без жеста - экраны включают active только по необходимости).
    if (!active) return;
    let mounted = true;
    void loadSkiaWebSafe().then((ok) => {
      if (!mounted) return;
      if (ok) setReady(true);
      else setFailed(true);
    });
    return () => {
      mounted = false;
    };
  }, [active]);

  if (!active) return null;
  if (ready) {
    const Stage = load().default;
    return (
      <SkiaErrorBoundary>
        <Stage {...stageProps} />
      </SkiaErrorBoundary>
    );
  }
  // Готовится или не получилось: свой fallback экрана приоритетнее
  return failed ? fallback ?? <SkiaFallbackCard /> : fallback ?? <SkiaLoader />;
}
